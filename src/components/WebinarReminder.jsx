import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../lib/auth.jsx';
import { canJoin, endOf, fmtDay, fmtHour, isLive } from '../lib/webinars.js';
import Icon from './Icon.jsx';

// Aviso dentro de la app: tu webinar empieza pronto (próximas 24 h) o está en vivo
export default function WebinarReminder() {
  const { user } = useAuth();
  const [w, setW] = useState(null);
  useEffect(() => {
    if (!user) return;
    const now = Date.now();
    supabase.from('webinar_signups').select('webinars(*)').eq('user_id', user.id).then(({ data }) => {
      const next = (data || []).map((x) => x.webinars).filter((x) => x?.published && x.starts_at && endOf(x) > now && new Date(x.starts_at).getTime() - now < 24 * 3600e3)
        .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))[0];
      setW(next || null);
    });
  }, [user]);
  if (!w) return null;
  const live = isLive(w);
  const inner = <><span className={'dot' + (live ? '' : ' ok')} /><span><b>{live ? 'Tu webinar está en vivo:' : 'Tu webinar es pronto:'}</b> {w.title} · {live ? 'entra ahora' : `${fmtDay(w.starts_at)}, ${fmtHour(w.starts_at)}`}</span><Icon name="chevron" size={16} /></>;
  return canJoin(w) ? <a className="notice live" href={w.join_url} target="_blank" rel="noopener">{inner}</a> : <Link className="notice" to="/webinars">{inner}</Link>;
}
