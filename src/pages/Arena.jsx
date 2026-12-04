import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { careerOf, waLink } from '../lib/config.js';
import { useStats, BADGES } from '../lib/game.js';
import { fmtDate } from '../lib/util.js';

export default function Arena() {
  const { user, profile } = useAuth();
  const c = careerOf(profile.carrera);
  const { stats } = useStats(true);
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [mine, setMine] = useState(null);

  useEffect(() => {
    supabase.from('contest_players').select('final_rank,score,correct,contests(id,title,finished_at,state,question_ids)').eq('user_id', user.id).order('joined_at', { ascending: false }).limit(10)
      .then(({ data }) => setMine(data || []));
  }, [user.id]);

  const live = mine?.find((m) => m.contests && m.contests.state !== 'finished');

  return (
    <div className="wrap stack">
      <section className="band feria-band">
        <p className="eyebrow">{c.icon} {c.name}</p>
        <h1>MEDUCATORS Ferias</h1>
        <p>Juega, compite con tu universidad y gana premios y becas. Cada juego te da XP para subir de nivel.</p>
      </section>

      <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.trim()) nav('/jugar?code=' + code.trim().toUpperCase()); }}>
        <div>
          <b>🎪 ¿Estás en una Feria?</b>
          <span className="small">Escribe el código que aparece en la pantalla gigante.</span>
        </div>
        <div className="join-in">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="CÓDIGO" aria-label="Código del concurso" inputMode="text" autoCapitalize="characters" />
          <button className="btn gold" disabled={code.length < 4}>Entrar</button>
        </div>
      </form>
      {live && <Link className="hint" to={`/jugar/${live.contests.id}`}>🔴 <span><b>Tienes un concurso en curso:</b> {live.contests.title}. Toca para volver.</span></Link>}

      <h2 className="h2">Juegos</h2>
      <div className="games">
        <Link to="/arena/diaria" className="game daily-g">
          <span className="gi">📅</span>
          <b>Pregunta del día</b>
          <span>La misma para toda tu carrera. Una oportunidad.</span>
          <span className="gtag">{stats?.played_today ? '✓ Hoy ya jugaste' : '+15 XP'}</span>
        </Link>
        <Link to="/arena/relampago" className="game flash-g">
          <span className="gi">⚡</span>
          <b>Reto Relámpago</b>
          <span>10 preguntas contra reloj. Velocidad y rachas.</span>
          <span className="gtag">{stats?.best_relampago_score ? `Récord ${stats.best_relampago_score} pts` : 'Hasta 200 XP'}</span>
        </Link>
        <Link to="/arena/supervivencia" className="game surv-g">
          <span className="gi">💀</span>
          <b>Muerte Súbita</b>
          <span>Una sola vida. ¿Cuántas seguidas aguantas?</span>
          <span className="gtag">{stats?.best_survival ? `Récord ${stats.best_survival} seguidas` : 'Hasta 200 XP'}</span>
        </Link>
        <Link to="/ranking" className="game rank-g">
          <span className="gi">🏆</span>
          <b>Ranking y Copa</b>
          <span>Top de {c.name} y la Copa de Universidades.</span>
          <span className="gtag">{stats?.rank_week ? `Vas #${stats.rank_week} esta semana` : 'Juega y entra'}</span>
        </Link>
      </div>

      <h2 className="h2">En las Ferias presenciales</h2>
      <div className="feria-grid">
        {[
          ['🏆', 'Concursos en vivo', 'Trivias tipo CACES en pantalla gigante. Respondes desde tu celular y los 3 primeros suben al podio.'],
          ['⏱️', 'Mini simulacros de concurso', 'Rondas cortas por componente contra reloj, con ranking en tiempo real.'],
          ['🎓', 'Sorteo de becas', 'Becas para el curso CACES Premium entre todos los participantes de la feria.'],
          ['🎁', 'Premios y merch', 'Ropa y accesorios de la Tienda MEDUCATORS para los ganadores.']
        ].map(([ic, t, d]) => <div className="feria" key={t}><span className="ic" aria-hidden="true">{ic}</span><h3>{t}</h3><p className="muted small">{d}</p></div>)}
      </div>

      {mine?.length > 0 && <>
        <h2 className="h2">Mis concursos</h2>
        <div className="list">
          {mine.filter((m) => m.contests).map((m) => (
            <Link key={m.contests.id} className="item" to={`/jugar/${m.contests.id}`}>
              <h3>{m.final_rank && m.final_rank <= 3 ? ['🥇', '🥈', '🥉'][m.final_rank - 1] + ' ' : ''}{m.contests.title}</h3>
              <span className="meta">{m.contests.state === 'finished' ? fmtDate(m.contests.finished_at) : 'En curso'} · {m.correct}/{m.contests.question_ids.length} correctas · {m.score} pts</span>
              <span className="go">{m.final_rank ? `Puesto ${m.final_rank}` : 'Ver'}</span>
            </Link>
          ))}
        </div>
      </>}

      <section className="card stack" style={{ gap: 12 }}>
        <h2 className="h2">Logros</h2>
        <Badges stats={stats} />
      </section>

      <div className="share stack" style={{ gap: 8 }}>
        <b>¿Quieres una MEDUCATORS Feria en tu universidad?</b>
        <span>La organizamos con tu curso o asociación de estudiantes de {c.name}: concursos, premios y sorteo de becas.</span>
        <a className="btn gold" style={{ justifySelf: 'start' }} target="_blank" rel="noopener" href={waLink(`Hola MEDUCATORS 👋 Soy ${profile.nombres} de ${profile.universidad} (${c.name}) y quiero una MEDUCATORS Feria en mi universidad.`)}>Pedir una feria por WhatsApp</a>
      </div>
    </div>
  );
}

export function Badges({ stats }) {
  return (
    <div className="badges">
      {BADGES.map((b) => {
        const ok = stats && b.ok(stats);
        return (
          <div key={b.id} className={'badge' + (ok ? ' ok' : '')}>
            <span aria-hidden="true">{b.icon}</span>
            <b>{b.name}</b>
            <small>{b.desc}</small>
          </div>
        );
      })}
    </div>
  );
}
