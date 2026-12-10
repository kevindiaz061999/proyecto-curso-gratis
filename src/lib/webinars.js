// Utilidades de webinars: horarios, recordatorio de calendario y videos
import { download } from './util.js';

const TZ = 'America/Guayaquil';
export const endOf = (w) => new Date(new Date(w.starts_at).getTime() + (w.duration_min || 60) * 60000);
export const isLive = (w, now = new Date()) => w.starts_at && new Date(w.starts_at) <= now && now < endOf(w);
export const isUpcoming = (w, now = new Date()) => w.kind === 'webinar' && w.starts_at && endOf(w) > now;
export const canJoin = (w, now = new Date()) => w.join_url && w.starts_at && new Date(w.starts_at).getTime() - 15 * 60000 <= now.getTime() && now < endOf(w);

export const fmtDay = (d) => new Date(d).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
export const fmtHour = (d) => new Date(d).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
export const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ }); // AAAA-MM-DD

const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (t = '') => String(t).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => '\\' + m);

// Archivo .ics con dos alarmas (1 día y 30 min antes): el celular avisa solo
export function downloadIcs(w, origin = location.origin) {
  const desc = [w.description, w.speaker && `Ponente: ${w.speaker}`, `Únete desde la app: ${origin}/webinars`].filter(Boolean).join('\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MEDUCATORS//Webinars//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${w.id}@meducators`, `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(w.starts_at)}`, `DTEND:${icsDate(endOf(w))}`,
    `SUMMARY:${esc('Webinar MEDUCATORS · ' + w.title)}`, `DESCRIPTION:${esc(desc)}`,
    `URL:${origin}/webinars`, `LOCATION:${esc(w.join_url || origin + '/webinars')}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc('Mañana: ' + w.title)}`, 'END:VALARM',
    'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', `DESCRIPTION:${esc('En 30 minutos: ' + w.title)}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  download(`webinar-meducators.ics`, ics, 'text/calendar;charset=utf-8');
}

export function gcalLink(w, origin = location.origin) {
  const p = new URLSearchParams({
    action: 'TEMPLATE', text: 'Webinar MEDUCATORS · ' + w.title,
    dates: `${icsDate(w.starts_at)}/${icsDate(endOf(w))}`,
    details: [w.description, w.speaker && `Ponente: ${w.speaker}`, `Únete desde la app: ${origin}/webinars`].filter(Boolean).join('\n'),
    location: w.join_url || origin + '/webinars'
  });
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

// YouTube → reproductor incrustado; otros enlaces (Drive, Zoom…) se abren aparte
export function videoEmbed(url = '') {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`;
  return null;
}
