/* ARARA — interações. GSAP + ScrollTrigger + Lenis, satélite 3D (lib/arara3d.js) e mapa de satélite em shader. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isM = () => innerWidth <= 860;
// o cliente pediu que as animações não sejam reduzidas, mesmo com a opção do sistema ligada
const reduced = false;
gsap.registerPlugin(ScrollTrigger);

/* ---------------- rolagem suave ---------------- */
const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------------- menu e âncoras ---------------- */
const burger = $('.burger'), menu = $('#menu');
function setMenu(open) {
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  menu.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  open ? lenis.stop() : lenis.start();
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  const t = id.length > 1 && $(id);
  if (!t) return;
  e.preventDefault();
  if (!menu.hidden) setMenu(false);
  lenis.start();
  let y = t.getBoundingClientRect().top + scrollY;
  if (id === '#inicio') y = 0;
  if (id === '#como-funciona') y += innerHeight * 0.05;
  lenis.scrollTo(y, { duration: 1.6 });
}));

/* ---------------- ajuste de títulos gigantes à largura ---------------- */
function caber(el, frac) {
  el.style.fontSize = '';
  const cs = getComputedStyle(el.parentElement);
  const target = (el.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * frac;
  const kids = el.children;
  const w = kids.length > 1 ? kids[kids.length - 1].getBoundingClientRect().right - kids[0].getBoundingClientRect().left : el.scrollWidth;
  if (w > target) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * target / w) + 'px';
}
function fitAll() {
  caber($('.hero__word:not(.hero__word--ghost)'), 0.96);
  $('.hero__word--ghost').style.fontSize = $('.hero__word:not(.hero__word--ghost)').style.fontSize;
  caber($('.contato__word'), 1);
  caber($('.foot__word'), 1.04);
}

/* ---------------- satélite 3D ---------------- */
let A = null;
try { A = window.ARARA3D && ARARA3D.init($('#sky'), { mobile: isM() }); } catch (e) { A = null; }
if (!A) document.documentElement.classList.add('no-webgl');
const S = A ? A.state : { x: 0, y: 0, s: 1, ry: 0, rx: 0, rz: 0, u: 0, earth: 0, stars: 1, vis: 1 };

const docTop = (el) => el.getBoundingClientRect().top + scrollY;
const toNdc = (vx, vy) => ({ x: (vx / innerWidth) * 2 - 1, y: -((vy / innerHeight) * 2 - 1) });

