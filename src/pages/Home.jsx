import { Link } from 'react-router-dom';
import { CAREERS, CACES_MES, careerOf, shareLink } from '../lib/config.js';
import { useAuth, profileComplete } from '../lib/auth.jsx';
import { useStats, levelOf, BADGES } from '../lib/game.js';
import { monthsUntil } from '../lib/util.js';
import { Footer, Promo, Proof, Loading } from '../components/Layout.jsx';
import DailyCard from '../components/DailyCard.jsx';

export default function Home() {
  const { user, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (user && profileComplete(profile)) return <Dashboard />;
  return <Landing />;
}

function Landing() {
  const { user } = useAuth();
  return (
    <div className="wrap stack">
      <section className="hero-home">
        <div className="logo-card"><img src="/logo.png" alt="MEDUCATORS · Educación en salud del futuro" /></div>
        <h1>MEDUCATORS, <span>la academia del futuro</span></h1>
        <p>Simulacros gratuitos CACES 2027, juegos, concursos y ferias presenciales para estudiantes de salud de todo el Ecuador.</p>
        {!user && <div className="row" style={{ justifyContent: 'center' }}><Link className="btn gold" to="/registro">Crear cuenta gratis</Link><Link className="btn light" to="/entrar">Ya tengo cuenta</Link></div>}
      </section>

      <h2 className="h2">Elige tu carrera</h2>
      <div className="careers">
        {CAREERS.map((c) => (
          <Link key={c.code} to={`/carrera/${c.code}`} className="career" style={{ '--cc': c.color, '--cc2': c.color2 }}>
            <span className="ic" aria-hidden="true">{c.icon}</span>
            <b>{c.name}</b>
            <span>{c.tag}</span>
          </Link>
        ))}
      </div>

      <div className="why">
        {[['📝', 'Simulacros CACES 2027', 'Con la ponderación oficial, justificación y Tip MEDUCATORS en cada pregunta.'],
          ['🎮', 'Juegos y rachas', 'Pregunta del día, Reto Relámpago y Muerte Súbita. Sube de Estudiante a Leyenda.'],
          ['🎪', 'MEDUCATORS Ferias', 'Concursos en vivo en tu universidad, podios y sorteo de becas.']].map(([ic, t, d]) => (
          <div key={t}><span aria-hidden="true">{ic}</span><b>{t}</b><p className="small muted">{d}</p></div>
        ))}
      </div>

      <Proof />
      <Promo />
      <p className="small muted center">📲 Instálala como app: en el celular abre el menú del navegador y elige <b>“Agregar a pantalla de inicio”</b>.</p>
      <Footer />
    </div>
  );
}

function Dashboard() {
  const { profile } = useAuth();
  const { stats } = useStats(true);
  const c = careerOf(profile.carrera);
  const lv = levelOf(stats?.xp || 0);
  const date = CACES_MES[profile.caces_fecha];
  const days = date ? monthsUntil(date) : null;
  const got = stats ? BADGES.filter((b) => b.ok(stats)) : [];

  return (
    <div className="wrap stack">
      <section className="dash-hero">
        <div className="dh-top">
          <div>
            <p className="dh-eyebrow">{c.icon} {c.name}</p>
            <h1>Hola, {profile.nombres.split(' ')[0]} 👋</h1>
          </div>
          {days > 0 && <div className="countdown"><b>{days}</b><span>días para el CACES<br />{profile.caces_fecha}</span></div>}
        </div>
        <div className="lvl">
          <span className="lvl-ic" aria-hidden="true">{lv.icon}</span>
          <div className="lvl-info">
            <div className="row between"><b>Nivel {lv.n} · {lv.name}</b><span className="small">{stats?.xp ?? '…'} XP</span></div>
            <div className="xpbar"><i style={{ width: Math.round(lv.pct * 100) + '%' }} /></div>
            <span className="small">{lv.next ? `${lv.toNext} XP para ${lv.next.icon} ${lv.next.name}` : '¡Nivel máximo!'}</span>
          </div>
        </div>
        <div className="dh-stats">
          <div><b>🔥 {stats?.streak ?? 0}</b><span>racha</span></div>
          <div><b>{stats?.best_general != null ? stats.best_general.toFixed(1) : '—'}</b><span>mejor nota</span></div>
          <div><b>{stats?.sims ?? 0}</b><span>simulacros</span></div>
          <div><b>{stats?.rank_week ? '#' + stats.rank_week : '—'}</b><span>ranking semana</span></div>
        </div>
      </section>

      {!profile.caces_fecha || profile.caces_fecha === 'Aún no sé' ? (
        <Link className="hint" to="/simulacros">🗓️ <span><b>¿Rindes el CACES en mayo u octubre 2027?</b> Elígelo y te armamos la cuenta regresiva.</span></Link>
      ) : null}
      {stats && !stats.played_today && stats.streak > 0 && (
        <div className="hint warn">🔥 <span><b>No pierdas tu racha de {stats.streak} días.</b> Responde la pregunta del día o juega un reto.</span></div>
      )}

      <div className="big2">
        <Link to="/simulacros" className="bigcard sim">
          <span className="bc-ic" aria-hidden="true">📝</span>
          <b>Simulacros CACES 2027</b>
          <span>Generales de 100 preguntas y mini simulacros por componente de {c.name}.</span>
          <span className="bc-go">Practicar →</span>
        </Link>
        <Link to="/arena" className="bigcard feria">
          <span className="bc-ic" aria-hidden="true">🎪</span>
          <b>MEDUCATORS Ferias</b>
          <span>Juegos, concursos en vivo con podio y sorteo de becas.</span>
          <span className="bc-go">Jugar →</span>
        </Link>
      </div>

      <DailyCard />

      <section className="card stack" style={{ gap: 12 }}>
        <div className="row between">
          <h2 className="h2">Mis logros</h2>
          <Link to="/perfil#logros" className="small">{got.length}/{BADGES.length} · Ver todos</Link>
        </div>
        <div className="badges compact">
          {BADGES.slice(0, 8).map((b) => {
            const ok = got.includes(b);
            return <div key={b.id} className={'badge' + (ok ? ' ok' : '')} title={b.desc}><span>{b.icon}</span><small>{b.name}</small></div>;
          })}
        </div>
      </section>

      <Promo compact />

      <div className="share">
        <b>¿Tienes panas de {c.name} que dan el CACES en 2027?</b> Invítalos y compitan en el ranking. 💙{' '}
        <a className="btn gold sm" style={{ marginTop: 10 }} target="_blank" rel="noopener"
          href={shareLink(`Estoy practicando para el CACES 2027 con MEDUCATORS 🩺 Simulacros gratis, juegos y ranking por universidad. Únete: ${location.origin}`)}>Invitar por WhatsApp</a>
      </div>
      <Footer />
    </div>
  );
}
