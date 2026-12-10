import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { careerOf } from '../lib/config.js';
import Icon from '../components/Icon.jsx';
import { canJoin, dayKey, downloadIcs, fmtDay, fmtHour, gcalLink, isLive, isUpcoming, videoEmbed } from '../lib/webinars.js';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// Webinars gratuitos (calendario + avisos) y clases grabadas
export default function Webinars() {
  const { user, profile } = useAuth();
  const c = careerOf(profile?.carrera);
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('t') === 'grabaciones' ? 'rec' : 'live';
  const [rows, setRows] = useState(null);
  const [mine, setMine] = useState(new Set());
  const [counts, setCounts] = useState({});
  const [day, setDay] = useState(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    let q = supabase.from('webinars').select('*').eq('published', true);
    if (profile?.carrera) q = q.or(`career.is.null,career.eq.${profile.carrera}`);
    q.order('starts_at', { ascending: true, nullsFirst: false }).then(({ data }) => setRows(data || []));
    supabase.rpc('webinar_counts').then(({ data }) => setCounts(Object.fromEntries((data || []).map((x) => [x.webinar_id, x.n]))));
    if (user) supabase.from('webinar_signups').select('webinar_id').eq('user_id', user.id).then(({ data }) => setMine(new Set((data || []).map((x) => x.webinar_id))));
  }, [user, profile?.carrera]);

  const upcoming = useMemo(() => (rows || []).filter((w) => isUpcoming(w, now)), [rows, now]);
  const recordings = useMemo(() => (rows || []).filter((w) => w.recording_url).sort((a, b) => new Date(b.starts_at || b.created_at) - new Date(a.starts_at || a.created_at)), [rows]);
  const shown = day ? upcoming.filter((w) => dayKey(w.starts_at) === day) : upcoming;

  async function toggle(w) {
    if (mine.has(w.id)) {
      await supabase.from('webinar_signups').delete().eq('webinar_id', w.id).eq('user_id', user.id);
      setMine((m) => { const n = new Set(m); n.delete(w.id); return n; });
      setCounts((k) => ({ ...k, [w.id]: Math.max(0, (k[w.id] || 1) - 1) }));
    } else {
      const { error } = await supabase.from('webinar_signups').insert({ webinar_id: w.id });
      if (!error) {
        setMine((m) => new Set(m).add(w.id));
        setCounts((k) => ({ ...k, [w.id]: (k[w.id] || 0) + 1 }));
      }
    }
  }

  return (
    <div className="wrap stack-lg">
      <header className="phead">
        <Link className="back" to="/arena">← Ferias y webinars</Link>
        <p className="eyebrow">{c ? c.name : 'MEDUCATORS'}</p>
        <h1>Webinars gratuitos</h1>
        <p className="muted">Clases en vivo con docentes MEDUCATORS rumbo al CACES 2027. Toca <b>Avisarme</b> y te recordamos antes de empezar.</p>
      </header>

      <div className="seg full" role="tablist">
        <button role="tab" className={tab === 'live' ? 'on' : ''} onClick={() => setSp({})}>Próximos{upcoming.length ? ` (${upcoming.length})` : ''}</button>
        <button role="tab" className={tab === 'rec' ? 'on' : ''} onClick={() => setSp({ t: 'grabaciones' })}>Clases grabadas{recordings.length ? ` (${recordings.length})` : ''}</button>
      </div>

      {!rows ? <p className="loading"><span className="spinner" />Cargando…</p> : tab === 'live' ? (
        <>
          <Calendar events={upcoming} day={day} setDay={setDay} />
          {day && <button className="linkbtn" style={{ justifySelf: 'start' }} onClick={() => setDay(null)}>Ver todos los próximos</button>}
          {!shown.length ? (
            <div className="soon">
              <span className="pill gold">Muy pronto</span>
              <h2 className="h2">{day ? 'No hay webinars ese día' : 'Estamos preparando los próximos webinars'}</h2>
              <p className="muted">Apenas publiquemos uno aparecerá aquí con su fecha. Mientras tanto, revisa las clases grabadas.</p>
            </div>
          ) : (
            <div className="stack">
              {shown.map((w) => <WebinarCard key={w.id} w={w} now={now} signed={mine.has(w.id)} n={counts[w.id] || 0} onToggle={() => toggle(w)} />)}
            </div>
          )}
        </>
      ) : !recordings.length ? (
        <div className="soon">
          <span className="pill gold">Muy pronto</span>
          <h2 className="h2">Aún no hay clases grabadas</h2>
          <p className="muted">Aquí subiremos las grabaciones de cada webinar y clase para que las veas cuando quieras.</p>
        </div>
      ) : (
        <div className="stack">{recordings.map((w) => <Recording key={w.id} w={w} />)}</div>
      )}
    </div>
  );
}

