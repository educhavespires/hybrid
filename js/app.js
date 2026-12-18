import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY, STRAVA_CLIENT_ID } from './config.js';
import { dayPlan, menu, RUNS, PACES, WEEKS, START, dayKey, WORKOUTS, IMG_LIB, exImg, IMG_MUS, musclesOf, howTo, setImgSuffix } from './plan.js';
import { LIB, LIB_BY, GROUPS } from './library.js';

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $ = s => document.querySelector(s);
const VW = () => document.getElementById('views');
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
  edit: '<svg viewBox="0 0 24 24" class="i"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  up: '<svg viewBox="0 0 24 24" class="i"><path d="m6 15 6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" class="i"><path d="m6 9 6 6 6-6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" class="i"><path d="M12 5v14M5 12h14"/></svg>',
  swap: '<svg viewBox="0 0 24 24" class="i"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  strava: '<svg viewBox="0 0 24 24" class="i fill"><path d="M15.4 17.9 13.3 13.7h-3.1L15.4 24l5.2-10.3h-3.1zM10.2 2 3.2 15.7h4.1l2.9-5.7 2.9 5.7h4.1z"/></svg>',
};
const fmtPace = s => !isFinite(s) || s <= 0 || s > 1800 ? '–:––' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const fmtTime = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const km = m => (m / 1000).toFixed(2).replace('.', ',');
const toast = (t, ms = 2400) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms); };
const vibrate = p => { try { navigator.vibrate?.(p) } catch {} };

let user = null, profile = null, sel = new Date(), checks = {}, acts = [], view = 'today', ficha = null;
const clone = o => JSON.parse(JSON.stringify(o));
sel.setHours(0, 0, 0, 0);

/* ================= BOOT / AUTH ================= */
async function hideSplash() {
  const t0 = window.__splash0 || Date.now(), wait = 2350 - (Date.now() - t0);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (window.__splashHide) window.__splashHide(); else { const b = $('#boot'); if (b) b.hidden = true; }
}
async function boot() {
  if ('serviceWorker' in navigator) {
    // atualização automática: busca versão nova ao abrir e ao voltar pro app, e recarrega uma vez
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update().catch(() => {}));
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || R.on) return; reloaded = true; location.reload(); });
  }
  const { data: { session } } = await sb.auth.getSession();
  await hideSplash();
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
  ficha = profile.ficha && profile.ficha.A ? profile.ficha : clone(WORKOUTS);
}
let fichaT;
function saveFicha() { profile.ficha = ficha; clearTimeout(fichaT); fichaT = setTimeout(() => sb.from('profiles').update({ ficha }).eq('id', user.id).then(({ error }) => error && toast('Não salvou a ficha — verifique a conexão')), 500); }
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
  const { data } = await sb.from('activities').select('id,type,name,started_at,duration_s,distance_m,path,splits,note,source,strava_id').eq('user_id', user.id).order('started_at', { ascending: false }).limit(100);
  acts = data || [];
}

async function start() {
  $('#app').hidden = false;
  await loadProfile();
  applyCoach();
  $('#avatarTxt').textContent = (profile.name || user.email || 'E')[0].toUpperCase();
  await Promise.all([loadChecks(), loadActs()]);
  const live = ls.get('hy-live-run'); if (live && live.distance_m > 100) { ls.set('hy-pending-run', live); } localStorage.removeItem('hy-live-run');
  const pend = ls.get('hy-pending-run'); if (pend) await saveRun(pend, true);
  go(location.hash.slice(1) || 'today');
  stravaAfterLogin();
  if (!coachKey()) { setTimeout(() => pickCoach(true), 400); return; } // primeiro login: escolher Bia ou Luca
  if (!profile.coach) sb.from('profiles').update({ coach: coachKey() }).eq('id', user.id).then(() => {});
  if (!ls.get('hy-bio-asked') && await bioAvailable()) { ls.set('hy-bio-asked', 1); setTimeout(offerBio, 1200); }
}
function offerBio() {
  openSheet(`<h2 class="disp" style="font-size:28px">Entrar com Face ID?</h2><p class="muted" style="margin:6px 0 16px">Da próxima vez o app abre com o seu rosto, sem digitar senha.</p>
  <button class="btn primary block" id="bioYes">Ativar Face ID</button><button class="btn ghost block" style="margin-top:8px" id="bioNo">Agora não</button>`);
  $('#bioYes').onclick = async () => { try { await bioEnable(); toast('Face ID ativado'); closeSheet(); } catch { toast('Não foi possível ativar agora'); } };
  $('#bioNo').onclick = closeSheet;
}

/* ================= NAVEGAÇÃO ================= */
const TITLES = { today: 'Hoje', ficha: 'Ficha', acts: 'Atividades', food: 'Comida', coach: 'Coach', plan: 'Plano' };
/* Personagem do coach: Bia ou Luca */
const COACHES = {
  bia: { name: 'Bia', ela: 'Ela', a: 'a', sua: 'sua', avatar: 'img/ui/bia-avatar.webp', photo: 'img/ui/bia-coach.webp', full: 'img/ui/bia-full.webp', suf: '' },
  luca: { name: 'Luca', ela: 'Ele', a: 'o', sua: 'seu', avatar: 'img/ui/luca-avatar.webp', photo: 'img/ui/luca-coach.webp', full: 'img/ui/luca-full.webp', suf: '-m' },
};
const coachKey = () => { const k = profile?.coach || (() => { try { return localStorage.getItem('hy-coach'); } catch (_) { return null; } })(); return COACHES[k] ? k : null; };
const CO = () => COACHES[coachKey() || 'bia'];
function applyCoach() {
  const c = CO(); setImgSuffix(c.suf); TITLES.coach = c.name;
  const b = $('#openCoach img'); if (b) b.src = c.avatar;
  $('#openCoach')?.setAttribute('aria-label', `Falar com ${c.a} ${c.name}, ${c.sua} coach`);
}
function pickCoach(first) {
  const cur = coachKey();
  openSheet(`<h2 class="disp" style="font-size:30px">${first ? 'Quem vai te treinar?' : 'Seu coach'}</h2>
  <p class="muted" style="margin:4px 0 14px">${first ? 'Escolha quem aparece nos exercícios e conversa com você no Coach. Dá para trocar depois no seu perfil.' : 'Muda as fotos dos exercícios e quem responde no Coach.'}</p>
  <div class="cpick">${Object.entries(COACHES).map(([k, c]) => `<button data-co="${k}" class="${k === cur ? 'on' : ''}"><img src="${c.full}" alt="${c.name}"><b>${c.name}</b></button>`).join('')}</div>`);
  if (first) { const x = $('#sheetX'); if (x) x.hidden = true; }
  document.querySelectorAll('.cpick [data-co]').forEach(b => b.onclick = async () => {
    const k = b.dataset.co; try { localStorage.setItem('hy-coach', k); } catch (_) {}
    profile.coach = k; applyCoach(); const x = $('#sheetX'); if (x) x.hidden = false;
    closeSheet(); vibrate(15); toast(`${COACHES[k].name} é ${COACHES[k].a === 'a' ? 'sua coach' : 'seu coach'} agora`);
    go(view); const { error } = await sb.from('profiles').update({ coach: k }).eq('id', user.id); if (error) console.warn(error);
  });
}
function go(v) {
  if (v === 'record') return openRecorder();
  if (!TITLES[v]) v = 'today';
  view = v;
  if (v !== 'ficha' && ficha3d) { ficha3d.dispose(); ficha3d = null; }
  document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#barTitle').textContent = TITLES[v];
  $('#coachComposer')?.toggleAttribute('hidden', v !== 'coach');
  ({ today: renderToday, ficha: renderFicha, acts: renderActs, food: renderFood, coach: renderCoach, plan: renderPlan })[v]();
  history.replaceState(null, '', '#' + v); VW().scrollTo(0, 0);
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => go(b.dataset.v));
$('#openProfile').onclick = openProfile;
$('#openCoach').onclick = () => go('coach');

