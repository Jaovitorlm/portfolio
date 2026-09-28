const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;
const english = document.documentElement.lang === 'en';
const labels = english ? {
  field: 'move your pointer over the field ↓',
  blueField: 'five stars. one passion. ∙ Cabuloso mode',
  activated: 'Cabuloso mode activated. The sky is now blue. Press Escape to exit.',
  deactivated: 'Original theme restored. Cabuloso mode off.',
} : {
  field: 'passe o mouse na plantação ↓',
  blueField: 'cinco estrelas. uma paixão. ∙ modo cabuloso',
  activated: 'Modo Cabuloso ativado. O céu agora é azul. Pressione Escape para sair.',
  deactivated: 'De volta às raízes. Modo Cabuloso desativado.',
};

// Keep the current section when following the language link, including in a new tab.
function updateLanguageLink() {
  $('.language-switch').hash = window.location.hash;
}
window.addEventListener('hashchange', updateLanguageLink);
updateLanguageLink();

// Use elapsed time on every display; stop work outside the viewport or hidden tabs.
function animateVisible(element, render) {
  let visible = false, raf = 0, previous = 0;
  function frame(now) {
    raf = 0;
    const dt = previous ? Math.min((now - previous) / 1000, .05) : 1 / 60;
    previous = now;
    render(dt);
    if (!reduceMotion && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(raf); raf = 0; previous = 0;
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(element);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('themechange', sync);
  return sync;
}

const mouse = { x: -9999, y: -9999 };
window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });

