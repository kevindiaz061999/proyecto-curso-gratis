import { Link } from 'react-router-dom';
import DailyCard from '../components/DailyCard.jsx';

export default function Daily() {
  return (
    <div className="wrap stack">
      <Link className="back" to="/arena">← Arena</Link>
      <DailyCard full />
      <p className="small muted center">Toda tu carrera responde la misma pregunta hoy. Una sola oportunidad: acierta y suma 15 XP, o 5 XP por intentarlo.</p>
    </div>
  );
}
