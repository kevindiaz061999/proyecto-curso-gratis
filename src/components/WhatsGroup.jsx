import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { WA_GROUPS, careerOf, shareLink, waLink } from '../lib/config.js';
import Icon from './Icon.jsx';

const WaIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
  </svg>
);

// Grupo de WhatsApp de la carrera del estudiante: botón para unirse + QR para compartir
export default function WhatsGroup({ career }) {
  const c = careerOf(career);
  const url = WA_GROUPS[career];
  const [qr, setQr] = useState('');
  const [showQr, setShowQr] = useState(false);
  useEffect(() => { if (url && showQr && !qr) QRCode.toDataURL(url, { width: 520, margin: 1, color: { dark: '#0B1C30' } }).then(setQr); }, [url, showQr, qr]);
  if (!c) return null;

  if (!url) {
    return (
      <section className="wagroup">
        <div className="wag-h"><span className="wag-ic"><WaIcon /></span><div><b>Grupo de WhatsApp de {c.name}</b><span className="small muted">Estamos abriendo el grupo de tu carrera.</span></div></div>
        <a className="btn ghost sm" href={waLink(`Hola MEDUCATORS, estudio ${c.name} y quiero entrar al grupo de WhatsApp de mi carrera para el CACES 2027.`)} target="_blank" rel="noopener">Avísenme cuando esté listo</a>
      </section>
    );
  }

  const share = `¿Rindes el CACES en mayo u octubre 2027? Únete al grupo de ${c.name} de MEDUCATORS para repasar y practicar en los simuladores: ${url}`;
  return (
    <section className="wagroup">
      <div className="wag-h">
        <span className="wag-ic"><WaIcon /></span>
        <div><b>Grupo de WhatsApp de {c.name}</b><span className="small muted">Avisos, repasos y simuladores para el CACES 2027. ¡No te pierdas nada!</span></div>
      </div>
      <div className="row">
        <a className="btn wa" href={url} target="_blank" rel="noopener"><WaIcon size={18} /> Unirme al grupo</a>
        <button className="btn ghost sm" onClick={() => setShowQr(!showQr)}><Icon name="qr" size={16} /> {showQr ? 'Ocultar QR' : 'Ver QR'}</button>
        <a className="linkbtn small" href={shareLink(share)} target="_blank" rel="noopener">Compartir con un amigo</a>
      </div>
      {showQr && (
        <div className="wag-qr">
          {qr ? <img src={qr} alt={`Código QR del grupo de WhatsApp de ${c.name}`} /> : <span className="spinner" />}
          <span className="small muted">Pídele a tu amigo que escanee este código con la cámara de su celular.</span>
        </div>
      )}
    </section>
  );
}
