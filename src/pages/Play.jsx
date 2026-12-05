import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { useContest, useServerOffset, useCountdown, OPT_COLORS, OPT_SHAPES } from '../lib/contest.js';
import { confetti, statsChanged } from '../lib/game.js';
import PlayLibre from './PlayLibre.jsx';

export default function Play() {
  const { id } = useParams();
  return id ? <Live id={id} /> : <Join />;
}

function Join() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [code, setCode] = useState((sp.get('code') || '').toUpperCase());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const tried = useRef(false);

  async function join(c = code) {
    setBusy(true); setErr('');
    const { data, error } = await supabase.rpc('join_contest', { p_code: c });
    setBusy(false);
    if (error) return setErr(error.message.includes('Código') ? 'Código no válido o el concurso ya terminó.' : 'No pudimos unirte. Intenta de nuevo.');
    nav('/jugar/' + data, { replace: true });
  }
  useEffect(() => {
    if (sp.get('code') && !tried.current) { tried.current = true; join(sp.get('code')); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="wrap stack">
      <section className="band feria-band center">
        <h1>🎪 Entrar a la Feria</h1>
        <p>Escribe el código de 6 letras que ves en la pantalla.</p>
      </section>
      <form className="join big" onSubmit={(e) => { e.preventDefault(); join(); }}>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="CÓDIGO" aria-label="Código" autoFocus />
        <button className="btn gold" disabled={busy || code.length < 4}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
      {err && <p className="err center">{err}</p>}
      <Link className="back" to="/arena">← Volver a la Arena</Link>
    </div>
  );
}

function Live({ id }) {
  const { user } = useAuth();
  const { contest, qs, players, err } = useContest(id);
  const off = useServerOffset();
  const left = useCountdown(contest, off);
  const [mine, setMine] = useState({}); // q_index -> {option, is_correct, points}
  const [sent, setSent] = useState(null);
  const celebrated = useRef(false);

  const idx = contest?.current_index ?? -1;
  const me = players.find((p) => p.user_id === user.id);
  const pos = me ? players.indexOf(me) + 1 : null;

  // Mis respuestas (para la revelación)
  useEffect(() => {
    if (!contest || contest.state === 'question') return;
    supabase.from('contest_answers').select('q_index,option,is_correct,points').eq('contest_id', id).eq('user_id', user.id)
      .then(({ data }) => setMine(Object.fromEntries((data || []).map((a) => [a.q_index, a]))));
  }, [contest?.state, contest?.current_index, id, user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setSent(null); }, [idx]);

  useEffect(() => {
    if (contest?.state === 'finished' && !celebrated.current) {
      celebrated.current = true;
      statsChanged();
      if (me?.final_rank && me.final_rank <= 3) confetti(160);
    }
  }, [contest?.state, me?.final_rank]);

  async function answer(opt) {
    if (sent !== null) return;
    setSent(opt);
    const { data } = await supabase.rpc('answer_contest', { p_contest: id, p_index: idx, p_option: opt });
    if (!data?.ok && data?.reason !== 'ya respondiste') setSent({ late: data?.reason || 'error' });
  }

  if (err) return <div className="wrap stack"><p className="err">{err}</p><Link to="/arena">← Volver</Link></div>;
  if (!contest || !qs) return <div className="play-screen"><p className="loading"><span className="spinner" />Conectando…</p></div>;

  const q = qs[contest.question_ids[idx]];
  const head = (
    <div className="play-head">
      <Link to="/arena" className="g-x" aria-label="Salir">✕</Link>
      <span className="ph-title">{contest.title}</span>
      {me && <span className="ph-score">{me.score} pts</span>}
    </div>
  );

  if (!me) {
    return <div className="play-screen">{head}<div className="play-center"><p>No estás inscrito en este concurso.</p><Link className="btn gold" to="/jugar">Ingresar código</Link></div></div>;
  }
  if (contest.mode === 'libre') return <PlayLibre contest={contest} me={me} players={players} head={head} />;


  if (contest.state === 'lobby') {
    return (
      <div className="play-screen">{head}
        <div className="play-center">
          <span className="g-big pulse">🎪</span>
          <h1>¡Estás dentro, {me.display_name.split(' ')[0]}!</h1>
          <p>Mira la pantalla gigante. El concurso empieza en un momento.</p>
          <p className="pill gold">{players.length} {players.length === 1 ? 'jugador' : 'jugadores'} conectados</p>
        </div>
      </div>
    );
  }

  if (contest.state === 'finished') {
    const r = me.final_rank;
    return (
      <div className="play-screen">{head}
        <div className="play-center">
          <span className="g-big">{r && r <= 3 ? ['🥇', '🥈', '🥉'][r - 1] : '🎉'}</span>
          <h1>{r ? `Quedaste en el puesto ${r}` : '¡Concurso terminado!'}</h1>
          <p>{me.score} puntos · {me.correct} de {contest.question_ids.length} correctas</p>
          <p className="small">{r && r <= 3 ? '¡Al podio! Acércate al equipo MEDUCATORS para reclamar tu premio.' : 'Ganaste XP por participar. ¡En la próxima feria vas por el podio!'}</p>
          <Link className="btn gold" to="/arena">Volver a la Arena</Link>
        </div>
      </div>
    );
  }

  if (!q) return <div className="play-screen">{head}<p className="loading">Cargando pregunta…</p></div>;

  if (contest.state === 'question') {
    const done = sent !== null;
    return (
      <div className="play-screen">{head}
        <div className="play-q">
          <div className="row between small"><span>Pregunta {idx + 1} de {contest.question_ids.length}</span><span className={'pq-time' + (left < 5 ? ' hot' : '')}>⏱ {Math.ceil(left)}</span></div>
          <div className="pq-stem" dangerouslySetInnerHTML={{ __html: q.stem }} />
          {done ? (
            <div className="play-center">
              {sent?.late ? <><span className="g-big">⏰</span><h2>No alcanzó a registrarse</h2><p>{sent.late === 'tiempo' ? 'Se acabó el tiempo.' : 'La pregunta ya se cerró.'}</p></>
                : <><span className="g-big pulse">⏳</span><h2>¡Respuesta enviada!</h2><p>Espera a que se revele la correcta.</p></>}
            </div>
          ) : left <= 0 ? (
            <div className="play-center"><span className="g-big">⏰</span><h2>¡Tiempo!</h2></div>
          ) : (
            <div className="pq-opts">
              {q.options.map((o, k) => (
                <button key={k} className="pq-opt" style={{ background: OPT_COLORS[k] }} onClick={() => answer(k)}>
                  <span className="sh">{OPT_SHAPES[k]}</span><span dangerouslySetInnerHTML={{ __html: o }} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // reveal
  const a = mine[idx];
  return (
    <div className="play-screen">{head}
      <div className={'play-center reveal ' + (a?.is_correct ? 'ok' : 'bad')}>
        <span className="g-big">{a ? (a.is_correct ? '✅' : '❌') : '⏰'}</span>
        <h1>{a ? (a.is_correct ? `¡Correcto! +${a.points}` : 'Incorrecto') : 'Sin respuesta'}</h1>
        <p>Respuesta: <b dangerouslySetInnerHTML={{ __html: q.options[q.answer] }} /></p>
        <p className="pill gold">Vas en el puesto {pos} de {players.length} · {me.score} pts</p>
        {me.streak >= 2 && <p>🔥 Racha de {me.streak}: ¡bonus en la próxima!</p>}
      </div>
    </div>
  );
}
