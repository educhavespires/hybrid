import { LIB_BY } from './library.js';
// Plano Hybrid — dados do treino (compartilhado pelo app)
export const START = '2026-12-21'; // segunda da semana 1
export const WEEKS = 16;
export const SCHED = ['rest', 'A', 'E', 'B', 'C', 'D', 'F']; // dom..sáb

// id, nome, inglês, séries, reps, imagem, [pesado no long], [mantém na sem. 16], dicas
export const WORKOUTS = {
  A: { title: 'Push', full: 'Treino A — Push', muscles: 'Peitoral, ombros e tríceps', dur: '55–65 min', rest: '60–120 s', ex: [
    { id: 'a1', pt: 'Supino reto', en: 'Bench Press', s: 3, r: '10', img: 'bench', cues: ['Escápulas juntas e para baixo, pés firmes no chão', 'Desça a barra até a linha do peito, cotovelos a ~45°', 'Empurre subindo sem tirar o glúteo do banco'] },
    { id: 'a2', pt: 'Supino inclinado com halteres', en: 'Incline Dumbbell Press', s: 3, r: '10', img: 'incdb', cues: ['Banco a 30°', 'Desça os halteres ao lado do peito com controle', 'Suba aproximando os halteres sem bater'] },
    { id: 'a3', pt: 'Crucifixo na máquina', en: 'Pec Deck', s: 3, r: '12', img: 'pecdeck', cues: ['Cotovelos levemente flexionados o tempo todo', 'Feche contraindo o peito e segure 1 s', 'Volte devagar até sentir o alongamento'] },
    { id: 'a4', pt: 'Desenvolvimento com halteres', en: 'Dumbbell Shoulder Press', s: 2, r: '10', img: 'dbpress', cues: ['Sentado, costas apoiadas e abdômen firme', 'Halteres na altura das orelhas', 'Suba sem travar os cotovelos'] },
    { id: 'a5', pt: 'Elevação lateral', en: 'Lateral Raise', s: 3, r: '15', img: 'lateral', cues: ['Leve inclinação do tronco à frente', 'Suba até a altura dos ombros, cotovelo guiando', 'Sem balanço — carga leve e controle'] },
    { id: 'a6', pt: 'Tríceps corda', en: 'Triceps Rope Pushdown', s: 3, r: '12', img: 'rope', cues: ['Cotovelos colados ao corpo', 'Estenda e abra a corda no final', 'Volte até 90° sem levantar os cotovelos'] },
    { id: 'a7', pt: 'Tríceps acima da cabeça na polia', en: 'Overhead Triceps Extension', s: 2, r: '12', img: 'ohtri', cues: ['De costas para a polia, tronco inclinado', 'Cotovelos apontando para frente, parados', 'Estenda totalmente e volte alongando'] },
  ]},
  B: { title: 'Pull', full: 'Treino B — Pull', muscles: 'Costas, bíceps e antebraços', dur: '50–60 min', rest: '60–120 s', ex: [
    { id: 'b1', pt: 'Puxada frontal', en: 'Lat Pulldown', s: 3, r: '12', img: 'pulldown', cues: ['Pegada um pouco mais aberta que os ombros', 'Puxe a barra até o alto do peito, peito para cima', 'Suba devagar até esticar os braços'] },
    { id: 'b2', pt: 'Remada baixa', en: 'Seated Cable Row', s: 3, r: '12', img: 'cablerow', cues: ['Coluna neutra, joelhos levemente flexionados', 'Puxe até o umbigo juntando as escápulas', 'Não balance o tronco'] },
    { id: 'b3', pt: 'Remada unilateral com halteres', en: 'One Arm Dumbbell Row', s: 3, r: '10', img: 'dbrow', cues: ['Mão e joelho apoiados no banco, costas retas', 'Puxe o halter em direção ao quadril', 'Desça até alongar as costas'] },
    { id: 'b4', pt: 'Face pull', en: 'Cable Face Pull', s: 2, r: '15', img: 'facepull', cues: ['Polia na altura do rosto, corda', 'Puxe em direção à testa abrindo os cotovelos', 'Ótimo para a saúde do ombro — carga leve'] },
    { id: 'b5', pt: 'Rosca direta', en: 'Barbell Curl', s: 3, r: '10', img: 'bbcurl', cues: ['Cotovelos fixos ao lado do corpo', 'Suba sem jogar o tronco para trás', 'Desça controlando 2 s'] },
    { id: 'b6', pt: 'Rosca martelo', en: 'Hammer Curl', s: 3, r: '12', img: 'hammer', cues: ['Palmas viradas uma para a outra', 'Suba até o ombro sem girar o punho', 'Trabalha braquial e antebraço'] },
    { id: 'b7', pt: 'Rosca inversa', en: 'Reverse Curl', s: 2, r: '12', img: 'revcurl', cues: ['Pegada pronada (palmas para baixo)', 'Punho firme, alinhado ao antebraço', 'Carga mais leve que a rosca direta'] },
  ]},
  C: { title: 'Pernas & Core', full: 'Treino C — Pernas & Core', muscles: 'Fortalecimento para corrida', dur: '55–65 min', rest: '60–120 s', ex: [
    { id: 'c1', pt: 'Leg press 45°', en: 'Leg Press', s: 3, r: '12', img: 'legpress', heavy: 1, cues: ['Pés na largura do quadril no meio da plataforma', 'Desça até ~90° sem tirar o quadril do banco', 'Não trave os joelhos no topo'] },
    { id: 'c2', pt: 'Stiff com halteres', en: 'Romanian Deadlift', s: 3, r: '10', img: 'rdl', heavy: 1, cues: ['Joelhos levemente flexionados e fixos', 'Leve o quadril para trás, halteres rente às pernas', 'Suba contraindo glúteos — coluna sempre neutra'] },
    { id: 'c3', pt: 'Subida no banco baixo', en: 'Step Up', s: 2, r: '10/perna', img: 'stepup', heavy: 1, cues: ['Banco na altura do joelho ou abaixo', 'Empurre com o pé de cima, sem impulsar o de baixo', 'Joelho alinhado com o pé'] },
    { id: 'c4', pt: 'Mesa flexora', en: 'Lying Leg Curl', s: 3, r: '12', img: 'legcurl', cues: ['Quadril colado no banco', 'Flexione até o máximo e segure 1 s', 'Desça devagar'] },
    { id: 'c5', pt: 'Cadeira abdutora', en: 'Hip Abduction', s: 2, r: '15', img: 'abductor', cues: ['Costas apoiadas', 'Abra as pernas com controle', 'Fortalece o glúteo médio — protege o joelho na corrida'] },
    { id: 'c6', pt: 'Panturrilha em pé', en: 'Standing Calf Raise', s: 3, r: '15', img: 'calf', keep: 1, cues: ['Calcanhar desce abaixo da plataforma', 'Suba na ponta dos pés e segure 1 s', 'Amplitude completa'] },
    { id: 'c7', pt: 'Elevação tibial', en: 'Tibialis Raise', s: 2, r: '15', img: 'tibialis', keep: 1, cues: ['Costas na parede, calcanhares ~30 cm à frente', 'Levante a ponta dos pés o máximo possível', 'Previne canelite'] },
    { id: 'c8', pt: 'Abdominal na polia', en: 'Cable Crunch', s: 3, r: '15', img: 'cablecrunch', keep: 1, cues: ['Ajoelhado, corda ao lado da cabeça', 'Enrole o tronco levando os cotovelos aos joelhos', 'O quadril fica parado'] },
    { id: 'c9', pt: 'Prancha abdominal', en: 'Plank', s: 3, r: '30 s', img: 'plank', keep: 1, cues: ['Cotovelos abaixo dos ombros', 'Corpo em linha reta, glúteo contraído', 'Respire — não prenda o ar'] },
  ]},
  D: { title: 'Upper', full: 'Treino D — Upper', muscles: 'Braços e estética', dur: '50–60 min', rest: '60–90 s', ex: [
    { id: 'd1', pt: 'Supino inclinado', en: 'Incline Press', s: 3, r: '12', img: 'incbb', cues: ['Banco a 30°', 'Barra desce na parte alta do peito', 'Escápulas presas no banco'] },
    { id: 'd2', pt: 'Remada na máquina', en: 'Machine Row', s: 3, r: '12', img: 'machrow', cues: ['Peito apoiado', 'Puxe com os cotovelos, juntando escápulas', 'Volte alongando'] },
    { id: 'd3', pt: 'Elevação lateral', en: 'Lateral Raise', s: 3, r: '15', img: 'lateral', cues: ['Suba até a altura dos ombros', 'Controle na descida', 'Sem balanço'] },
    { id: 'd4', pt: 'Rosca Scott', en: 'Preacher Curl', s: 3, r: '12', img: 'preacher', cues: ['Axilas encaixadas no banco', 'Não estenda 100% embaixo com carga alta', 'Suba contraindo o bíceps'] },
    { id: 'd5', pt: 'Tríceps na polia', en: 'Triceps Pushdown', s: 3, r: '12', img: 'pushdown', cues: ['Cotovelos fixos', 'Estenda totalmente', 'Tronco levemente inclinado'] },
    { id: 'd6', pt: 'Rosca alternada', en: 'Alternating Dumbbell Curl', s: 2, r: '12', img: 'altcurl', cues: ['Gire o punho ao subir (supinação)', 'Um braço de cada vez', 'Sem balanço do tronco'] },
    { id: 'd7', pt: 'Tríceps corda', en: 'Rope Pushdown', s: 2, r: '15', img: 'rope', cues: ['Abra a corda no final', 'Cotovelos colados', 'Ritmo controlado'] },
    { id: 'd8', pt: 'Abdominal reverso', en: 'Reverse Crunch', s: 3, r: '15', img: 'revcrunch', cues: ['Deitado, mãos ao lado do corpo', 'Leve os joelhos ao peito tirando o quadril do chão', 'Desça devagar'] },
  ]},
};

