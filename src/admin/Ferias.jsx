import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { CAREERS, careerOf } from '../lib/config.js';
import { download, fmtDateTime, toCSV, waNumber } from '../lib/util.js';
import { Modal } from '../components/Layout.jsx';
import { Medal } from '../components/Icon.jsx';

const STATE = { lobby: ['Esperando', 'gold'], question: ['En juego', 'ok'], reveal: ['En juego', 'ok'], finished: ['Terminado', ''] };
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode() {
  const a = new Uint32Array(6);
  crypto.getRandomValues(a);
  return Array.from(a, (x) => ALPHA[x % ALPHA.length]).join('');
}

export default function Ferias() {
  const [rows, setRows] = useState(null);
  const [creating, setCreating] = useState(false);
  const [results, setResults] = useState(null);

  const load = () => supabase.from('contests').select('id,code,title,career,mode,state,current_index,question_ids,seconds_per_q,created_at,finished_at,contest_players(count)').order('created_at', { ascending: false }).limit(100)
    .then(({ data }) => setRows(data || []));
  useEffect(() => { load(); }, []);

  async function remove(c) {
    if (!confirm(`¿Eliminar el concurso “${c.title}” y sus resultados?`)) return;
    await supabase.from('contests').delete().eq('id', c.id);
    load();
  }

  return (
    <>
      <div className="row between">
        <p className="muted small" style={{ maxWidth: 640 }}>Programa tus concursos antes de la feria e <b>imprime su QR</b> para el stand: el estudiante escanea, crea su cuenta y queda inscrito. El día del evento ábrelo en el proyector. Al terminar, el podio recibe XP extra y puedes exportar los participantes.</p>
        <div className="row">
          <a className="btn ghost sm" href="/cartel/registro" target="_blank" rel="noopener">Cartel QR del stand (registro)</a>
          <button className="btn sm" onClick={() => setCreating(true)}>+ Crear concurso</button>
        </div>
      </div>
      {!rows ? <p className="loading">Cargando…</p> : !rows.length ? <p className="muted">Aún no hay concursos.</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Concurso</th><th>Carrera</th><th>Código</th><th className="num">Preg.</th><th className="num">Jugadores</th><th>Estado</th><th>Creado</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const [label, cls] = STATE[c.state];
                return (
                  <tr key={c.id}>
                    <td><b>{c.title}</b><br /><span className="small muted">{c.mode === 'libre' ? 'Libre (asincrónico)' : 'En vivo'}</span></td>
                    <td>{careerOf(c.career)?.name}</td>
                    <td><code>{c.code}</code></td>
                    <td className="num">{c.question_ids.length}</td>
                    <td className="num">{c.contest_players?.[0]?.count ?? 0}</td>
                    <td><span className={'pill ' + cls}>{label}</span></td>
                    <td>{fmtDateTime(c.created_at)}</td>
                    <td className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
                      {c.state !== 'finished' && <a className="btn sm gold" href={`/feria/${c.id}`} target="_blank" rel="noopener">{c.mode === 'libre' ? 'Ranking / cerrar' : 'Proyectar'}</a>}
                      {c.state !== 'finished' && <a className="linkbtn" href={`/cartel/${c.id}`} target="_blank" rel="noopener">Imprimir QR</a>}
                      <button className="linkbtn" onClick={() => setResults(c)}>Resultados</button>
                      <button className="linkbtn" style={{ color: 'var(--bad)' }} onClick={() => remove(c)}>Eliminar</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {creating && <Creator onClose={() => { setCreating(false); load(); }} />}
      {results && <Results contest={results} onClose={() => setResults(null)} />}
    </>
  );
}

function Creator({ onClose }) {
  const [v, setV] = useState({ title: '', career: 'med', n: 10, secs: 30, component: '', mode: 'libre' });
  const [comps, setComps] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  useEffect(() => {
    supabase.from('simulacros').select('component').eq('career', v.career).eq('kind', 'mini')
      .then(({ data }) => setComps([...new Set((data || []).map((x) => x.component).filter(Boolean))].sort()));
  }, [v.career]);

  async function create() {
    setErr('');
    if (!v.title.trim()) return setErr('Ponle un nombre, por ejemplo: “Feria UCE · Ronda 1”.');
    const n = Math.min(40, Math.max(3, +v.n || 10));
    setBusy(true);
    const { data: qs, error } = await supabase.rpc('random_questions', { p_career: v.career, p_n: n, p_component: v.component || null });
    if (error || !qs?.length) { setBusy(false); return setErr('No hay preguntas publicadas para esa carrera o componente.'); }
    let tries = 0, res;
    do {
      res = await supabase.from('contests').insert({ mode: v.mode, title: v.title.trim(), career: v.career, code: newCode(), question_ids: qs.map((q) => q.id), seconds_per_q: Math.min(180, Math.max(10, +v.secs || 30)) });
    } while (res.error?.code === '23505' && ++tries < 5);
    setBusy(false);
    if (res.error) return setErr(res.error.message);
    onClose();
  }

  return (
    <Modal onClose={onClose}>
      <h3>Nuevo concurso · MEDUCATORS Feria</h3>
      <div className="seg full">
        <button type="button" className={v.mode === 'libre' ? 'on' : ''} onClick={() => setV({ ...v, mode: 'libre' })}>Libre · cada uno a su hora</button>
        <button type="button" className={v.mode === 'vivo' ? 'on' : ''} onClick={() => setV({ ...v, mode: 'vivo' })}>En vivo · con proyector</button>
      </div>
      <p className="small muted">{v.mode === 'libre'
        ? 'Los estudiantes escanean el QR y juegan cuando quieran, a cualquier hora. Tú cierras el concurso al final y salen los ganadores.'
        : 'Todos responden al mismo tiempo mientras tú pasas las preguntas en el proyector.'}</p>
      <label className="fld"><span>Nombre</span><input value={v.title} onChange={set('title')} placeholder="Feria UCE · Ronda 1" /></label>
      <label className="fld"><span>Carrera</span><select value={v.career} onChange={(e) => setV({ ...v, career: e.target.value, component: '' })}>{CAREERS.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
      <label className="fld"><span>Componente (mini simulacro de concurso)</span><select value={v.component} onChange={set('component')}><option value="">Todos los componentes</option>{comps.map((c) => <option key={c}>{c}</option>)}</select></label>
      <div className="grid2">
        <label className="fld"><span>Preguntas (3–40)</span><input type="number" min={3} max={40} value={v.n} onChange={set('n')} /></label>
        <label className="fld"><span>Segundos por pregunta</span><input type="number" min={10} max={180} value={v.secs} onChange={set('secs')} /></label>
      </div>
      <p className="small muted">Las preguntas se eligen al azar entre las publicadas. Puntaje: 500 por acierto + hasta 500 por rapidez + bonus por racha.</p>
      {err && <p className="err">{err}</p>}
      <div className="row"><button className="btn" disabled={busy} onClick={create}>{busy ? 'Creando…' : 'Crear'}</button><button className="btn ghost" onClick={onClose}>Cancelar</button></div>
    </Modal>
  );
}

function Results({ contest, onClose }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    (async () => {
      const { data: pl } = await supabase.from('contest_players').select('*').eq('contest_id', contest.id).order('score', { ascending: false });
      const ids = (pl || []).map((p) => p.user_id);
      const { data: prof } = ids.length ? await supabase.from('profiles').select('id,nombres,apellidos,whatsapp,semestre,carrera').in('id', ids) : { data: [] };
      const m = Object.fromEntries((prof || []).map((p) => [p.id, p]));
      setRows((pl || []).map((p, i) => ({ ...p, rank: p.final_rank || i + 1, ...m[p.user_id] })));
    })();
  }, [contest.id]);

  function csv() {
    download(`feria-${contest.code}.csv`, toCSV(rows, [
      { label: 'Puesto', key: 'rank' }, { label: 'Nombres', key: 'nombres' }, { label: 'Apellidos', key: 'apellidos' },
      { label: 'WhatsApp', key: 'whatsapp' }, { label: 'Universidad', key: 'universidad' }, { label: 'Semestre', key: 'semestre' },
      { label: 'Puntos', key: 'score' }, { label: 'Correctas', key: 'correct' }
    ]));
  }

  return (
    <Modal onClose={onClose}>
      <div className="row between"><h3>{contest.title}</h3><button className="linkbtn" onClick={onClose}>Cerrar</button></div>
      {!rows ? <p className="loading">Cargando…</p> : !rows.length ? <p className="muted">Nadie se unió a este concurso.</p> : <>
        <div className="tbl-wrap" style={{ maxHeight: '55vh' }}>
          <table className="tbl">
            <thead><tr><th>#</th><th>Estudiante</th><th>Universidad</th><th className="num">Pts</th><th className="num">Correctas</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user_id}>
                  <td>{r.rank <= 3 ? <Medal n={r.rank} size={24} /> : r.rank}</td>
                  <td>{r.nombres} {r.apellidos}</td>
                  <td className="small">{r.universidad}</td>
                  <td className="num">{r.score}</td>
                  <td className="num">{r.correct}/{contest.question_ids.length}</td>
                  <td>{r.whatsapp && <a href={`https://wa.me/${waNumber(r.whatsapp)}`} target="_blank" rel="noopener">WhatsApp</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button className="btn sm" style={{ justifySelf: 'start' }} onClick={csv}>Descargar CSV</button>
      </>}
    </Modal>
  );
}
