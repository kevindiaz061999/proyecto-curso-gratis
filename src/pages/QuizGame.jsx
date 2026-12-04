import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { careerOf } from '../lib/config.js';
import { shuffle } from '../lib/util.js';
import { toastXP, confetti, useStats } from '../lib/game.js';

const MODES = {
  relampago: {
    name: 'Reto Relámpago', icon: '⚡', n: 10, secs: 30,
    rules: ['10 preguntas tipo CACES', '30 segundos por pregunta', 'Más rápido = más puntos, y las rachas multiplican', 'Ves la respuesta correcta al instante']
  },
  supervivencia: {
    name: 'Muerte Súbita', icon: '💀', n: 60, secs: 40,
    rules: ['Una sola vida: el primer error termina el juego', '40 segundos por pregunta', 'Cada acierto suma y la dificultad no perdona', '¿Llegas a 15 como un verdadero Inmortal?']
  }
};

export default function QuizGame({ mode }) {
  const M = MODES[mode];
  const { profile } = useAuth();
  const c = careerOf(profile.carrera);
  const nav = useNavigate();
  const { stats } = useStats(true);
  const [comps, setComps] = useState([]);
  const [comp, setComp] = useState('');
  const [phase, setPhase] = useState('intro'); // intro | play | end
  const [qs, setQs] = useState([]);
  const [i, setI] = useState(0);
  const [order, setOrder] = useState([]);
  const [pick, setPick] = useState(null);
  const [left, setLeft] = useState(M.secs);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [log, setLog] = useState([]);
  const [gain, setGain] = useState(0);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const t0 = useRef(0);

  useEffect(() => {
    supabase.from('simulacros').select('component').eq('career', c.code).eq('kind', 'mini').eq('published', true)
      .then(({ data }) => setComps([...new Set((data || []).map((x) => x.component).filter(Boolean))]));
  }, [c.code]);

  async function start() {
    setErr('');
    const { data, error } = await supabase.rpc('random_questions', { p_career: c.code, p_n: M.n, p_component: comp || null });
    if (error || !data?.length) return setErr('No hay preguntas disponibles todavía para esta carrera o componente.');
    setQs(data); setI(0); setScore(0); setStreak(0); setLog([]); setResult(null);
    setPhase('play');
  }

  // Nueva pregunta
  useEffect(() => {
    if (phase !== 'play' || !qs[i]) return;
    const q = qs[i];
    const o = q.options.map((_, k) => k);
    setOrder(q.no_shuffle ? o : shuffle(o));
    setPick(null); setGain(0); setLeft(M.secs);
    t0.current = Date.now();
  }, [phase, i, qs, M.secs]);

  const answer = useCallback((opt) => {
    if (pick !== null || phase !== 'play') return;
    const q = qs[i];
    const ok = opt === q.answer;
    const frac = Math.max(0, 1 - (Date.now() - t0.current) / (M.secs * 1000));
    const pts = ok ? 100 + Math.round(100 * frac) + Math.min(streak, 5) * 20 : 0;
    setPick(opt);
    setGain(pts);
    setScore((s) => s + pts);
    setStreak((s) => (ok ? s + 1 : 0));
    setLog((l) => [...l, { q, opt, ok }]);
  }, [pick, phase, qs, i, M.secs, streak]);

  // Cronómetro
  useEffect(() => {
    if (phase !== 'play' || pick !== null) return;
    const id = setInterval(() => {
      const l = M.secs - (Date.now() - t0.current) / 1000;
      setLeft(l);
      if (l <= 0) { clearInterval(id); answer(-1); }
    }, 200);
    return () => clearInterval(id);
  }, [phase, pick, M.secs, answer, i]);

  const last = log[log.length - 1];
  const dead = mode === 'supervivencia' && last && !last.ok;
  const isEnd = dead || i >= qs.length - 1;

  async function next() {
    if (!isEnd) return setI(i + 1);
    setPhase('end');
    const correct = log.filter((x) => x.ok).length;
    const { data } = await supabase.rpc('record_game', { p_kind: mode, p_correct: correct, p_total: log.length, p_score: score, p_meta: { component: comp || null } });
    setResult({ correct, total: log.length, xp: data?.xp_gained || 0 });
    toastXP(data);
    if ((mode === 'relampago' && correct >= 8) || (mode === 'supervivencia' && correct >= 10)) confetti();
  }

  if (phase === 'intro') {
    const best = mode === 'relampago' ? stats?.best_relampago_score : stats?.best_survival;
    return (
      <div className={'game-screen intro ' + mode}>
        <Link className="g-close" to="/arena" aria-label="Volver">✕</Link>
        <div className="g-intro">
          <span className="g-big" aria-hidden="true">{M.icon}</span>
          <h1>{M.name}</h1>
          <p className="g-sub">{c.icon} {c.name}</p>
          <ul className="g-rules">{M.rules.map((r) => <li key={r}>{r}</li>)}</ul>
          {best != null && <p className="g-best">Tu récord: <b>{mode === 'relampago' ? `${best} pts` : `${best} aciertos`}</b></p>}
          {comps.length > 0 && (
            <label className="g-comp">Componente
              <select value={comp} onChange={(e) => setComp(e.target.value)}>
                <option value="">Todos los componentes</option>
                {comps.map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
          )}
          {err && <p className="err">{err}</p>}
          <button className="btn gold g-start" onClick={start}>¡Empezar!</button>
        </div>
      </div>
    );
  }

  if (phase === 'end') {
    const correct = log.filter((x) => x.ok).length;
    return (
      <div className={'game-screen ' + mode}>
        <div className="g-end">
          <span className="g-big" aria-hidden="true">{correct >= (mode === 'relampago' ? 8 : 10) ? '🏆' : correct >= 5 ? '💪' : '📚'}</span>
          <h1>{mode === 'relampago' ? `${score} puntos` : `${correct} aciertos`}</h1>
          <p className="g-sub">{correct} de {log.length} correctas{result ? ` · +${result.xp} XP` : ''}</p>
          <p>{endMessage(mode, correct)}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn gold" onClick={start}>Jugar otra vez</button>
            <button className="btn light" onClick={() => nav('/arena')}>Volver a la Arena</button>
          </div>
          <details className="g-review">
            <summary>Repasar las preguntas</summary>
            {log.map(({ q, opt, ok }, k) => (
              <div key={k} className={'rv ' + (ok ? 'ok' : 'bad')}>
                <div className="rv-h">{ok ? '✅' : '❌'} <small>{q.component}</small></div>
                <div dangerouslySetInnerHTML={{ __html: q.stem }} />
                {!ok && opt >= 0 && <p className="small">Tu respuesta: <span dangerouslySetInnerHTML={{ __html: q.options[opt] }} /></p>}
                <p className="small"><b>Correcta:</b> <span dangerouslySetInnerHTML={{ __html: q.options[q.answer] }} /></p>
                {q.feedback && <div className="fb" dangerouslySetInnerHTML={{ __html: q.feedback }} />}
              </div>
            ))}
          </details>
        </div>
      </div>
    );
  }

  const q = qs[i];
  if (!q) return null;
  const pct = Math.max(0, left / M.secs);
  return (
    <div className={'game-screen ' + mode}>
      <div className="g-bar">
        <Link className="g-x" to="/arena" aria-label="Salir">✕</Link>
        <span className="g-prog">{mode === 'relampago' ? `${i + 1}/${qs.length}` : `💀 ${log.filter((x) => x.ok).length}`}</span>
        {streak >= 2 && <span className="g-streak">🔥 x{streak}</span>}
        <span className="g-score">{score} pts</span>
      </div>
      <div className={'g-timer' + (pct < 0.3 ? ' hot' : '')}><i style={{ width: pct * 100 + '%' }} /></div>
      <div className="g-card">
        <span className="small g-compname">{q.component}</span>
        <div className="g-stem" dangerouslySetInnerHTML={{ __html: q.stem }} />
        <div className="g-opts">
          {order.map((oi, j) => {
            let cls = 'g-opt c' + j;
            if (pick !== null) cls += oi === q.answer ? ' right' : oi === pick ? ' wrong' : ' dim';
            return (
              <button key={oi} className={cls} disabled={pick !== null} onClick={() => answer(oi)}>
                <span className="l">{'ABCDE'[j]}</span><span dangerouslySetInnerHTML={{ __html: q.options[oi] }} />
              </button>
            );
          })}
        </div>
        {pick !== null && (
          <div className={'g-feedback ' + (last?.ok ? 'ok' : 'bad')}>
            <b>{last?.ok ? `¡Correcto! +${gain}` : pick === -1 ? '⏰ Se acabó el tiempo' : 'Incorrecto'}</b>
            {q.feedback && <details><summary>Ver justificación</summary><div className="fb" dangerouslySetInnerHTML={{ __html: q.feedback }} /></details>}
            <button className="btn gold" onClick={next} autoFocus>{isEnd ? 'Ver resultado' : 'Siguiente →'}</button>
          </div>
        )}
      </div>
    </div>
  );
}

function endMessage(mode, n) {
  if (mode === 'supervivencia') {
    if (n >= 15) return '¡Inmortal! Resistes como en una guardia de 24 horas.';
    if (n >= 8) return 'Muy buena resistencia. Unas preguntas más y entras al salón de la fama.';
    return 'La guardia fue dura. Repasa la justificación y vuelve a intentarlo.';
  }
  if (n >= 9) return '¡Reflejos de guardia! Así se responde en el CACES.';
  if (n >= 7) return 'Vas aprobando. Repasa las que fallaste y sube tu récord.';
  return 'Cada intento suma. Revisa las justificaciones y vuelve a jugar.';
}
