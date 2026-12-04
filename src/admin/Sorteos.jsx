import { useEffect, useRef, useState } from 'react';
import { supabase, fetchAll } from '../lib/supabase.js';
import { CAREERS, SEMESTRES, careerOf } from '../lib/config.js';
import { fmtDateTime, waNumber } from '../lib/util.js';
import { confetti } from '../lib/game.js';

const randInt = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

export default function Sorteos() {
  const [v, setV] = useState({ title: 'Beca curso CACES Premium', source: 'inscritos', career: '', contest: '', uni: '', semestre: '' });
  const [contests, setContests] = useState([]);
  const [pool, setPool] = useState(null);
  const [spin, setSpin] = useState(null);
  const [winner, setWinner] = useState(null);
  const [hist, setHist] = useState(null);
  const [err, setErr] = useState('');
  const [spinning, setSpinning] = useState(false);
  const timer = useRef(null);
  const set = (k) => (e) => { setV({ ...v, [k]: e.target.value }); setPool(null); setWinner(null); };

  const loadHist = () => supabase.from('raffles').select('*').order('created_at', { ascending: false }).limit(50).then(({ data }) => setHist(data || []));
  useEffect(() => {
    loadHist();
    supabase.from('contests').select('id,title,career,created_at').order('created_at', { ascending: false }).limit(50).then(({ data }) => setContests(data || []));
    return () => clearInterval(timer.current);
  }, []);

  async function loadPool() {
    setErr(''); setWinner(null);
    let list = [];
    if (v.source === 'feria') {
      if (!v.contest) return setErr('Elige el concurso.');
      const { data: pl } = await supabase.from('contest_players').select('user_id').eq('contest_id', v.contest);
      const ids = (pl || []).map((p) => p.user_id);
      if (ids.length) {
        const { data } = await supabase.from('profiles').select('id,nombres,apellidos,universidad,whatsapp,carrera,semestre').in('id', ids);
        list = data || [];
      }
    } else {
      list = await fetchAll(() => {
        let q = supabase.from('profiles').select('id,nombres,apellidos,universidad,whatsapp,carrera,semestre').eq('role', 'student').neq('whatsapp', '');
        if (v.career) q = q.eq('carrera', v.career);
        if (v.semestre) q = q.eq('semestre', v.semestre);
        if (v.uni.trim()) q = q.ilike('universidad', `%${v.uni.trim()}%`);
        return q.order('created_at');
      });
    }
    setPool(list);
  }

  function draw() {
    if (!pool?.length) return;
    setWinner(null);
    setSpinning(true);
    const w = pool[randInt(pool.length)];
    let n = 0;
    const total = 32;
    const tick = () => {
      setSpin(pool[randInt(pool.length)]);
      n++;
      if (n < total) timer.current = setTimeout(tick, 50 + n * n * 0.4);
      else { setSpin(w); setSpinning(false); finish(w); }
    };
    tick();
  }

  async function finish(w) {
    const contest = contests.find((c) => c.id === v.contest);
    const { error } = await supabase.from('raffles').insert({
      title: v.title.trim() || 'Sorteo MEDUCATORS', career: v.career || contest?.career || null, pool_size: pool.length,
      winner_id: w.id, winner_name: `${w.nombres} ${w.apellidos}`, winner_universidad: w.universidad
    });
    if (error) setErr('El sorteo se hizo pero no se guardó: ' + error.message);
    setWinner(w);
    confetti(200);
    loadHist();
  }

  return (
    <div className="stack">
      <div className="cols">
        <section className="panel stack" style={{ gap: 12 }}>
          <h3>🎓 Nuevo sorteo de becas</h3>
          <label className="fld"><span>Premio</span><input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
          <div className="seg">
            <button className={v.source === 'inscritos' ? 'on' : ''} onClick={() => set('source')({ target: { value: 'inscritos' } })}>Inscritos en la app</button>
            <button className={v.source === 'feria' ? 'on' : ''} onClick={() => set('source')({ target: { value: 'feria' } })}>Participantes de una feria</button>
          </div>
          {v.source === 'feria' ? (
            <label className="fld"><span>Concurso</span><select value={v.contest} onChange={set('contest')}><option value="">Elige…</option>{contests.map((c) => <option key={c.id} value={c.id}>{c.title} · {careerOf(c.career)?.name}</option>)}</select></label>
          ) : (
            <>
              <div className="grid2">
                <label className="fld"><span>Carrera</span><select value={v.career} onChange={set('career')}><option value="">Todas</option>{CAREERS.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
                <label className="fld"><span>Semestre</span><select value={v.semestre} onChange={set('semestre')}><option value="">Todos</option>{SEMESTRES.map((s) => <option key={s}>{s}</option>)}</select></label>
              </div>
              <label className="fld"><span>Universidad contiene</span><input value={v.uni} onChange={set('uni')} placeholder="Ej.: Central, UCE, Cuenca…" /></label>
            </>
          )}
          <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={loadPool}>Cargar participantes</button>
          {pool && <p><b>{pool.length}</b> participantes en el sorteo.</p>}
          {err && <p className="err">{err}</p>}
        </section>

        <section className="panel raffle">
          <div className={'raffle-box' + (winner ? ' won' : '')}>
            {spin ? <><b>{spin.nombres} {spin.apellidos}</b><span>{spin.universidad}</span></> : <span className="muted">Carga los participantes y sortea</span>}
          </div>
          <button className="btn gold" disabled={!pool?.length || spinning} onClick={draw}>🎲 Sortear</button>
          {winner && (
            <div className="stack" style={{ gap: 8, textAlign: 'center' }}>
              <p>🎉 <b>Ganador/a:</b> {winner.nombres} {winner.apellidos} · {careerOf(winner.carrera)?.name} · {winner.semestre}</p>
              {winner.whatsapp && <a className="btn sm" target="_blank" rel="noopener" href={`https://wa.me/${waNumber(winner.whatsapp)}?text=${encodeURIComponent(`¡Hola ${winner.nombres.split(' ')[0]}! 🎉 Te saluda MEDUCATORS. Ganaste el sorteo: ${v.title}. Escríbenos para coordinar tu premio.`)}`}>Avisar por WhatsApp</a>}
            </div>
          )}
          <p className="small muted">El ganador se elige con azar criptográfico del navegador y queda registrado en el historial.</p>
        </section>
      </div>

      <h3>Historial</h3>
      {!hist ? <p className="loading">Cargando…</p> : !hist.length ? <p className="muted">Aún no hay sorteos.</p> : (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Fecha</th><th>Premio</th><th>Carrera</th><th className="num">Participantes</th><th>Ganador/a</th><th>Universidad</th></tr></thead>
            <tbody>{hist.map((r) => <tr key={r.id}><td>{fmtDateTime(r.created_at)}</td><td>{r.title}</td><td>{careerOf(r.career)?.name || 'Todas'}</td><td className="num">{r.pool_size}</td><td><b>{r.winner_name}</b></td><td className="small">{r.winner_universidad}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
