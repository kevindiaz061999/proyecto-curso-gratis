// Banco CACES 2027 de Psicología y Psicología Clínica con la estructura oficial
// (Resolución 139-SO-24-CACES-2026): 32 % intervenciones clínicas, 23 % evaluación,
// 20 % psicopatología, 16 % intervenciones psicosociales, 9 % ética y marco legal.
// Uso: node scripts/psicologia-caces.mjs → supabase/seed/psicologia-caces-2027.sql
import fs from 'node:fs';
import { PSI, PSC } from '../data-src/psicologia-ia.mjs';
import psiA from '../data-src/psi-caces-a.mjs';
import psiB from '../data-src/psi-caces-b.mjs';
import pscA from '../data-src/psc-caces-a.mjs';
import pscB from '../data-src/psc-caces-b.mjs';

export const COMP = {
  I: 'Intervenciones clínicas y fundamentos de psicoterapia',
  E: 'Evaluación psicológica y psicodiagnóstico',
  P: 'Fundamentos de psicopatología',
  S: 'Intervenciones psicosociales',
  D: 'Ética, deontología y marco legal'
};
const ORDER = ['I', 'E', 'P', 'S', 'D'];
const PLAN = { I: [16, 16], E: [12, 11], P: [20], S: [16], D: [9] }; // minis por componente (suman 100)

// Componentes del primer lote → estructura oficial
const OLD = {
  'Intervención psicológica': 'I', 'Psicoterapia e intervención clínica': 'I',
  'Evaluación psicológica': 'E', 'Psicodiagnóstico y evaluación clínica': 'E',
  'Psicopatología': 'P', 'Psicopatología clínica': 'P', 'Procesos psicológicos y desarrollo humano': 'P', 'Neuropsicología y psicofarmacología': 'P',
  'Psicología social, comunitaria y de la salud': 'S', 'Salud mental comunitaria y atención primaria': 'S',
  'Ética, legislación e investigación': 'D', 'Ética, legislación e investigación clínica': 'D'
};

const BIB = {
  DSM: 'American Psychiatric Association. (2022). Manual diagnóstico y estadístico de los trastornos mentales, DSM-5-TR. Editorial Médica Panamericana.',
  KAP: 'Sadock, B., Sadock, V. y Ruiz, P. (2015). Kaplan & Sadock. Sinopsis de psiquiatría (11.ª ed.). Wolters Kluwer.',
  CTC: 'Caballo, V. (Comp.). (2008). Manual de técnicas de terapia y modificación de conducta. Siglo XXI.',
  BEC: 'Beck, J. S. (2021). Terapia cognitiva conductual: conceptos básicos y profundización (3.ª ed.). Gedisa.',
  FER: 'Fernández-Ballesteros, R. (2013). Evaluación psicológica: conceptos, métodos y estudio de casos (2.ª ed.). Pirámide.',
  FEP: 'Feixas, G. y Miró, M. T. (1993). Aproximaciones a la psicoterapia: una introducción a los tratamientos psicológicos. Paidós.',
  HAY: 'Hayes, S., Strosahl, K. y Wilson, K. (2014). Terapia de aceptación y compromiso. Desclée de Brouwer.',
  MR: 'Miller, W. y Rollnick, S. (2015). La entrevista motivacional (3.ª ed.). Paidós.',
  YAL: 'Yalom, I. y Leszcz, M. (2005). The theory and practice of group psychotherapy (5.ª ed.). Basic Books.',
  MIN: 'Minuchin, S. y Fishman, H. C. (2004). Técnicas de terapia familiar. Paidós.',
  LIN: 'Linehan, M. (2003). Manual de tratamiento de los trastornos de personalidad límite. Paidós.',
  SLA: 'Slaikeu, K. (1996). Intervención en crisis: manual para práctica e investigación (2.ª ed.). Manual Moderno.',
  MON: 'Montero, M. (2004). Introducción a la psicología comunitaria. Paidós.',
  STA: 'Stahl, S. (2014). Psicofarmacología esencial de Stahl (4.ª ed.). Aula Médica.',
  LEZ: 'Lezak, M. et al. (2012). Neuropsychological assessment (5.ª ed.). Oxford University Press.',
  WIS: 'Wechsler, D. (2012). WAIS-IV: Escala de inteligencia de Wechsler para adultos. Manual técnico y de interpretación. Pearson.',
  OMS: 'Organización Mundial de la Salud. (2016). Guía de intervención mhGAP para los trastornos mentales, neurológicos y por consumo de sustancias (versión 2.0).',
  IASC: 'Comité Permanente entre Organismos (IASC). (2007). Guía del IASC sobre salud mental y apoyo psicosocial en emergencias humanitarias y catástrofes.',
  MSP: 'Ministerio de Salud Pública del Ecuador. (2014). Modelo de Atención de Salud Mental en el marco del Modelo de Atención Integral de Salud (MAIS-FCI).',
  APA: 'American Psychological Association. (2017). Ethical principles of psychologists and code of conduct.',
  CNA: 'Congreso Nacional del Ecuador. (2003). Código de la Niñez y Adolescencia.'
};

const q = (s) => (s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);
const arr = (a) => `array[${a.map(q).join(',')}]::text[]`;
const out = [];
const ops = { updates: [], questions: [], sims: [] };

