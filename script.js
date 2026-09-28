const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const lerp = (a, b, t) => a + (b - a) * t;

const mouse = { x: -9999, y: -9999 };
window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });

/* ============ plantação interativa (hero) ============ */
(function field() {
  const canvas = $("#field");
  const ctx = canvas.getContext("2d");
  const hero = $(".hero");
  let w, h, dpr, blades = [], ripples = [], visible = true, t = 0;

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
    const rows = 26;
    const top = h * 0.42;
    for (let r = 0; r < rows; r++) {
      const depth = r / (rows - 1);               // 0 = fundo, 1 = frente
      const y = top + Math.pow(depth, 1.4) * (h - top + 10);
      const gap = lerp(16, 7, depth) * (w < 700 ? 1.6 : 1);
      for (let x = -10; x < w + 10; x += gap) {
        blades.push({
          x: x + (Math.random() - 0.5) * gap,
          y,
          len: lerp(10, 58, depth) * (0.6 + Math.random() * 0.7),
          depth,
          phase: Math.random() * Math.PI * 2,
          bend: 0,
          glow: 0,
        });
      }
    }
  }

  function frame() {
    if (!visible) return !reduceMotion && requestAnimationFrame(frame);
    t += 0.016;
    ctx.clearRect(0, 0, w, h);
    const rect = canvas.getBoundingClientRect();
    const mx = mouse.x - rect.left, my = mouse.y - rect.top;
    const [ar, ag, ab] = accent;

    ripples = ripples.filter((r) => (r.r += 9) < Math.max(w, h));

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
      b.bend = lerp(b.bend, wind + push, 0.12);
      b.glow = lerp(b.glow, near, 0.1);

      const ang = b.bend;
      const tx = b.x + Math.sin(ang) * b.len;
      const ty = b.y - Math.cos(ang) * b.len;
      const cx = b.x + Math.sin(ang * 0.4) * b.len * 0.5;
      const cy = b.y - b.len * 0.55;

      const base = lerp(0.12, 0.5, b.depth);
      const r = lerp(70, ar, b.glow), g = lerp(92, ag, b.glow), bl = lerp(55, ab, b.glow);
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${bl | 0},${base + b.glow * 0.5})`;
      ctx.lineWidth = lerp(0.8, 2.2, b.depth);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();

      if (b.glow > 0.35) {
        ctx.fillStyle = `rgba(${ar},${ag},${ab},${b.glow * 0.9})`;
        ctx.beginPath();
        ctx.arc(tx, ty, 1.2 + b.glow * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // vinheta para o texto respirar
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "rgba(11,14,10,1)");
    grd.addColorStop(0.35, "rgba(11,14,10,0)");
    grd.addColorStop(1, "rgba(11,14,10,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a")) return;
    const rect = canvas.getBoundingClientRect();
    ripples.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 0 });
  });
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(hero);
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (reduceMotion) frame(); }, 150); });
  build();
  frame();
})();

/* ============ cargo que se digita sozinho ============ */
(function roles() {
  const el = $("#role");
  const words = ["AI Trainer", "Prompt Engineer", "Dev em formação", "QA de modelos de IA", "Agrônomo (aposentado)"];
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
  el.innerHTML = "";
  text.split(" ").forEach((word, wi, arr) => {
    const wrap = document.createElement("span");
    wrap.className = "split-wrap";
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

/* ============ reveal no scroll ============ */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    io.unobserve(en.target);
  });
}, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

$$(".reveal, .split").forEach((el) => {
  const siblings = $$(":scope > .reveal", el.parentElement);
  const i = siblings.indexOf(el);
  if (i > 0) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
  io.observe(el);
});

/* ============ contadores ============ */
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, end = +el.dataset.count, suffix = el.dataset.suffix || "";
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
  progress.style.transform = `scaleX(${y / max})`;

  nav.classList.toggle("scrolled", y > 40);
  nav.classList.toggle("hidden", y > lastY && y > 400);
  velocity += (y - lastY) * 0.15;
  lastY = y;

  let current = -1;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.45) current = i; });
  navLinks.forEach((a, i) => a.classList.toggle("active", i === current));

  const r = timeline.getBoundingClientRect();
  const p = Math.min(Math.max((innerHeight * 0.6 - r.top) / r.height, 0), 1);
  fill.style.transform = `scaleY(${p})`;
  tlItems.forEach((it) => {
    const dot = it.querySelector(".tl-dot").getBoundingClientRect();
    it.classList.toggle("lit", dot.top < innerHeight * 0.6);
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

(function marquee() {
  if (reduceMotion) return;
  let dir = 1;
  function loop() {
    velocity *= 0.9;
    if (Math.abs(velocity) > 0.5) dir = Math.sign(velocity);
    marqueeX -= (0.6 + Math.abs(velocity) * 0.4) * dir;
    const half = track.scrollWidth / 2;
    if (marqueeX <= -half) marqueeX += half;
    if (marqueeX > 0) marqueeX -= half;
    track.style.transform = `translateX(${marqueeX}px)`;
    requestAnimationFrame(loop);
  }
  loop();
})();

/* ============ interações de mouse (desktop) ============ */
if (finePointer && !reduceMotion) {
  // cursor: substitui o ponteiro do sistema e segue o mouse sem atraso
  const cursor = $(".cursor"), label = $(".cursor-label");
  cursor.classList.add("out");
  document.documentElement.classList.add("custom-cursor");
  window.addEventListener("pointermove", (e) => {
    cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    cursor.classList.remove("out");
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => cursor.classList.add("out"));
  window.addEventListener("blur", () => cursor.classList.add("out"));
  window.addEventListener("pointerdown", () => cursor.classList.add("down"));
  window.addEventListener("pointerup", () => cursor.classList.remove("down"));
  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest("[data-cursor], a, button, .chips li");
    if (!target) return;
    const text = target.dataset.cursor;
    label.textContent = text || "";
    cursor.classList.toggle("big", !!text);
    cursor.classList.toggle("link", !text);
  });
  document.addEventListener("pointerout", (e) => {
    const target = e.target.closest("[data-cursor], a, button, .chips li");
    if (!target || target.contains(e.relatedTarget)) return;
    cursor.classList.remove("big", "link");
  });

  // cards com tilt 3D + brilho seguindo o mouse
  $$(".tilt").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", `${px * 100}%`);
      card.style.setProperty("--my", `${py * 100}%`);
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 8}deg) rotateY(${(px - 0.5) * 10}deg) translateY(-4px)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1), border-color .3s";
      card.style.transform = "";
      setTimeout(() => (card.style.transition = ""), 600);
    });
  });

  // foto acompanha o mouse
  const photo = $(".photo-wrap"), tilt = $(".photo-tilt");
  photo.addEventListener("pointermove", (e) => {
    const r = photo.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    tilt.style.transform = `rotateY(${px * 22}deg) rotateX(${-py * 22}deg)`;
  });
  photo.addEventListener("pointerleave", () => (tilt.style.transform = ""));

  // botões magnéticos
  $$(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${x * 0.3}px, ${y * 0.4}px)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1), background .3s, color .3s, border-color .3s";
      el.style.transform = "";
      setTimeout(() => (el.style.transition = ""), 500);
    });
  });
}

/* ============ roleta do Magistrivia gira no hover ============ */
(function wheel() {
  const wheel = $(".wheel");
  if (!wheel) return;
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
  });
});

/* ============ easter egg: digite "cruzeiro" ============ */
(function egg() {
  const secret = "cruzeiro";
  let buffer = "";
  const toast = document.createElement("div");
  toast.className = "egg-toast";
  document.body.appendChild(toast);
  window.addEventListener("keydown", (e) => {
    if (e.key.length !== 1) return;
    buffer = (buffer + e.key.toLowerCase()).slice(-secret.length);
    if (buffer !== secret) return;
    const on = document.body.classList.toggle("cruzeiro");
    toast.textContent = on ? "🦊 Modo Cabuloso ativado! (digite de novo pra voltar)" : "🌱 De volta pra roça";
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2600);
  });
})();
