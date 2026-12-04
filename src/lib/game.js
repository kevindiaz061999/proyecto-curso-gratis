import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase.js';

// Niveles inspirados en la carrera en salud en Ecuador
export const LEVELS = [
  { xp: 0, name: 'Estudiante', icon: '📚' },
  { xp: 150, name: 'Interno', icon: '🩺' },
  { xp: 500, name: 'Interno destacado', icon: '⭐' },
  { xp: 1000, name: 'Año rural', icon: '🏡' },
  { xp: 2000, name: 'Residente R1', icon: '🥼' },
  { xp: 3500, name: 'Residente R3', icon: '🏥' },
  { xp: 5500, name: 'Especialista', icon: '🎓' },
  { xp: 8500, name: 'Jefe de servicio', icon: '🏆' },
  { xp: 13000, name: 'Leyenda MEDUCATORS', icon: '👑' }
];

export function levelOf(xp = 0) {
  let i = 0;
  while (i < LEVELS.length - 1 && xp >= LEVELS[i + 1].xp) i++;
  const cur = LEVELS[i], next = LEVELS[i + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { n: i + 1, ...cur, next, pct, toNext: next ? next.xp - xp : 0 };
}

// Logros: se calculan a partir de my_stats()
export const BADGES = [
  { id: 'first', icon: '🎯', name: 'Primer paso', desc: 'Termina tu primer simulacro', ok: (s) => s.sims >= 1 },
  { id: 'marathon', icon: '🏃', name: 'Maratonista', desc: 'Termina un simulacro general de 100 preguntas', ok: (s) => s.generals >= 1 },
  { id: 'pass', icon: '✅', name: 'Aprobado', desc: 'Saca 7/10 o más en un simulacro general', ok: (s) => s.best_general >= 7 },
  { id: 'top5', icon: '🌟', name: 'Top 5 %', desc: 'Saca 8,5/10 o más en un simulacro general', ok: (s) => s.best_general >= 8.5 },
  { id: 'streak3', icon: '🔥', name: 'En racha', desc: 'Practica 3 días seguidos', ok: (s) => s.best_streak >= 3 },
  { id: 'streak7', icon: '⚡', name: 'Semana perfecta', desc: 'Practica 7 días seguidos', ok: (s) => s.best_streak >= 7 },
  { id: 'streak30', icon: '💎', name: 'Imparable', desc: 'Practica 30 días seguidos', ok: (s) => s.best_streak >= 30 },
  { id: 'daily10', icon: '📅', name: 'Constante', desc: 'Responde 10 preguntas del día', ok: (s) => s.daily_count >= 10 },
  { id: 'flash', icon: '⏱️', name: 'Reflejos de guardia', desc: 'Acierta 8 de 10 en el Reto Relámpago', ok: (s) => s.best_relampago >= 8 },
  { id: 'survive15', icon: '🛡️', name: 'Inmortal', desc: 'Llega a 15 aciertos en Muerte Súbita', ok: (s) => s.best_survival >= 15 },
  { id: 'feria', icon: '🎪', name: 'Feriante', desc: 'Participa en una MEDUCATORS Feria', ok: (s) => s.contests >= 1 },
  { id: 'podium', icon: '🥇', name: 'Al podio', desc: 'Queda entre los 3 primeros de una Feria', ok: (s) => s.podiums >= 1 },
  { id: 'lvl5', icon: '🥼', name: 'Residente', desc: 'Llega al nivel Residente R1', ok: (s) => s.xp >= 2000 },
  { id: 'beca', icon: '🎓', name: 'Becado', desc: 'Gana un sorteo de becas', ok: (s) => s.raffles_won >= 1 }
];

export function useStats(enabled = true) {
  const [stats, setStats] = useState(null);
  const load = useCallback(async () => {
    const { data } = await supabase.rpc('my_stats');
    if (data) setStats({ ...data, best_general: data.best_general == null ? null : +data.best_general });
    return data;
  }, []);
  useEffect(() => {
    if (!enabled) return undefined;
    load();
    const on = () => { load(); };
    window.addEventListener('meducators:stats', on);
    return () => window.removeEventListener('meducators:stats', on);
  }, [enabled, load]);
  return { stats, reload: load };
}

// Avisa a la barra superior y al panel que cambió el XP
export const statsChanged = () => window.dispatchEvent(new Event('meducators:stats'));

// Mensaje de XP ganado (toast simple)
export function toastXP(res) {
  if (!res?.xp_gained) return;
  statsChanged();
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<b>+${res.xp_gained} XP</b>${res.streak > 1 ? ` · 🔥 ${res.streak} días` : ''}`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2200);
  setTimeout(() => el.remove(), 2700);
}

// Confeti ligero sin librerías
export function confetti(n = 120) {
  const colors = ['#034c8c', '#d4870a', '#1d7a52', '#c0392b', '#6b3fa8', '#f0a83a'];
  const wrap = document.createElement('div');
  wrap.className = 'confetti';
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.8 + 's';
    p.style.animationDuration = 2 + Math.random() * 2 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    wrap.appendChild(p);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 5000);
}

export const shortName = (p) => (p ? `${(p.nombres || '').split(' ')[0]} ${(p.apellidos || '').slice(0, 1)}.` : '');
