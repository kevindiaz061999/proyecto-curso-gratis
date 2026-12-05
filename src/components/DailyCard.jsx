import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { toastXP, confetti } from '../lib/game.js';
import Icon from './Icon.jsx';

// Pregunta del día: la misma para toda la carrera, una sola oportunidad
export default function DailyCard({ full = false }) {
  const [d, setD] = useState(null);
  const [q, setQ] = useState(null);
  const [pick, setPick] = useState(null);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc('daily_question');
      if (error || !data) { setErr(error ? 'No se pudo cargar la pregunta del día.' : ''); return setD(false); }
      setD(data);
      const { data: row } = await supabase.from('questions').select('id,component,stem,options,answer,feedback').eq('id', data.id).maybeSingle();
      setQ(row);
      if (data.answered) { setPick(data.option); setRes({ correct: data.correct, answer: row?.answer }); }
    })();
  }, []);

  async function answer(i) {
    if (res || busy) return;
    setBusy(true); setPick(i);
    const { data, error } = await supabase.rpc('answer_daily', { p_option: i });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setRes(data);
    toastXP(data);
    if (data.correct) confetti(60);
  }

  if (d === false) return err ? <div className="daily"><p className="err">{err}</p></div> : null;
  if (!d || !q) return <div className="daily"><p className="loading"><span className="spinner" />Cargando la pregunta del día…</p></div>;

  return (
    <section className="daily">
      <div className="daily-head">
        <span className="daily-t"><Icon name="calendar" size={18} /> Pregunta del día</span>
        {!res && <span className="daily-xp">+15 XP</span>}
        <span className="daily-comp">{q.component}</span>
      </div>
      <div className={'stem' + (full ? '' : ' clamp')} dangerouslySetInnerHTML={{ __html: q.stem }} />
      <div className="opts">
        {q.options.map((o, i) => {
          let cls = 'opt';
          if (res) {
            if (i === res.answer) cls += ' right';
            else if (i === pick) cls += ' wrong';
            else cls += ' dim';
          } else if (pick === i) cls += ' sel';
          return (
            <button key={i} className={cls} disabled={!!res || busy} onClick={() => answer(i)}>
              <span className="l">{'abcde'[i]}</span><span dangerouslySetInnerHTML={{ __html: o }} />
            </button>
          );
        })}
      </div>
      {res && (
        <div className={'verdict-mini ' + (res.correct ? 'ok' : 'bad')}>
          <b>{res.correct ? '¡Correcto!' : 'Esta vez no'}</b>
          <span>{res.correct ? 'Sumaste 15 XP. Vuelve mañana para mantener tu racha.' : 'Sumaste 5 XP por intentarlo. Mañana hay otra.'}</span>
        </div>
      )}
      {res && q.feedback && (
        <details className="fbwrap" open={full}>
          <summary>Ver justificación y Tip MEDUCATORS</summary>
          <div className="fb" dangerouslySetInnerHTML={{ __html: q.feedback }} />
        </details>
      )}
    </section>
  );
}
