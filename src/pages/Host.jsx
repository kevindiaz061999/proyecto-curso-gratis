import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase.js';
import { careerOf } from '../lib/config.js';
import { useContest, useServerOffset, useCountdown, OPT_COLORS, OPT_SHAPES } from '../lib/contest.js';
import { confetti } from '../lib/game.js';

// Pantalla del proyector para las MEDUCATORS Ferias (solo docentes)
export default function Host() {
  const { id } = useParams();
  const { contest, setContest, qs, players, ans, err } = useContest(id, { answers: true });
  const off = useServerOffset();
  const left = useCountdown(contest, off);
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const autoRevealed = useRef(-1);
  const contestRef = useRef(null);
  contestRef.current = contest;

  const joinUrl = contest ? `${location.origin}/jugar?code=${contest.code}` : '';
  useEffect(() => { if (joinUrl) QRCode.toDataURL(joinUrl, { width: 480, margin: 1 }).then(setQr); }, [joinUrl]);

  const idx = contest?.current_index ?? -1;
  const total = contest?.question_ids.length || 0;
  const q = qs && contest ? qs[contest.question_ids[idx]] : null;
  const answered = useMemo(() => ans.filter((a) => a.q_index === idx), [ans, idx]);

  async function step(state, index) {
    setBusy(true); setMsg('');
    const { error } = await supabase.rpc('contest_step', { p_contest: id, p_state: state, p_index: index });
    setBusy(false);
    if (error) return setMsg(error.message);
    const { data } = await supabase.from('contests').select('*').eq('id', id).single();
    if (data) setContest(data);
  }
  async function finish() {
    setBusy(true);
    const { error } = await supabase.rpc('finish_contest', { p_contest: id });
    setBusy(false);
    if (error) return setMsg(error.message);
    const { data } = await supabase.from('contests').select('*').eq('id', id).single();
    if (data) setContest(data);
    confetti(200);
  }

  // Revela sola cuando se acaba el tiempo o todos respondieron
  useEffect(() => {
    if (!contest || contest.state !== 'question' || autoRevealed.current === idx) return;
    const all = players.length > 0 && answered.length >= players.length;
    if (left <= 0 && contest.question_started_at && Date.now() + off > new Date(contest.question_started_at).getTime() + 1000 || all) {
      autoRevealed.current = idx;
      const at = idx;
      setTimeout(() => { if (contestRef.current?.state === 'question' && contestRef.current?.current_index === at) step('reveal', at); }, all ? 600 : 1500);
    }
  }, [left, answered.length, players.length, contest?.state, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Atajo de teclado: espacio o flecha para avanzar
  const nextAction = !contest ? null
    : contest.state === 'lobby' ? () => step('question', 0)
    : contest.state === 'question' ? () => step('reveal', idx)
    : contest.state === 'reveal' ? (idx + 1 < total ? () => step('question', idx + 1) : finish)
    : null;
  useEffect(() => {
    const on = (e) => { if ((e.key === ' ' || e.key === 'ArrowRight') && nextAction && !busy) { e.preventDefault(); nextAction(); } };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  if (err) return <div className="wrap"><p className="err">{err}</p><Link to="/admin/ferias">← Volver</Link></div>;
  if (contest?.mode === 'libre') return <LibreBoard contest={contest} players={players} qr={qr} busy={busy} msg={msg} finish={finish} />;
  if (!contest || !qs) return <div className="host"><p className="loading"><span className="spinner" />Cargando concurso…</p></div>;
  const c = careerOf(contest.career);

  return (
    <div className="host">
      <header className="host-top">
        <img src="/logo.png" alt="MEDUCATORS" />
        <div><b>{contest.title}</b><span>MEDUCATORS Ferias · {c?.icon} {c?.name}</span></div>
        <span className="host-code">Código <b>{contest.code}</b></span>
        <Link className="host-exit" to="/admin/ferias" title="Salir">✕</Link>
      </header>

      {contest.state === 'lobby' && (
        <main className="host-lobby">
          <div className="hl-join">
            <p>Entra desde tu celular</p>
            {qr && <img className="qr" src={qr} alt={`Código QR para ${joinUrl}`} />}
            <p className="hl-url">{location.host}/jugar</p>
            <div className="hl-code">{contest.code}</div>
          </div>
          <div className="hl-players">
            <h2>{players.length} {players.length === 1 ? 'jugador' : 'jugadores'}</h2>
            <div className="chips-live">
              {players.map((p) => <span key={p.user_id} className="pchip">{p.display_name}<small>{shortUni(p.universidad)}</small></span>)}
              {!players.length && <p className="muted">Esperando jugadores…</p>}
            </div>
          </div>
        </main>
      )}

      {(contest.state === 'question' || contest.state === 'reveal') && q && (
        <main className="host-q">
          <div className="hq-meta">
            <span>Pregunta {idx + 1} / {total}</span>
            <span className="small">{q.component}</span>
            {contest.state === 'question'
              ? <span className={'hq-timer' + (left < 5 ? ' hot' : '')}>{Math.ceil(left)}</span>
              : <span className="hq-timer done">✓</span>}
            <span>{answered.length} / {players.length} respuestas</span>
          </div>
          <div className="hq-stem" dangerouslySetInnerHTML={{ __html: q.stem }} />
          <div className="hq-opts">
            {q.options.map((o, k) => {
              const n = answered.filter((a) => a.option === k).length;
              const reveal = contest.state === 'reveal';
              const cls = 'hq-opt' + (reveal ? (k === q.answer ? ' right' : ' dim') : '');
              return (
                <div key={k} className={cls} style={{ background: OPT_COLORS[k] }}>
                  <span className="sh">{OPT_SHAPES[k]}</span>
                  <span className="tx" dangerouslySetInnerHTML={{ __html: o }} />
                  {reveal && <span className="cnt">{n}</span>}
                </div>
              );
            })}
          </div>
          {contest.state === 'reveal' && (
            <div className="hq-reveal">
              {q.feedback && <div className="fb" dangerouslySetInnerHTML={{ __html: q.feedback }} />}
              <div className="hq-top">
                <h3>Top 5</h3>
                <ol>{players.slice(0, 5).map((p) => <li key={p.user_id}><b>{p.display_name}</b><small>{shortUni(p.universidad)}</small><span>{p.score}</span></li>)}</ol>
              </div>
            </div>
          )}
        </main>
      )}

      {contest.state === 'finished' && <Final players={players} total={total} />}

      <footer className="host-ctrl">
        {msg && <span className="err">{msg}</span>}
        {contest.state === 'lobby' && <button className="btn gold" disabled={busy || !players.length} onClick={nextAction}>▶ Empezar concurso</button>}
        {contest.state === 'question' && <button className="btn light" disabled={busy} onClick={nextAction}>Revelar respuesta</button>}
        {contest.state === 'reveal' && <button className="btn gold" disabled={busy} onClick={nextAction}>{idx + 1 < total ? 'Siguiente pregunta →' : '🏆 Ver podio'}</button>}
        {contest.state !== 'finished' && <span className="small">Espacio o → para avanzar</span>}
      </footer>
    </div>
  );
}

// Concurso LIBRE: tablero con el avance y el ranking en vivo; el docente lo cierra cuando quiera
function LibreBoard({ contest, players, qr, busy, msg, finish }) {
  const total = contest.question_ids.length;
  const c = careerOf(contest.career);
  const started = players.filter((p) => p.started_at).length;
  const finished = players.filter((p) => p.finished_at).length;
  const ranked = [...players].filter((p) => p.started_at).sort((a, b) => b.score - a.score || b.correct - a.correct);
  const closed = contest.state === 'finished';
  return (
    <div className="host">
      <header className="host-top">
        <img src="/logo.png" alt="MEDUCATORS" />
        <div><b>{contest.title}</b><span>Concurso libre · {c?.name} · {total} preguntas · {contest.seconds_per_q} s c/u</span></div>
        <span className="host-code">Código <b>{contest.code}</b></span>
        <Link className="host-exit" to="/admin/ferias" title="Salir">✕</Link>
      </header>
      {closed ? <Final players={players} total={total} /> : (
        <main className="host-lobby">
          <div className="hl-join">
            <p>Escanea y juega cuando quieras</p>
            {qr && <img className="qr" src={qr} alt="Código QR del concurso" />}
            <div className="hl-code">{contest.code}</div>
            <div className="libre-kpis">
              <div><b>{players.length}</b><span>inscritos</span></div>
              <div><b>{started}</b><span>jugando o jugaron</span></div>
              <div><b>{finished}</b><span>terminaron</span></div>
            </div>
          </div>
          <div className="hl-players">
            <h2>Ranking en vivo</h2>
            {!ranked.length ? <p className="muted">Aún nadie ha jugado.</p> : (
              <ol className="libre-rank">
                {ranked.slice(0, 12).map((p, i) => (
                  <li key={p.user_id}>
                    <span className="rk">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
                    <span className="who"><b>{p.display_name}</b><small>{shortUni(p.universidad)} · {p.finished_at ? `${p.correct}/${total} ✓` : `jugando (${p.current_q + 1}/${total})`}</small></span>
                    <span className="pts">{p.score}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </main>
      )}
      <footer className="host-ctrl">
        {msg && <span className="err">{msg}</span>}
        {!closed && <button className="btn gold" disabled={busy || !started} onClick={() => { if (confirm('¿Cerrar el concurso? Nadie más podrá jugar y se anunciarán los ganadores.')) finish(); }}>🏆 Cerrar concurso y ver ganadores</button>}
        {!closed && <span className="small">El ranking se actualiza solo. Quien esté jugando al cerrar se queda con lo que lleve.</span>}
      </footer>
    </div>
  );
}

function Final({ players, total }) {
  const ranked = [...players].sort((a, b) => (a.final_rank || 999) - (b.final_rank || 999));
  const top = ranked.slice(0, 3);
  return (
    <main className="host-final">
      <h1>🏆 ¡Felicidades a los ganadores!</h1>
      <div className="podium big">
        {[1, 0, 2].map((k) => !top[k] ? <div key={k} /> : (
          <div key={k} className={'pod p' + (k + 1)}>
            <span className="medal">{['🥇', '🥈', '🥉'][k]}</span>
            <b>{top[k].display_name}</b>
            <small>{top[k].universidad}</small>
            <div className="block"><span>{top[k].score} pts</span><small>{top[k].correct}/{total}</small></div>
          </div>
        ))}
      </div>
      {ranked.length > 3 && (
        <ol className="host-rest" start={4}>
          {ranked.slice(3, 15).map((p) => <li key={p.user_id}><b>{p.display_name}</b> <small>{shortUni(p.universidad)}</small> <span>{p.score}</span></li>)}
        </ol>
      )}
    </main>
  );
}

const shortUni = (u = '') => (u.match(/\(([^)]+)\)/)?.[1] || u).slice(0, 28);
