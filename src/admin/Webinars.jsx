import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { CAREERS, careerOf } from '../lib/config.js';
import { download, toCSV, waNumber } from '../lib/util.js';
import { Modal } from '../components/Layout.jsx';
import { fmtDay, fmtHour, isUpcoming } from '../lib/webinars.js';

const EMPTY = { kind: 'webinar', title: '', description: '', speaker: '', career: '', day: '', time: '19:00', duration_min: 60, join_url: '', recording_url: '', published: true };

// Webinars gratuitos (calendario + avisos) y clases grabadas
export default function Webinars() {
  const [rows, setRows] = useState(null);
  const [counts, setCounts] = useState({});
  const [edit, setEdit] = useState(null);
  const [signups, setSignups] = useState(null);

  const load = () => {
    supabase.from('webinars').select('*').order('starts_at', { ascending: false, nullsFirst: true }).then(({ data }) => setRows(data || []));
    supabase.rpc('webinar_counts').then(({ data }) => setCounts(Object.fromEntries((data || []).map((x) => [x.webinar_id, x.n]))));
  };
  useEffect(load, []);

  async function remove(w) {
    if (!confirm(`¿Eliminar “${w.title}”?`)) return;
    await supabase.from('webinars').delete().eq('id', w.id);
    load();
  }

  return (
    <>
      <div className="row between">
        <p className="muted small" style={{ maxWidth: 640 }}>Programa <b>webinars gratuitos</b> con fecha y hora: aparecen en el calendario de la app y los estudiantes tocan “Avisarme”. Cuando termine, pega el enlace de la <b>grabación</b> (YouTube o Drive) y pasa a “Clases grabadas”. También puedes subir clases sueltas.</p>
        <div className="row">
          <button className="btn ghost sm" onClick={() => setEdit({ ...EMPTY, kind: 'clase' })}>+ Subir clase grabada</button>
          <button className="btn sm" onClick={() => setEdit({ ...EMPTY })}>+ Programar webinar</button>
        </div>
      </div>
      {!rows ? <p className="loading">Cargando…</p> : !rows.length ? <p className="muted">Aún no hay webinars ni clases.</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Título</th><th>Tipo</th><th>Carrera</th><th>Fecha</th><th className="num">Inscritos</th><th>Grabación</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {rows.map((w) => (
                <tr key={w.id}>
                  <td><b>{w.title}</b>{w.speaker && <><br /><span className="small muted">{w.speaker}</span></>}</td>
                  <td>{w.kind === 'clase' ? 'Clase' : 'Webinar'}</td>
                  <td>{w.career ? careerOf(w.career)?.name : 'Todas'}</td>
                  <td className="small">{w.starts_at ? <>{fmtDay(w.starts_at)}<br />{fmtHour(w.starts_at)}</> : '—'}</td>
                  <td className="num">{w.kind === 'webinar' ? counts[w.id] || 0 : '—'}</td>
                  <td>{w.recording_url ? <span className="pill ok">Subida</span> : w.kind === 'webinar' && !isUpcoming(w) ? <span className="pill gold">Falta subir</span> : '—'}</td>
                  <td>{w.published ? (w.kind === 'webinar' && isUpcoming(w) ? <span className="pill ok">Próximo</span> : <span className="pill">Publicado</span>) : <span className="pill gold">Oculto</span>}</td>
                  <td className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                    <button className="linkbtn" onClick={() => setEdit(toForm(w))}>Editar</button>
                    {w.kind === 'webinar' && <button className="linkbtn" onClick={() => setSignups(w)}>Inscritos</button>}
                    <button className="linkbtn" style={{ color: 'var(--bad)' }} onClick={() => remove(w)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <Editor v0={edit} onClose={() => { setEdit(null); load(); }} />}
      {signups && <Signups w={signups} onClose={() => setSignups(null)} />}
    </>
  );
}

function toForm(w) {
  const d = w.starts_at ? new Date(w.starts_at) : null;
  return {
    ...EMPTY, ...w, career: w.career || '', description: w.description || '', speaker: w.speaker || '', join_url: w.join_url || '', recording_url: w.recording_url || '',
    day: d ? d.toLocaleDateString('en-CA', { timeZone: 'America/Guayaquil' }) : '',
    time: d ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Guayaquil' }) : '19:00'
  };
}

function Editor({ v0, onClose }) {
  const [v, setV] = useState(v0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const isClase = v.kind === 'clase';

  async function save() {
    setErr('');
    if (!v.title.trim()) return setErr('Ponle un título.');
    if (!isClase && !v.day) return setErr('Elige la fecha del webinar.');
    if (isClase && !v.recording_url.trim()) return setErr('Pega el enlace de la grabación (YouTube o Drive).');
    const row = {
      kind: v.kind, title: v.title.trim(), description: v.description.trim() || null, speaker: v.speaker.trim() || null,
      career: v.career || null, duration_min: Math.min(480, Math.max(10, +v.duration_min || 60)),
      starts_at: v.day ? new Date(`${v.day}T${v.time || '19:00'}:00-05:00`).toISOString() : null,
      join_url: v.join_url.trim() || null, recording_url: v.recording_url.trim() || null, published: v.published
    };
    setBusy(true);
    const { error } = v.id ? await supabase.from('webinars').update(row).eq('id', v.id) : await supabase.from('webinars').insert(row);
    setBusy(false);
    if (error) return setErr(error.message);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <h3>{v.id ? 'Editar' : isClase ? 'Subir clase grabada' : 'Programar webinar gratuito'}</h3>
      <div className="seg full">
        <button type="button" className={!isClase ? 'on' : ''} onClick={() => setV({ ...v, kind: 'webinar' })}>Webinar en vivo</button>
        <button type="button" className={isClase ? 'on' : ''} onClick={() => setV({ ...v, kind: 'clase' })}>Clase grabada</button>
      </div>
      <label className="fld"><span>Título</span><input value={v.title} onChange={set('title')} placeholder="Repaso de Cardiología para el CACES" /></label>
      <label className="fld"><span>Ponente</span><input value={v.speaker} onChange={set('speaker')} placeholder="Dra. … · Médica internista" /></label>
      <label className="fld"><span>Descripción (opcional)</span><textarea rows={3} value={v.description} onChange={set('description')} placeholder="Qué temas verán y para quién es." /></label>
      <label className="fld"><span>Carrera</span><select value={v.career} onChange={set('career')}><option value="">Todas las carreras</option>{CAREERS.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
      <div className="grid2">
        <label className="fld"><span>{isClase ? 'Fecha de la clase (opcional)' : 'Fecha'}</span><input type="date" value={v.day} onChange={set('day')} /></label>
        <label className="fld"><span>Hora (Ecuador)</span><input type="time" value={v.time} onChange={set('time')} /></label>
      </div>
      {!isClase && <>
        <label className="fld"><span>Duración (minutos)</span><input type="number" min={10} max={480} value={v.duration_min} onChange={set('duration_min')} /></label>
        <label className="fld"><span>Enlace para unirse (Zoom, Meet, YouTube Live)</span><input value={v.join_url} onChange={set('join_url')} placeholder="https://zoom.us/j/…" /></label>
        <p className="small muted">El enlace se muestra 15 minutos antes de empezar. Puedes dejarlo vacío y agregarlo después.</p>
      </>}
      <label className="fld"><span>Enlace de la grabación {isClase ? '' : '(después del webinar)'}</span><input value={v.recording_url} onChange={set('recording_url')} placeholder="https://youtu.be/… o enlace de Google Drive" /></label>
      <label className="chk"><input type="checkbox" checked={v.published} onChange={set('published')} /> <span>Visible para los estudiantes</span></label>
      {err && <p className="err">{err}</p>}
      <div className="row"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar'}</button><button className="btn ghost" onClick={onClose}>Cancelar</button></div>
    </Modal>
  );
}

function Signups({ w, onClose }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    (async () => {
      const { data: s } = await supabase.from('webinar_signups').select('user_id,created_at').eq('webinar_id', w.id).order('created_at');
      const ids = (s || []).map((x) => x.user_id);
      const { data: p } = ids.length ? await supabase.from('profiles').select('id,nombres,apellidos,whatsapp,universidad,carrera,semestre').in('id', ids) : { data: [] };
      const m = Object.fromEntries((p || []).map((x) => [x.id, x]));
      setRows((s || []).map((x) => ({ ...x, ...m[x.user_id] })));
    })();
  }, [w.id]);

  const msg = (r) => `Hola ${(r.nombres || '').split(' ')[0]}, te recordamos el webinar gratuito de MEDUCATORS “${w.title}” ${w.starts_at ? `el ${fmtDay(w.starts_at)} a las ${fmtHour(w.starts_at)}` : ''}. ${w.join_url ? `Enlace: ${w.join_url}` : `Entra desde la app: ${location.origin}/webinars`}`;

  return (
    <Modal onClose={onClose}>
      <div className="row between"><h3>Inscritos · {w.title}</h3><button className="linkbtn" onClick={onClose}>Cerrar</button></div>
      {!rows ? <p className="loading">Cargando…</p> : !rows.length ? <p className="muted">Todavía nadie tocó “Avisarme”.</p> : <>
        <p className="small muted">Toca “Recordar” para enviar el aviso por WhatsApp con la fecha y el enlace.</p>
        <div className="tbl-wrap" style={{ maxHeight: '55vh' }}>
          <table className="tbl">
            <thead><tr><th>Estudiante</th><th>Carrera</th><th>Universidad</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user_id}>
                  <td>{r.nombres} {r.apellidos}</td>
                  <td>{careerOf(r.carrera)?.name}</td>
                  <td className="small">{r.universidad}</td>
                  <td>{r.whatsapp && <a href={`https://wa.me/${waNumber(r.whatsapp)}?text=${encodeURIComponent(msg(r))}`} target="_blank" rel="noopener">Recordar</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn sm" style={{ justifySelf: 'start' }} onClick={() => download(`webinar-inscritos.csv`, toCSV(rows, [
          { label: 'Nombres', key: 'nombres' }, { label: 'Apellidos', key: 'apellidos' }, { label: 'WhatsApp', key: 'whatsapp' },
          { label: 'Carrera', key: 'carrera' }, { label: 'Universidad', key: 'universidad' }, { label: 'Semestre', key: 'semestre' }
        ]))}>Descargar CSV</button>
      </>}
    </Modal>
  );
}
