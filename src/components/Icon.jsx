// Íconos de línea (estilo clínico), 24×24, trazo uniforme
const P = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5',
  clipboard: 'M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1ZM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M9 12h6M9 16h4',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a1 1 0 0 0-1 1 4 4 0 0 0 4 4M16 6h3a1 1 0 0 1 1 1 4 4 0 0 1-4 4M12 13v4M8 21h8M9.5 17h5l.5 4h-6l.5-4Z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  flame: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5.5 1-8.5Z',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z',
  calendar: 'M4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6ZM4 10h16M8 3v4M16 3v4M8 14h3',
  zap: 'M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z',
  heart: 'M20.5 8.5c0 5.5-8.5 11-8.5 11S3.5 14 3.5 8.5A4.5 4.5 0 0 1 12 6.4a4.5 4.5 0 0 1 8.5 2.1ZM3.5 12h4l1.5-3 3 6 1.5-3h7',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.5 14 7 21l5-2.5 5 2.5-1.5-7',
  chevron: 'm9 6 6 6-6 6',
  arrowLeft: 'M19 12H5m6-6-6 6 6 6',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12.5 4.5 4.5L19 7',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6.5 6.5 0 0 1 3.5 6',
  gift: 'M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9ZM3 7h18v4H3V7ZM12 7v14M12 7S10.5 3 8 3.5 7 7 12 7Zm0 0s1.5-4 4-3.5S17 7 12 7Z',
  ticket: 'M3 8a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a1.5 1.5 0 0 0 0 3V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a1.5 1.5 0 0 0 0-3V8ZM14 7v10',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4l2.5 1.5M9.5 2.5h5',
  stethoscope: 'M6 3v5a4 4 0 0 0 8 0V3M6 3H4.5M14 3h1.5M10 12v2.5a5 5 0 0 0 10 0V13M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  syringe: 'm18 2 4 4M16 4l4 4M19 5l-9.5 9.5M14 6l4 4M9 8l7 7-6 6-3.5-.5L3 17l6-6M7 14l1.5 1.5M3 21l2.5-2.5',
  tooth: 'M12 5.5C10.5 4 8.5 3 6.5 3.5 4 4.2 3.2 7 4 10c.7 2.4 1.2 4.4 1.6 7 .3 2.2 1 4 2.2 4s1.6-1.8 2-3.5c.4-1.7 1-2.5 2.2-2.5s1.8.8 2.2 2.5c.4 1.7.8 3.5 2 3.5s1.9-1.8 2.2-4c.4-2.6.9-4.6 1.6-7 .8-3-.1-5.8-2.5-6.5-2-.5-4 .5-5.5 2Z',
  brain: 'M12 5a3 3 0 0 0-5.8-1A3 3 0 0 0 4 8a3 3 0 0 0-1 5 3 3 0 0 0 2 5 3 3 0 0 0 7 1V5ZM12 5a3 3 0 0 1 5.8-1A3 3 0 0 1 20 8a3 3 0 0 1 1 5 3 3 0 0 1-2 5 3 3 0 0 1-7 1',
  chat: 'M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V5ZM8 9h8M8 12h5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3',
  share: 'M16 6a2.5 2.5 0 1 0 0-.01M6 14.5a2.5 2.5 0 1 0 0-.01M16 21a2.5 2.5 0 1 0 0-.01M8.2 13.3l5.6-3.6M8.2 15.7l5.6 3.6',
  logout: 'M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h10',
  lock: 'M6 11h12v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-9ZM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  book: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13ZM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13Z',
  skull: 'M12 3a8 8 0 0 0-5 14.2V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2.8A8 8 0 0 0 12 3ZM9 12.5h.01M15 12.5h.01M10 21v-2M14 21v-2',
  shield: 'M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6L12 3Zm-3 9 2 2 4-4',
  diamond: 'M7 4h10l4 5-9 11L3 9l4-5ZM3 9h18M12 20 8.5 9 10 4M12 20l3.5-11L14 4',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 2.8 2.8L16.5 9',
  xCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6',
  hourglass: 'M7 3h10M7 21h10M8 3v3.5a4 4 0 0 0 1.6 3.2L12 12l2.4-2.3A4 4 0 0 0 16 6.5V3M8 21v-3.5a4 4 0 0 1 1.6-3.2L12 12l2.4 2.3a4 4 0 0 1 1.6 3.2V21',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  cap: 'M2.5 9 12 4.5 21.5 9 12 13.5 2.5 9ZM6.5 11v4.5c1.5 1.5 3.5 2.5 5.5 2.5s4-1 5.5-2.5V11M21.5 9v5',
  run: 'M14 5.5a1.5 1.5 0 1 0 0-.01M9 20l2.5-5 3 2V21M7 11l3-3 3.5.5 2 3 2.5 1M11.5 15l1.5-6',
  dice: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  plus: 'M12 5v14M5 12h14',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2',
  qr: 'M4 4h6v6H4V4ZM14 4h6v6h-6V4ZM4 14h6v6H4v-6ZM14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2'
};

export default function Icon({ name, size = 22, stroke = 1.8, className = '', style }) {
  return (
    <svg className={'ico ' + className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name] || P.star} />
    </svg>
  );
}

export const CAREER_ICON = { med: 'stethoscope', enf: 'syringe', odo: 'tooth', psi: 'brain', psc: 'chat' };
export function CareerIcon({ code, size = 22 }) {
  return <Icon name={CAREER_ICON[code] || 'heart'} size={size} />;
}

// Puesto del podio (sin emojis): círculo numerado
export function Medal({ n, size }) {
  return <span className={'medal-n m' + n} style={size ? { width: size, height: size, fontSize: size * .45 } : undefined} aria-label={`Puesto ${n}`}>{n}</span>;
}