// [terça, longão km, rótulo]
export const RUNS = [
  ['30 min leve (readaptação)', 6], ['30 min leve (readaptação)', 6.5],
  ["10' leve + 5×(2' moderado / 2' trote) + 10'", 7], ['30 min leve', 6, 'Recuperação'],
  ["10' + 6×(2' moderado / 2' trote) + 10'", 7.5], ["10' + 6×(3' moderado / 2' trote) + 10'", 8],
  ["10' + 5×(4' moderado / 2' trote) + 10'", 9], ['30 min leve', 7, 'Recuperação'],
  ["10' + 4×1 km no limiar (2' trote) + 10'", 10], ["10' + 20' contínuos no limiar + 10'", 12],
  ["10' + 5×1 km no limiar (2' trote) + 10'", 14], ['35 min leve', 10, 'Recuperação'],
  ["10' + 2×12' no limiar (3' trote) + 10'", 16], ["10' + 6×1 km no limiar (2' trote) + 10'", 18],
  ["10' + 15' no limiar + 10'", 12, 'Polimento'], ['25 min leve + 4 acelerações de 20"', 21, 'Prova'],
];

export const PACES = {
  leve: { v: '5:45–6:25', l: 'Leve', d: 'Dá pra conversar' },
  mod: { v: '5:00–5:30', l: 'Moderado', d: 'Esforço 6/10' },
  lim: { v: '4:45–5:00', l: 'Limiar', d: 'Esforço 7–8/10' },
  rec: { v: '> 6:30', l: 'Recuperação', d: 'Entre os tiros' },
};

