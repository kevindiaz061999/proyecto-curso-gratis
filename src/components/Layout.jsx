import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, profileComplete } from '../lib/auth.jsx';
import { SITE, WA, waLink, careerOf } from '../lib/config.js';
import { levelOf, useStats } from '../lib/game.js';
import Icon, { CareerIcon } from './Icon.jsx';

export function TopBar() {
  const { user, profile, isStaff, signOut } = useAuth();
  const nav = useNavigate();
  const ready = profileComplete(profile);
  const { stats } = useStats(Boolean(user && ready));
  const lv = stats ? levelOf(stats.xp) : null;
  return (
    <header className="top">
      <div className="in">
        <Link to="/" className="logo" aria-label="Inicio MEDUCATORS"><img src="/logo.png" alt="MEDUCATORS" /></Link>
        {ready && <span className="career-chip"><CareerIcon code={profile.carrera} size={15} />{careerOf(profile.carrera)?.name}</span>}
        <nav>
          {isStaff && <Link to="/admin" className="navlink">Panel</Link>}
          {lv && (
            <Link to="/perfil" className="xpchip" title={`${stats.xp} XP · ${lv.name}`}>
              <span className="lvn">{lv.n}</span><b>{stats.xp}</b><small>XP</small>
              {stats.streak > 0 && <span className="streak"><Icon name="flame" size={15} />{stats.streak}</span>}
            </Link>
          )}
          {user ? (
            !ready && <button className="btn ghost sm" onClick={async () => { await signOut(); nav('/'); }}>Salir</button>
          ) : (
            <Link className="btn sm" to="/entrar">Entrar</Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const items = [
    ['/', 'home', 'Inicio'],
    ['/simulacros', 'clipboard', 'Simulacros'],
    ['/arena', 'target', 'Ferias y webinars'],
    ['/ranking', 'trophy', 'Ranking'],
    ['/perfil', 'user', 'Perfil']
  ];
  return (
    <nav className="bottomnav" aria-label="Navegación principal">
      {items.map(([to, ic, label]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
          <Icon name={ic} size={23} /><span className="bn-l">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function Footer() {
  return (
    <div className="foot">
      <span><b>MEDUCATORS</b> · La academia del futuro</span>
      <span>Instagram @meducators · WhatsApp {WA} · <a href={SITE} target="_blank" rel="noopener">meducators.pro</a></span>
    </div>
  );
}

export function Promo({ compact = false }) {
  const wa = waLink('Hola MEDUCATORS 👋 Vengo de la app de simulacros gratuitos y quiero información del curso CACES Premium.');
  if (compact) {
    return (
      <a className="promo-mini" href={wa} target="_blank" rel="noopener">
        <span className="ic"><Icon name="award" size={22} /></span>
        <span><b>Curso CACES Premium</b><small>Clases en vivo, simuladores ilimitados y flashcards</small></span>
        <Icon name="chevron" size={18} />
      </a>
    );
  }
  return (
    <section className="promo">
      <div className="promo-in">
        <p className="eyebrow">Curso CACES Premium</p>
        <h2>Prepárate con MEDUCATORS y llega seguro al CACES 2027</h2>
        <p>Estos simulacros son una muestra gratis. En el curso completo tienes todo para llegar listo o lista:</p>
        <ul className="feat">
          <li><b>Simuladores ilimitados</b> con miles de preguntas</li>
          <li><b>Clases en vivo</b> con docentes que ya rindieron el CACES</li>
          <li><b>Flashcards y biblioteca</b> con resúmenes por componente</li>
          <li><b>Tips MEDUCATORS</b> para recordar lo que más se pregunta</li>
        </ul>
        <div className="row">
          <a className="btn gold" target="_blank" rel="noopener" href={wa}>Quiero información por WhatsApp</a>
          <a className="btn light" target="_blank" rel="noopener" href={SITE}>Ver meducators.pro</a>
        </div>
      </div>
    </section>
  );
}

export function Proof() {
  return (
    <div className="proof">
      <span className="big">Top 5 %</span>
      <span>Más de 162 estudiantes MEDUCATORS han quedado en el <b>top 5 % de mejores notas</b> del CACES hasta octubre 2026. El próximo puedes ser tú.</span>
    </div>
  );
}

export function Loading({ text = 'Cargando…' }) {
  return <div className="wrap"><p className="loading"><span className="spinner" aria-hidden="true" />{text}</p></div>;
}

export function Modal({ children, onClose }) {
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="box" role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

export function PageHead({ eyebrow, title, children }) {
  return (
    <div className="pagehead">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="title">{title}</h1>
      {children}
    </div>
  );
}