/* ============ plantação interativa (hero) ============ */
(function field() {
  const canvas = $("#field");
  const ctx = canvas.getContext("2d");
  const hero = $(".hero");
  let w, h, dpr, blades = [], ripples = [], t = 0, vignette;

  function accentRGB() {
    return getComputedStyle(document.body).getPropertyValue("--accent-rgb").split(",").map(Number);
  }
  let accent = accentRGB();
  new MutationObserver(() => (accent = accentRGB())).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    blades = [];
    const rows = 20;
    const top = h * 0.42;
    for (let r = 0; r < rows; r++) {
      const depth = r / (rows - 1);               // 0 = fundo, 1 = frente
      const y = top + Math.pow(depth, 1.4) * (h - top + 10);
      const gap = lerp(24, 12, depth) * (w < 700 ? 1.5 : 1);
      for (let x = -10; x < w + 10; x += gap) {
        blades.push({
          x: x + (Math.random() - 0.5) * gap,
          y,
          len: lerp(10, 58, depth) * (0.6 + Math.random() * 0.7),
          depth,
          row: r,
          phase: Math.random() * Math.PI * 2,
          bend: 0,
          glow: 0,
        });
      }
    }
    vignette = ctx.createLinearGradient(0, 0, 0, h);
    vignette.addColorStop(0, 'rgba(11,14,10,1)');
    vignette.addColorStop(.4, 'rgba(11,14,10,0)');
  }

  function frame(dt) {
    t += dt;
    const bendEase = 1 - Math.exp(-8 * dt), glowEase = 1 - Math.exp(-6 * dt);
    ctx.clearRect(0, 0, w, h);
    const rect = canvas.getBoundingClientRect();
    const mx = mouse.x - rect.left, my = mouse.y - rect.top;
    const [ar, ag, ab] = accent;

    ripples = ripples.filter((r) => (r.r += 540 * dt) < Math.max(w, h));
    const paths = new Map();

    for (const b of blades) {
      const wind = Math.sin(t * 1.3 + b.x * 0.012 + b.phase * 0.3) * 0.18 + Math.sin(t * 0.7 + b.y * 0.02) * 0.08;
      const tipY = b.y - b.len;
      const dx = b.x - mx, dy = tipY - my;
      const dist = Math.hypot(dx, dy);
      const radius = 140;
      let push = 0, near = 0;
      if (dist < radius) {
        near = 1 - dist / radius;
        push = (dx > 0 ? 1 : -1) * near * 1.1;
      }
      for (const r of ripples) {
        const d = Math.abs(Math.hypot(b.x - r.x, b.y - r.y) - r.r);
        if (d < 40) {
          const f = (1 - d / 40) * (1 - r.r / Math.max(w, h));
          push += Math.sign(b.x - r.x || 1) * f * 0.9;
          near = Math.max(near, f);
        }
      }
      b.bend = lerp(b.bend, wind + push, bendEase);
      b.glow = lerp(b.glow, near, glowEase);

      const ang = b.bend;
      const tx = b.x + Math.sin(ang) * b.len;
      const ty = b.y - Math.cos(ang) * b.len;
      const cx = b.x + Math.sin(ang * 0.4) * b.len * 0.5;
      const cy = b.y - b.len * 0.55;

      const glow = Math.round(b.glow * 4) / 4, key = b.row * 5 + glow * 4;
      if (!paths.has(key)) paths.set(key, { path: new Path2D(), depth: b.depth, glow });
      const path = paths.get(key).path;
      path.moveTo(b.x, b.y);
      path.quadraticCurveTo(cx, cy, tx, ty);

      if (b.glow > 0.35) {
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${b.glow * 0.9})`;
        ctx.beginPath();
        ctx.arc(tx, ty, 1.2 + b.glow * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const blue = document.body.classList.contains('cruzeiro');
    for (const { path, depth, glow } of paths.values()) {
      const base = blue ? [40, 95, 190] : [70, 92, 55];
      ctx.strokeStyle = `rgba(${lerp(base[0], ar, glow) | 0},${lerp(base[1], ag, glow) | 0},${lerp(base[2], ab, glow) | 0},${lerp(.12, .5, depth) + glow * .5})`;
      ctx.lineWidth = lerp(.8, 2.2, depth);
      ctx.stroke(path);
    }
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }

  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a")) return;
    const rect = canvas.getBoundingClientRect();
    if (!reduceMotion) ripples.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 0 });
    ripples = ripples.slice(-4);
  });
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); redraw(); }, 150); });
  build();
  const redraw = animateVisible(hero, frame);
})();

/* ============ cargo que se digita sozinho ============ */
(function roles() {
  const el = $("#role");
  const words = english
    ? ['AI Trainer', 'AI evaluation', 'Prompt engineering', 'Software development', 'Data analysis']
    : ['AI Trainer', 'Avaliação de IA', 'Engenharia de prompts', 'Desenvolvimento', 'Análise de dados'];
  if (reduceMotion) return;
  let wi = 0, ci = words[0].length, deleting = true;
  function tick() {
    const word = words[wi];
    if (deleting) {
      ci--;
      if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; }
    } else {
      ci++;
      if (ci === words[wi].length) { deleting = true; el.textContent = words[wi]; return setTimeout(tick, 2200); }
    }
    el.textContent = (deleting ? word : words[wi]).slice(0, ci);
    setTimeout(tick, deleting ? 40 : 75);
  }
  setTimeout(tick, 2400);
})();

/* ============ títulos letra a letra ============ */
$$(".split").forEach((el) => {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.innerHTML = "";
  text.split(" ").forEach((word, wi, arr) => {
    const wrap = document.createElement("span");
    wrap.className = "split-wrap";
    wrap.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.textContent = ch;
      s.style.transitionDelay = `${(wi * 4 + i) * 0.035}s`;
      wrap.appendChild(s);
    });
    el.appendChild(wrap);
    if (wi < arr.length - 1) el.appendChild(document.createTextNode(" "));
  });
});

/* ============ reveal no scroll, repetido a cada visita ============ */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
  });
}, { threshold: 0, rootMargin: '-5% 0px' });

// Reset only once fully offscreen, with a buffer to avoid flicker at the edges.
const resetIO = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting && !target.contains(document.activeElement)) target.classList.remove('in');
  });
}, { threshold: 0, rootMargin: '80px 0px' });

$('.hero-title').classList.add('replay-ready');
$$('.reveal, .split, .hero-title').forEach((el) => {
  if (reduceMotion) { el.classList.add('in'); return; }
  const siblings = $$(":scope > .reveal", el.parentElement);
  const i = siblings.indexOf(el);
  if (i > 0) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
  io.observe(el);
  resetIO.observe(el);
});

/* ============ contadores ============ */
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, end = +el.dataset.count, suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = end + suffix; counterIO.unobserve(el); return; }
    const start = performance.now(), dur = 1400;
    (function step(now) {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? suffix : "");
      if (p < 1) requestAnimationFrame(step);
    })(start);
    counterIO.unobserve(el);
  });
}, { threshold: 0.6 });
$$("[data-count]").forEach((el) => counterIO.observe(el));

/* ============ scroll: progresso, nav, timeline, marquee ============ */
const progress = $(".progress");
const nav = $(".nav");
const navLinks = $$(".nav nav a");
const sections = navLinks.map((a) => $(a.getAttribute("href")));
const timeline = $(".timeline");
const fill = $(".timeline-fill");
const tlItems = $$(".tl-item");
const track = $(".marquee-track");
let lastY = window.scrollY, velocity = 0, marqueeX = 0;

// duplica o conteúdo para o loop infinito
track.innerHTML += track.innerHTML;

function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  const sectionTops = sections.map(s => s?.getBoundingClientRect().top ?? Infinity);
  const r = timeline.getBoundingClientRect();
  const dots = tlItems.map(it => it.querySelector('.tl-dot').getBoundingClientRect().top);
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

  nav.classList.toggle("scrolled", y > 40);
  nav.classList.toggle("hidden", y > lastY && y > 400);
  velocity += (y - lastY) * 0.15;
  lastY = y;

  let current = -1;
  sectionTops.forEach((top, i) => { if (top < innerHeight * 0.45) current = i; });
  navLinks.forEach((a, i) => {
    a.classList.toggle('active', i === current);
    if (i === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });

  const p = Math.min(Math.max((innerHeight * 0.6 - r.top) / r.height, 0), 1);
  fill.style.transform = `scaleY(${p})`;
  tlItems.forEach((it, i) => it.classList.toggle('lit', dots[i] < innerHeight * .6));
}
let scrollFrame = 0;
function scheduleScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; onScroll(); });
}
window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);
document.fonts.ready.then(scheduleScroll);
onScroll();

(function marquee() {
  if (reduceMotion) return;
  let dir = 1, half = 1;
  new ResizeObserver(() => { half = (track.scrollWidth + 28) / 2; }).observe(track);
  animateVisible(track.parentElement, (dt) => {
    velocity *= Math.exp(-6 * dt);
    if (Math.abs(velocity) > 0.5) dir = Math.sign(velocity);
    marqueeX -= (36 + Math.min(Math.abs(velocity), 60) * 24) * dir * dt;
    marqueeX = ((marqueeX % half) - half) % half;
    track.style.transform = `translate3d(${marqueeX}px,0,0)`;
  });
})();

/* ============ interações de mouse (desktop) ============ */
if (finePointer && !reduceMotion) {
  // Keep the native pointer: its compositor stays responsive even during rendering.
  function trackPointer(element, update, reset) {
    let frame = 0, latest, rect;
    element.addEventListener('pointerenter', () => { rect = element.getBoundingClientRect(); });
    element.addEventListener('pointermove', event => {
      latest = event;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        update(latest, rect || element.getBoundingClientRect());
      });
    }, { passive: true });
    element.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); frame = 0; reset(); });
  }

  $$('.tilt').forEach(card => {
    trackPointer(card, (event, rect) => {
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      card.classList.add('tracking');
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
      card.style.transform = `perspective(1000px) rotateX(${(.5-y)*4}deg) rotateY(${(x-.5)*5}deg) translateY(-3px)`;
    }, () => { card.classList.remove('tracking'); card.style.transform = ''; });
  });
  $$('.magnetic').forEach(element => {
    trackPointer(element, (event, rect) => {
      element.classList.add('tracking');
      element.style.translate = `${(event.clientX-rect.left-rect.width/2)*.12}px ${(event.clientY-rect.top-rect.height/2)*.16}px`;
    }, () => { element.classList.remove('tracking'); element.style.translate = ''; });
  });
}

/* ============ roleta do Magistrivia gira no hover ============ */
(function wheel() {
  const wheel = $(".wheel");
  if (!wheel || reduceMotion) return;
  let rot = 0;
  wheel.closest(".card").addEventListener("pointerenter", () => {
    rot += 720 + Math.floor(Math.random() * 5) * 72 + 36;
    wheel.style.transform = `rotate(${rot}deg)`;
  });
})();

/* ============ chips pulam no clique ============ */
$$(".chips li").forEach((li) => {
  li.addEventListener("click", () => {
    li.classList.remove("pop"); void li.offsetWidth; li.classList.add("pop");
  });
});

/* ============ copiar e-mail ============ */
$("#mail").addEventListener("click", (e) => {
  const mail = e.currentTarget;
  if (!navigator.clipboard || !finePointer) return; // no celular, abre o app de e-mail
  e.preventDefault();
  navigator.clipboard.writeText("jvlima.1000@gmail.com").then(() => {
    mail.classList.add("copied");
    setTimeout(() => mail.classList.remove("copied"), 1800);
  }).catch(() => { window.location.href = mail.href; });
});

/* ============ modo Cabuloso ============ */
(function egg() {
  let buffer = '', lastKey = 0, timer;
  const hint = $('.egg-hint'), exit = $('.cabuloso-exit');
  const intro = $('.cabuloso-intro'), status = $('#site-status');
  function toggle(force) {
    const on = force ?? !document.body.classList.contains('cruzeiro');
    clearTimeout(timer);
    document.body.classList.toggle('cruzeiro', on);
    document.body.classList.toggle('cabuloso-enter', on);
    intro.setAttribute('aria-hidden', 'true');
    hint.setAttribute('aria-pressed', String(on));
    exit.hidden = !on;
    $('.hero-hint').textContent = on ? labels.blueField : labels.field;
    $('meta[name="theme-color"]').content = on ? '#030b24' : '#0b0e0a';
    status.textContent = on ? labels.activated : labels.deactivated;
    document.dispatchEvent(new Event('themechange'));
    if (on) timer = setTimeout(() => document.body.classList.remove('cabuloso-enter'), 3400);
  }
  hint.addEventListener('click', () => toggle());
  exit.addEventListener('click', () => { toggle(false); hint.focus({ preventScroll: true }); });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('cruzeiro')) { toggle(false); return; }
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]'))) return;
    if (event.key.length !== 1) return;
    if (performance.now() - lastKey > 2000) buffer = '';
    lastKey = performance.now();
    buffer = (buffer + event.key.toLowerCase()).slice(-8);
    if (buffer === 'cruzeiro') { buffer = ''; toggle(); }
  });
})();