const toLocal = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const IMG_LIB = [['bench','Supino reto'],['incdb','Supino inclinado halteres'],['incbb','Supino inclinado barra'],['pecdeck','Crucifixo máquina'],['dbpress','Desenvolvimento'],['lateral','Elevação lateral'],['rope','Tríceps corda'],['pushdown','Tríceps polia'],['ohtri','Tríceps acima da cabeça'],['pulldown','Puxada frontal'],['cablerow','Remada baixa'],['machrow','Remada máquina'],['dbrow','Remada unilateral'],['facepull','Face pull'],['bbcurl','Rosca direta'],['hammer','Rosca martelo'],['revcurl','Rosca inversa'],['preacher','Rosca Scott'],['altcurl','Rosca alternada'],['legpress','Leg press'],['rdl','Stiff'],['stepup','Step up'],['legcurl','Mesa flexora'],['abductor','Abdutora'],['calf','Panturrilha'],['tibialis','Elevação tibial'],['cablecrunch','Abdominal polia'],['revcrunch','Abdominal reverso'],['plank','Prancha']];
// sufixo das fotos do personagem escolhido: '' = Bia, '-m' = Luca
let IMG_SUF = '';
export const setImgSuffix = s => { IMG_SUF = s || ''; };
export const exImg = (e, n = 0) => e?.img ? `img/ex/${e.img}${IMG_SUF}-${n}.webp` : 'img/ui/ex-generic.svg';

