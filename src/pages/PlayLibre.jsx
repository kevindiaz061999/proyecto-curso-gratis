import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useServerOffset, OPT_COLORS, OPT_SHAPES } from '../lib/contest.js';
import { confetti, statsChanged } from '../lib/game.js';

// Concurso LIBRE: cada estudiante lo juega cuando quiere; los ganadores salen cuando el docente lo cierra
export default function PlayLibre({ contest, me, players, head }) {
  const off = useServerOffset();
  const [qs, setQs] = useState(null);
  const [cur, setCur] = useState(null);   // { index, pos, started_at, total }
  const [left, setLeft] = useState(0);
  const [res, setRes] = useState(null);   // resultado de la pregunta actual
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ended, setEnded] = useState(false);
  const celebrated = useRef(false);
  const total = contest.question_ids.length;
  const closed = contest.state === 'finished';
  const done = Boolean(me.finished_at) || ended;

  // Sin la respuesta correcta: se revela al cierre
  useEffect(() => {
    supabase.from('questions').select('id,component,stem,options').in('id', contest.question_ids)
      .then(({ data }) => setQs(Object.fromEntries((data || []).map((q) => [q.id, q]))));
  }, [contest.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function next() {
    setBusy(true); setErr(''); setRes(null);
    const { data, error } = await supabase.rpc('libre_next', { p_contest: contest.id });
    setBusy(false);
    if (error) return setErr('No se pudo continuar. Revisa tu conexión e intenta de nuevo.');
    if (data.index < 0) setEnded(true);
    setCur(data.index >= 0 ? data : null);
  }

  // Si ya había empezado y recarga la página, retoma donde iba
  useEffect(() => { if (me.started_at && !done && !closed && !cur) next(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Cronómetro por jugador
  useEffect(() => {
    if (!cur || res) return undefined;
    const end = new Date(cur.started_at).getTime() + contest.seconds_per_q * 1000;
    const tick = () => setLeft(Math.max(0, (end - (Date.now() + off)) / 1000));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [cur, res, off, contest.seconds_per_q]);

  useEffect(() => {
    if (cur && !res && left <= 0 && Date.now() + off > new Date(cur.started_at).getTime() + 1000) setRes({ timeout: true });
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  async function answer(opt) {
    if (res || busy) return;
    setBusy(true);
    const { data } = await supabase.rpc('answer_contest', { p_contest: contest.id, p_index: cur.index, p_option: opt });
    setBusy(false);
    setRes(data?.ok ? { correct: data.correct, points: data.points, opt } : { timeout: true });
  }

  useEffect(() => {
    if (closed && !celebrated.current) {
      celebrated.current = true;
      statsChanged();
      if (me.final_rank && me.final_rank <= 3) confetti(160);
    }
  }, [closed, me.final_rank]);

  const ranked = [...players].sort((a, b) => b.score - a.score || b.correct - a.correct);
  const pos = ranked.findIndex((p) => p.user_id === me.user_id) + 1;

  // Concurso cerrado: resultados finales
  if (closed) {
    const r = me.final_rank;
    return (
      <div className="play-screen">{head}
        <div className="play-center">
          <span className="g-big">{r && r <= 3 ? ['🥇', '🥈', '🥉'][r - 1] : '🏁'}</span>
          <h1>{me.started_at ? (r ? `Quedaste en el puesto ${r} de ${players.length}` : 'Concurso cerrado') : 'Este concurso ya cerró'}</h1>
          {me.started_at && <p>{me.score} puntos · {me.correct} de {total} correctas</p>}
          <p className="small">{r && r <= 3 ? '¡Estás en el podio! El equipo MEDUCATORS te contactará por WhatsApp para entregarte tu premio.' : 'Gracias por participar. ¡En la próxima vas por el podio!'}</p>
          <Link className="btn gold" to="/arena">Volver</Link>
        </div>
      </div>
    );
  }

  // Ya terminó, espera el cierre
  if (done) {
    return (
      <div className="play-screen">{head}
        <div className="play-center">
          <span className="g-big">✅</span>
          <h1>¡Terminaste!</h1>
          <p><b>{me.score} puntos</b> · {me.correct} de {total} correctas</p>
          <p className="pill">Por ahora vas en el puesto {pos} de {players.length}</p>
          <p className="small">El concurso sigue abierto para otros participantes. Los ganadores se anuncian cuando MEDUCATORS lo cierre; si quedas en el podio te avisamos por WhatsApp.</p>
          <Link className="btn light" to="/arena">Volver a la app</Link>
        </div>
      </div>
    );
  }

  // Antes de empezar
  if (!cur) {
    return (
      <div className="play-screen">{head}
        <div className="play-center">
          <span className="g-big">🏆</span>
          <h1>{contest.title}</h1>
          <ul className="g-rules">
            <li><b>{total} preguntas</b> tipo CACES, {contest.seconds_per_q} segundos cada una</li>
            <li>Una sola oportunidad: no puedes repetir ni volver atrás</li>
            <li>Acertar rápido da más puntos, y las rachas suman bonus</li>
            <li>Los ganadores se anuncian cuando cierre el concurso</li>
          </ul>
          {err && <p className="err">{err}</p>}
          <button className="btn gold g-start" disabled={busy || !qs} onClick={next}>{busy ? 'Un momento…' : 'Empezar ahora'}</button>
          <p className="small">{players.length} {players.length === 1 ? 'participante inscrito' : 'participantes inscritos'}</p>
        </div>
      </div>
    );
  }

  const q = qs?.[contest.question_ids[cur.index]];
  if (!q) return <div className="play-screen">{head}<p className="loading">Cargando pregunta…</p></div>;
  return (
    <div className="play-screen">{head}
      <div className="play-q">
        <div className="row between small"><span>Pregunta {cur.pos + 1} de {total}</span>{!res && <span className={'pq-time' + (left < 5 ? ' hot' : '')}>⏱ {Math.ceil(left)}</span>}</div>
        <div className="pq-stem" dangerouslySetInnerHTML={{ __html: q.stem }} />
        {res ? (
          <div className="play-center libre-res">
            <span className="g-big">{res.timeout ? '⏰' : res.correct ? '✅' : '❌'}</span>
            <h2>{res.timeout ? 'Se acabó el tiempo' : res.correct ? `¡Correcto! +${res.points}` : 'Incorrecto'}</h2>
            <p className="small">Llevas {me.score} puntos</p>
            <button className="btn gold" disabled={busy} onClick={next} autoFocus>{cur.pos + 1 >= total ? 'Ver mi resultado' : 'Siguiente pregunta →'}</button>
          </div>
        ) : (
          <div className="pq-opts list1">
            {q.options.map((o, k) => (
              <button key={k} className="pq-opt" style={{ background: OPT_COLORS[k] }} disabled={busy} onClick={() => answer(k)}>
                <span className="sh">{OPT_SHAPES[k]}</span><span dangerouslySetInnerHTML={{ __html: o }} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