let satTl = null;
function buildSat() {
  if (satTl) { satTl.scrollTrigger && satTl.scrollTrigger.kill(); satTl.kill(); }
  const m = isM(), vh = innerHeight, vw = innerWidth;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const hero = $('#inicio'), mis = $('#missao'), horas = $('.m-horas'), como = $('#como-funciona'),
        quem = $('#para-quem'), cons = $('#constelacao'), fim = $('.fim');
  const heroEnd = docTop(hero) + hero.offsetHeight - vh;
  // posição de pouso sobre o HORAS
  const hr = horas.getBoundingClientRect(), hTop = hr.top + scrollY;
  const P = hTop + hr.height / 2 - vh * 0.56;
  const perch = toNdc(Math.min(hr.right + (m ? -vw * 0.22 : vw * 0.15), vw * 0.84), (hTop - P) - vh * (m ? 0.07 : 0.04));
  const misEnd = docTop(mis) + mis.offsetHeight - vh;
  const cTop = docTop(como), cEnd = cTop + como.offsetHeight - vh;
  const qTop = docTop(quem), qEnd = qTop + quem.offsetHeight;
  const kTop = docTop(cons), kEnd = kTop + cons.offsetHeight - vh, kLen = kEnd - kTop;
  const fTop = docTop(fim), fEnd = fTop + fim.offsetHeight - vh;
  // ponto da constelação onde o satélite "vira" um dos doze
  const me = $('.o-dots circle.is-me-target');
  let dot = { x: 0.1, y: -0.2 };
  if (me) {
    const r = me.getBoundingClientRect(), st = $('.const__stage').getBoundingClientRect();
    dot = toNdc(r.left + r.width / 2 - st.left, r.top + r.height / 2 - st.top);
  }
  const comoPos = m ? { x: 0.6, y: 0.52, s: 0.15 } : { x: 0.3, y: 0.66, s: 0.22 };

  const K = [
    { at: 0, x: 0, y: m ? 0.18 : 0.06, s: m ? 0.62 : 0.92, ry: -0.55, rx: 0.2, rz: 0, u: 0, earth: 0.7, stars: 1, vis: 1 },
    { at: heroEnd * 0.74, u: 1, ry: -0.22, rx: 0.08, y: m ? 0.3 : 0.1, s: m ? 0.42 : 0.92, earth: 0.95 },
    { at: heroEnd, y: m ? 0.34 : 0.12, s: m ? 0.4 : 0.86 },
    m ? { at: heroEnd + vh * 0.5, x: 0.1, y: 1.4, s: 0.3, earth: 0, stars: 0, ease: 'power2.in' }
      : { at: Math.max(heroEnd + 2, P - vh * 0.55), x: perch.x, y: perch.y, s: 0.36, ry: -0.75, rx: 0.14, earth: 0, stars: 0 },
    { at: Math.max(heroEnd + 4, P + vh * 0.04), x: m ? 0.1 : perch.x, y: m ? 1.4 : perch.y + 0.02 },
    { at: Math.max(heroEnd + 6, P + vh * 0.36), x: perch.x + 0.05, y: 1.4, ease: 'power2.in' },
    { at: Math.max(heroEnd + 8, cTop - vh * 0.2), set: true, x: comoPos.x, y: 1.4, s: comoPos.s, rx: 0.95, ry: -0.3 },
    { at: cTop + (cEnd - cTop) * 0.05, x: comoPos.x, y: comoPos.y, ease: 'power2.out' },
    { at: cEnd, x: comoPos.x - 0.06, y: comoPos.y + 0.04, ry: -0.1 },
    { at: qTop - vh * 0.25, x: 1.45, y: 0.7, s: 0.2 },
    { at: qTop - vh * 0.25 + 1, set: true, x: -1.45, y: m ? 0.84 : 0.74, rx: 0.25, ry: -0.6, s: m ? 0.14 : 0.22 },
    { at: qEnd - vh * 0.5, x: 1.45, y: m ? 0.8 : 0.58, ry: -0.2 },
    { at: kTop - 2, set: true, x: -1.4, y: 0.2, s: 0.5, rx: 0.15, ry: -0.6, stars: 1 },
    { at: kTop + kLen * 0.12, x: m ? 0 : 0.02, y: m ? 0.2 : 0.04, s: m ? 0.36 : 0.56 },
    { at: kTop + kLen * 0.2, ry: -0.3 },
    { at: kTop + kLen * 0.42, x: dot.x, y: dot.y, s: 0.03, ry: 0.5 },
    { at: kTop + kLen * 0.46, vis: 0 },
    { at: kEnd + vh * 0.4, stars: 0 },
    { at: fTop - vh * 0.6, set: true, x: 0, y: -0.75, s: 0.28, ry: -0.7, rx: 0.22, earth: 0, stars: 0 },
    { at: fTop - vh * 0.6 + 1, set: true, vis: 1 },
    { at: fTop + (fEnd - fTop) * 0.55, y: m ? -0.1 : -0.17, s: m ? 0.4 : 0.58, earth: 0.95, stars: 1, ry: -0.22, rx: 0.1 },
    { at: fEnd, y: m ? -0.08 : -0.14, ry: 0 },
    { at: max, y: m ? 0.62 : 0.5, s: m ? 0.3 : 0.3, ry: 0.35, earth: 0 }
  ];
  // garante ordem crescente
  for (let i = 1; i < K.length; i++) if (K[i].at <= K[i - 1].at) K[i].at = K[i - 1].at + 1;

  const props = (k) => { const o = {}; for (const p in k) if (p !== 'at' && p !== 'set' && p !== 'ease') o[p] = k[p]; return o; };
  Object.assign(S, props(K[0]));
  satTl = gsap.timeline({ defaults: { ease: 'power1.inOut' }, scrollTrigger: { start: 0, end: max, scrub: reduced ? true : 0.9 } });
  satTl.to({}, { duration: max }, 0);
  for (let i = 1; i < K.length; i++) {
    const a = K[i - 1], b = K[i];
    if (b.set) satTl.set(S, props(b), b.at);
    else satTl.to(S, { ...props(b), duration: Math.max(1, b.at - a.at), ...(b.ease ? { ease: b.ease } : {}) }, a.at);
  }
}