// opts: { ficha, force: 'A'|'B'|'C'|'D' (treinar outra ficha neste dia), extra: [{d, id, code}] }
export function dayPlan(date, start = START, opts = {}) {
  const s = toLocal(start);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((d - s) / 864e5);
  let week = Math.floor(days / 7) + 1;
  let code = SCHED[d.getDay()];
  const base = { date: d, key: dayKey(d), week, code, before: days < 0, after: week > WEEKS };
  const F = opts.ficha || WORKOUTS;
  if (opts.force && F[opts.force]) { code = opts.force; if (week < 1) week = 3; if (week > WEEKS) week = 3; return gymDay({ ...base, code, week, forced: true }, F, opts.extra); }
  if (base.before || base.after) return { ...base, kind: 'none', extra: opts.extra };
  if (code === 'rest') return { ...base, kind: 'rest', title: 'Descanso', extra: opts.extra };
  const run = RUNS[week - 1];
  if (code === 'E') {
    const paces = /limiar/.test(run[0]) ? ['lim', 'rec', 'leve'] : /moderado/.test(run[0]) ? ['mod', 'rec', 'leve'] : ['leve'];
    return { ...base, kind: 'run', sub: 'Qualidade', title: 'Treino E — Corrida', desc: run[0], paces, km: null };
  }
  if (code === 'F') {
    const race = run[2] === 'Prova';
    return { ...base, kind: 'run', sub: race ? 'Prova' : 'Longão', title: race ? 'Meia maratona — 21 km' : `Longão de ${String(run[1]).replace('.', ',')} km`,
      desc: race ? 'Comece a 5:45–6:00/km nos primeiros 10 km e só acelere depois do km 15 se estiver bem.' : `Corrida contínua em ritmo leve. 5 min de caminhada/trote antes e depois.${run[2] ? ' Semana de ' + run[2].toLowerCase() + '.' : ''}`,
      paces: ['leve'], km: run[1], fuel: run[1] > 12 };
  }
  return gymDay(base, F, opts.extra);
}
function adjust(e, week, code) {
  let s = +e.s || 1, note = '';
  if (week <= 2) s = Math.min(s, 2);
  if (e.heavy && [11, 13, 14].includes(week)) { s = Math.min(s, 2); note = 'Semana de longão: pare 3–4 repetições antes da falha'; }
  return { ...e, sets: s, note };
}
function gymDay(base, F, extra = []) {
  const { week, code } = base, w = F[code] || WORKOUTS[code];
  const ex = w.ex.filter(e => !(week === 16 && code === 'C' && !e.keep && !base.forced)).map(e => adjust(e, week, code));
  for (const x of extra || []) {
    const src = (F[x.code] || WORKOUTS[x.code])?.ex.find(e => e.id === x.id); if (!src) continue;
    const [, m, dd] = x.d.split('-');
    ex.push({ ...adjust(src, week, x.code), id: `x_${x.d}_${x.id}`, from: x, note: `Compensação de ${dd}/${m} (Treino ${x.code})` });
  }
  return { ...base, kind: 'gym', title: w.full, short: w.title, muscles: w.muscles, dur: w.dur, rest: w.rest, ex,
    tip: base.forced ? 'Ficha escolhida para hoje.' : week <= 2 ? 'Semana de readaptação: só 2 séries por exercício.' : week === 16 && code === 'C' ? 'Semana da prova: só panturrilha, tibial e core, tudo leve.' : 'Pare com 2–3 repetições na reserva.' };
}