/* ================= HOJE ================= */
const planFor = d => { const k = dayKey(d), c = checks[k] || {}; return dayPlan(d, profile?.start_date || START, { ficha, force: c.w, extra: c.xtra }); };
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

function exRow(p, e, i, c) {
  const d = c[e.id] || 0, done = d >= e.sets;
  return `<div class="ex ${done ? 'done' : ''}" data-ex="${e.id}"><button class="th" data-open="${e.id}" aria-label="Ver como fazer ${esc(e.pt)}"><img src="${exImg(e)}" alt="" loading="lazy"><span class="n">${i + 1}</span></button>
  <div><button data-open="${e.id}" style="text-align:left;width:100%"><h3>${esc(e.pt)}</h3><div class="en">${esc(e.en || '')}${e.load ? ` · <b class="load">${esc(e.load)}</b>` : ''}</div></button>${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}${e.obs ? `<div class="muted" style="font-size:12px">${esc(e.obs)}</div>` : ''}
  <div class="row"><span class="sr">${e.sets} × ${esc(e.r)}</span><div class="dots">${Array.from({ length: e.sets }, (_, j) => `<button class="${j < d ? 'on' : ''}" data-set="${e.id}" data-j="${j}" aria-label="Série ${j + 1}">${j + 1}</button>`).join('')}<button class="all ${done ? 'on' : ''}" data-all="${e.id}" aria-label="${done ? 'Desmarcar exercício' : 'Marcar exercício como feito'}">${ICON.check}</button></div></div></div></div>`;
}
function chooser(label) {
  return `<div class="card"><h3 style="font-weight:800;font-size:18px">${label}</h3><p class="muted" style="font-size:14px;margin:2px 0 10px">Escolha uma ficha para treinar neste dia.</p>
  <div class="seg">${Object.entries(ficha).map(([k, w]) => `<button data-force="${k}"><b>${k}</b><small>${esc(w.title)}</small></button>`).join('')}</div></div>`;
}
function pendCard(p) {
  if (p.key !== dayKey(new Date())) return '';
  const list = pendings(); if (!list.length) return '';
  const byDay = {}; list.forEach(x => (byDay[x.d] = byDay[x.d] || []).push(x));
  return `<div class="card pend"><div class="pend-h">${ICON.bolt}<div><h3>Ficou exercício pendente</h3><p class="muted">Quer incluir no treino de hoje para compensar? É opcional.</p></div></div>
  ${Object.entries(byDay).map(([d, xs]) => { const dt = new Date(d + 'T12:00'), whole = !xs[0].started;
    return `<p class="pend-d"><b>${dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'numeric' })}</b> · ${whole ? `Treino ${xs[0].code} inteiro (${xs.length} exercícios)` : `Treino ${xs[0].code}: ${xs.map(x => esc(x.e.pt)).join(', ')}`}</p>`; }).join('')}
  <div class="btns"><button class="btn primary sm" id="pendAll">Incluir hoje</button><button class="btn sm" id="pendPick">Escolher</button><button class="btn ghost sm" id="pendNo">Não, deixar pra lá</button></div></div>`;
}

