import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import ProfileFields, { EMPTY, validateProfile, cleanProfile } from '../components/ProfileFields.jsx';
import { Loading, Footer } from '../components/Layout.jsx';
import { careerOf } from '../lib/config.js';
import { fmtDateTime } from '../lib/util.js';
import { useStats, levelOf, LEVELS } from '../lib/game.js';
import { Badges } from './Arena.jsx';
import InstallApp from '../components/InstallApp.jsx';
import WhatsGroup from '../components/WhatsGroup.jsx';

export default function Profile() {
  const { user, profile, loading, reloadProfile, signOut } = useAuth();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState({});
  const [hist, setHist] = useState(null);
  const ready = profile?.nombres && profile?.whatsapp && profile?.carrera;
  const { stats } = useStats(Boolean(user && ready));

  useEffect(() => { if (profile) setV({ ...EMPTY, ...Object.fromEntries(Object.entries(profile).map(([k, x]) => [k, x ?? ''])) }); }, [profile]);
  useEffect(() => {
    if (!user) return;
    supabase.from('attempts').select('id,score,correct,total,finished_at,simulacros(name,career)').eq('user_id', user.id).not('finished_at', 'is', null).order('finished_at', { ascending: false }).limit(30)
      .then(({ data }) => setHist(data || []));
  }, [user]);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/entrar?next=/perfil" replace />;
  if (!v) return <Loading />;

  async function save(e) {
    e.preventDefault();
    const err = validateProfile(v);
    if (err) return setMsg({ err });
    const { error } = await supabase.from('profiles').update(cleanProfile(v)).eq('id', user.id);
    if (error) return setMsg({ err: 'No se pudo guardar: ' + error.message });
    await reloadProfile();
    if (sp.get('next')) return nav(sp.get('next'), { replace: true });
    setMsg({ ok: 'Datos guardados.' });
  }

  return (
    <div className="wrap stack">
      <div>
        <p className="eyebrow">Mi cuenta</p>
        <h1 className="title">{sp.get('completar') ? 'Completa tus datos para continuar' : 'Mis datos'}</h1>
        <p className="muted">{user.email}</p>
      </div>
      <form className="card stack" onSubmit={save} noValidate>
        <ProfileFields v={v} set={setV} />
        {msg.err && <p className="err" role="alert">{msg.err}</p>}
        {msg.ok && <p className="okmsg" role="status">{msg.ok}</p>}
        <button className="btn" style={{ justifySelf: 'start' }}>Guardar</button>
      </form>
      {stats && !sp.get('completar') && <LevelCard stats={stats} />}
      {stats && !sp.get('completar') && <section id="logros" className="card stack" style={{ gap: 12 }}><h2 className="h2">Logros</h2><Badges stats={stats} /></section>}
      <h2 className="h2">Mis resultados</h2>
      {!hist ? <p className="muted">Cargando…</p> : !hist.length ? <p className="muted">Aún no terminas ningún simulacro. <Link to="/simulacros">Empieza uno</Link>.</p> : (
        <div className="list">
          {hist.map((a) => (
            <Link key={a.id} className="item" to={`/resultado/${a.id}`}>
              <h3>{a.simulacros?.name} <span className="pill">{careerOf(a.simulacros?.career)?.name}</span></h3>
              <span className="meta">{fmtDateTime(a.finished_at)} · {a.correct}/{a.total} correctas</span>
              <span className="go">{(+a.score).toFixed(2)}/10</span>
            </Link>
          ))}
        </div>
      )}
      {profile?.carrera && <WhatsGroup career={profile.carrera} />}
      <InstallApp always />
      <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={async () => { await signOut(); nav('/'); }}>Cerrar sesión</button>
      <Footer />
    </div>
  );
}

function LevelCard({ stats }) {
  const lv = levelOf(stats.xp);
  return (
    <section className="card level-card">
      <div className="lc-top">
        <span className="lc-badge">{lv.n}</span>
        <div className="lc-name"><small>Nivel {lv.n}</small><b>{lv.name}</b></div>
        <div className="lc-xp"><b>{stats.xp}</b><small>XP</small></div>
      </div>
      <div className="xpbar"><i style={{ width: Math.round(lv.pct * 100) + '%' }} /></div>
      <div className="levels">
        {LEVELS.map((l, i) => <span key={l.name} className={i < lv.n ? 'ok' : ''} title={`${l.xp} XP`}><b>{i + 1}</b><small>{l.name}</small></span>)}
      </div>
      <p className="small muted">Ganas XP con cada simulacro (hasta 300), la pregunta del día (15), los juegos (hasta 200) y las Ferias (hasta 400 si quedas 1.º). Racha más larga: 🔥 {stats.best_streak} días.</p>
    </section>
  );
}