// Cardápio: rotação por dia
const PROT = [['Frango grelhado', '200 g'], ['Carne moída de patinho', '180 g'], ['Tilápia grelhada', '220 g'], ['Lombo suíno', '180 g'], ['Sobrecoxa sem pele', '200 g'], ['Bife de alcatra', '180 g'], ['Omelete de 4 ovos + atum', '1 porção']];
const CARB = [['Arroz', '150 g (5 colheres)'], ['Batata cozida', '250 g'], ['Macarrão', '150 g cozido'], ['Mandioca cozida', '200 g'], ['Arroz', '150 g (5 colheres)'], ['Batata-doce', '250 g'], ['Arroz', '150 g (5 colheres)']];
export function menu(p) {
  const type = p.kind === 'rest' || p.kind === 'none' ? 'rest' : p.kind === 'run' && p.fuel ? 'long' : p.kind === 'run' ? 'run' : 'gym';
  const T = { gym: ['Dia de musculação', '2.500–2.700', 150, 300], run: ['Dia de corrida', '2.500–2.700', 150, 320], long: ['Dia de longão', '2.700–3.000', 150, 400], rest: ['Dia de descanso', '2.200–2.400', 150, 220] }[type];
  const i = Math.abs(Math.floor(p.date / 864e5)) % 7;
  const [a, b] = [PROT[i], PROT[(i + 3) % 7]], [c1, c2] = [CARB[i], CARB[(i + 2) % 7]];
  const meals = [
    { id: 'm0', t: 'Refeição 1', when: 'Manhã / almoço', p: 40, items: ['3 ovos mexidos + 2 fatias de pão integral', `${a[0]} — ${a[1]}`, `${c1[0]} — ${c1[1]} + 1 concha de feijão`, 'Salada à vontade + 1 colher de azeite'] },
    type === 'long'
      ? { id: 'm1', t: 'Pré-longão', when: '1h30–2h antes', p: 10, items: ['2 fatias de pão com mel ou geleia', '1 banana', 'Café, se costuma tomar'] }
      : { id: 'm1', t: 'Lanche pré-treino', when: '1h antes', p: 15, items: ['Iogurte natural 170 g + 40 g de aveia', '1 banana ou outra fruta'] },
    { id: 'm2', t: 'Refeição 2', when: 'Noite', p: 55, items: [`${b[0]} — ${b[1]}`, `${c2[0]} — ${c2[1]}${type === 'rest' ? ' (porção menor)' : ''}`, 'Legumes refogados ou salada', '1 fruta de sobremesa'] },
    { id: 'm3', t: type === 'rest' ? 'Lanche da tarde' : 'Pós-treino', when: type === 'rest' ? 'Tarde' : 'Até 1h depois', p: 35, items: ['Whey 30 g ou 2 copos de leite', '1 colher de pasta de amendoim', type === 'gym' || type === 'rest' ? '1 fruta' : '1 pão ou tapioca para repor carboidrato'] },
  ];
  return { type, label: T[0], kcal: T[1], prot: T[2], carb: T[3], meals, during: type === 'long' ? 'Durante: 1 gel ou carboidrato a cada 40–45 min, com água.' : '' };
}

// Músculos trabalhados por foto/exercício: [principais, secundários]
export const IMG_MUS = {
  bench: [['peitoral'], ['triceps', 'deltoides']], incdb: [['peitoral', 'deltoides'], ['triceps']], incbb: [['peitoral', 'deltoides'], ['triceps']],
  pecdeck: [['peitoral'], ['deltoides']], dbpress: [['deltoides'], ['triceps', 'trapezio']], lateral: [['deltoides'], ['trapezio']],
  rope: [['triceps'], ['antebraco']], pushdown: [['triceps'], ['antebraco']], ohtri: [['triceps'], ['deltoides']],
  pulldown: [['dorsais'], ['biceps', 'costas_medias']], cablerow: [['costas_medias', 'dorsais'], ['biceps', 'lombar']], machrow: [['costas_medias', 'dorsais'], ['biceps']],
  dbrow: [['dorsais', 'costas_medias'], ['biceps', 'lombar']], facepull: [['deltoides', 'costas_medias'], ['trapezio']],
  bbcurl: [['biceps'], ['antebraco']], hammer: [['biceps', 'antebraco'], []], revcurl: [['antebraco'], ['biceps']], preacher: [['biceps'], ['antebraco']], altcurl: [['biceps'], ['antebraco']],
  legpress: [['quadriceps', 'gluteos'], ['posteriores', 'adutores']], rdl: [['posteriores', 'gluteos'], ['lombar', 'antebraco']],
  stepup: [['quadriceps', 'gluteos'], ['gluteo_medio', 'panturrilha']], legcurl: [['posteriores'], ['panturrilha']],
  abductor: [['gluteo_medio'], ['gluteos']], calf: [['panturrilha'], []], tibialis: [['tibial'], []],
  cablecrunch: [['abdomen'], ['obliquos']], revcrunch: [['abdomen'], ['obliquos']], plank: [['abdomen', 'obliquos'], ['lombar', 'deltoides']],
};
export const musclesOf = e => { if (e?.mus) return [e.mus.p || [], e.mus.s || []]; if (IMG_MUS[e?.img]) return IMG_MUS[e.img]; const l = LIB_BY[e?.lib]; return l ? [l.p, l.s] : [[], []]; };
// texto de início/fim do movimento (biblioteca ou exercício criado pelo usuário)
export const howTo = e => { const l = LIB_BY[e?.lib] || LIB_BY[e?.img]; return { a: e?.a || l?.a || '', b: e?.b || l?.b || '' }; };