function renderToday() {
  const p = planFor(sel), c = checks[p.key] || {}, isToday = p.key === dayKey(new Date());
  const dl = sel.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  let h = weekStrip() + pendCard(p);
  if (p.kind === 'none') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/hero-run.svg" alt=""><div class="in"><span class="chip">${p.before ? 'Em breve' : 'Concluído'}</span><h2>${p.before ? 'Seu plano começa<br>segunda, 21/12' : 'Plano de 16 semanas<br>concluído'}</h2><p>${p.before ? 'Até lá você pode treinar qualquer ficha.' : 'Converse com o Coach para montar o próximo ciclo.'}</p></div></div>`;
    h += chooser(isToday ? 'Treinar hoje' : 'Treinar neste dia') + quickCards();
  } else if (p.kind === 'rest') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/rest.svg" alt=""><div class="in"><span class="chip">Semana ${p.week} · ${esc(dl)}</span><h2>Dia de<br>descanso</h2><p>Durma bem, beba água e, se quiser, caminhe leve por 20–30 min.</p></div></div>` + chooser('Quer treinar mesmo assim?') + quickCards();
  } else if (p.kind === 'run') {
    h += `<div class="hero orange"><img class="hero-illu" src="img/ui/hero-run.svg" alt=""><div class="in"><span class="chip">Semana ${p.week} · ${esc(p.sub)}</span><h2>${esc(p.title)}</h2><p>${esc(dl)}</p></div></div>
    <div class="card"><p style="font-weight:600">${esc(p.desc)}</p>${p.fuel ? '<p class="muted" style="margin-top:6px">Leve água e 1 gel ou carboidrato a cada 40–45 min.</p>' : ''}</div>
    <div class="sec-h"><h2>Ritmos-alvo</h2></div><div class="paces">${p.paces.map(k => `<div class="pace"><span>${PACES[k].l}</span><b>${PACES[k].v}</b><small>/km · ${PACES[k].d}</small></div>`).join('')}</div>
    <div style="display:grid;gap:10px;margin-top:14px"><button class="btn primary block" id="goRec">${ICON.run} Começar corrida com GPS</button>
    <button class="btn ${c.run ? 'ghost' : ''} block" id="runDone">${c.run ? ICON.check + ' Corrida concluída' : 'Marcar como feita'}</button></div>` + chooser('Prefere uma ficha de academia hoje?');
  } else {
    const done = dayDone(p);
    h += `<div class="hero"><img class="bgimg" src="${exImg(p.ex[0], 1)}" alt="">${ring(progress(p))}<div class="in"><span class="chip">${p.forced ? 'Ficha escolhida' : 'Semana ' + p.week} · ${isToday ? 'Hoje' : esc(sel.toLocaleDateString('pt-BR', { weekday: 'long' }))}</span><h2>${esc(p.title)}</h2><p>${esc(p.muscles)}</p>
    <div class="meta"><span>${ICON.clock}${esc(p.dur)}</span><span>${ICON.dumb}${p.ex.length} exercícios</span><span>Descanso ${esc(p.rest)}</span></div></div></div>
    <div class="toolbar"><button class="btn sm" id="swapW">${ICON.swap} Trocar ficha</button><button class="btn sm" id="editW">${ICON.edit} Editar ficha</button>${p.forced ? '<button class="btn ghost sm" id="unforce">Voltar ao plano</button>' : ''}</div>
    <p class="muted" style="margin:0 4px 12px;font-size:14px">${esc(p.tip)} Toque nas bolinhas para marcar cada série, ou no ✓ para marcar o exercício inteiro.</p>
    ${p.ex.map((e, i) => exRow(p, e, i, c)).join('')}
    <button class="btn ${done ? 'ghost' : 'primary'} block" id="dayAll" style="margin:6px 0 12px">${done ? ICON.check + ' Treino concluído — desmarcar' : 'Marcar treino inteiro como feito'}</button>
    ${p.code === 'D' && !p.forced ? '<div class="card"><b>Opcional:</b> trote leve de 30 min a 6:00–6:25/km.</div>' : ''}
    <p class="muted" style="font-size:13px;margin:6px 4px">Se doer o joelho ou o ombro, pare o exercício.</p>`;
  }
  const v = $('#v-today'); v.innerHTML = h;
  v.querySelectorAll('.week button').forEach(b => b.onclick = () => { const [y, m, d] = b.dataset.d.split('-').map(Number); sel = new Date(y, m - 1, d); renderToday(); });
  v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openExercise(p, b.dataset.open));
  v.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = p.key, id = b.dataset.set, j = +b.dataset.j; checks[k] = checks[k] || {};
    const cur = checks[k][id] || 0, nv = j < cur ? j : j + 1; checks[k][id] = nv; saveCheck(k); vibrate(15);
    const e = p.ex.find(x => x.id === id);
    if (nv > cur && nv < e.sets) startTimer(parseRest(e.rest || p.rest));
    if (nv >= e.sets) toast(`${e.pt} concluído`);
    if (dayDone(p)) toast('Treino concluído! 💪', 3000);
    renderToday();
  });
  v.querySelectorAll('[data-all]').forEach(b => b.onclick = () => {
    const k = p.key, id = b.dataset.all, e = p.ex.find(x => x.id === id); checks[k] = checks[k] || {};
    checks[k][id] = (checks[k][id] || 0) >= e.sets ? 0 : e.sets; saveCheck(k); vibrate(20);
    if (dayDone(p)) toast('Treino concluído! 💪', 3000);
    renderToday();
  });
  v.querySelectorAll('[data-force]').forEach(b => b.onclick = () => { checks[p.key] = { ...(checks[p.key] || {}), w: b.dataset.force }; saveCheck(p.key); renderToday(); VW().scrollTo(0, 0); });
  $('#swapW') && ($('#swapW').onclick = () => {
    openSheet(`<h2 class="disp" style="font-size:28px">Trocar ficha</h2><p class="muted" style="margin-bottom:12px">Treinar outra ficha neste dia. As séries já marcadas continuam salvas.</p>
    <div class="seg col">${Object.entries(ficha).map(([k, w]) => `<button data-sw="${k}" class="${k === p.code ? 'on' : ''}"><b>${k}</b><small>${esc(w.full)}</small></button>`).join('')}</div>
    ${p.forced ? '<button class="btn ghost block" style="margin-top:10px" data-sw="">Voltar ao treino do plano</button>' : ''}`);
    document.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { const c2 = { ...(checks[p.key] || {}) }; if (b.dataset.sw) c2.w = b.dataset.sw; else delete c2.w; checks[p.key] = c2; saveCheck(p.key); closeSheet(); renderToday(); });
  });
  $('#unforce') && ($('#unforce').onclick = () => { const c2 = { ...(checks[p.key] || {}) }; delete c2.w; checks[p.key] = c2; saveCheck(p.key); renderToday(); });
  $('#editW') && ($('#editW').onclick = () => { fichaSel = p.code; go('ficha'); });
  $('#dayAll') && ($('#dayAll').onclick = () => { const k = p.key, all = dayDone(p); checks[k] = checks[k] || {}; p.ex.forEach(e => checks[k][e.id] = all ? 0 : e.sets); saveCheck(k); if (!all) toast('Treino concluído! 💪', 3000); renderToday(); });
  $('#goRec') && ($('#goRec').onclick = () => openRecorder(p));
  $('#runDone') && ($('#runDone').onclick = () => { checks[p.key] = { ...(checks[p.key] || {}), run: !c.run }; saveCheck(p.key); renderToday(); });
  v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  $('#pendAll') && ($('#pendAll').onclick = () => addPend(pendings()));
  $('#pendNo') && ($('#pendNo').onclick = () => { pendings().forEach(x => { checks[x.d] = { ...(checks[x.d] || {}), nopend: [...new Set([...(checks[x.d]?.nopend || []), x.e.id])] }; saveCheck(x.d); }); toast('Ok, deixei pra lá'); renderToday(); });
  $('#pendPick') && ($('#pendPick').onclick = () => {
    const list = pendings();
    openSheet(`<h2 class="disp" style="font-size:28px">Compensar hoje</h2><p class="muted" style="margin-bottom:10px">Marque os que quer incluir no treino de hoje.</p>
    <div class="list">${list.map((x, i) => `<label class="li"><input type="checkbox" data-pi="${i}" checked style="width:22px;min-height:22px"><div class="grow"><b>${esc(x.e.pt)}</b><small>${new Date(x.d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'numeric' })} · Treino ${x.code}</small></div></label>`).join('')}</div>
    <button class="btn primary block" style="margin-top:12px" id="pickOk">Incluir selecionados</button>`);
    $('#pickOk').onclick = () => { addPend(list.filter((_, i) => document.querySelector(`[data-pi="${i}"]`).checked)); closeSheet(); };
  });
}
// exercícios não concluídos nos últimos 7 dias (que ainda não foram compensados nem dispensados)
function pendings() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const taken = new Set(); Object.values(checks).forEach(c => (c.xtra || []).forEach(x => taken.add(x.d + '|' + x.id)));
  const out = [];
  for (let i = 7; i >= 1; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i); const p = planFor(d); if (p.kind !== 'gym') continue;
    const c = checks[p.key] || {}, no = new Set(c.nopend || []);
    const started = p.ex.some(e => (c[e.id] || 0) > 0);
    for (const e of p.ex) { if (e.from) continue; if ((c[e.id] || 0) >= e.sets || no.has(e.id) || taken.has(p.key + '|' + e.id)) continue; out.push({ d: p.key, id: e.id, code: p.code, e, started }); }
  }
  return out;
}
function addPend(list) {
  if (!list.length) return;
  const k = dayKey(new Date()); const c = { ...(checks[k] || {}) };
  c.xtra = [...(c.xtra || []), ...list.map(x => ({ d: x.d, id: x.id, code: x.code }))];
  checks[k] = c; saveCheck(k); sel = new Date(); sel.setHours(0, 0, 0, 0);
  toast(`${list.length} exercício${list.length > 1 ? 's' : ''} incluído${list.length > 1 ? 's' : ''} hoje`); renderToday();
}
function quickCards() {
  return `<div class="sec-h"><h2>Atalhos</h2></div><div class="list">
  <button class="li" id="tCoach"><div class="grow"><b>Coach</b><small>Quem aparece nos exercícios e conversa com você</small></div><span class="muted">${CO().name}</span> ›</button>
  <button class="li" id="t3d"><div class="grow"><b>Boneco 3D</b><small>Visual do corpo que mostra os músculos</small></div><span class="muted" id="t3dName">${BODY_STYLES[cur3d()] || 'Manequim'}</span> ›</button>
  <button class="li" data-go="plan">${ICON.bolt}<div class="grow"><b>Plano completo</b><small>16 semanas até os 21 km</small></div>›</button>
  <button class="li" data-go="food">${ICON.dumb}<div class="grow"><b>Cardápio do dia</b><small>Refeições com quantidades</small></div>›</button>
  <button class="li" data-go="coach">${ICON.bolt}<div class="grow"><b>Falar com o Coach</b><small>Dúvidas de treino, dieta e receitas</small></div>›</button></div>`;
}
const parseRest = r => { const m = /(\d+)–?(\d+)?\s*s/.exec(r); return m ? +(m[2] || m[1]) : 90; };

