import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase.js';
import { careerOf } from '../lib/config.js';

// Cartel imprimible (A4) con QR para el stand de las MEDUCATORS Ferias
export default function Poster() {
  const { id } = useParams();
  const general = id === 'registro';
  const [contest, setContest] = useState(null);
  const [qr, setQr] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (general) return;
    supabase.from('contests').select('id,code,title,career,mode,question_ids,seconds_per_q,state').eq('id', id).maybeSingle()
      .then(({ data }) => (data ? setContest(data) : setErr('Este concurso no existe.')));
  }, [id, general]);

  const url = general ? `${location.origin}/registro?ref=stand`
    : contest ? `${location.origin}/jugar?code=${contest.code}&c=${contest.career}` : '';

  useEffect(() => {
    if (url) QRCode.toDataURL(url, { width: 900, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b2a4a' } }).then(setQr);
  }, [url]);

  if (err) return <div className="wrap"><p className="err">{err}</p><Link to="/admin/ferias">← Volver</Link></div>;
  if (!qr) return <div className="wrap"><p className="loading"><span className="spinner" />Preparando cartel…</p></div>;
  const c = contest && careerOf(contest.career);

  return (
    <div className="poster-page">
      <div className="poster-tools no-print">
        <Link to="/admin/ferias" className="btn ghost sm">← Volver</Link>
        <span className="small muted">Tamaño A4 vertical. En la ventana de impresión elige “Sin márgenes” o “Ajustar a la página”.</span>
        <button className="btn sm" onClick={() => window.print()}>Imprimir</button>
      </div>

      <article className="poster">
        <header className="po-head">
          <img src="/logo.png" alt="MEDUCATORS" />
          <span>MEDUCATORS Ferias</span>
        </header>

        <div className="po-title">
          {general ? <>
            <p className="po-eyebrow">Simulacros CACES 2027 gratis</p>
            <h1>Escanea y crea tu cuenta</h1>
            <p className="po-sub">Simulacros, juegos, ranking por universidad y sorteo de becas.</p>
          </> : <>
            <p className="po-eyebrow">{contest.mode === 'libre' ? 'Concurso · juega cuando quieras' : 'Concurso en vivo'}{c ? ` · ${c.name}` : ''}</p>
            <h1>{contest.title}</h1>
            <p className="po-sub">{contest.question_ids.length} preguntas tipo CACES · {contest.seconds_per_q} s cada una · premios para el podio</p>
          </>}
        </div>

        <div className="po-qr">
          <img src={qr} alt={`Código QR: ${url}`} />
        </div>

        {!general && <div className="po-code"><span>o entra a <b>{location.host}/jugar</b> con el código</span><strong>{contest.code}</strong></div>}

        <ol className="po-steps">
          <li><b>1</b><span>Escanea el código con la cámara de tu celular</span></li>
          <li><b>2</b><span>Crea tu cuenta gratis en 1 minuto (o entra si ya tienes)</span></li>
          <li><b>3</b><span>{general ? 'Empieza a practicar para el CACES 2027' : contest.mode === 'libre' ? 'Responde las preguntas cuando quieras. ¡Los ganadores se anuncian al cierre!' : '¡Listo! Mira la pantalla y responde rápido para subir al podio'}</span></li>
        </ol>

        <footer className="po-foot">
          <span>@meducators</span>
          <span>{location.host}</span>
        </footer>
      </article>
    </div>
  );
}
