import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from './config.js';
import { dayPlan, menu, RUNS, PACES, WEEKS, START, dayKey } from './plan.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
const ICON = {
  check: '<svg viewBox="0 0 24 24" class="i"><path d="m5 12 5 5 9-10"/></svg>',
  clock: '<svg viewBox="0 0 24 24" class="i"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" class="i"><path d="M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  run: '<svg viewBox="0 0 24 24" class="i"><circle cx="15" cy="4" r="2"/><path d="m8 21 3-6 3 3v4M6 12l3-4 4 1 3 4h3M11 15l1-6"/></svg>',
  dumb: '<svg viewBox="0 0 24 24" class="i"><path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/></svg>',
  send: '<svg viewBox="0 0 24 24" class="i"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" class="i"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
};
const fmtPace = s => !isFinite(s) || s <= 0 || s > 1800 ? '–:––' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const fmtTime = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const km = m => (m / 1000).toFixed(2).replace('.', ',');
const toast = (t, ms = 2400) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms); };
const vibrate = p => { try { navigator.vibrate?.(p) } catch {} };

let user = null, profile = null, sel = new Date(), checks = {}, acts = [], view = 'today';
sel.setHours(0, 0, 0, 0);

/* ================= BOOT / AUTH ================= */
async function boot() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const { data: { session } } = await sb.auth.getSession();
  $('#boot').hidden = true;
  if (!session) return showAuth();
  user = session.user;
  if (ls.get('hy-bio') && !sessionStorage.getItem('hy-unlocked')) return showLock();
  start();
}
function showAuth() { $('#auth').hidden = false; $('#app').hidden = true; $('#lock').hidden = true; }
let signup = false;
$('#authToggle').onclick = () => {
  signup = !signup;
  $('#authTitle').textContent = signup ? 'Crie sua conta' : 'Entre para treinar';
  $('#authBtn').textContent = signup ? 'Criar conta' : 'Entrar';
  $('#authToggle').textContent = signup ? 'Já tenho conta — entrar' : 'Ainda não tenho conta — criar';
  $('#authPass').autocomplete = signup ? 'new-password' : 'current-password';
};
$('#authForm').onsubmit = async e => {
  e.preventDefault(); $('#authErr').textContent = ''; $('#authBtn').disabled = true;
  const email = $('#authEmail').value.trim(), password = $('#authPass').value;
  const r = signup ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
  $('#authBtn').disabled = false;
  if (r.error) { $('#authErr').textContent = traduz(r.error.message); return; }
  if (signup && !r.data.session) { $('#authErr').textContent = 'Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.'; return; }
  user = r.data.user; sessionStorage.setItem('hy-unlocked', '1'); $('#auth').hidden = true; start();
};
const traduz = m => /Invalid login/i.test(m) ? 'E-mail ou senha incorretos.' : /registered/i.test(m) ? 'Esse e-mail já tem conta. Entre.' : /Email not confirmed/i.test(m) ? 'Confirme seu e-mail pelo link que enviamos.' : m;

/* ================= FACE ID (WebAuthn) ================= */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function bioAvailable() { try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } }
async function bioEnable() {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Hybrid', id: location.hostname },
    user: { id: new TextEncoder().encode(user.id), name: user.email, displayName: profile?.name || user.email },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000 } });
  ls.set('hy-bio', b64(cred.rawId));
}
async function bioCheck() {
  const id = ls.get('hy-bio');
  await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname,
    allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 } });
}
function showLock() { $('#lock').hidden = false; $('#app').hidden = true; }
$('#unlockBtn').onclick = async () => {
  $('#lockErr').textContent = '';
  try { await bioCheck(); sessionStorage.setItem('hy-unlocked', '1'); $('#lock').hidden = true; start(); }
  catch { $('#lockErr').textContent = 'Não foi possível confirmar. Tente de novo ou use a senha.'; }
};
$('#lockPass').onclick = async () => { await sb.auth.signOut(); localStorage.removeItem('hy-bio'); $('#lock').hidden = true; showAuth(); };

/* ================= DADOS ================= */
async function loadProfile() {
  const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  profile = data || { id: user.id, name: '', weight: 77, height: 180, start_date: START, pantry: '' };
  if (!data) await sb.from('profiles').upsert(profile);
}
async function loadChecks() {
  const { data } = await sb.from('checks').select('day,data').eq('user_id', user.id);
  checks = Object.fromEntries((data || []).map(r => [r.day, r.data || {}]));
}
let saveT = {};
function saveCheck(k) {
  clearTimeout(saveT[k]);
  saveT[k] = setTimeout(() => sb.from('checks').upsert({ user_id: user.id, day: k, data: checks[k] || {} }).then(({ error }) => error && toast('Sem conexão — tentarei de novo')), 400);
}
async function loadActs() {
  const { data } = await sb.from('activities').select('id,type,name,started_at,duration_s,distance_m,path,splits,note').eq('user_id', user.id).order('started_at', { ascending: false }).limit(100);
  acts = data || [];
}

async function start() {
  $('#app').hidden = false;
  await loadProfile();
  $('#avatarTxt').textContent = (profile.name || user.email || 'E')[0].toUpperCase();
  await Promise.all([loadChecks(), loadActs()]);
  const live = ls.get('hy-live-run'); if (live && live.distance_m > 100) { ls.set('hy-pending-run', live); } localStorage.removeItem('hy-live-run');
  const pend = ls.get('hy-pending-run'); if (pend) await saveRun(pend, true);
  go(location.hash.slice(1) || 'today');
  if (!ls.get('hy-bio-asked') && await bioAvailable()) { ls.set('hy-bio-asked', 1); setTimeout(offerBio, 1200); }
}
function offerBio() {
  openSheet(`<h2 class="disp" style="font-size:28px">Entrar com Face ID?</h2><p class="muted" style="margin:6px 0 16px">Da próxima vez o app abre com o seu rosto, sem digitar senha.</p>
  <button class="btn primary block" id="bioYes">Ativar Face ID</button><button class="btn ghost block" style="margin-top:8px" id="bioNo">Agora não</button>`);
  $('#bioYes').onclick = async () => { try { await bioEnable(); toast('Face ID ativado'); closeSheet(); } catch { toast('Não foi possível ativar agora'); } };
  $('#bioNo').onclick = closeSheet;
}