// Mezcla estable: la respuesta correcta queda en posiciones distintas
const place = (opts, k, i) => {
  const target = (i * 7 + 3) % opts.length;
  const o = opts.slice();
  [o[k], o[target]] = [o[target], o[k]];
  return [o, target];
};

for (const [career, old, fresh] of [['psi', PSI, [...psiA, ...psiB]], ['psc', PSC, [...pscA, ...pscB]]]) {
  const P = career.toUpperCase();
  const byComp = { I: [], E: [], P: [], S: [], D: [] };
  // 1) Preguntas del primer lote: componente oficial, publicadas y sin la marca de borrador
  old.forEach(([comp], i) => {
    const id = `${P}-${String(i + 1).padStart(4, '0')}`;
    const c = OLD[comp];
    if (!c) throw new Error(`Componente sin mapear: ${comp}`);
    byComp[c].push(id);
    ops.updates.push({ id, component: COMP[c] });
    out.push(`update public.questions set component = ${q(COMP[c])}, status = 'published', source = 'meducators-2027', feedback = replace(feedback, '<p><small><b>Fuente:</b> MEDUCATORS · borrador IA, pendiente de revisión docente</small></p>', '<p><small><b>Componente CACES:</b> ${COMP[c]}</small></p>'), updated_at = now() where id = ${q(id)};`);
  });
  // 2) Preguntas nuevas
  fresh.forEach(([c, tema, stem, opts, k, just, tip, bib], j) => {
    const id = `${P}-${String(old.length + j + 1).padStart(4, '0')}`;
    if (!COMP[c] || !BIB[bib] || opts.length !== 4) throw new Error(`Revisar ${id}`);
    const [o, kk] = place(opts, k, j);
    byComp[c].push(id);
    const fb = `<p><b>✅ Justificación:</b> ${just}</p><p><b>💡 Tip MEDUCATORS:</b> ${tip}</p><p><small><b>Componente CACES:</b> ${COMP[c]} · <b>Tema:</b> ${tema}</small></p><p><small><b>📚 Bibliografía:</b> ${BIB[bib]}</small></p>`;
    ops.questions.push({ id, career, component: COMP[c], stem: `<p>${stem}</p>`, options: o, answer: kk, feedback: fb, status: 'published', source: 'meducators-2027' });
    out.push(`insert into public.questions (id, career, component, stem, options, answer, feedback, status, source) values (${q(id)}, ${q(career)}, ${q(COMP[c])}, ${q(`<p>${stem}</p>`)}, ${q(JSON.stringify(o))}::jsonb, ${kk}, ${q(fb)}, 'published', 'meducators-2027') on conflict (id) do update set component = excluded.component, stem = excluded.stem, options = excluded.options, answer = excluded.answer, feedback = excluded.feedback, status = 'published', source = excluded.source, updated_at = now();`);
  });
  // 3) Simulacro General 1 (100 preguntas con la ponderación oficial) y minis por componente
  const gen = [], minis = [];
  for (const c of ORDER) {
    const ids = byComp[c];
    const need = PLAN[c].reduce((a, b) => a + b, 0);
    if (ids.length !== need) throw new Error(`${career} ${c}: ${ids.length} preguntas, se esperaban ${need}`);
    gen.push(...ids);
    let at = 0;
    PLAN[c].forEach((n, m) => {
      minis.push({ comp: COMP[c], name: `${COMP[c]}${PLAN[c].length > 1 ? ` · Mini ${m + 1}` : ' · Mini'}`, ids: ids.slice(at, at + n) });
      at += n;
    });
  }
  ops.sims.push({ slug: `${career}-gen-1`, career, kind: 'general', name: 'Simulacro General 1', component: null, time_seconds: 9600, hard: false, question_ids: gen, sort: 1, published: true });
  out.push(`insert into public.simulacros (slug, career, kind, name, time_seconds, hard, question_ids, sort, published) values (${q(`${career}-gen-1`)}, ${q(career)}, 'general', 'Simulacro General 1', 9600, false, ${arr(gen)}, 1, true) on conflict (slug) do update set question_ids = excluded.question_ids, published = true;`);
  minis.forEach((s, i) => {
    ops.sims.push({ slug: `${career}-mini-${i + 1}`, career, kind: 'mini', name: s.name, component: s.comp, time_seconds: s.ids.length * 96, hard: false, question_ids: s.ids, sort: i + 1, published: true });
    out.push(`insert into public.simulacros (slug, career, kind, name, component, time_seconds, question_ids, sort, published) values (${q(`${career}-mini-${i + 1}`)}, ${q(career)}, 'mini', ${q(s.name)}, ${q(s.comp)}, ${s.ids.length * 96}, ${arr(s.ids)}, ${i + 1}, true) on conflict (slug) do update set name = excluded.name, component = excluded.component, time_seconds = excluded.time_seconds, question_ids = excluded.question_ids, published = true;`);
  });
  console.log(career, Object.fromEntries(ORDER.map((c) => [c, byComp[c].length])), 'minis', minis.length);
}

fs.mkdirSync('supabase/seed', { recursive: true });
fs.writeFileSync('supabase/seed/psicologia-caces-2027.sql', out.join('\n') + '\n');
if (process.env.OPS) fs.writeFileSync(process.env.OPS, JSON.stringify(ops));
console.log('supabase/seed/psicologia-caces-2027.sql', out.length, 'sentencias');