function WebinarCard({ w, now, signed, n, onToggle }) {
  const live = isLive(w, now);
  const d = new Date(w.starts_at);
  return (
    <article className={'wcard' + (live ? ' live' : '')}>
      <div className="wdate" aria-hidden="true">
        <span>{d.toLocaleDateString('es-EC', { month: 'short', timeZone: 'America/Guayaquil' }).replace('.', '')}</span>
        <b>{d.toLocaleDateString('es-EC', { day: 'numeric', timeZone: 'America/Guayaquil' })}</b>
      </div>
      <div className="wbody">
        {live ? <span className="pill live-pill"><span className="dot" /> En vivo ahora</span> : <span className="small muted wwhen">{fmtDay(w.starts_at)} · {fmtHour(w.starts_at)} · {w.duration_min} min</span>}
        <h3>{w.title}</h3>
        {w.speaker && <span className="small"><Icon name="user" size={14} /> {w.speaker}</span>}
        {w.description && <p className="small muted">{w.description}</p>}
        <div className="row" style={{ marginTop: 4 }}>
          {canJoin(w, now)
            ? <a className="btn gold sm" href={w.join_url} target="_blank" rel="noopener">Unirme ahora</a>
            : <button className={'btn sm ' + (signed ? 'ghost' : 'gold')} onClick={onToggle}>{signed ? <><Icon name="check" size={16} /> Te avisaremos</> : <><Icon name="calendar" size={16} /> Avisarme</>}</button>}
          {signed && !live && <>
            <button className="linkbtn small" onClick={() => downloadIcs(w)}>Añadir a mi calendario</button>
            <a className="linkbtn small" href={gcalLink(w)} target="_blank" rel="noopener">Google Calendar</a>
          </>}
        </div>
        {n > 0 && <span className="small muted">{n} {n === 1 ? 'inscrito' : 'inscritos'}</span>}
        {signed && !live && !w.join_url && <span className="small muted">El enlace para entrar aparece aquí 15 minutos antes.</span>}
      </div>
    </article>
  );
}

function Recording({ w }) {
  const [open, setOpen] = useState(false);
  const embed = videoEmbed(w.recording_url);
  return (
    <article className="rcard">
      {open && embed ? (
        <div className="rvideo"><iframe src={embed} title={w.title} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>
      ) : null}
      <div className="rbody">
        <span className="small muted">{w.kind === 'clase' ? 'Clase' : 'Webinar'}{w.starts_at ? ` · ${new Date(w.starts_at).toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil' })}` : ''}</span>
        <h3>{w.title}</h3>
        {w.speaker && <span className="small"><Icon name="user" size={14} /> {w.speaker}</span>}
        {w.description && <p className="small muted">{w.description}</p>}
        <div className="row">
          {embed
            ? <button className="btn sm" onClick={() => setOpen(!open)}>{open ? 'Cerrar video' : 'Ver clase'}</button>
            : <a className="btn sm" href={w.recording_url} target="_blank" rel="noopener">Ver clase</a>}
        </div>
      </div>
    </article>
  );
}

function Calendar({ events, day, setDay }) {
  const [base, setBase] = useState(() => { const d = events[0] ? new Date(events[0].starts_at) : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const byDay = useMemo(() => {
    const m = {};
    events.forEach((w) => { const k = dayKey(w.starts_at); m[k] = (m[k] || 0) + 1; });
    return m;
  }, [events]);
  const y = base.getFullYear(), mo = base.getMonth();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7; // lunes = 0
  const days = new Date(y, mo + 1, 0).getDate();
  const today = dayKey(new Date());
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const key = (dd) => `${y}-${String(mo + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;

  return (
    <section className="cal card" aria-label="Calendario de webinars">
      <div className="cal-h">
        <button className="cal-nav" aria-label="Mes anterior" onClick={() => setBase(new Date(y, mo - 1, 1))}><Icon name="arrowLeft" size={18} /></button>
        <b>{MONTHS[mo]} {y}</b>
        <button className="cal-nav" aria-label="Mes siguiente" onClick={() => setBase(new Date(y, mo + 1, 1))}><Icon name="chevron" size={18} /></button>
      </div>
      <div className="cal-g">
        {WD.map((d, i) => <span key={i} className="cal-wd">{d}</span>)}
        {cells.map((dd, i) => dd === null ? <span key={'e' + i} /> : (
          <button key={dd} className={'cal-d' + (byDay[key(dd)] ? ' has' : '') + (key(dd) === today ? ' today' : '') + (day === key(dd) ? ' sel' : '')}
            disabled={!byDay[key(dd)]} onClick={() => setDay(day === key(dd) ? null : key(dd))}
            aria-label={`${dd} de ${MONTHS[mo]}${byDay[key(dd)] ? `: ${byDay[key(dd)]} webinar` : ''}`}>
            {dd}
          </button>
        ))}
      </div>
      <p className="small muted cal-leg"><span className="cal-dot" /> Día con webinar · toca para ver</p>
    </section>
  );
}
