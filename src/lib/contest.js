import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { loadQuestions } from '../pages/Exam.jsx';

export const OPT_COLORS = ['#d64550', '#2f6fdb', '#d4941c', '#2e8b57', '#7c5cc4'];
export const OPT_SHAPES = ['▲', '◆', '●', '■', '★'];

// Diferencia entre el reloj del servidor y el del dispositivo
export function useServerOffset() {
  const [off, setOff] = useState(0);
  useEffect(() => {
    const t = Date.now();
    supabase.rpc('server_now').then(({ data }) => {
      if (data) setOff(new Date(data).getTime() - (t + Date.now()) / 2);
    });
  }, []);
  return off;
}

// Segundos que quedan de la pregunta actual
export function useCountdown(contest, off) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!contest || contest.state !== 'question' || !contest.question_started_at) { setLeft(0); return undefined; }
    const end = new Date(contest.question_started_at).getTime() + contest.seconds_per_q * 1000;
    const tick = () => setLeft(Math.max(0, (end - (Date.now() + off)) / 1000));
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [contest?.state, contest?.question_started_at, contest?.seconds_per_q, off]);
  return left;
}

// Concurso + preguntas + jugadores, en tiempo real
export function useContest(id, { answers = false } = {}) {
  const [contest, setContest] = useState(null);
  const [qs, setQs] = useState(null);
  const [players, setPlayers] = useState([]);
  const [ans, setAns] = useState([]);
  const [err, setErr] = useState('');
  const loadedIds = useRef('');

  useEffect(() => {
    if (!id) return undefined;
    let alive = true;
    const reloadPlayers = () => supabase.from('contest_players').select('*').eq('contest_id', id).order('score', { ascending: false }).order('joined_at')
      .then(({ data }) => alive && data && setPlayers(data));
    const reloadAnswers = () => answers && supabase.from('contest_answers').select('user_id,q_index,option,is_correct,points').eq('contest_id', id)
      .then(({ data }) => alive && data && setAns(data));

    (async () => {
      const { data, error } = await supabase.from('contests').select('*').eq('id', id).maybeSingle();
      if (!alive) return;
      if (error || !data) { setErr('Este concurso no existe.'); return; }
      setContest(data);
      reloadPlayers(); reloadAnswers();
    })();

    const ch = supabase.channel('contest-' + id + (answers ? '-host' : ''))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'contests', filter: `id=eq.${id}` }, (p) => setContest(p.new))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contest_players', filter: `contest_id=eq.${id}` }, () => reloadPlayers());
    if (answers) ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contest_answers', filter: `contest_id=eq.${id}` }, (p) => setAns((a) => [...a, p.new]));
    ch.subscribe();

    // Respaldo por si la conexión en tiempo real se cae en la feria
    const poll = setInterval(async () => {
      const { data } = await supabase.from('contests').select('*').eq('id', id).maybeSingle();
      if (alive && data) setContest((c) => (c && c.state === data.state && c.current_index === data.current_index ? c : data));
      reloadPlayers();
    }, 6000);

    return () => { alive = false; clearInterval(poll); supabase.removeChannel(ch); };
  }, [id, answers]);

  useEffect(() => {
    if (!contest) return;
    // En modo libre el celular del estudiante no descarga las respuestas
    if (contest.mode === 'libre' && !answers) { setQs({}); return; }
    const key = contest.question_ids.join(',');
    if (loadedIds.current === key) return;
    loadedIds.current = key;
    loadQuestions(contest.question_ids).then(setQs).catch(() => setErr('No se pudieron cargar las preguntas.'));
  }, [contest, answers]);

  return { contest, setContest, qs, players, ans, setAns, err };
}