/* ---------------- 00 · início ---------------- */
function heroAnims() {
  const span = $('[data-span]'), bar = $('[data-span-bar]');
  const letters = $$('.hero__word:not(.hero__word--ghost) span');
  gsap.set(letters, { clipPath: 'inset(100% 0 0 0)', yPercent: 18 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom bottom', scrub: reduced ? true : 0.6 } });
  tl.to('.hero__hint', { opacity: 0, duration: 0.05 }, 0)
    .to(letters, { clipPath: 'inset(0% 0 0 0)', yPercent: 0, stagger: 0.07, duration: 0.3, ease: 'power2.out' }, 0.12)
    .to('.hud--tl', { opacity: 0.35, duration: 0.2 }, 0.6)
    .fromTo('.hero__copy', { opacity: 0, y: reduced ? 0 : 40 }, { opacity: 1, y: 0, duration: 0.16 }, 0.74)
    .fromTo('.hero__word', { opacity: 1 }, { opacity: 0.12, duration: 0.14 }, 0.62)
    .to({}, { duration: 0.1 }, 0.9);
  const prog = { u: -1 };
  gsap.ticker.add(() => {
    if (Math.abs(prog.u - S.u) < 0.0005) return; prog.u = S.u;
    span.textContent = (Math.min(1, S.u) * 1.92).toFixed(2).replace('.', ',') + ' m';
    bar.style.transform = `scaleX(${Math.min(1, S.u)})`;
  });
}

/* ---------------- revelações que repetem ao subir e descer ---------------- */
function reveals() {
  const items = [
    ['#missao .label', 0], ['.missao__kicker', 0.05], ['.m-de', 0], ['.m-sem', 0.05], ['.m-para', 0], ['.m-horas', 0.05], ['.tl__row', 0], ['.big-p', 0], ['.specs div', 0.05], ['#missao .fine', 0],
    ['.quem__head .label', 0], ['.quem__title', 0], ['.demo__head > *', 0], ['.demo__form > *', 0], ['.ticket', 0.1],
    ['.contato .label', 0], ['.contato__grid > div', 0], ['.contato .fine', 0]
  ];
  for (const [sel, d] of items) {
    $$(sel).forEach((el, i) => {
      gsap.fromTo(el, { opacity: 0, y: reduced ? 0 : 36 }, {
        opacity: 1, y: 0, duration: 0.9, delay: d + (i % 4) * 0.06, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
      });
    });
  }
  // tique vermelho de cada rótulo
  $$('.label .tick').forEach((t) => gsap.fromTo(t, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.inOut',
    scrollTrigger: { trigger: t, start: 'top 90%', toggleActions: 'play none none reverse' } }));
  // risco em "semanas"
  gsap.to('.m-strike', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.m-sem', start: 'top 70%', end: 'top 35%', scrub: true } });
  // linha do tempo: o ciclo comum se arrasta pelas semanas; a ARARA responde em horas
  gsap.timeline({ scrollTrigger: { trigger: '.tl', start: 'top 82%', end: 'bottom 42%', scrub: 0.6 } })
    .to('.tl__row--old .tl__bar', { scaleX: 1, ease: 'none', duration: 0.7 }, 0)
    .to('.tl__row--new .tl__bar', { scaleX: 1, ease: 'power3.out', duration: 0.12 }, 0.72)
    .to('.tl__ping', { opacity: 1, duration: 0.06 }, 0.8)
    .to('.tl__row--old .tl__val', { opacity: 0.45, duration: 0.1 }, 0.8)
    .to({}, { duration: 0.1 }, 0.9);
  // CONTATO: o vermelho varre as letras
  gsap.to('.contato__word span', { backgroundPosition: '0% 0', stagger: 0.08, ease: 'none',
    scrollTrigger: { trigger: '.contato__word', start: 'top 85%', end: 'bottom 35%', scrub: true } });
  gsap.from('.contato__word span', { yPercent: reduced ? 0 : 60, opacity: 0, stagger: 0.05, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '.contato__word', start: 'top 90%', toggleActions: 'play none none reverse' } });
  // fim
  gsap.timeline({ scrollTrigger: { trigger: '.fim', start: 'top top', end: 'bottom bottom', scrub: true } })
    .to('.fim__line', { opacity: 1, y: 0, duration: 0.25 }, 0.35).to({}, { duration: 0.4 }, 0.6);
  gsap.set('.fim__line', { y: reduced ? 0 : 40 });
}

/* ---------------- 02 · mapa de satélite (shader) ---------------- */
const MAP_FS = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uScan, uScanOn, uZoom, uMode, uSeed, uDpr;
uniform vec2 uPan, uFire; uniform vec2 uP[6];
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), u.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float f = 0., a = .5; for (int i = 0; i < 5; i++){ f += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return f; }
// células (copas): devolve F1, F2, id e vetor até o centro
vec4 wor(vec2 p, out vec2 r1){
  vec2 i = floor(p), f = fract(p); float d1 = 9., d2 = 9., id = 0.; r1 = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(float(x), float(y)); vec2 o = h2(i + g); o = .5 + .38*sin(6.2831*o + uSeed);
    vec2 r = g + o - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; id = h1(i + g + 3.1); r1 = r; } else if (d < d2) d2 = d;
  }
  return vec4(sqrt(d1), sqrt(d2), id, 0.);
}
vec3 canopy(vec2 p){
  vec2 r1, r2;
  vec4 a = wor(p*105., r1);
  vec4 b = wor(p*44. + 4.3, r2);
  float useB = step(.78, h1(vec2(b.z*91., 7.)));
  vec4 w = useB > .5 && b.x < .45 ? b : a; vec2 r = useB > .5 && b.x < .45 ? r2 : r1;
  float id = w.z;
  vec3 c = mix(vec3(.075,.14,.06), vec3(.17,.25,.09), id);
  c = mix(c, vec3(.25,.28,.11), step(.86, id)*.8);
  c = mix(c, vec3(.42,.38,.16), step(.975, id));
  c = mix(c, vec3(.30,.17,.12), step(.993, id));
  float t = fbm(p*2.2 + uSeed);
  c *= .78 + .5*t;
  c = mix(c, c*vec3(1.05,1.08,.86), smoothstep(.45,.75,fbm(p*.9 + 9.)));
  float dome = 1. - smoothstep(0., .62, w.x);
  vec2 L = normalize(vec2(-.6, .8));
  float lit = .55 + .55*dot(normalize(-r + 1e-4), L)*dome;
  float edge = smoothstep(0., .14, w.y - w.x);
  return c * (.35 + .85*dome) * lit * (.35 + .65*edge);
}
float inPoly(vec2 p){
  float c = 0.;
  for (int i = 0; i < 6; i++){
    vec2 a = uP[i], b = uP[i == 5 ? 0 : i + 1];
    if (((a.y > p.y) != (b.y > p.y)) && (p.x < (b.x - a.x)*(p.y - a.y)/(b.y - a.y) + a.x)) c = 1. - c;
  }
  return c;
}
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return length(pa - ba*t); }
float polyEdge(vec2 p){ float d = 9.; for (int i = 0; i < 6; i++){ d = min(d, segD(p, uP[i], uP[i == 5 ? 0 : i + 1])); } return d; }
vec3 soil(vec2 p){
  vec3 c = mix(vec3(.58,.43,.30), vec3(.46,.44,.25), smoothstep(.3,.75,fbm(p*12.)));
  c = mix(c, vec3(.72,.58,.42), smoothstep(.55,.8,fbm(p*36. + 3.))*.6);
  c = mix(c, vec3(.30,.24,.17), smoothstep(.62,.85,fbm(p*22. + 9.))*.55);
  float rows = sin((p.x*.94 + p.y*.34)*1400.)*.5 + .5;
  c *= .88 + .14*rows;
  float burnPile = smoothstep(.08,.0, abs(fract((p.x*.94 + p.y*.34)*18.) - .5) - .45)*step(.6, vn(p*30.));
  c = mix(c, vec3(.18,.15,.12), burnPile*.7);
  vec2 rr; vec4 w = wor(p*34. + 11., rr);
  float tree = step(.9, w.z)*(1. - smoothstep(.1, .3, w.x));
  c = mix(c, vec3(.08,.13,.05), tree);
  vec2 sh; vec4 ws = wor((p + vec2(.004, .005))*34. + 11., sh);
  c *= 1. - .35*step(.9, ws.z)*(1. - smoothstep(.1,.3, ws.x))*(1. - tree);
  return c;
}
vec3 scene(vec2 p){
  vec3 col = canopy(p);
  // rio
  float rs = uMode > 2.5 ? 1. : .55;
  float rx = (uMode > 2.5 ? -.05 : -.62) + .24*sin(p.y*2.0 + uSeed) + .09*sin(p.y*5.1 + 1.7*uSeed) + .05*(fbm(vec2(p.y*3., uSeed)) - .5);
  float dr = abs(p.x - rx);
  float wr = .05*rs + .012*sin(p.y*7. + uSeed);
  float bank = smoothstep(wr + .02, wr, dr);
  col = mix(col, col*.75 + vec3(.02,.03,0.), bank*.6);
  float sand = smoothstep(wr + .012, wr + .004, dr)*step(0., sin(p.y*2. + uSeed + 1.2)*(p.x - rx));
  col = mix(col, vec3(.62,.55,.42), sand*.85);
  float water = smoothstep(wr, wr - .004, dr);
  float deep = smoothstep(0., wr, wr - dr);
  vec3 wc = mix(vec3(.27,.23,.16), vec3(.36,.30,.20), deep);
  float streak = fbm(vec2((p.x - rx)*60., p.y*6. - uTime*.03));
  wc = mix(wc, vec3(.46,.38,.26), smoothstep(.5,.8,streak)*.55);
  wc *= .88 + .18*fbm(p*45.);
  wc = mix(wc, vec3(.16,.2,.14), smoothstep(wr*.55, wr, dr)*.5);
  col = mix(col, wc, water);
  // lagoa abandonada pelo rio (modo 3)
  if (uMode > 2.5){
    float ox = length((p - vec2(.42, .1))*vec2(1., 1.6)) - .16; float lake = smoothstep(.012, .0, abs(ox) - .012);
    col = mix(col, vec3(.16,.2,.15), lake*.9);
  }
  // lavouras (modo 1)
  if (uMode > .5 && uMode < 1.5){
    float edgeX = .05 + .08*sin(p.y*3.) + .03*step(.5, fract(p.y*4.));
    if (p.x < edgeX){
      vec2 q = mat2(.96, -.28, .28, .96)*p; vec2 cell = floor(q*vec2(5., 3.2)); float fid = h1(cell + 2.);
      vec3 fc = fid < .3 ? vec3(.36,.46,.19) : fid < .55 ? vec3(.55,.57,.30) : fid < .8 ? vec3(.64,.50,.34) : vec3(.44,.33,.22);
      fc *= .9 + .12*sin((fid > .55 ? q.y : q.x)*700.);
      fc *= .9 + .2*fbm(q*20.);
      vec2 fq = fract(q*vec2(5., 3.2)); float border = min(min(fq.x, 1. - fq.x), min(fq.y, 1. - fq.y));
      fc = mix(vec3(.08,.13,.05), fc, smoothstep(.0, .02, border));
      col = fc;
    } else col *= 1. - .35*smoothstep(.015, 0., p.x - edgeX);
  }
  // área queimada (modo 2)
  if (uMode > 1.5 && uMode < 2.5){
    float bshape = length((p - vec2(-.1, .02))*vec2(1., 1.25)) - .42 + .14*fbm(p*4. + 2.);
    float burnt = smoothstep(.01, -.01, bshape);
    vec3 bc = mix(vec3(.06,.055,.05), vec3(.32,.30,.27), smoothstep(.4,.8,fbm(p*18.)));
    bc = mix(bc, vec3(.16,.12,.08), smoothstep(.3,.7,fbm(p*60.))*.4);
    col = mix(col, bc, burnt);
    float front = smoothstep(.012, 0., abs(bshape))*step(.0, p.x + .1);
    col += front*vec3(1.4,.45,.08)*(.7 + .3*sin(uTime*3. + p.y*40.));
  }
  // corte raso (polígono)
  if (uMode < .5){
    float ip = inPoly(p);
    float e = polyEdge(p);
    vec3 sc = soil(p);
    sc *= 1. - .3*smoothstep(.012, .0, e)*step(.5, ip);
    col = mix(col, sc, ip);
    // estrada
    float road = min(segD(p, uP[3], uP[3] + vec2(.35, -.6)), segD(p, (uP[3] + uP[3] + vec2(.35, -.6))*.5, (uP[3] + uP[3] + vec2(.35, -.6))*.5 + vec2(.22, .08)));
    col = mix(col, vec3(.74,.57,.40), smoothstep(.0032, .0018, road)*(1. - ip));
  }
  // fumaça
  vec2 d = normalize(vec2(.9, .38)); vec2 q = p - uFire;
  float al = dot(q, d), ac = dot(q, vec2(-d.y, d.x));
  float wdt = .008 + max(al, 0.)*.28;
  float dens = exp(-ac*ac/(wdt*wdt))*smoothstep(-.004, .03, al)*exp(-max(al, 0.)*2.2);
  dens *= .55 + .7*fbm(vec2(al*16. - uTime*.25, ac*26.));
  float fireOn = uMode < .5 || (uMode > 1.5 && uMode < 2.5) ? 1. : 0.;
  col = mix(col, vec3(.84,.83,.8), clamp(dens, 0., .72)*fireOn);
  col += fireOn*vec3(1.6,.55,.12)*exp(-dot(q, q)/.00004);
  // névoa
  col = mix(col, vec3(.52,.6,.64), .07);
  return col;
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  float v = fc.y/uRes.y;
  float sy = 1. - uScan;
  float unseen = uScanOn*step(v, sy - .002);
  vec2 p = (fc - .5*uRes)/uRes.y*uZoom + uPan;
  if (unseen > .5){ float k = 46./uZoom; p = (floor(p*k) + .5)/k; }
  vec3 col = scene(p);
  if (unseen > .5){ float g = dot(col, vec3(.3,.59,.11)); col = mix(vec3(g), col, .25)*.42; }
  // linha da passagem
  float ld = abs(v - sy)*uRes.y/uDpr;
  col += uScanOn*step(.001, uScan)*step(uScan, .999)*(vec3(1.,.26,.15)*exp(-ld*.5)*1.4 + vec3(1.,.5,.35)*exp(-ld*.06)*.12);
  // grade técnica
  vec2 gp = abs(fract(p*4.) - .5);
  col += vec3(.9)*smoothstep(.4985, .5, max(gp.x, gp.y))*.05;
  gl_FragColor = vec4(pow(col, vec3(.95)), 1.);
}`;
const MAP_VS = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';

function makeMap(canvas, opts = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: !!opts.keep, alpha: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); } return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, MAP_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, MAP_FS));
  gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uRes', 'uTime', 'uScan', 'uScanOn', 'uZoom', 'uMode', 'uSeed', 'uPan', 'uFire', 'uP', 'uDpr']) U[n] = gl.getUniformLocation(pr, n);
  return {
    gl,
    draw(o) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, o.time || 0); gl.uniform1f(U.uScan, o.scan ?? 1); gl.uniform1f(U.uScanOn, o.scanOn ? 1 : 0);
      gl.uniform1f(U.uZoom, o.zoom || 1); gl.uniform1f(U.uMode, o.mode || 0); gl.uniform1f(U.uSeed, o.seed || 0);
      gl.uniform1f(U.uDpr, o.dpr || 1);
      gl.uniform2f(U.uPan, o.pan[0], o.pan[1]); gl.uniform2f(U.uFire, o.fire[0], o.fire[1]);
      gl.uniform2fv(U.uP, o.poly.flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}

const POLY = [[0.02, 0.13], [0.19, 0.155], [0.265, 0.07], [0.225, -0.045], [0.085, -0.07], [-0.005, 0.03]];
const FIRE = [0.36, -0.14];
const MV = { scan: 0, detect: 0, alert: 0, zoom: 1.18, panX: 0, panY: 0 };

function comoSection() {
  const cv = $('#map'), M = makeMap(cv);
  const svg = $('#mapOver'), poly = $('.poly', svg), fire = $('.fire', svg), fc = $$('circle', fire);
  const tagP = $('[data-poly-tag]'), tagF = $('[data-fire-tag]');
  const clock = $('[data-clock]');
  const steps = $$('.step');
  let W = 0, H = 0, dpr = 1, active = false, raf = 0;
  const base = () => (isM() ? { x: 0.11, y: 0.02 } : { x: -0.2, y: 0.02 });
  function size() {
    dpr = Math.min(devicePixelRatio || 1, isM() ? 1.25 : 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }
  // projeção mapa → tela (px CSS)
  const proj = (p, pan, z) => [(p[0] - pan[0]) / z * H + W / 2, H / 2 - (p[1] - pan[1]) / z * H];
  const center = POLY.reduce((a, p) => [a[0] + p[0] / 6, a[1] + p[1] / 6], [0, 0]);
  function frame(t) {
    const b = base();
    const pan = [b.x + MV.panX, b.y + MV.panY];
    if (M) M.draw({ time: t / 1000, scan: MV.scan, scanOn: true, zoom: MV.zoom, mode: 0, seed: 1.3, pan, fire: FIRE, poly: POLY, dpr });
    const pts = POLY.map((p) => proj(p, pan, MV.zoom));
    poly.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
    const per = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
    poly.style.strokeDasharray = per; poly.style.strokeDashoffset = per * (1 - MV.detect);
    poly.style.opacity = MV.detect > 0.001 ? 1 : 0;
    poly.style.fillOpacity = Math.max(0, (MV.detect - 0.7) / 0.3);
    const f = proj(FIRE, pan, MV.zoom);
    fire.setAttribute('transform', `translate(${f[0]},${f[1]})`);
    const pulse = (t / 1400) % 1;
    fc[0].style.opacity = MV.detect > 0.6 ? 1 : 0;
    fc[1].style.opacity = MV.detect > 0.6 ? (1 - pulse) : 0;
    fc[1].setAttribute('r', 12 + pulse * 26);
    const top = pts.reduce((a, p) => (p[1] < a[1] ? p : a), pts[0]);
    const tw = tagP.offsetWidth || 150;
    tagP.style.transform = `translate(${Math.round(Math.min(W - tw - 12, Math.max(12, top[0] - 20)))}px, ${Math.round(top[1] - 44)}px)`;
    tagP.style.opacity = Math.max(0, (MV.detect - 0.75) / 0.25);
    tagF.style.transform = `translate(${Math.round(f[0] + 28)}px, ${Math.round(f[1] - 12)}px)`;
    tagF.style.opacity = MV.detect > 0.8 ? 1 : 0;
    const s = 8 + Math.floor((t / 1000) % 52);
    clock.textContent = '03:12:' + String(s).padStart(2, '0');
  }
  function loop(t) { if (!active) return; frame(t); raf = requestAnimationFrame(loop); }
  size();
  addEventListener('resize', () => { size(); frame(performance.now()); });
  ScrollTrigger.create({ trigger: '#como-funciona', start: 'top bottom', end: 'bottom top',
    onToggle: (st) => { active = st.isActive; if (active) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); } } });
  frame(0);

  const Z2 = () => (isM() ? 0.9 : 0.62);
  const tgt = () => { const tx = isM() ? 0.5 : 0.62, ty = isM() ? 0.5 : 0.56, bb = base();
    return { x: center[0] - (tx - 0.5) * (innerWidth / innerHeight) * Z2() - bb.x, y: center[1] - (0.5 - ty) * Z2() - bb.y }; };
  let cur = 0;
  const setStep = (i) => { if (i === cur) return; cur = i; steps.forEach((s, k) => s.classList.toggle('is-on', k === i)); };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#como-funciona', start: 'top top', end: 'bottom bottom', scrub: reduced ? true : 0.7, invalidateOnRefresh: true,
    onUpdate: (st) => setStep(st.progress < 0.36 ? 0 : st.progress < 0.62 ? 1 : 2) } });
  tl.to(MV, { scan: 1, duration: 0.32 }, 0.04)
    .to(MV, { zoom: 1, duration: 0.32, ease: 'power1.inOut' }, 0.04)
    .to(MV, { detect: 1, duration: 0.2 }, 0.4)
    .to(MV, { zoom: Z2, panX: () => tgt().x, panY: () => tgt().y, duration: 0.24, ease: 'power2.inOut' }, 0.38)
    .fromTo('.alert', { opacity: 0, y: reduced ? 0 : 40 }, { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.66)
    .to('.steps', { opacity: () => (isM() ? 0 : 1), duration: 0.08 }, 0.66)
    .to({}, { duration: 0.14 }, 0.86);
}

/* ---------------- 03 · imagens das fichas ---------------- */
function tiles() {
  const off = document.createElement('canvas');
  const M = makeMap(off, { keep: true });
  const conf = { 0: { seed: 4.2, zoom: 0.55, pan: [0.25, 0.4] }, 1: { seed: 2.1, zoom: 0.9, pan: [0.05, 0.2] }, 2: { seed: 3.3, zoom: 1.1, pan: [-0.05, 0] }, 3: { seed: 5.7, zoom: 1.25, pan: [0.05, 0.1] } };
  $$('.tile').forEach((tile) => {
    const img = $('img', tile), mode = +img.dataset.tile, box = $('.tile__img', tile);
    if (M) {
      const r = box.getBoundingClientRect();
      const ar = r.width && r.height ? r.width / r.height : 0.8;
      off.width = 900; off.height = Math.round(900 / ar);
      const c = conf[mode];
      M.draw({ time: 3, scan: 1, scanOn: false, zoom: c.zoom, mode, seed: c.seed, pan: c.pan, fire: mode === 2 ? [0.25, -0.05] : [9, 9], poly: POLY, dpr: 1 });
      img.src = off.toDataURL('image/jpeg', 0.86);
    }
    const scan = $('.tile__scan', tile);
    const tl = gsap.timeline({ scrollTrigger: { trigger: tile, start: 'top 82%', toggleActions: 'play none none reverse' } });
    tl.set(scan, { opacity: 1, top: '0%' })
      .to(img, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: reduced ? 'none' : 'steps(14)' }, 0)
      .to(scan, { top: '100%', duration: 1.4, ease: reduced ? 'none' : 'steps(14)' }, 0)
      .to(scan, { opacity: 0, duration: 0.3 }, 1.4)
      .from($$('.tile__meta, h3, p', tile), { opacity: 0, y: reduced ? 0 : 20, stagger: 0.08, duration: 0.7, ease: 'power3.out' }, 0.3);
  });
}

/* ---------------- 04 · constelação ---------------- */
function constelacao() {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, at = {}) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const g = $('.o-dots'), gSweep = $('.o-sweeps'), gBeam = $('.o-beam'), gCity = $('.o-cities');
  const rings = [0, -14, 14];
  const pos = (rot, deg) => {
    const a = (deg * Math.PI) / 180, rr = (rot * Math.PI) / 180;
    const x = 470 * Math.cos(a), y = 300 * Math.sin(a);
    return { x: 500 + x * Math.cos(rr) - y * Math.sin(rr), y: 560 + x * Math.sin(rr) + y * Math.cos(rr) };
  };

  // luzes das cidades no lado noturno
  const limbY = (x) => { const t = (x + 80) / 1160; return 646 - 692 * t * (1 - t); };
  for (let i = 0; i < 54; i++) {
    const x = 60 + Math.random() * 880;
    const y = limbY(x) + 14 + Math.random() * 140;
    const c = mk('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (0.7 + Math.random() * 1.3).toFixed(2), opacity: (0.08 + Math.random() * 0.3).toFixed(2) });
    gCity.appendChild(c);
  }

  // satélites
  const angs = [200, 236, 304, 340];
  const dots = [];
  rings.forEach((rot, ri) => angs.forEach((a0) => {
    const P = pos(rot, a0 + ri * 11);
    const grp = mk('g');
    const halo = mk('circle', { class: 'halo', cx: P.x.toFixed(1), cy: P.y.toFixed(1), r: 7 });
    const wing = mk('rect', { class: 'o-wing', x: (P.x - 13).toFixed(1), y: (P.y - 1.1).toFixed(1), width: 26, height: 2.2, rx: 1 });
    const sat = mk('circle', { class: 'sat', cx: P.x.toFixed(1), cy: P.y.toFixed(1), r: 5.4 });
    grp.append(halo, wing, sat); g.appendChild(grp);
    dots.push({ grp, sat, halo, P });
  }));

  // passagens: um ponto de luz percorrendo cada plano
  const sweeps = rings.map((rot, i) => {
    const tail = [];
    for (let k = 0; k < 8; k++) tail.push(gSweep.appendChild(mk('circle', { r: (2.6 - k * 0.26).toFixed(2), opacity: (0.5 - k * 0.055).toFixed(2) })));
    return { rot, tail, off: i * 120 };
  });

  // enlace de descida do satélite de demonstração
  const cone = gBeam.appendChild(mk('path', { class: 'cone' }));
  const swath = gBeam.appendChild(mk('path', { class: 'swath' }));
  gBeam.style.opacity = 0;

  const order = [1, 0, 2, 3, 5, 9, 4, 6, 8, 10, 7, 11];
  dots[order[0]].sat.classList.add('is-me-target');
  const n = $('[data-count]'), ph = $$('.phase');
  let last = -1, live = false, tt = 0;

  gsap.ticker.add((t, dt) => {
    if (!live) return;
    tt += dt * 0.001;
    for (const sw of sweeps) {
      const base = 182 + ((tt * 11 + sw.off) % 178);
      sw.tail.forEach((e, k) => {
        const P = pos(sw.rot, base - k * 2.1);
        e.setAttribute('cx', P.x.toFixed(1)); e.setAttribute('cy', P.y.toFixed(1));
      });
    }
    // pulso dos halos
    const pulse = (Math.sin(tt * 1.6) * 0.5 + 0.5);
    for (const d of dots) {
      if (!d.grp.classList.contains('is-me')) continue;
      d.halo.setAttribute('r', (7 + pulse * 13).toFixed(1));
      d.halo.setAttribute('opacity', (0.55 * (1 - pulse)).toFixed(2));
    }
  });

  ScrollTrigger.create({ trigger: '#constelacao', start: 'top bottom', end: 'bottom top', onToggle: (st) => { live = st.isActive; } });

  ScrollTrigger.create({ trigger: '#constelacao', start: 'top top', end: 'bottom bottom', onUpdate: (st) => {
    const p = st.progress;
    const k = p < 0.45 ? 0 : Math.min(12, 1 + Math.floor(((p - 0.45) / 0.45) * 12));
    if (k === last) return; last = k;
    dots.forEach((d) => d.grp.classList.remove('is-on', 'is-me'));
    order.slice(0, k).forEach((i, j) => dots[i].grp.classList.add(j === 0 ? 'is-me' : 'is-on'));
    n.textContent = String(Math.max(1, k)).padStart(2, '0');
    ph.forEach((e, i) => e.classList.toggle('is-on', i === (k >= 12 ? 2 : k >= 4 ? 1 : 0)));
    // enlace: sai do primeiro satélite e marca a faixa imageada no solo
    if (k >= 1) {
      const P = dots[order[0]].P;
      const gx = 500 + (P.x - 500) * 0.52, w = 52;
      const a = { x: gx - w, y: limbY(gx - w) + 16 }, b = { x: gx + w, y: limbY(gx + w) + 16 };
      cone.setAttribute('d', `M${P.x.toFixed(1)} ${P.y.toFixed(1)} L${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${gx.toFixed(1)} ${(limbY(gx) + 30).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)} Z`);
      swath.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${gx.toFixed(1)} ${(limbY(gx) + 30).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      gsap.to(gBeam, { opacity: 1, duration: 0.6 });
      gsap.fromTo(cone, { opacity: 0, scaleY: 0.9, transformOrigin: `${P.x}px ${P.y}px` }, { opacity: 1, scaleY: 1, duration: 0.9, ease: 'power2.out' });
    } else gsap.to(gBeam, { opacity: 0, duration: 0.4 });
  } });
}

/* ---------------- trilho da missão ---------------- */
function rail() {
  const fill = $('[data-rail-fill]'), num = $('[data-rail-num]'), lbl = $('[data-rail-lbl]');
  if (!fill) return;
  const secs = [['#inicio', '00', 'Início'], ['#missao', '01', 'Missão'], ['#como-funciona', '02', 'Como funciona'],
                ['#para-quem', '03', 'Para quem'], ['#constelacao', '04', 'Constelação'],
                ['#demonstracao', '05', 'Demonstração'], ['#contato', '06', 'Contato']];
  let cur = -1;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (st) => {
    gsap.set(fill, { scaleY: st.progress });
    const y = scrollY + innerHeight * 0.4;
    let i = 0;
    for (let k = 0; k < secs.length; k++) { const el = $(secs[k][0]); if (el && docTop(el) <= y) i = k; }
    if (i === cur) return; cur = i;
    $('.rail').classList.toggle('is-ink', i === 3 || i === 5);
    gsap.to([num, lbl], { opacity: 0, duration: 0.18, onComplete: () => {
      num.textContent = secs[i][1]; lbl.textContent = secs[i][2];
      gsap.to([num, lbl], { opacity: 1, duration: 0.3 });
    } });
  } });
}

/* ---------------- telemetria do hero ---------------- */
function telemetria() {
  const v = $('[data-vel]');
  if (!v) return;
  setInterval(() => { v.textContent = (7.57 + Math.random() * 0.05).toFixed(2).replace('.', ','); }, 1400);
}

/* ---------------- 05 · demonstração ---------------- */
function demo() {
  const form = $('#demoForm');
  const out = { org: 'Agro e cadeia de suprimento', canal: ['WhatsApp'], area: '' };
  const area = $('#area'), areaOut = $('[data-area]');
  const fmt = (v) => v.toLocaleString('pt-BR');
  const haFrom = (v) => { const ha = Math.round(Math.pow(10, 3 + (v / 100) * 3.7) / 100) * 100; return ha; };
  const setArea = () => { out.area = fmt(haFrom(+area.value)) + ' ha'; areaOut.textContent = out.area; $('[data-t="area"]').textContent = out.area; };
  area.addEventListener('input', setArea); setArea();
  $$('.chips', form).forEach((grp) => {
    const multi = grp.hasAttribute('data-multi'), key = grp.dataset.group;
    grp.addEventListener('click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      if (multi) {
        const on = !b.classList.contains('is-on');
        if (!on && $$('.chip.is-on', grp).length === 1) return; // pelo menos um canal
        b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on);
        out[key] = $$('.chip.is-on', grp).map((c) => c.dataset.v);
        $('[data-t="canal"]').textContent = out[key].join(', ');
      } else {
        $$('.chip', grp).forEach((c) => { c.classList.toggle('is-on', c === b); c.setAttribute('aria-checked', c === b); });
        out[key] = b.dataset.v; $('[data-t="org"]').textContent = out[key];
      }
      update();
    });
  });
  const nome = $('#nome'), org = $('#org'), email = $('#email'), go = $('[data-go]'), hint = $('[data-hint]');
  const okMail = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
  function update() {
    const c = [nome.value.trim(), org.value.trim(), email.value.trim()].filter(Boolean).join(' · ');
    $('[data-t="contato"]').textContent = c || '—';
    const ok = nome.value.trim().length > 1 && org.value.trim().length > 1 && okMail();
    go.disabled = !ok;
    hint.textContent = ok ? 'Tudo certo. Gere o pedido.' : !okMail() && email.value ? 'Confira o e-mail.' : 'Preencha nome, organização e e-mail.';
  }
  [nome, org, email].forEach((i) => i.addEventListener('input', update));
  email.addEventListener('blur', () => email.classList.toggle('is-bad', !!email.value && !okMail()));
  go.addEventListener('click', () => {
    const txt = `Pedido de passagem · ARARA\nOrganização: ${org.value.trim()} (${out.org})\nÁrea a monitorar: ${out.area}\nCanais: ${out.canal.join(', ')}\nContato: ${nome.value.trim()} · ${email.value.trim()}`;
    $('[data-out]').textContent = txt;
    const d = $('[data-done]'); d.hidden = false;
    gsap.fromTo(d, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' });
    ScrollTrigger.refresh();
  });
  $('[data-copy]').addEventListener('click', async (e) => {
    const t = $('[data-out]').textContent, b = e.currentTarget;
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copiado'; }
    catch (err) { const r = document.createRange(); r.selectNodeContents($('[data-out]')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Texto selecionado: use Ctrl+C'; }
    setTimeout(() => (b.textContent = 'Copiar texto'), 2400);
  });
  $('[data-ticket-n]').textContent = 'Nº 0' + (413 + Math.floor(Math.random() * 80));
  update();
}

/* ---------------- topo e barra do celular ---------------- */
function chrome() {
  const top = $('#top'), mbar = $('.mbar');
  const themes = [['#para-quem', 'is-light'], ['#demonstracao', 'is-red']];
  // a barra só aparece no topo da página; durante a navegação ela sai de cena
  ScrollTrigger.create({ start: 80, end: 'max', onToggle: (st) => top.classList.toggle('is-away', st.isActive) });
  themes.forEach(([sel, cls]) => ScrollTrigger.create({ trigger: sel, start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: top, className: cls } }));
  const navs = $$('.nav a');
  navs.forEach((a) => { const s = $(a.getAttribute('href')); if (s) ScrollTrigger.create({ trigger: s, start: 'top 50%', end: 'bottom 50%', toggleClass: { targets: a, className: 'is-on' } }); });
  const hideBar = () => {
    const h = $('#inicio'), d = $('#demonstracao');
    const inHero = scrollY < h.offsetHeight - innerHeight * 1.3;
    const r = d.getBoundingClientRect();
    const inDemo = r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.2;
    mbar.classList.toggle('is-off', inHero || inDemo);
  };
  lenis.on('scroll', hideBar); addEventListener('scroll', hideBar, { passive: true }); hideBar();
}

/* ---------------- início ---------------- */
function start() {
  fitAll();
  heroAnims();
  reveals();
  comoSection();
  constelacao();
  demo();
  chrome();
  rail();
  telemetria();
  ScrollTrigger.refresh();
  buildSat();
  tiles();
  let w = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(start.t);
    start.t = setTimeout(() => {
      fitAll();
      if (Math.abs(innerWidth - w) > 40 || !isM()) { w = innerWidth; }
      ScrollTrigger.refresh(); buildSat();
    }, 250);
  });
  ScrollTrigger.addEventListener('refresh', () => { clearTimeout(start.r); start.r = setTimeout(buildSat, 60); });
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else addEventListener('load', start);
})();
