// Datos fijos de la marca. Cambia aquí teléfonos, enlaces y textos generales.
export const SITE = 'https://meducators.pro';
export const WA = '+593 96 705 4126';
export const waLink = (text) => 'https://wa.me/593967054126?text=' + encodeURIComponent(text);
export const shareLink = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

export const CAREERS = [
  { code: 'med', name: 'Medicina', color: '#006192', color2: '#003D8F', icon: '🩺', tag: 'Medicina Interna, Pediatría, Gíneco-Obstetricia, Cirugía y más' },
  { code: 'enf', name: 'Enfermería', color: '#006192', color2: '#003D8F', icon: '💉', tag: 'Fundamentos, cuidado del adulto, materno-infantil y comunitario' },
  { code: 'odo', name: 'Odontología', color: '#006192', color2: '#003D8F', icon: '🦷', tag: 'Operatoria, endodoncia, periodoncia, cirugía y más' },
  { code: 'psi', name: 'Psicología', color: '#006192', color2: '#003D8F', icon: '🧠', tag: 'Intervención clínica, evaluación, psicopatología, intervención psicosocial y ética' },
  { code: 'psc', name: 'Psicología Clínica', color: '#006192', color2: '#003D8F', icon: '💬', tag: 'Psicoterapia, psicodiagnóstico, psicopatología, intervención psicosocial y ética' }
];
// Grupos de WhatsApp por carrera (repaso, avisos y simuladores). null = aún no hay grupo
export const WA_GROUPS = {
  med: 'https://chat.whatsapp.com/DeYicCESDn2IsK1KhyJUEZ',
  enf: 'https://chat.whatsapp.com/IXmPn1HQssqILkpmHPOy58',
  odo: 'https://chat.whatsapp.com/HzF2csHZBDjAeXLeJ5H01d',
  psi: 'https://chat.whatsapp.com/H1BiWGUdO5891IX4gew0kt',
  psc: 'https://chat.whatsapp.com/H1BiWGUdO5891IX4gew0kt'
};
export const careerOf = (code) => CAREERS.find((c) => c.code === code);

export const CACES_FECHAS = ['Mayo 2027', 'Octubre 2027', 'Aún no sé'];
// Mes aproximado de cada convocatoria, solo para la cuenta regresiva
export const CACES_MES = { 'Mayo 2027': new Date(2027, 4, 1), 'Octubre 2027': new Date(2027, 9, 1) };

export const SEMESTRES = ['1.º–6.º semestre', '7.º semestre', '8.º semestre', '9.º semestre', '10.º semestre', 'Internado', 'Año rural', 'Ya me gradué'];

export const UNIS = ['Universidad Central del Ecuador (UCE)', 'Pontificia Universidad Católica del Ecuador (PUCE)', 'Universidad de las Américas (UDLA)', 'Universidad San Francisco de Quito (USFQ)', 'Universidad UTE', 'Universidad Internacional del Ecuador (UIDE)', 'Universidad Nacional de Chimborazo (UNACH)', 'Escuela Superior Politécnica de Chimborazo (ESPOCH)', 'Universidad de Cuenca', 'Universidad Católica de Cuenca (UCACUE)', 'Universidad del Azuay', 'Universidad de Guayaquil (UG)', 'Universidad Católica de Santiago de Guayaquil (UCSG)', 'Universidad de Especialidades Espíritu Santo (UEES)', 'Universidad Estatal de Milagro (UNEMI)', 'Universidad Técnica de Manabí (UTM)', 'Universidad Laica Eloy Alfaro de Manabí (ULEAM)', 'Universidad Técnica de Ambato (UTA)', 'Universidad Regional Autónoma de los Andes (UNIANDES)', 'Universidad Técnica Particular de Loja (UTPL)', 'Universidad Nacional de Loja (UNL)', 'Universidad Técnica de Machala (UTMACH)', 'Universidad Técnica del Norte (UTN)', 'Universidad Técnica de Babahoyo (UTB)', 'Universidad Técnica Estatal de Quevedo (UTEQ)', 'Universidad Estatal Península de Santa Elena (UPSE)', 'Universidad Politécnica Estatal del Carchi (UPEC)', 'Universidad Técnica Luis Vargas Torres de Esmeraldas (UTELVT)', 'Universidad Estatal Amazónica (UEA)', 'Universidad Estatal de Bolívar (UEB)', 'Universidad Técnica de Cotopaxi (UTC)', 'Universidad San Gregorio de Portoviejo', 'Universidad Politécnica Salesiana (UPS)', 'Universidad Tecnológica Indoamérica', 'Universidad Casa Grande'];
