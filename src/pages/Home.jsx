import { Link } from 'react-router-dom';
import { CAREERS, CACES_MES, careerOf, shareLink } from '../lib/config.js';
import { useAuth, profileComplete } from '../lib/auth.jsx';
import { useStats, levelOf, BADGES } from '../lib/game.js';
import { monthsUntil } from '../lib/util.js';
import { Footer, Promo, Loading } from '../components/Layout.jsx';
import DailyCard from '../components/DailyCard.jsx';
import InstallApp from '../components/InstallApp.jsx';
import Icon, { CareerIcon } from '../components/Icon.jsx';
import WebinarReminder from '../components/WebinarReminder.jsx';
import WhatsGroup from '../components/WhatsGroup.jsx';

export default function Home() {
  const { user, profile, loading } = useAuth();
  if (loading) return <Loading />;
  if (user && profileComplete(profile)) return <Dashboard />;
  return <Landing />;
}

function Landing() {
  const { user } = useAuth();
  return (
    <div className="wrap stack-lg">
      <section className="hero">
        <p className="eyebrow">Educación en salud del futuro</p>
        <h1>La academia del futuro para el <span>CACES 2027</span></h1>
        <p className="lead">Simulacros gratuitos con la ponderación oficial, juegos para practicar cada día y ferias presenciales en tu universidad.</p>
        {!user && (
          <div className="row">
            <Link className="btn gold" to="/registro">Crear cuenta gratis</Link>
            <Link className="btn ghost" to="/entrar">Ya tengo cuenta</Link>
          </div>
        )}
        <div className="hero-proof">
          <b>Top 5 %</b>
          <span>Más de 162 estudiantes MEDUCATORS han quedado en el top 5 % de mejores notas del CACES hasta octubre 2026.</span>
        </div>
      </section>

      <section className="stack">
        <h2 className="h2">Elige tu carrera</h2>
        <div className="careers">
          {CAREERS.map((c) => (
            <Link key={c.code} to={`/carrera/${c.code}`} className="career" style={{ '--cc': c.color }}>
              <span className="career-ic"><CareerIcon code={c.code} size={24} /></span>
              <span className="career-tx"><b>{c.name}</b><span>{c.tag}</span></span>
              <Icon name="chevron" size={18} className="career-go" />
            </Link>
          ))}
        </div>
      </section>

      <section className="rowlist">
        {[['clipboard', 'Simulacros CACES 2027', 'Generales de 100 preguntas y mini simulacros por componente, con justificación en cada respuesta.'],
          ['zap', 'Práctica diaria', 'Pregunta del día, Reto Relámpago y Muerte Súbita. Sube de nivel y mantén tu racha.'],
          ['users', 'Ferias y webinars', 'Concursos en tu universidad, webinars, podios y sorteo de becas.']].map(([ic, t, d]) => (
          <div key={t}><span className="tile sm gold"><Icon name={ic} size={20} /></span><span><b>{t}</b><small>{d}</small></span></div>
        ))}
      </section>

      <Promo />
      <InstallApp always />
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
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="wrap stack-lg">
      <section className="greet">
        <div>
          <p className="muted">{hello},</p>
          <h1>{profile.nombres.split(' ')[0]}</h1>
          <p className="greet-sub"><CareerIcon code={c.code} size={16} /> {c.name}{days > 0 && <> · <b>{days} días</b> para el CACES de {profile.caces_fecha.split(' ')[0].toLowerCase()}</>}</p>
        </div>
      </section>

      <section className="card level-card">
        <div className="lc-top">
          <span className="lc-badge">{lv.n}</span>
          <div className="lc-name"><small>Nivel {lv.n}</small><b>{lv.name}</b></div>
          <div className="lc-xp"><b>{stats?.xp ?? 0}</b><small>XP</small></div>
        </div>
        <div className="xpbar"><i style={{ width: Math.max(2, Math.round(lv.pct * 100)) + '%' }} /></div>
        <p className="small muted">{lv.next ? `${lv.toNext} XP para ${lv.next.name}` : 'Llegaste al nivel máximo'}</p>
        <div className="stats4">
          <div><Icon name="flame" size={18} /><b>{stats?.streak ?? 0}</b><span>días de racha</span></div>
          <div><Icon name="star" size={18} /><b>{stats?.best_general != null ? stats.best_general.toFixed(1) : '–'}</b><span>mejor nota</span></div>
          <div><Icon name="clipboard" size={18} /><b>{stats?.sims ?? 0}</b><span>simulacros</span></div>
          <div><Icon name="trophy" size={18} /><b>{stats?.rank_week ? '#' + stats.rank_week : '–'}</b><span>esta semana</span></div>
        </div>
      </section>

      {stats && !stats.played_today && stats.streak > 0 && (
        <div className="notice"><Icon name="flame" size={18} /><span>Mantén tu racha de <b>{stats.streak} días</b>: responde la pregunta de hoy.</span></div>
      )}
      {(!profile.caces_fecha || profile.caces_fecha === 'Aún no sé') && (
        <Link className="notice" to="/simulacros"><Icon name="calendar" size={18} /><span>Elige si rindes el CACES en <b>mayo u octubre 2027</b> para ver tu cuenta regresiva.</span><Icon name="chevron" size={16} /></Link>
      )}

      <section className="big2">
        <Link to="/simulacros" className="bigcard">
          <span className="bc-ic"><Icon name="clipboard" size={26} /></span>
          <b>Simulacros CACES 2027</b>
          <span>Generales y por componente de {c.name}</span>
          <span className="bc-go">Practicar <Icon name="chevron" size={16} /></span>
        </Link>
        <Link to="/arena" className="bigcard alt">
          <span className="bc-ic"><Icon name="target" size={26} /></span>
          <b>Ferias y webinars</b>
          <span>Juegos, concursos, webinars y becas</span>
          <span className="bc-go">Jugar <Icon name="chevron" size={16} /></span>
        </Link>
      </section>

      <WebinarReminder />
      <WhatsGroup career={profile.carrera} />
      <DailyCard />

      <section className="card stack" style={{ gap: 14 }}>
        <div className="row between">
          <h2 className="h3">Logros</h2>
          <Link to="/perfil#logros" className="link-sm">{got.length} de {BADGES.length}<Icon name="chevron" size={14} /></Link>
        </div>
        <div className="badges compact">
          {BADGES.slice(0, 6).map((b) => {
            const ok = got.includes(b);
            return <div key={b.id} className={'badge' + (ok ? ' ok' : '')} title={b.desc}><span>{b.icon}</span><small>{b.name}</small></div>;
          })}
        </div>
      </section>

      <InstallApp />
      <Promo compact />

      <a className="invite" target="_blank" rel="noopener"
        href={shareLink(`Estoy practicando para el CACES 2027 con MEDUCATORS. Simulacros gratis, juegos y ranking por universidad: ${location.origin}`)}>
        <Icon name="share" size={18} /><span>Invita a tus compañeros de {c.name} y compitan en el ranking</span><Icon name="chevron" size={16} />
      </a>
      <Footer />
    </div>
  );
}
