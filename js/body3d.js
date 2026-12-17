// Hybrid — corpo 3D com grupos musculares (three.js; giro 360° só na horizontal)
import * as THREE from 'three';

export const MUSCLES = {
  peitoral: 'Peitoral', deltoides: 'Ombros (deltoides)', biceps: 'Bíceps', triceps: 'Tríceps', antebraco: 'Antebraço',
  trapezio: 'Trapézio', dorsais: 'Dorsais (latíssimo)', costas_medias: 'Romboides / costas médias', lombar: 'Lombar',
  abdomen: 'Abdômen', obliquos: 'Oblíquos', gluteos: 'Glúteos', gluteo_medio: 'Glúteo médio', quadriceps: 'Quadríceps',
  posteriores: 'Posteriores da coxa', adutores: 'Adutores', panturrilha: 'Panturrilha', tibial: 'Tibial anterior',
};

// [grupo, forma, posição, escala/raio-comprimento, rotação z, espelhar]
const S = 'sphere', C = 'capsule';
const PARTS = [
  ['peitoral', S, [.085, 1.335, .1], [.1, .068, .045], -.15, 1],
  ['deltoides', S, [.215, 1.395, 0], [.072, .075, .072], 0, 1],
  ['biceps', C, [.255, 1.255, .035], [.036, .13], .05, 1],
  ['triceps', C, [.255, 1.265, -.042], [.038, .14], .05, 1],
  ['antebraco', C, [.272, 1.0, .01], [.036, .15], .03, 1],
  ['trapezio', S, [0, 1.455, -.055], [.15, .06, .05], 0, 0],
  ['dorsais', S, [.105, 1.22, -.08], [.085, .16, .05], .18, 1],
  ['costas_medias', S, [0, 1.3, -.105], [.075, .09, .03], 0, 0],
  ['lombar', S, [.035, 1.03, -.095], [.032, .085, .03], 0, 1],
  ['abdomen', S, [.045, 1.185, .122], [.04, .033, .024], 0, 1],
  ['abdomen', S, [.045, 1.105, .124], [.04, .033, .024], 0, 1],
  ['abdomen', S, [.045, 1.025, .12], [.038, .035, .024], 0, 1],
  ['obliquos', S, [.13, 1.07, .055], [.048, .095, .055], .1, 1],
  ['gluteos', S, [.08, .885, -.09], [.09, .09, .07], 0, 1],
  ['gluteo_medio', S, [.15, .935, -.02], [.05, .06, .055], 0, 1],
  ['quadriceps', C, [.1, .675, .045], [.062, .23], 0, 1],
  ['posteriores', C, [.1, .68, -.045], [.056, .23], 0, 1],
  ['adutores', C, [.048, .7, .005], [.035, .17], -.08, 1],
  ['panturrilha', C, [.1, .335, -.036], [.047, .13], 0, 1],
  ['tibial', C, [.107, .285, .036], [.024, .19], 0, 1],
];
const BASE = [
  [S, [0, 1.665, 0], [.1, .12, .11]], [C, [0, 1.53, 0], [.05, .07]],
  [C, [0, 1.22, 0], [.165, .36], [1.15, 1, .68]], [S, [0, .93, 0], [.17, .11, .11]],
  [C, [.25, 1.27, 0], [.042, .24], null, 1], [C, [.27, .98, 0], [.036, .24], null, 1], [S, [.28, .8, 0], [.04, .05, .03], null, 1],
  [C, [.1, .68, 0], [.072, .34], null, 1], [C, [.1, .29, 0], [.05, .34], null, 1], ['box', [.1, .035, .035], [.08, .05, .2], null, 1],
];

// estilos visuais do boneco
export const STYLES = {
  manequim: { name: 'Manequim', base: { color: 0x343a44, roughness: .55, metalness: .25 },
    off: { c: 0x5d6570 }, sec: { c: 0xffa564, e: 0x7a3a10, ei: .4 }, on: { c: 0xfc4c02, e: 0xfc4c02, ei: .55 }, ring: 0xfc4c02 },
  holo: { name: 'Holograma', base: { color: 0x22d3ee, wireframe: true, transparent: true, opacity: .28, emissive: 0x22d3ee, emissiveIntensity: .6 },
    off: { c: 0x22d3ee, op: .18, wf: 1, e: 0x0e7490, ei: .5 }, sec: { c: 0xffa564, e: 0xff8a3d, ei: .6, op: .85 }, on: { c: 0xfc4c02, e: 0xfc4c02, ei: .9 }, ring: 0x22d3ee },
  anatomico: { name: 'Anatômico', base: { color: 0xd9a786, roughness: .7, metalness: 0 },
    off: { c: 0x9b3b33 }, sec: { c: 0xe8743c, e: 0x7a2a10, ei: .35 }, on: { c: 0xff3b1f, e: 0xff3b1f, ei: .6 }, ring: 0xff3b1f },
  xray: { name: 'Raio-X', base: { color: 0xbfe3ff, transparent: true, opacity: .2, roughness: .1, metalness: .1, depthWrite: false, emissive: 0x4a90e2, emissiveIntensity: .35 },
    off: { c: 0xcfe3f7, op: .3, e: 0x4a90e2, ei: .25 }, sec: { c: 0xffa564, e: 0xff8a3d, ei: .5, op: .9 }, on: { c: 0xfc4c02, e: 0xfc4c02, ei: .8 }, ring: 0xbfe3ff },
};

