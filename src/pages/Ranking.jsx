import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { careerOf } from '../lib/config.js';

const PERIODS = [['semana', 'Semana'], ['mes', 'Mes'], ['total', 'Histórico']];

export default function Ranking() {
  const { profile } = useAuth();
  const c = careerOf(profile.carrera);
  const [period, setPeriod] = useState('semana');
  const [view, setView] = useState('personas');
  const [rows, setRows] = useState(null);
  const [cup, setCup] = useState(null);

  useEffect(() => {
    setRows(null);
    supabase.rpc('leaderboard', { p_career: c.code, p_period: period }).then(({ data }) => setRows(data || []));
  }, [c.code, period]);
  useEffect(() => {
    supabase.rpc('university_cup', { p_career: c.code }).then(({ data }) => setCup(data || []));
  }, [c.code]);

  const top = rows?.slice(0, 3) || [];
  const rest = rows?.slice(3) || [];
  const me = rows?.find((r) => r.yo);

  return (
    <div className="wrap stack-lg">
      <header className="phead">
        <p className="eyebrow">{c.name}</p>
        <h1>Ranking</h1>
        <p className="muted">Gana XP con simulacros, juegos y ferias. El ranking semanal cuenta los últimos 7 días: siempre hay chance de llegar al podio.</p>
      </header>

      <div className="seg full">
        <button className={view === 'personas' ? 'on' : ''} onClick={() => setView('personas')}>Estudiantes</button>
        <button className={view === 'copa' ? 'on' : ''} onClick={() => setView('copa')}>Copa Universidades</button>
      </div>

      {view === 'personas' ? <>
        <div className="seg small-seg">
          {PERIODS.map(([k, l]) => <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{l}</button>)}
        </div>
        {!rows ? <p className="loading"><span className="spinner" />Cargando…</p> : !rows.length ? (
          <div className="soon"><h2 className="h2">Aún no hay nadie en el ranking</h2><p className="muted">¡Sé el primero! Responde la pregunta del día o juega un Reto Relámpago.</p></div>
        ) : <>
          <div className="podium">
            {[1, 0, 2].map((k) => !top[k] ? <div key={k} /> : (
              <div key={k} className={'pod p' + (k + 1) + (top[k].yo ? ' me' : '')}>
                <span className="medal">{['🥇', '🥈', '🥉'][k]}</span>
                <b>{top[k].nombre}</b>
                <small>{top[k].universidad}</small>
                <div className="block"><span>{top[k].xp} XP</span></div>
              </div>
            ))}
          </div>
          {rest.length > 0 && (
            <ol className="ranklist" start={4}>
              {rest.map((r) => (
                <li key={r.rank} className={r.yo ? 'me' : ''}>
                  <span className="rk">{r.rank}</span>
                  <span className="who"><b>{r.nombre}{r.yo && ' (tú)'}</b><small>{r.universidad}</small></span>
                  <span className="xp">{r.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
          {!me && profile.role === 'student' && <p className="small muted center">Aún no estás en el top 50 de este periodo. ¡Juega para entrar!</p>}
        </>}
      </> : (
        <>
          <p className="muted small">Suma del XP de los estudiantes de {c.name} de cada universidad en los últimos 30 días. ¡Invita a tus compañeros para que tu universidad gane!</p>
          {!cup ? <p className="loading"><span className="spinner" />Cargando…</p> : !cup.length ? <div className="soon"><p className="muted">Todavía no hay puntos esta temporada.</p></div> : (
            <ol className="ranklist cup">
              {cup.map((u, k) => (
                <li key={u.universidad} className={u.universidad === profile.universidad ? 'me' : ''}>
                  <span className="rk">{k < 3 ? ['🥇', '🥈', '🥉'][k] : k + 1}</span>
                  <span className="who"><b>{u.universidad}</b><small>{u.jugadores} {u.jugadores === 1 ? 'estudiante' : 'estudiantes'}</small></span>
                  <span className="xp">{u.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  );
}
