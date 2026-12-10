import { NavLink, Route, Routes } from 'react-router-dom';
import Dashboard from './Dashboard.jsx';
import Students from './Students.jsx';
import StudentDetail from './StudentDetail.jsx';
import Questions from './Questions.jsx';
import Simulacros from './Simulacros.jsx';
import Ferias from './Ferias.jsx';
import Sorteos from './Sorteos.jsx';
import Webinars from './Webinars.jsx';

export default function Admin() {
  const tab = ({ isActive }) => (isActive ? 'on' : '');
  return (
    <div className="wrap wide stack">
      <div>
        <p className="eyebrow">Panel MEDUCATORS</p>
        <h1 className="title">Administración</h1>
      </div>
      <nav className="tabs">
        <NavLink end to="/admin" className={tab}>Resumen</NavLink>
        <NavLink to="/admin/estudiantes" className={tab}>Estudiantes</NavLink>
        <NavLink to="/admin/preguntas" className={tab}>Preguntas</NavLink>
        <NavLink to="/admin/simulacros" className={tab}>Simulacros</NavLink>
        <NavLink to="/admin/ferias" className={tab}>Ferias</NavLink>
        <NavLink to="/admin/sorteos" className={tab}>Sorteos</NavLink>
        <NavLink to="/admin/webinars" className={tab}>Webinars</NavLink>
      </nav>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="estudiantes" element={<Students />} />
        <Route path="estudiantes/:id" element={<StudentDetail />} />
        <Route path="preguntas" element={<Questions />} />
        <Route path="simulacros" element={<Simulacros />} />
        <Route path="ferias" element={<Ferias />} />
        <Route path="sorteos" element={<Sorteos />} />
        <Route path="webinars" element={<Webinars />} />
      </Routes>
    </div>
  );
}
