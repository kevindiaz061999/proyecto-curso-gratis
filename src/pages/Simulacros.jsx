import { useAuth } from '../lib/auth.jsx';
import { careerOf } from '../lib/config.js';
import { SimList, CacesDate } from './Career.jsx';
import { Promo } from '../components/Layout.jsx';
import WhatsGroup from '../components/WhatsGroup.jsx';

export default function Simulacros() {
  const { profile } = useAuth();
  const c = careerOf(profile.carrera);
  return (
    <div className="wrap stack-lg">
      <header className="phead">
        <p className="eyebrow">{c.name}</p>
        <h1>Simulacros CACES 2027</h1>
        <p className="muted">Generales de 100 preguntas con la ponderación oficial y mini simulacros por componente. Cada simulacro terminado suma XP.</p>
      </header>
      <CacesDate />
      <SimList c={c} showDate={false} />
      <WhatsGroup career={c.code} />
      <Promo compact />
    </div>
  );
}
