import { useEffect, useState } from 'react';
import { Modal } from './Layout.jsx';
import Icon from '../components/Icon.jsx';

// Guarda el aviso de instalación de Android/Chrome apenas llega
let deferred = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('meducators:installable')); });
  window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem('meducators:installed', '1'); });
}

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIOSNotSafari = () => isIOS() && /crios|fxios|edgios|opios/i.test(navigator.userAgent);

export default function InstallApp({ always = false }) {
  const [can, setCan] = useState(Boolean(deferred));
  const [help, setHelp] = useState(false);
  const [hidden, setHidden] = useState(() => !always && localStorage.getItem('meducators:install-hide') === '1');

  useEffect(() => {
    const on = () => setCan(true);
    window.addEventListener('meducators:installable', on);
    return () => window.removeEventListener('meducators:installable', on);
  }, []);

  if (isStandalone() || hidden || localStorage.getItem('meducators:installed')) return null;

  async function install() {
    if (deferred) {
      deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null;
      setCan(false);
      if (outcome === 'accepted') localStorage.setItem('meducators:installed', '1');
      return;
    }
    setHelp(true);
  }

  const ios = isIOS();
  return (
    <>
      <div className="install">
        <img src="/icon-192.png" alt="" />
        <div>
          <b>Instala la app MEDUCATORS</b>
          <span>Ábrela desde tu pantalla de inicio, como cualquier app. Gratis y sin ocupar espacio.</span>
        </div>
        <button className="btn gold sm" onClick={install}>Instalar</button>
        {!always && <button className="install-x" aria-label="Ocultar" onClick={() => { localStorage.setItem('meducators:install-hide', '1'); setHidden(true); }}><Icon name="close" size={18} /></button>}
      </div>

      {help && (
        <Modal onClose={() => setHelp(false)}>
          <h3>Instalar MEDUCATORS</h3>
          {ios ? (
            isIOSNotSafari() ? (
              <p>En iPhone la app se instala desde <b>Safari</b>. Copia <b>{location.host}</b>, ábrelo en Safari y sigue los pasos.</p>
            ) : (
              <ol className="steps">
                <li><span className="st-ic">⬆️</span><span>Toca el botón <b>Compartir</b> (el cuadrado con la flecha), abajo o arriba de Safari.</span></li>
                <li><span className="st-ic"><Icon name="plus" size={18} /></span><span>Baja y elige <b>“Agregar a pantalla de inicio”</b>.</span></li>
                <li><span className="st-ic"><Icon name="check" size={18} /></span><span>Toca <b>“Agregar”</b>. ¡Listo! Busca el ícono de MEDUCATORS en tu pantalla.</span></li>
              </ol>
            )
          ) : (
            <ol className="steps">
              <li><span className="st-ic">⋮</span><span>Toca el menú de tres puntos de <b>Chrome</b>, arriba a la derecha.</span></li>
              <li><span className="st-ic"><Icon name="phone" size={18} /></span><span>Elige <b>“Instalar app”</b> o <b>“Agregar a pantalla de inicio”</b>.</span></li>
              <li><span className="st-ic"><Icon name="check" size={18} /></span><span>Confirma con <b>“Instalar”</b>. ¡Listo!</span></li>
            </ol>
          )}
          <button className="btn" onClick={() => setHelp(false)}>Entendido</button>
        </Modal>
      )}
    </>
  );
}
