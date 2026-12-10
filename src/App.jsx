import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth, profileComplete } from './lib/auth.jsx';
import { configured } from './lib/supabase.js';
import { careerOf } from './lib/config.js';
import { TopBar, BottomNav, Loading } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Career from './pages/Career.jsx';
import Simulacros from './pages/Simulacros.jsx';
import Auth from './pages/Auth.jsx';
import NewPassword from './pages/NewPassword.jsx';
import Profile from './pages/Profile.jsx';
import Exam from './pages/Exam.jsx';
import Result from './pages/Result.jsx';
import Arena from './pages/Arena.jsx';
import QuizGame from './pages/QuizGame.jsx';
import Daily from './pages/Daily.jsx';
import Ranking from './pages/Ranking.jsx';
import Play from './pages/Play.jsx';
import Host from './pages/Host.jsx';
import Poster from './pages/Poster.jsx';
import Admin from './admin/Admin.jsx';
import UpdatePrompt from './components/UpdatePrompt.jsx';
import Webinars from './pages/Webinars.jsx';

// Exige sesión y perfil completo; si no, manda a entrar o a completar datos
export function RequireUser({ children }) {
  const { user, profile, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  const next = encodeURIComponent(loc.pathname + loc.search);
  if (!user) return <Navigate to={`/${loc.pathname.startsWith('/jugar') ? 'registro' : 'entrar'}?next=${next}`} replace />;
  if (!profileComplete(profile)) return <Navigate to={`/perfil?completar=1&next=${next}`} replace />;
  return children;
}

function RequireStaff({ children }) {
  const { user, isStaff, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!isStaff) return <div className="wrap stack"><h1 className="title">Sin acceso</h1><p>Esta sección es solo para administradores y docentes de MEDUCATORS.</p></div>;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Colores de la carrera del estudiante en toda la app
function Theme() {
  const { profile } = useAuth();
  useEffect(() => {
    const c = careerOf(profile?.carrera);
    const root = document.documentElement.style;
    root.setProperty('--c', c?.color || '#006192');
    root.setProperty('--c2', c?.color2 || '#003D8F');
  }, [profile?.carrera]);
  return null;
}

const FULLSCREEN = ['/simulacro/', '/feria/', '/cartel/', '/arena/relampago', '/arena/supervivencia', '/jugar/'];

export default function App() {
  const loc = useLocation();
  const { user, profile } = useAuth();
  if (!configured) {
    return <div className="wrap stack"><h1 className="title">Falta configurar la base de datos</h1><p>Define VITE_SUPABASE_URL y VITE_SUPABASE_KEY.</p></div>;
  }
  const full = FULLSCREEN.some((p) => loc.pathname.startsWith(p));
  const showNav = !full && user && profileComplete(profile) && !loc.pathname.startsWith('/admin');
  return (
    <div className={showNav ? 'has-bottomnav' : ''}>
      <ScrollTop />
      <Theme />
      {!full && <TopBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/carrera/:code" element={<Career />} />
        <Route path="/carrera/:code/:tab" element={<Career />} />
        <Route path="/entrar" element={<Auth />} />
        <Route path="/registro" element={<Auth register />} />
        <Route path="/nueva-clave" element={<NewPassword />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="/simulacros" element={<RequireUser><Simulacros /></RequireUser>} />
        <Route path="/simulacro/:slug" element={<RequireUser><Exam /></RequireUser>} />
        <Route path="/resultado/:id" element={<RequireUser><Result /></RequireUser>} />
        <Route path="/arena" element={<RequireUser><Arena /></RequireUser>} />
        <Route path="/arena/diaria" element={<RequireUser><Daily /></RequireUser>} />
        <Route path="/arena/relampago" element={<RequireUser><QuizGame mode="relampago" /></RequireUser>} />
        <Route path="/arena/supervivencia" element={<RequireUser><QuizGame mode="supervivencia" /></RequireUser>} />
        <Route path="/webinars" element={<RequireUser><Webinars /></RequireUser>} />
        <Route path="/ranking" element={<RequireUser><Ranking /></RequireUser>} />
        <Route path="/jugar" element={<RequireUser><Play /></RequireUser>} />
        <Route path="/jugar/:id" element={<RequireUser><Play /></RequireUser>} />
        <Route path="/feria/:id" element={<RequireStaff><Host /></RequireStaff>} />
        <Route path="/cartel/:id" element={<RequireStaff><Poster /></RequireStaff>} />
        <Route path="/admin/*" element={<RequireStaff><Admin /></RequireStaff>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showNav && <BottomNav />}
      <UpdatePrompt />
    </div>
  );
}