/* ================= NAVEGAÇÃO ================= */
const TITLES = { today: 'Hoje', acts: 'Atividades', food: 'Comida', coach: 'Coach', plan: 'Plano' };
function go(v) {
  if (v === 'record') return openRecorder();
  if (!TITLES[v]) v = 'today';
  view = v;
  document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#barTitle').textContent = TITLES[v];
  $('#coachComposer')?.toggleAttribute('hidden', v !== 'coach');
  ({ today: renderToday, acts: renderActs, food: renderFood, coach: renderCoach, plan: renderPlan })[v]();
  history.replaceState(null, '', '#' + v); scrollTo(0, 0);
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => go(b.dataset.v));
$('#openProfile').onclick = openProfile;

/* ================= HOJE ================= */
const planFor = d => dayPlan(d, profile?.start_date || START);
function dayDone(p) {
  const c = checks[p.key] || {};
  if (p.kind === 'gym') return p.ex.length && p.ex.every(e => (c[e.id] || 0) >= e.sets);
  if (p.kind === 'run') return !!c.run;
  return false;
}
function progress(p) {
  const c = checks[p.key] || {};
  if (p.kind === 'gym') { const t = p.ex.reduce((a, e) => a + e.sets, 0), d = p.ex.reduce((a, e) => a + Math.min(c[e.id] || 0, e.sets), 0); return t ? d / t : 0; }
  if (p.kind === 'run') return c.run ? 1 : 0;
  return 0;
}
function weekStrip() {
  const monday = new Date(sel); monday.setDate(sel.getDate() - ((sel.getDay() + 6) % 7));
  return `<div class="week">${Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); const p = planFor(d);
    const cls = [p.key === dayKey(sel) ? 'sel' : '', p.kind === 'gym' ? 't-gym' : p.kind === 'run' ? 't-run' : '', dayDone(p) ? 'done' : ''].join(' ');
    return `<button class="${cls}" data-d="${p.key}" aria-label="${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })}"><small>${d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small><b>${d.getDate()}</b><i></i></button>`; }).join('')}</div>`;
}
function ring(pct) { const c = 2 * Math.PI * 26; return `<svg class="ring" viewBox="0 0 64 64"><circle class="bgc" cx="32" cy="32" r="26"/><circle class="fgc" cx="32" cy="32" r="26" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${Math.round(pct * 100)}%</text></svg>`; }

function renderToday() {
  const p = planFor(sel), c = checks[p.key] || {}, isToday = p.key === dayKey(new Date());
  const dl = sel.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  let h = weekStrip();
  if (p.kind === 'none') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/hero-run.svg" alt=""><div class="in"><span class="chip">${p.before ? 'Em breve' : 'Concluído'}</span><h2>${p.before ? 'Seu plano começa<br>segunda, 21/12' : 'Plano de 16 semanas<br>concluído'}</h2><p>${p.before ? 'Toque nos dias acima para ver os treinos.' : 'Converse com o Coach para montar o próximo ciclo.'}</p></div></div>`;
    h += quickCards();
  } else if (p.kind === 'rest') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/rest.svg" alt=""><div class="in"><span class="chip">Semana ${p.week} · ${esc(dl)}</span><h2>Dia de<br>descanso</h2><p>Durma bem, beba água e, se quiser, caminhe leve por 20–30 min.</p></div></div>` + quickCards();
  } else if (p.kind === 'run') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/hero-run.svg" alt=""><div class="in"><span class="chip">Semana ${p.week} · ${esc(p.sub)}</span><h2>${esc(p.title)}</h2><p>${esc(dl)}</p></div></div>
    <div class="card"><p style="font-weight:600">${esc(p.desc)}</p>${p.fuel ? '<p class="muted" style="margin-top:6px">Leve água e 1 gel ou carboidrato a cada 40–45 min.</p>' : ''}</div>
    <div class="sec-h"><h2>Ritmos-alvo</h2></div><div class="paces">${p.paces.map(k => `<div class="pace"><span>${PACES[k].l}</span><b>${PACES[k].v}</b><small>/km · ${PACES[k].d}</small></div>`).join('')}</div>
    <div style="display:grid;gap:10px;margin-top:14px"><button class="btn primary block" id="goRec">${ICON.run} Começar corrida com GPS</button>
    <button class="btn ${c.run ? 'ghost' : ''} block" id="runDone">${c.run ? ICON.check + ' Corrida concluída' : 'Marcar como feita'}</button></div>`;
  } else {
    const img = p.ex[0]?.img;
    h += `<div class="hero"><img class="bgimg" src="img/ex/${img}-1.webp" alt="">${ring(progress(p))}<div class="in"><span class="chip">Semana ${p.week} · ${isToday ? 'Hoje' : esc(sel.toLocaleDateString('pt-BR', { weekday: 'long' }))}</span><h2>${esc(p.title)}</h2><p>${esc(p.muscles)}</p>
    <div class="meta"><span>${ICON.clock}${p.dur}</span><span>${ICON.dumb}${p.ex.length} exercícios</span><span>Descanso ${p.rest}</span></div></div></div>
    <p class="muted" style="margin:0 4px 12px;font-size:14px">${esc(p.tip)} Toque no exercício para ver como fazer, e nas bolinhas para marcar as séries.</p>
    ${p.ex.map((e, i) => { const d = c[e.id] || 0, done = d >= e.sets;
      return `<div class="ex ${done ? 'done' : ''}" data-ex="${e.id}"><button class="th" data-open="${e.id}" aria-label="Ver como fazer ${esc(e.pt)}"><img src="img/ex/${e.img}-0.webp" alt="" loading="lazy"><span class="n">${i + 1}</span></button>
      <div><button data-open="${e.id}" style="text-align:left"><h3>${esc(e.pt)}</h3><div class="en">${esc(e.en)}</div></button>${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}
      <div class="row"><span class="sr">${e.sets} × ${esc(e.r)}</span><div class="dots">${Array.from({ length: e.sets }, (_, j) => `<button class="${j < d ? 'on' : ''}" data-set="${e.id}" data-j="${j}" aria-label="Série ${j + 1}">${j + 1}</button>`).join('')}</div></div></div></div>`; }).join('')}
    ${p.code === 'D' ? '<div class="card"><b>Opcional:</b> trote leve de 30 min a 6:00–6:25/km.</div>' : ''}
    <p class="muted" style="font-size:13px;margin:6px 4px">Se doer o joelho ou o ombro, pare o exercício. Fotos: free-exercise-db (domínio público).</p>`;
  }
  const v = $('#v-today'); v.innerHTML = h;
  v.querySelectorAll('.week button').forEach(b => b.onclick = () => { const [y, m, d] = b.dataset.d.split('-').map(Number); sel = new Date(y, m - 1, d); renderToday(); });
  v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openExercise(p, b.dataset.open));
  v.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = p.key, id = b.dataset.set, j = +b.dataset.j; checks[k] = checks[k] || {};
    const cur = checks[k][id] || 0, nv = j < cur ? j : j + 1; checks[k][id] = nv; saveCheck(k); vibrate(15);
    const e = p.ex.find(x => x.id === id);
    if (nv > cur && nv < e.sets) startTimer(parseRest(p.rest));
    if (nv >= e.sets) toast(`${e.pt} concluído`);
    if (dayDone(p)) toast('Treino concluído! 💪', 3000);
    renderToday();
  });
  $('#goRec') && ($('#goRec').onclick = () => openRecorder(p));
  $('#runDone') && ($('#runDone').onclick = () => { checks[p.key] = { ...(checks[p.key] || {}), run: !c.run }; saveCheck(p.key); renderToday(); });
  v.querySelector('[data-go]') && v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
}
function quickCards() {
  return `<div class="sec-h"><h2>Atalhos</h2></div><div class="list">
  <button class="li" data-go="plan">${ICON.bolt}<div class="grow"><b>Plano completo</b><small>16 semanas até os 21 km</small></div>›</button>
  <button class="li" data-go="food">${ICON.dumb}<div class="grow"><b>Cardápio do dia</b><small>Refeições com quantidades</small></div>›</button>
  <button class="li" data-go="coach">${ICON.bolt}<div class="grow"><b>Falar com o Coach</b><small>Dúvidas de treino, dieta e receitas</small></div>›</button></div>`;
}
const parseRest = r => { const m = /(\d+)–?(\d+)?\s*s/.exec(r); return m ? +(m[2] || m[1]) : 90; };

function openExercise(p, id) {
  const e = p.ex.find(x => x.id === id), c = checks[p.key] || {};
  openSheet(`<div class="demo"><img src="img/ex/${e.img}-0.webp" alt="Posição inicial: ${esc(e.pt)}"><img class="b" src="img/ex/${e.img}-1.webp" alt="Posição final"><span class="lbl">Início ⇄ fim</span></div>
  <h2 class="disp" style="font-size:30px;margin-top:14px">${esc(e.pt)}</h2><p class="muted">${esc(e.en)}</p>
  <div class="stats3" style="margin-top:12px"><div><small>Séries</small><b>${e.sets}</b></div><div><small>Repetições</small><b>${esc(e.r)}</b></div><div><small>Descanso</small><b>${p.rest.replace(' s', 's')}</b></div></div>
  <ul class="cues">${e.cues.map((t, i) => `<li><b>${i + 1}</b><span>${esc(t)}</span></li>`).join('')}</ul>
  <div style="display:grid;gap:8px"><button class="btn primary block" id="exSet">Marcar série ${Math.min((c[e.id] || 0) + 1, e.sets)} de ${e.sets}</button>
  <a class="btn ghost block" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.en + ' execução correta')}" target="_blank" rel="noopener">Ver vídeo no YouTube</a></div>`);
  $('#exSet').onclick = () => { checks[p.key] = checks[p.key] || {}; const cur = checks[p.key][e.id] || 0; if (cur < e.sets) { checks[p.key][e.id] = cur + 1; saveCheck(p.key); vibrate(15); if (cur + 1 < e.sets) startTimer(parseRest(p.rest)); } closeSheet(); renderToday(); };
}