function openExercise(p, id) {
  const e = p.ex.find(x => x.id === id), c = checks[p.key] || {};
  const code = e.from ? e.from.code : p.code, fid = e.from ? e.from.id : e.id;
  const [mp, ms] = musclesOf(e), how = howTo(e), hasHow = e.img || how.a || how.b;
  openSheet(`<div class="vtabs"><button class="on" data-vt="3d">Músculos 3D</button>${hasHow ? '<button data-vt="ph">Como fazer</button>' : ''}</div>
  <div class="b3d" id="b3d"><div class="b3d-load">Carregando corpo 3D…</div><div class="b3d-ctl"><button data-side="front">Frente</button><button data-side="back">Costas</button></div><span class="b3d-hint">Arraste para os lados para girar</span></div>
  ${e.img ? `<div class="demo2" id="phView" hidden><figure><img src="${exImg(e, 0)}" alt="Posição inicial: ${esc(e.pt)}"><figcaption><b>1</b> Início</figcaption></figure><span class="arr">›</span><figure><img src="${exImg(e, 1)}" alt="Posição final: ${esc(e.pt)}"><figcaption><b>2</b> Fim</figcaption></figure></div>` : hasHow ? `<div class="howtxt" id="phView" hidden><div><b>1</b><span><small>Início</small>${esc(how.a || '—')}</span></div><div><b>2</b><span><small>Fim</small>${esc(how.b || '—')}</span></div><p class="muted">Foto deste exercício em breve.</p></div>` : ''}
  ${musLegend(mp, ms)}
  <h2 class="disp" style="font-size:30px;margin-top:14px">${esc(e.pt)}</h2><p class="muted">${esc(e.en || '')}</p>
  <div class="stats4" style="margin-top:12px"><div><small>Séries</small><b>${e.sets}</b></div><div><small>Reps</small><b>${esc(e.r)}</b></div><div><small>Carga</small><b>${esc(e.load || '—')}</b></div><div><small>Descanso</small><b>${esc((e.rest || p.rest).replace(' s', 's'))}</b></div></div>
  ${e.obs ? `<p class="card" style="margin-top:10px;box-shadow:none;background:var(--surf2)">${esc(e.obs)}</p>` : ''}
  ${e.cues?.length ? `<ul class="cues">${e.cues.map((t, i) => `<li><b>${i + 1}</b><span>${esc(t)}</span></li>`).join('')}</ul>` : '<div style="height:12px"></div>'}
  <div style="display:grid;gap:8px"><button class="btn primary block" id="exSet">Marcar série ${Math.min((c[e.id] || 0) + 1, e.sets)} de ${e.sets}</button>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn block" id="exAll">${ICON.check} Exercício feito</button><button class="btn block" id="exEdit">${ICON.edit} Editar</button></div>
  <a class="btn ghost block" href="https://www.youtube.com/results?search_query=${encodeURIComponent((e.en || e.pt) + ' execução correta')}" target="_blank" rel="noopener">Ver vídeo no YouTube</a></div>`);
  open3d($('#b3d'), mp, ms);
  document.querySelectorAll('[data-vt]').forEach(b => b.onclick = () => { document.querySelectorAll('[data-vt]').forEach(x => x.classList.toggle('on', x === b)); $('#b3d').hidden = b.dataset.vt !== '3d'; $('#phView') && ($('#phView').hidden = b.dataset.vt !== 'ph'); });
  $('#exSet').onclick = () => { checks[p.key] = checks[p.key] || {}; const cur = checks[p.key][e.id] || 0; if (cur < e.sets) { checks[p.key][e.id] = cur + 1; saveCheck(p.key); vibrate(15); if (cur + 1 < e.sets) startTimer(parseRest(e.rest || p.rest)); } closeSheet(); renderToday(); };
  $('#exAll').onclick = () => { checks[p.key] = checks[p.key] || {}; checks[p.key][e.id] = e.sets; saveCheck(p.key); vibrate(20); closeSheet(); toast(`${e.pt} concluído`); renderToday(); };
  $('#exEdit').onclick = () => editExercise(code, fid, () => go(view));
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
function openSheet(html) { if (sheet3d) { sheet3d.dispose(); sheet3d = null; } $('#sheetBody').innerHTML = html; $('#sheet').hidden = false; $('#sheetBg').hidden = false; $('#sheet').scrollTop = 0; }
function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; if (sheet3d) { sheet3d.dispose(); sheet3d = null; } }
$('#sheetBg').onclick = closeSheet;
$('#sheetX').onclick = closeSheet;
// arrastar pra baixo fecha a janela
{ let y0 = null, dy = 0; const sh = $('#sheet');
  const start = e => { if (sh.scrollTop > 0 && !e.target.closest('#sheetTop')) return; if (e.target.closest('.b3d,input,textarea,select')) return; y0 = e.touches[0].clientY; dy = 0; sh.classList.add('drag'); };
  const move = e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); } };
  const end = () => { if (y0 == null) return; sh.classList.remove('drag'); sh.style.transform = ''; if (dy > 90) closeSheet(); y0 = null; };
  sh.addEventListener('touchstart', start, { passive: true }); sh.addEventListener('touchmove', move, { passive: false }); sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end); }