let three = null;
export function mountBody(el, { primary = [], secondary = [], auto = true, style = 'manequim' } = {}) {
  const ST = STYLES[style] || STYLES.manequim;
  const W = () => el.clientWidth, H = () => el.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W(), H());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, W() / H(), .1, 20); cam.position.set(0, .95, 3.4);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1a22, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7a3d, 1.2); rim.position.set(-2, 1, -3); scene.add(rim);

  const body = new THREE.Group(); body.position.y = -.9; scene.add(body);
  const baseMat = new THREE.MeshStandardMaterial(ST.base);
  const geo = (f, d) => f === S ? new THREE.SphereGeometry(1, 32, 24) : f === C ? new THREE.CapsuleGeometry(d[0], d[1], 10, 24) : new THREE.BoxGeometry(...d);
  const place = (m, f, p, d, rz, sx = 1) => { m.position.set(p[0] * sx, p[1], p[2]); if (f === S) m.scale.set(...d); if (rz) m.rotation.z = rz * sx; };
  for (const [f, p, d, sc, mir] of BASE) for (const sx of mir ? [1, -1] : [1]) {
    const m = new THREE.Mesh(geo(f, d), baseMat); place(m, f, p, d, 0, sx); if (sc) m.scale.set(...sc); body.add(m);
  }
  const meshes = [];
  for (const [g, f, p, d, rz, mir] of PARTS) for (const sx of mir ? [1, -1] : [1]) {
    const mat = new THREE.MeshStandardMaterial({ color: ST.off.c, roughness: .45, metalness: .15, emissive: 0x000000, transparent: true });
    const m = new THREE.Mesh(geo(f, d), mat); place(m, f, p, d, rz, sx); m.userData.g = g; body.add(m); meshes.push(m);
  }
  // anel "tech" no chão
  const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .44, 64), new THREE.MeshBasicMaterial({ color: ST.ring, transparent: true, opacity: .55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .002; body.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(.52, .525, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .15, side: THREE.DoubleSide }));
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = .002; body.add(ring2);

  // arrastar com o dedo gira o corpo em volta do eixo vertical (com inércia)
  let spin = auto, t = 0, raf, drag = null, vel = 0;
  const cv = renderer.domElement; cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => { spin = false; drag = { x: e.clientX }; vel = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; vel = dx * .012; body.rotation.y += vel; });
  const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cam.lookAt(0, 0, 0);
  function paint(p, s) {
    const P = new Set(p), Q = new Set(s);
    for (const m of meshes) {
      const g = m.userData.g, on = P.has(g), sec = !on && Q.has(g);
      const k = on ? ST.on : sec ? ST.sec : ST.off, mt = m.material;
      mt.color.setHex(k.c); mt.emissive.setHex(k.e || 0); mt.emissiveIntensity = k.ei || 0;
      mt.opacity = k.op ?? 1; mt.wireframe = !!k.wf; mt.depthWrite = (k.op ?? 1) > .5; mt.needsUpdate = true;
      m.userData.pulse = on; m.userData.ei = k.ei || 0; m.renderOrder = on || sec ? 2 : 1;
    }
  }
  paint(primary, secondary);
  function loop() {
    raf = requestAnimationFrame(loop); t += .016;
    if (spin) body.rotation.y += .006; else if (!drag && Math.abs(vel) > .0005) { body.rotation.y += vel; vel *= .94; }
    for (const m of meshes) if (m.userData.pulse) m.material.emissiveIntensity = m.userData.ei * (.82 + Math.sin(t * 3) * .3);
    renderer.render(scene, cam);
  }
  loop();
  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); });
  ro.observe(el);
  return {
    update: (p, s) => paint(p, s),
    reset: () => { body.rotation.set(0, 0, 0); spin = true; },
    view: side => { body.rotation.set(0, side === 'back' ? Math.PI : 0, 0); spin = false; vel = 0; },
    dispose: () => { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