/* ================= TIMER ================= */
let tEnd = 0, tTot = 0, tInt;
function startTimer(sec) {
  tTot = sec; tEnd = Date.now() + sec * 1000; $('#timer').hidden = false; tick(); clearInterval(tInt); tInt = setInterval(tick, 250);
}
function tick() {
  const left = Math.max(0, (tEnd - Date.now()) / 1000);
  $('#timerTxt').textContent = fmtTime(Math.ceil(left));
  $('#timerArc').style.strokeDashoffset = 94.2 * (1 - left / tTot);
  if (left <= 0) { clearInterval(tInt); vibrate([200, 100, 200]); beep(); $('#timer').hidden = true; toast('Bora, próxima série!'); }
}
$('#timerAdd').onclick = () => { tEnd += 15000; tTot += 15; };
$('#timerSkip').onclick = () => { clearInterval(tInt); $('#timer').hidden = true; };
function beep() { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .15; o.start(); o.stop(a.currentTime + .25); } catch {} }

/* ================= SHEET ================= */
function openSheet(html) { $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; $('#sheetBg').hidden = false; }
function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; }
$('#sheetBg').onclick = closeSheet;
addEventListener('keydown', e => e.key === 'Escape' && closeSheet());

/* ================= PLANO ================= */
function renderPlan() {
  const nw = planFor(new Date()).week;
  $('#v-plan').innerHTML = `<div class="card"><h2 class="disp" style="font-size:26px">Rumo aos 21 km</h2><p class="muted">Semana 1 começa em ${new Date((profile.start_date || START) + 'T12:00').toLocaleDateString('pt-BR')}. A barra mostra o longão de sábado de cada semana, comparado aos 21 km.</p></div>
  <div class="list">${RUNS.map((r, i) => { const w = i + 1, cls = w === nw ? 'cur' : w < nw ? 'past' : '';
    return `<div class="pw ${cls}"><div class="num">${w}</div><div><p><b>Ter:</b> ${esc(r[0])}</p><p><b>Sáb:</b> ${r[2] === 'Prova' ? '<b style="color:var(--or)">PROVA — 21 km</b>' : String(r[1]).replace('.', ',') + ' km' + (r[2] ? ' · ' + r[2] : '')}</p>${w <= 2 ? '<p class="muted" style="font-size:13px">Musculação com 2 séries (readaptação)</p>' : ''}<div class="bar-o"><i style="width:${r[1] / 21 * 100}%"></i></div></div></div>`; }).join('')}</div>`;
}

