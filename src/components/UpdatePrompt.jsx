import { useRegisterSW } from 'virtual:pwa-register/react';

// Aviso "Hay una nueva versión": revisa cada 30 min y al volver a abrir la app
export default function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => { if (navigator.onLine) reg.update().catch(() => {}); };
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    }
  });
  if (!needRefresh) return null;
  return (
    <div className="update-bar" role="status">
      <span><b>Hay una nueva versión de la app.</b> Toca para actualizar.</span>
      <button className="btn gold sm" onClick={() => updateServiceWorker(true)}>Actualizar</button>
      <button className="update-x" aria-label="Más tarde" onClick={() => setNeedRefresh(false)}>✕</button>
    </div>
  );
}
