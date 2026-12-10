import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { careerOf, waLink } from '../lib/config.js';
import { useStats, BADGES } from '../lib/game.js';
import { fmtDate } from '../lib/util.js';
import Icon from '../components/Icon.jsx';
import WebinarReminder from '../components/WebinarReminder.jsx';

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
    <div className="wrap stack-lg">
      <header className="phead">
        <p className="eyebrow">{c.name}</p>
        <h1>Ferias y webinars</h1>
        <p className="muted">Juega, compite con tu universidad, aprende en webinars gratuitos y gana premios y becas. Cada juego suma XP.</p>
      </header>

      <form className="join" onSubmit={(e) => { e.preventDefault(); if (code.trim()) nav('/jugar?code=' + code.trim().toUpperCase()); }}>
        <div className="join-h">
          <span className="tile"><Icon name="qr" /></span>
          <div><b>¿Estás en una Feria?</b><span className="small muted">Escribe el código que aparece en la pantalla.</span></div>
        </div>
        <div className="join-in">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="CÓDIGO" aria-label="Código del concurso" inputMode="text" autoCapitalize="characters" />
          <button className="btn gold" disabled={code.length < 4}>Entrar</button>
        </div>
      </form>
      <WebinarReminder />
      <Link to="/webinars" className="wpromo">
        <span className="tile"><Icon name="calendar" /></span>
        <span className="wp-t"><b>Webinars gratuitos</b><span className="small muted">Calendario de clases en vivo, avisos y clases grabadas.</span></span>
        <Icon name="chevron" size={18} />
      </Link>
      {live && <Link className="notice live" to={`/jugar/${live.contests.id}`}><span className="dot" /><span><b>Tienes un concurso en curso:</b> {live.contests.title}. Toca para volver.</span><Icon name="chevron" size={16} /></Link>}

      <h2 className="h2">Juegos</h2>
      <div className="games">
        {[
          ['/arena/diaria', 'calendar', 'Pregunta del día', 'La misma para toda tu carrera. Una oportunidad.', stats?.played_today ? 'Hoy ya jugaste' : '+15 XP', '#F58220'],
          ['/arena/relampago', 'zap', 'Reto Relámpago', '10 preguntas contra reloj. Velocidad y rachas.', stats?.best_relampago_score ? `Récord ${stats.best_relampago_score} pts` : 'Hasta 200 XP', '#1A8FD1'],
          ['/arena/supervivencia', 'heart', 'Muerte Súbita', 'Una sola vida. ¿Cuántas seguidas aguantas?', stats?.best_survival ? `Récord ${stats.best_survival} seguidas` : 'Hasta 200 XP', '#BA1A1A'],
          ['/ranking', 'trophy', 'Ranking y Copa', `Top de ${c.name} y Copa de Universidades.`, stats?.rank_week ? `Vas #${stats.rank_week} esta semana` : 'Juega y entra', '#003D8F']
        ].map(([to, ic, t, d, tag, col]) => (
          <Link key={to} to={to} className="game" style={{ '--gc': col }}>
            <span className="tile"><Icon name={ic} /></span>
            <b>{t}</b>
            <span className="small muted">{d}</span>
            <span className="gtag">{tag}</span>
          </Link>
        ))}
      </div>

      <h2 className="h2">En las Ferias presenciales</h2>
      <div className="rowlist">
        {[
          ['trophy', 'Concursos en vivo', 'Trivias tipo CACES en pantalla gigante. Respondes desde tu celular y los 3 primeros suben al podio.'],
          ['timer', 'Mini simulacros de concurso', 'Rondas cortas por componente contra reloj, con ranking en tiempo real.'],
          ['ticket', 'Sorteo de becas', 'Becas para el curso CACES Premium entre todos los participantes de la feria.'],
          ['gift', 'Premios y merch', 'Ropa y accesorios de la Tienda MEDUCATORS para los ganadores.']
        ].map(([ic, t, d]) => <div key={t}><span className="tile sm"><Icon name={ic} size={20} /></span><span><b>{t}</b><small>{d}</small></span></div>)}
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

      <Link to="/perfil#logros" className="promo-mini">
        <span className="ic"><Icon name="award" size={22} /></span>
        <span><b>Mis logros</b><small>{stats ? BADGES.filter((b) => b.ok(stats)).length : 0} de {BADGES.length} desbloqueados</small></span>
        <Icon name="chevron" size={18} />
      </Link>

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