/* ================= ATIVIDADES ================= */
function routeSvg(path, w = 600, h = 150) {
  if (!path || path.length < 2) return '';
  const la = path.map(p => p[0]), lo = path.map(p => p[1]);
  const [a, b, c, d] = [Math.min(...la), Math.max(...la), Math.min(...lo), Math.max(...lo)];
  const kx = Math.cos((a + b) / 2 * Math.PI / 180), sx = (d - c) * kx || 1e-5, sy = (b - a) || 1e-5, s = Math.min((w - 30) / sx, (h - 30) / sy);
  const ox = (w - sx * s) / 2, oy = (h - sy * s) / 2;
  const dd = path.map((p, i) => `${i ? 'L' : 'M'}${(ox + (p[1] - c) * kx * s).toFixed(1)},${(h - oy - (p[0] - a) * s).toFixed(1)}`).join('');
  return `<svg class="route" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet"><path d="${dd}"/></svg>`;
}
function renderActs() {
  const now = new Date(), monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const weeks = Array.from({ length: 8 }, (_, i) => { const s = new Date(monday); s.setDate(s.getDate() - 7 * (7 - i)); const e = new Date(s); e.setDate(e.getDate() + 7);
    return { s, km: acts.filter(a => a.type === 'run' && new Date(a.started_at) >= s && new Date(a.started_at) < e).reduce((t, a) => t + (a.distance_m || 0), 0) / 1000 }; });
  const thisW = acts.filter(a => new Date(a.started_at) >= monday);
  const mx = Math.max(5, ...weeks.map(w => w.km));
  $('#v-acts').innerHTML = `<div class="card"><h3 style="font-weight:700">Esta semana</h3>
  <div class="stats3" style="margin-top:8px"><div><small>Distância</small><b>${km(thisW.reduce((t, a) => t + (a.distance_m || 0), 0))} km</b></div><div><small>Tempo</small><b>${fmtTime(thisW.reduce((t, a) => t + (a.duration_s || 0), 0))}</b></div><div><small>Atividades</small><b>${thisW.length}</b></div></div>
  <div class="bars" aria-label="Km de corrida nas últimas 8 semanas">${weeks.map(w => `<div><i style="height:${w.km / mx * 100}%"></i><small>${w.s.getDate()}/${w.s.getMonth() + 1}</small></div>`).join('')}</div></div>
  <div class="sec-h"><h2>Feed</h2><button id="addAct">+ Registrar</button></div>
  ${acts.length ? acts.map(a => { const d = new Date(a.started_at), run = a.type === 'run';
    return `<button class="card act" data-id="${a.id}"><div class="hd"><div class="av">${run ? ICON.run : ICON.dumb}</div><div><h3>${esc(a.name)}</h3><div class="when">${d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div></div></div>
    <div class="stats3"><div><small>Distância</small><b>${a.distance_m ? km(a.distance_m) + ' km' : '—'}</b></div><div><small>${run ? 'Ritmo' : 'Tipo'}</small><b>${run && a.distance_m ? fmtPace(a.duration_s / (a.distance_m / 1000)) + '/km' : esc(tipoNome(a.type))}</b></div><div><small>Tempo</small><b>${fmtTime(a.duration_s || 0)}</b></div></div>
    ${routeSvg(a.path)}${a.note ? `<p class="muted" style="margin-top:8px">${esc(a.note)}</p>` : ''}</button>`; }).join('')
    : `<div class="card empty"><img src="img/ui/hero-run.svg" alt=""><h3>Nenhuma atividade ainda</h3><p class="muted">Toque em Gravar para registrar sua primeira corrida com GPS.</p></div>`}`;
  $('#addAct').onclick = addActivity;
  document.querySelectorAll('.act').forEach(b => b.onclick = () => openAct(b.dataset.id));
}
const tipoNome = t => ({ run: 'Corrida', gym: 'Musculação', ride: 'Bike', walk: 'Caminhada', other: 'Outro' }[t] || t);
function addActivity() {
  openSheet(`<h2 class="disp" style="font-size:28px">Registrar treino</h2>
  <form id="actF" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">
  <label>Tipo<select id="aT"><option value="gym">Musculação</option><option value="run">Corrida</option><option value="ride">Bike</option><option value="walk">Caminhada</option><option value="other">Outro</option></select></label>
  <label>Data<input type="datetime-local" id="aD" required></label>
  <label>Duração (min)<input type="number" id="aM" min="1" inputmode="numeric" required></label>
  <label>Distância (km)<input type="number" id="aK" min="0" step="0.01" inputmode="decimal"></label>
  <label style="grid-column:1/-1">Título<input id="aN" placeholder="Ex.: Treino A — Push"></label>
  <label style="grid-column:1/-1">Notas<textarea id="aO" rows="2" placeholder="Cargas, sensação, dores…"></textarea></label>
  <button class="btn primary block" style="grid-column:1/-1">Salvar</button></form>`);
  const n = new Date(); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); $('#aD').value = n.toISOString().slice(0, 16);
  $('#actF').onsubmit = async e => { e.preventDefault();
    const row = { user_id: user.id, type: $('#aT').value, name: $('#aN').value.trim() || tipoNome($('#aT').value), started_at: new Date($('#aD').value).toISOString(), duration_s: +$('#aM').value * 60, distance_m: $('#aK').value ? +$('#aK').value * 1000 : 0, note: $('#aO').value.trim() };
    const { error } = await sb.from('activities').insert(row); if (error) return toast('Erro ao salvar');
    closeSheet(); await loadActs(); renderActs(); toast('Treino salvo'); };
}
let detMap;
function openAct(id) {
  const a = acts.find(x => x.id === id); if (!a) return;
  const run = a.type === 'run';
  openSheet(`<h2 class="disp" style="font-size:28px">${esc(a.name)}</h2><p class="muted">${new Date(a.started_at).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })}</p>
  ${a.path?.length > 1 ? '<div id="detMap" style="height:260px;border-radius:16px;margin-top:12px;overflow:hidden"></div>' : ''}
  <div class="stats3" style="margin-top:14px"><div><small>Distância</small><b>${a.distance_m ? km(a.distance_m) + ' km' : '—'}</b></div><div><small>Ritmo médio</small><b>${run && a.distance_m ? fmtPace(a.duration_s / (a.distance_m / 1000)) : '—'}</b></div><div><small>Tempo</small><b>${fmtTime(a.duration_s || 0)}</b></div></div>
  ${a.splits?.length ? `<div class="sec-h"><h2>Parciais</h2></div><div class="list">${a.splits.map((s, i) => `<div class="li"><b style="width:40px">${i + 1}</b><div class="grow bar-o" style="margin:0"><i style="width:${Math.min(100, 300 / s * 100)}%"></i></div><b>${fmtPace(s)}</b></div>`).join('')}</div>` : ''}
  ${a.note ? `<p style="margin-top:12px">${esc(a.note)}</p>` : ''}
  <button class="btn ghost block" style="margin-top:16px;color:#e5484d" id="delAct">Excluir atividade</button>`);
  if (a.path?.length > 1 && window.L) setTimeout(() => { detMap?.remove(); detMap = L.map('detMap', { zoomControl: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(detMap);
    const line = L.polyline(a.path.map(p => [p[0], p[1]]), { color: '#fc4c02', weight: 5 }).addTo(detMap); detMap.fitBounds(line.getBounds(), { padding: [20, 20] }); }, 50);
  $('#delAct').onclick = async () => { if ($('#delAct').dataset.c) { await sb.from('activities').delete().eq('id', a.id); closeSheet(); await loadActs(); renderActs(); toast('Atividade excluída'); } else { $('#delAct').dataset.c = 1; $('#delAct').textContent = 'Toque de novo para confirmar'; } };
}

/* ================= GRAVADOR GPS ================= */
const R = { on: false, paused: false, pts: [], dist: 0, t0: 0, acc: 0, last: null, watch: null, map: null, line: null, me: null, splits: [], lastKm: 0, splitT: 0, wake: null, tInt: null, plan: null, recent: [] };
function hav(a, b) { const r = 6371e3, t = Math.PI / 180, dl = (b[0] - a[0]) * t, dn = (b[1] - a[1]) * t; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dn / 2) ** 2; return 2 * r * Math.asin(Math.sqrt(x)); }
const elapsed = () => R.acc + (R.on && !R.paused ? (Date.now() - R.t0) / 1000 : 0);
function openRecorder(p) {
  R.plan = p?.kind === 'run' ? p : planFor(new Date()).kind === 'run' ? planFor(new Date()) : null;
  $('#recorder').hidden = false;
  $('#recTarget').textContent = R.plan ? `${R.plan.title} · alvo ${PACES[R.plan.paces[0]].v}/km` : 'Corrida livre';
  if (!navigator.geolocation) { $('#recGps').textContent = 'Este aparelho não tem GPS disponível'; $('#recGps').className = 'rec-gps bad'; return; }
  setTimeout(() => {
    if (!R.map && window.L) { R.map = L.map('recMap', { zoomControl: false, attributionControl: true }).setView([-29.94, -50.99], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(R.map);
      R.line = L.polyline([], { color: '#fc4c02', weight: 6 }).addTo(R.map);
      R.me = L.marker([-29.94, -50.99], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(R.map); }
    R.map?.invalidateSize();
  }, 60);
  if (!R.watch) R.watch = navigator.geolocation.watchPosition(onPos, err => { $('#recGps').textContent = err.code === 1 ? 'Permita a localização nas configurações' : 'Sem sinal de GPS'; $('#recGps').className = 'rec-gps bad'; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
function onPos(pos) {
  const { latitude: la, longitude: lo, accuracy: ac } = pos.coords, pt = [la, lo, Date.now()];
  $('#recGps').textContent = ac <= 20 ? `GPS ótimo (±${Math.round(ac)} m)` : ac <= 40 ? `GPS ok (±${Math.round(ac)} m)` : `GPS fraco (±${Math.round(ac)} m)`;
  $('#recGps').className = 'rec-gps ' + (ac <= 40 ? 'ok' : 'bad');
  R.me?.setLatLng([la, lo]); if (!R.on) R.map?.setView([la, lo], 16);
  if (!R.on || R.paused || ac > 40) return;
  if (R.last) {
    const d = hav(R.last, pt), dt = (pt[2] - R.last[2]) / 1000;
    if (d < 3 || (dt > 0 && d / dt > 9)) return;
    R.dist += d;
    R.recent.push([pt[2], d]); R.recent = R.recent.filter(x => pt[2] - x[0] < 20000);
  }
  R.last = pt; R.pts.push([+la.toFixed(6), +lo.toFixed(6), Math.round(elapsed())]);
  R.line?.addLatLng([la, lo]); R.map?.panTo([la, lo]);
  const k = Math.floor(R.dist / 1000);
  if (k > R.lastKm) { const t = elapsed(), sp = t - R.splitT; R.splits.push(Math.round(sp)); R.splitT = t; R.lastKm = k; speak(`${k} quilômetro${k > 1 ? 's' : ''}. Ritmo ${Math.floor(sp / 60)} minutos e ${Math.round(sp % 60)} segundos.`); vibrate([300, 100, 300]); renderSplits(); }
  ls.set('hy-live-run', snapshot());
  updRec();
}
function updRec() {
  const t = elapsed(); $('#recTime').textContent = fmtTime(t); $('#recDist').textContent = km(R.dist);
  $('#recAvg').textContent = R.dist > 50 ? fmtPace(t / (R.dist / 1000)) : '–:––';
  const rd = R.recent.reduce((a, x) => a + x[1], 0), rt = R.recent.length > 1 ? (R.recent.at(-1)[0] - R.recent[0][0]) / 1000 : 0;
  $('#recPace').textContent = rd > 15 && rt > 4 ? fmtPace(rt / (rd / 1000)) : '–:––';
}
function renderSplits() { $('#recSplits').innerHTML = R.splits.map((s, i) => `<li><span>Km ${i + 1}</span><b>${fmtPace(s)} /km</b></li>`).reverse().join(''); }
function speak(t) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch {} }
async function wakeOn() { try { R.wake = await navigator.wakeLock?.request('screen'); $('#recLock').classList.add('on'); R.wake?.addEventListener('release', () => $('#recLock').classList.remove('on')); } catch { toast('Mantenha a tela ligada durante a corrida'); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && R.on && !R.paused) wakeOn(); });
$('#recLock').onclick = () => R.wake ? (R.wake.release(), R.wake = null) : wakeOn();
$('#recStart').onclick = () => {
  if (!R.on) { Object.assign(R, { on: true, paused: false, pts: [], dist: 0, acc: 0, t0: Date.now(), last: null, splits: [], lastKm: 0, splitT: 0, recent: [], startedAt: new Date().toISOString() }); R.line?.setLatLngs([]); wakeOn(); speak('Corrida iniciada'); R.tInt = setInterval(updRec, 1000); }
  else if (!R.paused) { R.acc = elapsed(); R.paused = true; R.last = null; speak('Pausado'); }
  else { R.t0 = Date.now(); R.paused = false; speak('Retomando'); }
  $('#recStart').innerHTML = R.on && !R.paused ? '<svg viewBox="0 0 24 24" class="i fill"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>' : '<svg viewBox="0 0 24 24" class="i fill"><path d="M8 5v14l11-7z"/></svg>';
  $('#recFinish').hidden = !R.paused; vibrate(30);
};
const snapshot = () => ({ type: 'run', name: R.plan ? R.plan.title : 'Corrida', started_at: R.startedAt, duration_s: Math.round(elapsed()), distance_m: Math.round(R.dist), path: R.pts, splits: R.splits, plan_key: R.plan?.key });
$('#recFinish').onclick = async () => {
  const s = snapshot(); clearInterval(R.tInt); R.on = false; R.wake?.release(); R.wake = null; localStorage.removeItem('hy-live-run');
  if (s.distance_m < 100) { toast('Corrida muito curta — não foi salva'); return resetRec(); }
  await saveRun(s); resetRec(); closeRecorder(); go('acts');
};
async function saveRun(s, silent) {
  const { plan_key, ...row } = s;
  const { error } = await sb.from('activities').insert({ ...row, user_id: user.id });
  if (error) { ls.set('hy-pending-run', s); return toast('Sem conexão: a corrida ficou guardada e será enviada depois'); }
  localStorage.removeItem('hy-pending-run');
  if (plan_key) { checks[plan_key] = { ...(checks[plan_key] || {}), run: true }; saveCheck(plan_key); }
  await loadActs(); if (!silent) toast(`Corrida salva: ${km(s.distance_m)} km`);
}
function resetRec() { $('#recStart').innerHTML = '<svg viewBox="0 0 24 24" class="i fill"><path d="M8 5v14l11-7z"/></svg>'; $('#recFinish').hidden = true; $('#recSplits').innerHTML = ''; R.dist = 0; R.acc = 0; R.pts = []; updRec(); }
function closeRecorder() { if (R.watch) navigator.geolocation.clearWatch(R.watch); R.watch = null; $('#recorder').hidden = true; }
$('#recClose').onclick = () => { if (R.on) return toast('Pause e finalize a corrida antes de sair'); closeRecorder(); };

/* ================= COMIDA ================= */
function renderFood() {
  const p = planFor(sel), m = menu(p), c = checks[p.key] || {};
  $('#v-food').innerHTML = `<div class="hero orange" style="min-height:170px"><img class="hero-illu" src="img/ui/food.svg" alt=""><div class="in"><span class="chip">${esc(m.label)}</span><h2>Cardápio<br>do dia</h2><p>${esc(sel.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div></div>
  <div class="macro"><div><small>Calorias</small><b>${m.kcal}</b><small>kcal (estimativa)</small></div><div><small>Proteína</small><b>~${m.prot} g</b><small>por dia</small></div><div><small>Carboidrato</small><b>~${m.carb} g</b><small>por dia</small></div></div>
  ${m.during ? `<div class="card" style="margin-top:12px"><b>${esc(m.during)}</b></div>` : ''}
  <div class="sec-h"><h2>Refeições</h2><span class="muted" style="font-size:13px">${m.meals.filter(x => c[x.id]).length}/${m.meals.length}</span></div>
  ${m.meals.map(x => `<div class="card meal"><div><span class="p">${esc(x.when)} · ~${x.p} g de proteína</span><h3>${esc(x.t)}</h3><ul>${x.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div><button class="chk ${c[x.id] ? 'on' : ''}" data-m="${x.id}" aria-label="Marcar refeição">${ICON.check}</button></div>`).join('')}
  <div class="card"><h3 style="font-weight:700">Receita com o que tenho em casa</h3><p class="muted" style="font-size:14px;margin:4px 0 10px">Escreva os ingredientes que você tem e o Coach monta uma receita que encaixa no seu dia.</p>
  <form id="pantryF" style="display:grid;gap:10px"><textarea id="pantry" rows="3" placeholder="Ex.: ovos, frango, arroz, tomate, cebola, aveia, banana">${esc(profile.pantry || '')}</textarea><button class="btn primary block">Gerar receita</button></form></div>
  <p class="muted" style="font-size:13px;margin:4px">Orientação geral com quantidades aproximadas. Não substitui um nutricionista. Beba ~3 L de água por dia.</p>`;
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { checks[p.key] = { ...(checks[p.key] || {}), [b.dataset.m]: !c[b.dataset.m] }; saveCheck(p.key); vibrate(15); renderFood(); });
  $('#pantryF').onsubmit = async e => { e.preventDefault(); const t = $('#pantry').value.trim(); if (!t) return;
    profile.pantry = t; sb.from('profiles').update({ pantry: t }).eq('id', user.id);
    go('coach'); askCoach(`Tenho em casa: ${t}. Monte uma receita prática para hoje (${m.label.toLowerCase()}) que me ajude a bater a proteína, com ingredientes, quantidades, modo de preparo e macros aproximados.`); };
}

/* ================= COACH (IA) ================= */
let chat = null;
async function loadChat() { const { data } = await sb.from('chat').select('role,content').eq('user_id', user.id).order('created_at').limit(60); chat = data || []; }
function md(t) {
  const lines = esc(t).split('\n'); let out = '', inList = false;
  for (const l of lines) {
    const li = /^\s*[-*•]\s+(.*)/.exec(l) || /^\s*\d+[.)]\s+(.*)/.exec(l);
    if (li) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${li[1]}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    if (l.trim()) out += `<p>${l.replace(/^#+\s*/, '')}</p>`;
  }
  if (inList) out += '</ul>';
  return out.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}
async function renderCoach() {
  if (!chat) { $('#v-coach').innerHTML = '<p class="muted">Carregando…</p>'; await loadChat(); }
  const q = ['O que treino hoje e como?', 'Minha última corrida foi boa?', 'Monte um lanche com 30 g de proteína', 'Como evitar dor na canela?', 'Estou cansado, adapto o treino?'];
  $('#v-coach').innerHTML = `<div class="card coach-hero"><img src="img/ui/coach.svg" alt=""><div><h3 style="font-weight:800;font-size:18px">Seu coach Hybrid</h3><p class="muted" style="font-size:14px">Ele conhece seu plano, seus treinos e suas corridas. Pergunte sobre treino, alimentação, receitas e recuperação.</p></div></div>
  <div class="quick">${q.map(x => `<button>${esc(x)}</button>`).join('')}</div>
  <div class="chat" id="chat" style="margin-top:12px">${chat.map(m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'}">${m.role === 'user' ? esc(m.content) : md(m.content)}</div>`).join('')}</div>`;
  document.querySelectorAll('.quick button').forEach(b => b.onclick = () => askCoach(b.textContent));
  if (!$('#coachComposer')) {
    const c = document.createElement('div'); c.className = 'composer'; c.id = 'coachComposer';
    c.innerHTML = `<form><input id="coachIn" placeholder="Pergunte ao coach…" autocomplete="off" aria-label="Mensagem"><button aria-label="Enviar">${ICON.send}</button></form>`;
    document.body.appendChild(c); c.querySelector('form').onsubmit = e => { e.preventDefault(); const v = $('#coachIn').value.trim(); if (v) { $('#coachIn').value = ''; askCoach(v); } };
  }
  $('#coachComposer').hidden = false;
  scrollTo(0, document.body.scrollHeight);
}
function context() {
  const p = planFor(new Date()), m = menu(p), c = checks[p.key] || {};
  const last = acts.slice(0, 8).map(a => `${a.started_at.slice(0, 10)} ${tipoNome(a.type)} ${a.distance_m ? km(a.distance_m) + ' km' : ''} ${fmtTime(a.duration_s || 0)}${a.type === 'run' && a.distance_m ? ' ritmo ' + fmtPace(a.duration_s / (a.distance_m / 1000)) + '/km' : ''}${a.splits?.length ? ' parciais ' + a.splits.map(fmtPace).join(',') : ''}`).join('\n');
  const done7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); const q = planFor(d); return `${q.key} ${q.kind === 'gym' ? q.short : q.kind === 'run' ? q.sub : q.kind}: ${dayDone(q) ? 'feito' : q.kind === 'rest' || q.kind === 'none' ? '-' : Math.round(progress(q) * 100) + '%'}`; }).join('\n');
  const today = p.kind === 'gym' ? `${p.title}: ${p.ex.map(e => `${e.pt} ${e.sets}x${e.r} (${c[e.id] || 0} séries feitas)`).join('; ')}` : p.kind === 'run' ? `${p.title}: ${p.desc} Ritmos: ${p.paces.map(k => PACES[k].l + ' ' + PACES[k].v).join(', ')}` : p.kind;
  return { hoje: new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), semana: p.week, treino_hoje: today, cardapio_hoje: `${m.label}: ${m.kcal} kcal, ${m.prot} g proteína`, ultimos_7_dias: done7, atividades_recentes: last || 'nenhuma ainda', perfil: { nome: profile.name, peso_kg: profile.weight, altura_cm: profile.height }, despensa: profile.pantry || '' };
}
async function askCoach(text) {
  if (view !== 'coach') go('coach');
  if (!chat) await loadChat();
  chat.push({ role: 'user', content: text });
  const box = $('#chat'); box.insertAdjacentHTML('beforeend', `<div class="msg u">${esc(text)}</div><div class="msg a typing" id="typing">Pensando…</div>`); scrollTo(0, document.body.scrollHeight);
  sb.from('chat').insert({ user_id: user.id, role: 'user', content: text });
  const { data, error } = await sb.functions.invoke('coach', { body: { messages: chat.slice(-16), context: context() } });
  $('#typing')?.remove();
  const ans = error ? 'Não consegui falar com o coach agora. Verifique a conexão e tente de novo.' : data?.text || 'Sem resposta.';
  if (!error) { chat.push({ role: 'assistant', content: ans }); sb.from('chat').insert({ user_id: user.id, role: 'assistant', content: ans }); }
  box.insertAdjacentHTML('beforeend', `<div class="msg a">${md(ans)}</div>`); scrollTo(0, document.body.scrollHeight);
}

/* ================= PERFIL / NOTIFICAÇÕES ================= */
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
async function pushState() { try { const r = await navigator.serviceWorker?.ready; return !!(await r?.pushManager?.getSubscription()); } catch { return false; } }
async function pushEnable() {
  if (isIOS && !standalone) { toast('No iPhone: Compartilhar → Adicionar à Tela de Início, abra o app por lá e ative', 5000); return false; }
  if (!('Notification' in window) || !('PushManager' in window)) { toast('Este navegador não suporta notificações'); return false; }
  const perm = await Notification.requestPermission(); if (perm !== 'granted') { toast('Permissão negada nas configurações'); return false; }
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(VAPID_PUBLIC_KEY.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - VAPID_PUBLIC_KEY.length % 4) % 4)), c => c.charCodeAt(0));
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { error } = await sb.from('push_subs').upsert({ user_id: user.id, endpoint: sub.endpoint, sub: sub.toJSON() }, { onConflict: 'endpoint' });
  if (error) { toast('Erro ao salvar notificações'); return false; }
  toast('Notificações ativadas'); return true;
}
async function pushDisable() { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription(); if (s) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); } toast('Notificações desativadas'); }
async function openProfile() {
  const [push, bioOk] = await Promise.all([pushState(), bioAvailable()]), bio = !!ls.get('hy-bio');
  openSheet(`<h2 class="disp" style="font-size:28px">Perfil</h2><p class="muted">${esc(user.email)}</p>
  <form id="profF" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0">
  <label style="grid-column:1/-1">Nome<input id="pN" value="${esc(profile.name || '')}" autocomplete="name"></label>
  <label>Peso (kg)<input id="pW" type="number" step="0.1" inputmode="decimal" value="${esc(profile.weight ?? '')}"></label>
  <label>Altura (cm)<input id="pH" type="number" inputmode="numeric" value="${esc(profile.height ?? '')}"></label>
  <label style="grid-column:1/-1">Início da semana 1 (segunda)<input id="pS" type="date" value="${esc(profile.start_date || START)}"></label>
  <button class="btn primary block" style="grid-column:1/-1">Salvar</button></form>
  <div class="list">
  <button class="li" id="tPush"><div class="grow"><b>Lembretes diários</b><small>Treino e cardápio às 7h30 e aviso às 19h se faltar treinar</small></div><span class="sw ${push ? 'on' : ''}"></span></button>
  ${bioOk ? `<button class="li" id="tBio"><div class="grow"><b>Face ID</b><small>Abrir o app com o rosto</small></div><span class="sw ${bio ? 'on' : ''}"></span></button>` : ''}
  <button class="li" data-go="plan"><div class="grow"><b>Plano de 16 semanas</b><small>Ver todas as semanas</small></div>›</button>
  ${isIOS && !standalone ? '<div class="li"><div class="grow"><b>Instale no iPhone</b><small>No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início". É preciso instalar para receber notificações.</small></div></div>' : ''}
  <button class="li" id="logout" style="color:#e5484d"><div class="grow"><b>Sair</b></div></button></div>`);
  $('#profF').onsubmit = async e => { e.preventDefault(); Object.assign(profile, { name: $('#pN').value.trim(), weight: +$('#pW').value || null, height: +$('#pH').value || null, start_date: $('#pS').value || START });
    const { error } = await sb.from('profiles').upsert(profile); toast(error ? 'Erro ao salvar' : 'Perfil salvo'); $('#avatarTxt').textContent = (profile.name || user.email)[0].toUpperCase(); closeSheet(); go(view); };
  $('#tPush').onclick = async () => { const s = $('#tPush .sw'); if (s.classList.contains('on')) { await pushDisable(); s.classList.remove('on'); } else if (await pushEnable()) s.classList.add('on'); };
  $('#tBio') && ($('#tBio').onclick = async () => { const s = $('#tBio .sw'); if (s.classList.contains('on')) { localStorage.removeItem('hy-bio'); s.classList.remove('on'); toast('Face ID desativado'); } else { try { await bioEnable(); s.classList.add('on'); toast('Face ID ativado'); } catch { toast('Não foi possível ativar'); } } });
  document.querySelectorAll('#sheet [data-go]').forEach(b => b.onclick = () => { closeSheet(); go(b.dataset.go); });
  $('#logout').onclick = async () => { await sb.auth.signOut(); localStorage.removeItem('hy-bio'); sessionStorage.clear(); location.reload(); };
}

boot();