// bloqueia zoom da página (pinça e duplo toque) no iPhone
['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
// duplo toque: bloqueado por touch-action: manipulation no CSS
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
  $('#v-acts').innerHTML = stravaCard() + `<div class="card"><h3 style="font-weight:700">Esta semana</h3>
  <div class="stats3" style="margin-top:8px"><div><small>Distância</small><b>${km(thisW.reduce((t, a) => t + (a.distance_m || 0), 0))} km</b></div><div><small>Tempo</small><b>${fmtTime(thisW.reduce((t, a) => t + (a.duration_s || 0), 0))}</b></div><div><small>Atividades</small><b>${thisW.length}</b></div></div>
  <div class="bars" aria-label="Km de corrida nas últimas 8 semanas">${weeks.map(w => `<div><i style="height:${w.km / mx * 100}%"></i><small>${w.s.getDate()}/${w.s.getMonth() + 1}</small></div>`).join('')}</div></div>
  <div class="sec-h"><h2>Feed</h2><button id="addAct">+ Registrar</button></div>
  ${acts.length ? acts.map(a => { const d = new Date(a.started_at), run = a.type === 'run';
    return `<button class="card act" data-id="${a.id}"><div class="hd"><div class="av">${run ? ICON.run : ICON.dumb}</div><div class="grow"><h3>${esc(a.name)}</h3><div class="when">${d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div></div>${a.source === 'strava' ? '<span class="chip strava">' + ICON.strava + 'Strava</span>' : ''}</div>
    <div class="stats3"><div><small>Distância</small><b>${a.distance_m ? km(a.distance_m) + ' km' : '—'}</b></div><div><small>${run ? 'Ritmo' : 'Tipo'}</small><b>${run && a.distance_m ? fmtPace(a.duration_s / (a.distance_m / 1000)) + '/km' : esc(tipoNome(a.type))}</b></div><div><small>Tempo</small><b>${fmtTime(a.duration_s || 0)}</b></div></div>
    ${routeSvg(a.path)}${a.note ? `<p class="muted" style="margin-top:8px">${esc(a.note)}</p>` : ''}</button>`; }).join('')
    : `<div class="card empty"><img src="img/ui/hero-run.svg" alt=""><h3>Nenhuma atividade ainda</h3><p class="muted">Toque em Gravar para registrar sua primeira corrida com GPS.</p></div>`}`;
  $('#addAct').onclick = addActivity;
  bindStrava();
  document.querySelectorAll('.act').forEach(b => b.onclick = () => openAct(b.dataset.id));
}
const tipoNome = t => ({ run: 'Corrida', gym: 'Musculação', ride: 'Bike', walk: 'Caminhada', swim: 'Natação', other: 'Outro' }[t] || t);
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
  ${a.strava_id ? `<a class="btn ghost block" style="margin-top:12px" href="https://www.strava.com/activities/${encodeURIComponent(a.strava_id)}" target="_blank" rel="noopener">${ICON.strava} Ver no Strava</a>` : ''}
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
  $('#v-coach').innerHTML = `<div class="card coach-hero"><img src="${CO().photo}" alt="${CO().name}"><div><h3 style="font-weight:800;font-size:18px">${CO().name} · ${CO().sua} coach Hybrid</h3><p class="muted" style="font-size:14px">${CO().ela} conhece seu plano, seus treinos e suas corridas. Pergunte sobre treino, alimentação, receitas e recuperação.</p></div></div>
  <div class="quick">${q.map(x => `<button>${esc(x)}</button>`).join('')}</div>
  <div class="chat" id="chat" style="margin-top:12px">${chat.map(m => m.role === 'user' ? `<div class="msg u">${esc(m.content)}</div>` : biaMsg(md(m.content))).join('')}</div>`;
  document.querySelectorAll('.quick button').forEach(b => b.onclick = () => askCoach(b.textContent));
  if (!$('#coachComposer')) {
    const c = document.createElement('div'); c.className = 'composer'; c.id = 'coachComposer';
    c.innerHTML = `<form><input id="coachIn" placeholder="Pergunte ${CO().a === 'a' ? 'à' : 'ao'} ${CO().name}…" autocomplete="off" aria-label="Mensagem"><button aria-label="Enviar">${ICON.send}</button></form>`;
    $('#app').appendChild(c); c.querySelector('form').onsubmit = e => { e.preventDefault(); const v = $('#coachIn').value.trim(); if (v) { $('#coachIn').value = ''; askCoach(v); } };
  }
  $('#coachComposer').hidden = false;
  VW().scrollTo(0, VW().scrollHeight);
}
function context() {
  const p = planFor(new Date()), m = menu(p), c = checks[p.key] || {};
  const last = acts.slice(0, 8).map(a => `${a.started_at.slice(0, 10)} ${tipoNome(a.type)} ${a.distance_m ? km(a.distance_m) + ' km' : ''} ${fmtTime(a.duration_s || 0)}${a.type === 'run' && a.distance_m ? ' ritmo ' + fmtPace(a.duration_s / (a.distance_m / 1000)) + '/km' : ''}${a.splits?.length ? ' parciais ' + a.splits.map(fmtPace).join(',') : ''}`).join('\n');
  const done7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); const q = planFor(d); return `${q.key} ${q.kind === 'gym' ? q.short : q.kind === 'run' ? q.sub : q.kind}: ${dayDone(q) ? 'feito' : q.kind === 'rest' || q.kind === 'none' ? '-' : Math.round(progress(q) * 100) + '%'}`; }).join('\n');
  const today = p.kind === 'gym' ? `${p.title}: ${p.ex.map(e => `${e.pt} ${e.sets}x${e.r}${e.load ? ' carga ' + e.load : ''} (${c[e.id] || 0} séries feitas)`).join('; ')}` : p.kind === 'run' ? `${p.title}: ${p.desc} Ritmos: ${p.paces.map(k => PACES[k].l + ' ' + PACES[k].v).join(', ')}` : p.kind;
  return { hoje: new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), semana: p.week, treino_hoje: today, cardapio_hoje: `${m.label}: ${m.kcal} kcal, ${m.prot} g proteína`, ultimos_7_dias: done7, atividades_recentes: last || 'nenhuma ainda', perfil: { nome: profile.name, peso_kg: profile.weight, altura_cm: profile.height }, despensa: profile.pantry || '', ficha_atual: Object.entries(ficha).map(([k, w]) => `${k} ${w.full}: ` + w.ex.map(e => `${e.pt} ${e.s}x${e.r}${e.load ? ' (' + e.load + ')' : ''}`).join(', ')).join(' | '), pendencias: pendings().map(x => `${x.d} ${x.e.pt}`).join(', ') || 'nenhuma' };
}
async function askCoach(text) {
  if (view !== 'coach') go('coach');
  if (!chat) await loadChat();
  chat.push({ role: 'user', content: text });
  const box = $('#chat'); box.insertAdjacentHTML('beforeend', `<div class="msg u">${esc(text)}</div><div class="msg-a" id="typing"><img src="${CO().avatar}" alt=""><div class="msg a typing">${CO().name} está digitando…</div></div>`); VW().scrollTo(0, VW().scrollHeight);
  sb.from('chat').insert({ user_id: user.id, role: 'user', content: text });
  const { data, error } = await sb.functions.invoke('coach', { body: { messages: chat.slice(-16), context: context(), coach: coachKey() || 'bia' } });
  $('#typing')?.remove();
  const ans = error ? 'Não consegui responder agora. Verifique a conexão e tente de novo.' : data?.text || 'Sem resposta.';
  if (!error) { chat.push({ role: 'assistant', content: ans }); sb.from('chat').insert({ user_id: user.id, role: 'assistant', content: ans }); }
  box.insertAdjacentHTML('beforeend', biaMsg(md(ans))); VW().scrollTo(0, VW().scrollHeight);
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
  <button class="li" id="t3d"><div class="grow"><b>Boneco 3D</b><small>Visual do corpo que mostra os músculos</small></div><span class="muted" id="t3dName">${BODY_STYLES[cur3d()] || 'Manequim'}</span> ›</button>
  <button class="li" data-go="plan"><div class="grow"><b>Plano de 16 semanas</b><small>Ver todas as semanas</small></div>›</button>
  ${isIOS && !standalone ? '<div class="li"><div class="grow"><b>Instale no iPhone</b><small>No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início". É preciso instalar para receber notificações.</small></div></div>' : ''}
  <button class="li" id="logout" style="color:#e5484d"><div class="grow"><b>Sair</b></div></button></div>`);
  $('#profF').onsubmit = async e => { e.preventDefault(); Object.assign(profile, { name: $('#pN').value.trim(), weight: +$('#pW').value || null, height: +$('#pH').value || null, start_date: $('#pS').value || START });
    const { error } = await sb.from('profiles').upsert(profile); toast(error ? 'Erro ao salvar' : 'Perfil salvo'); $('#avatarTxt').textContent = (profile.name || user.email)[0].toUpperCase(); closeSheet(); go(view); };
  $('#tPush').onclick = async () => { const s = $('#tPush .sw'); if (s.classList.contains('on')) { await pushDisable(); s.classList.remove('on'); } else if (await pushEnable()) s.classList.add('on'); };
  $('#tBio') && ($('#tBio').onclick = async () => { const s = $('#tBio .sw'); if (s.classList.contains('on')) { localStorage.removeItem('hy-bio'); s.classList.remove('on'); toast('Face ID desativado'); } else { try { await bioEnable(); s.classList.add('on'); toast('Face ID ativado'); } catch { toast('Não foi possível ativar'); } } });
  $('#t3d').onclick = pick3d;
  $('#tCoach').onclick = () => pickCoach(false);
  document.querySelectorAll('#sheet [data-go]').forEach(b => b.onclick = () => { closeSheet(); go(b.dataset.go); });
  $('#logout').onclick = async () => { await sb.auth.signOut(); localStorage.removeItem('hy-bio'); sessionStorage.clear(); location.reload(); };
}

const BODY_STYLES = { manequim: 'Manequim', holo: 'Holograma', anatomico: 'Anatômico', xray: 'Raio-X' };
function cur3d() { try { return localStorage.getItem('hy-3d') || 'manequim'; } catch (_) { return 'manequim'; } }
function pick3d() {
  const c = cur3d();
  openSheet(`<h2 class="disp" style="font-size:28px">Boneco 3D</h2><p class="muted" style="margin:4px 0 14px">Escolha o visual. Ele fica salvo até você trocar aqui de novo.</p>
  <div class="b3dpick">${Object.entries(BODY_STYLES).map(([k, n]) => `<button data-st="${k}" class="${k === c ? 'on' : ''}"><img src="img/ui/b3d-${k}.webp" alt=""><b>${n}</b></button>`).join('')}</div>
  <button class="btn ghost block" style="margin-top:12px" id="b3dBack">Voltar ao perfil</button>`);
  document.querySelectorAll('.b3dpick [data-st]').forEach(b => b.onclick = () => { try { localStorage.setItem('hy-3d', b.dataset.st); } catch (_) {} vibrate(10); toast(`Boneco: ${BODY_STYLES[b.dataset.st]}`); pick3d(); if (ficha3d) { ficha3d.dispose(); ficha3d = null; if (view === 'ficha') renderFicha(); } });
  $('#b3dBack').onclick = openProfile;
}

/* ================= FICHA (editável) ================= */
let fichaSel = 'A';
function renderFicha() {
  if (!ficha[fichaSel]) fichaSel = 'A';
  const w = ficha[fichaSel], tp = planFor(new Date()), isToday = tp.kind === 'gym' && tp.code === fichaSel, c = checks[tp.key] || {};
  const done = w.ex.filter(e => isToday && (c[e.id] || 0) >= (tp.ex.find(x => x.id === e.id)?.sets || e.s)).length;
  const P = new Set(), Q = new Set(); w.ex.forEach(e => { const [a, b] = musclesOf(e); a.forEach(x => P.add(x)); b.forEach(x => Q.add(x)); }); P.forEach(x => Q.delete(x));
  $('#v-ficha').innerHTML = `<div class="seg big">${Object.entries(ficha).map(([k, x]) => `<button data-f="${k}" class="${k === fichaSel ? 'on' : ''}"><b>${k}</b><small>${esc(x.title)}</small></button>`).join('')}</div>
  <div class="card fh"><div class="grow"><h2 class="disp" style="font-size:28px">${esc(w.full)}</h2><p class="muted">${esc(w.muscles)} · ${esc(w.dur)} · descanso ${esc(w.rest)}</p>
  ${isToday ? `<span class="chip ok" style="margin-top:8px">É o treino de hoje · ${done}/${w.ex.length} feitos</span>` : ''}</div><button class="btn sm" id="fHead" aria-label="Editar nome e descanso">${ICON.edit}</button></div>
  <div class="card b3d-card"><div class="b3d tall" id="fb3d"><div class="b3d-load">Carregando corpo 3D…</div><div class="b3d-ctl"><button data-side="front">Frente</button><button data-side="back">Costas</button></div><span class="b3d-hint">Arraste para os lados para girar</span></div>${musLegend([...P], [...Q])}</div>
  ${!isToday ? `<button class="btn primary block" id="fToday" style="margin-bottom:12px">${ICON.dumb} Treinar esta ficha hoje</button>` : ''}
  <div class="list">${w.ex.map((e, i) => { const ok = isToday && (c[e.id] || 0) >= (tp.ex.find(x => x.id === e.id)?.sets || e.s);
    return `<div class="frow ${ok ? 'done' : ''}"><button class="fth" data-fe="${e.id}"><img src="${exImg(e)}" alt="" loading="lazy"></button>
    <button class="grow fi" data-fe="${e.id}"><b>${i + 1}. ${esc(e.pt)}</b><small>${e.s} × ${esc(e.r)}${e.load ? ' · ' + esc(e.load) : ''}${e.obs ? ' · ' + esc(e.obs) : ''}</small><small class="mus">${musclesOf(e)[0].map(m => MUSCLES_PT[m]).join(' · ')}</small></button>
    <div class="fmv"><button data-mv="${i}" data-dir="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${ICON.up}</button><button data-mv="${i}" data-dir="1" aria-label="Descer" ${i < w.ex.length - 1 ? '' : 'disabled'}>${ICON.down}</button></div>
    <button class="chk ${ok ? 'on' : ''}" data-fd="${e.id}" aria-label="Marcar como feito hoje">${ICON.check}</button></div>`; }).join('')}</div>
  <button class="btn block" id="fAdd" style="margin-top:12px">${ICON.plus} Adicionar exercício</button>
  <button class="link" id="fReset" style="display:block;margin:14px auto 0">Restaurar ficha ${fichaSel} original</button>
  <p class="muted" style="font-size:13px;margin:10px 4px">O ✓ marca o exercício como feito hoje. Toque no exercício para editar séries, repetições e carga.</p>`;
  if (ficha3d) { ficha3d.dispose(); ficha3d = null; }
  open3d($('#fb3d'), [...P], [...Q], v => ficha3d = v);
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { fichaSel = b.dataset.f; renderFicha(); });
  document.querySelectorAll('[data-fe]').forEach(b => b.onclick = () => editExercise(fichaSel, b.dataset.fe, renderFicha));
  document.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.dir, ex = w.ex; [ex[i], ex[j]] = [ex[j], ex[i]]; saveFicha(); renderFicha(); });
  document.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => {
    const k = dayKey(new Date()), id = b.dataset.fd;
    if (!isToday) { checks[k] = { ...(checks[k] || {}), w: fichaSel }; toast(`Hoje virou dia do ${w.full}`); }
    const p2 = planFor(new Date()), e = p2.ex.find(x => x.id === id), cc = checks[k] = checks[k] || {};
    cc[id] = (cc[id] || 0) >= e.sets ? 0 : e.sets; saveCheck(k); vibrate(20);
    if (dayDone(p2)) toast('Treino concluído! 💪', 3000);
    renderFicha();
  });
  $('#fToday') && ($('#fToday').onclick = () => { const k = dayKey(new Date()); checks[k] = { ...(checks[k] || {}), w: fichaSel }; saveCheck(k); sel = new Date(); sel.setHours(0, 0, 0, 0); go('today'); });
  $('#fAdd').onclick = () => openLibrary(fichaSel, renderFicha);
  $('#fHead').onclick = () => {
    openSheet(`<h2 class="disp" style="font-size:28px">Ficha ${fichaSel}</h2><form id="fhF" class="form2">
    <label class="full">Nome<input id="fhN" value="${esc(w.full)}"></label><label class="full">Músculos / foco<input id="fhM" value="${esc(w.muscles)}"></label>
    <label>Duração<input id="fhD" value="${esc(w.dur)}"></label><label>Descanso<input id="fhR" value="${esc(w.rest)}" placeholder="60–90 s"></label>
    <button class="btn primary block full">Salvar</button></form>`);
    $('#fhF').onsubmit = e => { e.preventDefault(); Object.assign(w, { full: $('#fhN').value.trim() || w.full, muscles: $('#fhM').value.trim(), dur: $('#fhD').value.trim(), rest: $('#fhR').value.trim() || w.rest }); saveFicha(); closeSheet(); renderFicha(); toast('Ficha salva'); };
  };
  $('#fReset').onclick = () => { const b = $('#fReset'); if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Toque de novo para confirmar (suas edições nesta ficha serão perdidas)'; return; } ficha[fichaSel] = clone(WORKOUTS[fichaSel]); saveFicha(); renderFicha(); toast('Ficha restaurada'); };
}
/* Biblioteca: escolher exercício ou criar do zero */
function openLibrary(code, after) {
  const w = ficha[code]; let g = 'Todos', q = '';
  const mine = () => { const seen = new Set(); return Object.values(ficha).flatMap(x => x.ex).filter(e => e.custom && !seen.has(e.pt.toLowerCase()) && seen.add(e.pt.toLowerCase())); };
  openSheet(`<h2 class="disp" style="font-size:28px">Adicionar exercício</h2><p class="muted">${esc(w.full)}</p>
  <button class="btn primary block" id="lNew" style="margin:12px 0 10px">${ICON.plus} Criar exercício do zero</button>
  <input id="lQ" placeholder="Buscar: agachamento, remada, prancha…" aria-label="Buscar exercício" autocomplete="off">
  <div class="mchips" id="lG" style="margin:10px 0 4px">${['Todos', ...(mine().length ? ['Meus'] : []), ...GROUPS].map(x => `<button type="button" data-g="${x}" class="${x === g ? 'on' : ''}">${x}</button>`).join('')}</div>
  <div class="list" id="lL"></div>`);
  const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const draw = () => {
    const nq = norm(q), inF = new Set(w.ex.map(e => e.lib || e.img).filter(Boolean));
    let rows = g === 'Meus' ? mine().map(e => ({ mineEx: e, k: 'm:' + e.id, pt: e.pt, g: 'Meus', eq: e.eq || 'Criado por você', photo: !!e.img })) : LIB.filter(x => g === 'Todos' || x.g === g);
    if (nq) rows = rows.filter(x => norm(x.pt + ' ' + (x.en || '') + ' ' + (x.eq || '')).includes(nq));
    $('#lL').innerHTML = rows.length ? rows.map(x => `<button class="li" data-k="${x.k}"><div class="grow"><b>${esc(x.pt)}</b><small>${esc(x.g)} · ${esc(x.eq || '')}${x.photo ? ' · com foto' : ''}</small></div>${inF.has(x.k) ? '<span class="muted" style="font-size:12px">na ficha</span>' : ICON.plus}</button>`).join('') : '<p class="muted" style="padding:14px">Nada encontrado. Use "Criar exercício do zero".</p>';
    $('#lL').querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k, id = 'u' + Date.now().toString(36);
      if (k.startsWith('m:')) { const src = rows.find(r => r.k === k).mineEx; w.ex.push({ ...clone(src), id }); }
      else { const l = LIB_BY[k]; w.ex.push({ id, pt: l.pt, en: l.en, s: l.sets, r: l.reps, lib: l.k, img: l.photo ? l.k : '', cues: l.cues.slice() }); }
      saveFicha(); vibrate(10); toast('Adicionado à ficha'); draw(); after?.();
    });
  };
  draw();
  $('#lQ').oninput = e => { q = e.target.value; draw(); };
  $('#lG').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { g = b.dataset.g; $('#lG').querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('#lNew').onclick = () => editExercise(code, null, after);
}
function editExercise(code, id, after) {
  const w = ficha[code], e = id ? w.ex.find(x => x.id === id) : null, isNew = !e;
  const x = e || { id: 'u' + Date.now().toString(36), pt: '', en: '', s: 3, r: '12', load: '', img: '', cues: [], custom: 1 };
  const [mp, ms] = musclesOf(x), how = howTo(x);
  const chips = (sel, idn) => `<div class="mchips" id="${idn}">${Object.entries(MUSCLES_PT).map(([k, n]) => `<button type="button" data-mu="${k}" class="${sel.includes(k) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  openSheet(`<h2 class="disp" style="font-size:28px">${isNew ? 'Criar exercício' : 'Editar exercício'}</h2><p class="muted">${esc(w.full)}</p>
  <form id="exF" class="form2">
  <label class="full">Nome<input id="eN" value="${esc(x.pt)}" required placeholder="Ex.: Agachamento livre"></label>
  <label>Séries<input id="eS" type="number" min="1" max="10" inputmode="numeric" value="${esc(x.s)}"></label>
  <label>Repetições<input id="eR" value="${esc(x.r)}" placeholder="10, 8–12, 30 s"></label>
  <label>Carga<input id="eL" value="${esc(x.load || '')}" placeholder="Ex.: 20 kg"></label>
  <label>Descanso<input id="eT" value="${esc(x.rest || '')}" placeholder="Ex.: 90 s"></label>
  <label class="full">Equipamento<input id="eQ" value="${esc(x.eq || LIB_BY[x.lib]?.eq || '')}" placeholder="Ex.: halteres, polia, máquina"></label>
  <label class="full">Observação<input id="eO" value="${esc(x.obs || '')}" placeholder="Ex.: pegada fechada, banco 30°"></label>
  <label class="full">Posição inicial<input id="eA" value="${esc(x.a || how.a)}" placeholder="Como começa o movimento"></label>
  <label class="full">Posição final<input id="eB" value="${esc(x.b || how.b)}" placeholder="Como termina o movimento"></label>
  <label class="full">Dicas de execução (uma por linha)<textarea id="eC" rows="3" placeholder="Ex.: Costas retas">${esc((x.cues || []).join('\n'))}</textarea></label>
  <label class="full">Foto de demonstração<select id="eI"><option value="">Sem foto</option>${IMG_LIB.map(([k, n]) => `<option value="${k}" ${x.img === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
  <div class="full"><b style="font-size:13px;color:var(--ink2)">Músculos principais</b>${chips(mp, 'eMus')}</div>
  <div class="full"><b style="font-size:13px;color:var(--ink2)">Músculos auxiliares</b>${chips(ms, 'eMus2')}</div>
  <button class="btn primary block full">Salvar</button>
  ${isNew ? '' : '<button type="button" class="btn ghost block full" id="eDel" style="color:#e5484d">Remover da ficha</button>'}</form>`);
  $('#exF').onsubmit = ev => { ev.preventDefault();
    const p1 = [...document.querySelectorAll('#eMus .on')].map(b => b.dataset.mu), s1 = [...document.querySelectorAll('#eMus2 .on')].map(b => b.dataset.mu).filter(m => !p1.includes(m));
    if (p1.length || s1.length) x.mus = { p: p1, s: s1 }; else delete x.mus;
    const hw = howTo({ lib: x.lib, img: $('#eI').value }), A = $('#eA').value.trim(), B = $('#eB').value.trim();
    Object.assign(x, { pt: $('#eN').value.trim() || 'Exercício', s: Math.max(1, Math.min(10, +$('#eS').value || 3)), r: $('#eR').value.trim() || '12', load: $('#eL').value.trim(), rest: $('#eT').value.trim(), eq: $('#eQ').value.trim(), obs: $('#eO').value.trim(), img: $('#eI').value, cues: $('#eC').value.split('\n').map(t => t.trim()).filter(Boolean) });
    if (A && A !== hw.a) x.a = A; else delete x.a; if (B && B !== hw.b) x.b = B; else delete x.b;
    if (!x.rest) delete x.rest;
    if (isNew) w.ex.push(x); saveFicha(); closeSheet(); toast(isNew ? 'Exercício criado' : 'Ficha salva'); after?.(); };
  document.querySelectorAll('#eMus button,#eMus2 button').forEach(b => b.onclick = () => b.classList.toggle('on'));
  $('#eI').onchange = () => { const a = IMG_MUS[$('#eI').value]; if (!a) return; document.querySelectorAll('#eMus button').forEach(b => b.classList.toggle('on', a[0].includes(b.dataset.mu))); document.querySelectorAll('#eMus2 button').forEach(b => b.classList.toggle('on', a[1].includes(b.dataset.mu))); };
  $('#eDel') && ($('#eDel').onclick = () => { const b = $('#eDel'); if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Toque de novo para remover'; return; } w.ex = w.ex.filter(y => y.id !== x.id); saveFicha(); closeSheet(); toast('Exercício removido'); after?.(); });
}

/* ================= STRAVA ================= */
const stravaOn = () => !!profile?.strava_athlete;
function stravaCard() {
  if (!STRAVA_CLIENT_ID) return `<div class="card strava-card">${ICON.strava}<div class="grow"><b>Strava</b><small>A conexão com o Strava ainda está sendo configurada.</small></div></div>`;
  if (!stravaOn()) return `<div class="card strava-card">${ICON.strava}<div class="grow"><b>Conectar ao Strava</b><small>Traga suas corridas, pedais e treinos do Strava para o Hybrid automaticamente.</small></div><button class="btn primary sm" id="stConnect">Conectar</button></div>`;
  const last = profile.strava_synced ? new Date(profile.strava_synced).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'nunca';
  return `<div class="card"><div class="strava-card" style="padding:0;box-shadow:none">${ICON.strava}<div class="grow"><b>Strava conectado</b><small>${esc(profile.strava_athlete)} · sincronizado ${esc(last)}</small></div><button class="btn sm" id="stSync">Sincronizar</button></div>
  <form id="stLink" style="display:flex;gap:8px;margin-top:12px"><input id="stUrl" placeholder="Cole o link de uma atividade do Strava" inputmode="url" aria-label="Link do Strava"><button class="btn primary sm">Importar</button></form>
  <p class="muted" style="font-size:12px;margin-top:6px">No app do Strava: abra a atividade → Compartilhar → Copiar link, e cole aqui.</p></div>`;
}
function bindStrava() {
  $('#stConnect') && ($('#stConnect').onclick = () => {
    const redirect = location.origin + location.pathname;
    location.href = `https://www.strava.com/oauth/authorize?client_id=${encodeURIComponent(STRAVA_CLIENT_ID)}&response_type=code&redirect_uri=${encodeURIComponent(redirect)}&approval_prompt=auto&scope=read,activity:read_all`;
  });
  $('#stSync') && ($('#stSync').onclick = () => stravaSync(false));
  $('#stLink') && ($('#stLink').onsubmit = async e => { e.preventDefault(); const m = /activities\/(\d+)/.exec($('#stUrl').value) || /^(\d{6,})$/.exec($('#stUrl').value.trim());
    if (!m) { toast('Link inválido. Use o link de uma atividade (…/activities/123…)'); return; }
    toast('Importando…'); const { data, error } = await sb.functions.invoke('strava', { body: { action: 'import', id: m[1] } });
    if (error || data?.error) return toast(data?.error || 'Não consegui importar agora');
    $('#stUrl').value = ''; await loadActs(); renderActs(); toast('Atividade importada do Strava'); });
}
async function stravaSync(silent) {
  if (!stravaOn()) return;
  if (!silent) toast('Sincronizando com o Strava…');
  const { data, error } = await sb.functions.invoke('strava', { body: { action: 'sync' } });
  if (error || data?.error) { if (!silent) toast(data?.error || 'Não consegui falar com o Strava'); return; }
  profile.strava_synced = new Date().toISOString(); await loadActs();
  if (view === 'acts') renderActs();
  if (!silent) toast(data.added ? `${data.added} atividade${data.added > 1 ? 's' : ''} nova${data.added > 1 ? 's' : ''} do Strava` : 'Tudo em dia com o Strava');
}
// volta do login no Strava (?code=...) e sincronização automática
const stravaCode = new URLSearchParams(location.search).get('code');
if (stravaCode && new URLSearchParams(location.search).get('scope')) { sessionStorage.setItem('hy-strava-code', stravaCode); history.replaceState(null, '', location.pathname + '#acts'); }
async function stravaAfterLogin() {
  const code = sessionStorage.getItem('hy-strava-code');
  if (code) {
    sessionStorage.removeItem('hy-strava-code'); toast('Conectando ao Strava…', 4000);
    const { data, error } = await sb.functions.invoke('strava', { body: { action: 'auth', code } });
    if (error || data?.error) return toast(data?.error || 'Não consegui conectar ao Strava');
    profile.strava_athlete = data.athlete; profile.strava_synced = new Date().toISOString(); await loadActs(); go('acts');
    toast(`Strava conectado! ${data.added || 0} atividades importadas`, 4000);
  } else if (stravaOn() && (!profile.strava_synced || Date.now() - new Date(profile.strava_synced) > 30 * 60e3)) stravaSync(true);
}

/* ================= CORPO 3D ================= */
const MUSCLES_PT = { peitoral: 'Peitoral', deltoides: 'Ombros', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço', trapezio: 'Trapézio', dorsais: 'Dorsais', costas_medias: 'Costas médias', lombar: 'Lombar', abdomen: 'Abdômen', obliquos: 'Oblíquos', gluteos: 'Glúteos', gluteo_medio: 'Glúteo médio', quadriceps: 'Quadríceps', posteriores: 'Posteriores', adutores: 'Adutores', panturrilha: 'Panturrilha', tibial: 'Tibial' };
let sheet3d = null, ficha3d = null, body3dMod = null;
function musLegend(p, s) {
  if (!p.length && !s.length) return '<p class="muted" style="font-size:13px;margin:8px 2px">Sem músculos definidos para este exercício.</p>';
  return `<div class="mleg">${p.map(m => `<span class="mp">${MUSCLES_PT[m] || m}</span>`).join('')}${s.map(m => `<span class="ms">${MUSCLES_PT[m] || m}</span>`).join('')}</div>
  <p class="mkey"><i class="dp"></i>Principal <i class="ds"></i>Auxiliar</p>`;
}
async function open3d(el, p, s, keep) {
  if (!el) return;
  try {
    body3dMod = body3dMod || await import('./body3d.js');
    if (!el.isConnected) return;
    el.querySelector('.b3d-load')?.remove();
    let st = 'manequim'; try { st = localStorage.getItem('hy-3d') || st; } catch (_) {}
    const v = body3dMod.mountBody(el, { primary: p, secondary: s, style: st });
    if (keep) keep(v); else sheet3d = v;

    el.querySelectorAll('[data-side]').forEach(b => b.onclick = () => v.view(b.dataset.side));
  } catch (err) { const l = el.querySelector('.b3d-load'); if (l) l.textContent = 'Não foi possível carregar o 3D neste aparelho.'; }
}

const biaMsg = html => `<div class="msg-a"><img src="${CO().avatar}" alt=""><div class="msg a">${html}</div></div>`;
// iPhone instalado: o iOS às vezes informa uma altura menor que a tela de verdade e sobra uma faixa embaixo.
// No app instalado, a altura do app passa a ser a altura física da tela.
function vfix() {
  const sa = matchMedia('(display-mode: standalone)').matches || navigator.standalone, R = document.documentElement.style;
  if (!sa) { R.removeProperty('--apph'); R.removeProperty('--padb'); document.documentElement.classList.remove('sa'); return; }
  const portrait = innerHeight >= innerWidth, H = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
  document.documentElement.classList.add('sa');
  R.setProperty('--apph', H + 'px');
  // se o iOS não informar a área do indicador (a barrinha), reserva o espaço dela em aparelhos sem botão
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom);visibility:hidden';
  document.body.appendChild(probe); const sb = probe.offsetHeight; probe.remove();
  R.setProperty('--padb', (sb > 0 ? sb : (H >= 800 && portrait ? 28 : 8)) + 'px');
}
vfix(); addEventListener('resize', vfix); addEventListener('orientationchange', () => setTimeout(vfix, 300));
boot();
