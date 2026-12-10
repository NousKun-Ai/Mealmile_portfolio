/* MealMile landing — motion & interaction (no dependencies) */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  let vh = window.innerHeight;
  let vw = window.innerWidth;

  /* ---------- Year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Split text into masked words ---------- */
  $$("[data-split]").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.textContent = part;
            w.style.setProperty("--i", i++);
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
  });

  /* ---------- Statement: split into words for scroll fill ---------- */
  const fill = $("[data-fill]");
  let fillWords = [];
  if (fill) {
    const highlight = new Set(["MealMile", "plans", "stop"]);
    const words = fill.textContent.trim().split(/\s+/);
    fill.textContent = "";
    words.forEach((word, idx) => {
      const s = document.createElement("span");
      s.className = "fw";
      if (highlight.has(word.replace(/[^\w]/g, ""))) s.classList.add("hl");
      s.textContent = word;
      fill.appendChild(s);
      if (idx < words.length - 1) fill.appendChild(document.createTextNode(" "));
    });
    fillWords = $$(".fw", fill);
  }

  /* ---------- Marquee: duplicate track for a seamless loop ---------- */
  $$("[data-marquee]").forEach((row) => {
    const track = $(".marquee__track", row);
    const clone = track.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    row.appendChild(clone);
  });

  /* ---------- Hero: procedural road network ---------- */
  const roads = $("[data-roads]");
  if (roads) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const ns = "http://www.w3.org/2000/svg";
    const make = (d, major) => {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      if (major) p.setAttribute("class", "major");
      roads.appendChild(p);
    };
    for (let k = 0; k < 16; k++) {
      const y = -60 + k * 72 + rnd() * 40;
      const a = (rnd() - .5) * 160, b = (rnd() - .5) * 160;
      make(`M-50 ${y} C 400 ${y + a}, 1100 ${y + b}, 1650 ${y + (rnd() - .5) * 120}`, k % 5 === 2);
    }
    for (let k = 0; k < 22; k++) {
      const x = -40 + k * 78 + rnd() * 30;
      const a = (rnd() - .5) * 180, b = (rnd() - .5) * 180;
      make(`M${x} -50 C ${x + a} 300, ${x + b} 700, ${x + (rnd() - .5) * 140} 1050`, k % 7 === 3);
    }
  }

  /* ---------- Hero: route draw, pins, car ---------- */
  const hero = $("[data-hero]");
  const route = $("[data-route]");
  const car = $("[data-car]");
  const pins = $$("[data-pins] .pin");
  const svg = $(".hero__svg");
  const mapWrap = $(".hero__map");
  let routeLen = 0;
  let drawP = 0;

  if (route) {
    routeLen = route.getTotalLength();
    route.style.strokeDasharray = `${routeLen}`;
    route.style.strokeDashoffset = `${routeLen}`;
  }

  const placePins = () => {
    if (!route || !svg) return;
    // getCTM maps viewBox units to the svg's own CSS box, ignoring CSS
    // transforms (parallax/drift), so pins stay aligned however the map moves.
    const ctm = route.getCTM();
    if (!ctm) return;
    pins.forEach((pin) => {
      const at = parseFloat(pin.dataset.at);
      const pt = route.getPointAtLength(routeLen * at);
      const sp = new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
      pin.style.setProperty("--px", `${sp.x}px`);
      pin.style.setProperty("--py", `${sp.y}px`);
      // Flip the label to the left of the dot when it would run off-screen.
      pin.classList.toggle("pin--left", sp.x > svg.clientWidth - 300);
    });
  };

  const setDraw = (p) => {
    drawP = p;
    route.style.strokeDashoffset = `${routeLen * (1 - p)}`;
    pins.forEach((pin) => pin.classList.toggle("is-on", p >= parseFloat(pin.dataset.at)));
  };

  const startHero = () => {
    if (!route) return;
    placePins();
    if (reduced) { setDraw(1); moveCar(.9); return; }
    const dur = 2600;
    const t0 = performance.now();
    const tick = (now) => {
      const t = clamp((now - t0) / dur);
      const e = easeOut(t);
      setDraw(e);
      moveCar(e);
      if (t < 1) requestAnimationFrame(tick);
      else loopCar();
    };
    requestAnimationFrame(tick);
  };

  const moveCar = (p) => {
    if (!car) return;
    const pt = route.getPointAtLength(routeLen * clamp(p, 0, .999));
    car.setAttribute("cx", pt.x);
    car.setAttribute("cy", pt.y);
  };

  // After the first draw, the car keeps cruising the route.
  const loopCar = () => {
    const period = 11000;
    const t0 = performance.now();
    const tick = (now) => {
      const t = ((now - t0) % period) / period;
      moveCar(.06 + t * .9);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Loader ---------- */
  const loader = $(".loader");
  const count = $("[data-count]");
  const loaderMark = $(".loader__mark .mark");
  const revealHero = () => {
    document.body.classList.remove("is-loading");
    $$(".hero [data-split]").forEach((el) => el.classList.add("in"));
    $$(".hero .reveal-up").forEach((el) => el.classList.add("in"));
    setTimeout(startHero, reduced ? 0 : 350);
  };

  const runLoader = () => {
    if (!loader) { revealHero(); return; }
    if (reduced) { loader.remove(); revealHero(); return; }
    const dur = 1500;
    const t0 = performance.now();
    let pageLoaded = document.readyState === "complete";
    window.addEventListener("load", () => (pageLoaded = true), { once: true });
    const tick = (now) => {
      // Hold at 90% until assets have loaded (max 4s total).
      let t = clamp((now - t0) / dur);
      if (!pageLoaded && now - t0 < 4000) t = Math.min(t, .9);
      const v = Math.round(easeOut(t) * 100);
      count.textContent = v;
      loaderMark.style.setProperty("--p", `${v}%`);
      if (t < 1) requestAnimationFrame(tick);
      else {
        setTimeout(() => {
          loader.classList.add("is-done");
          revealHero();
          setTimeout(() => loader.remove(), 1200);
        }, 180);
      }
    };
    requestAnimationFrame(tick);
  };

  /* ---------- Reveal on view ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -6% 0px" }
  );
  $$(".reveal-up, .reveal-scale, .card, [data-split]").forEach((el) => {
    if (!el.closest(".hero")) io.observe(el);
  });

  /* ---------- Scroll-linked scenes ---------- */
  const nav = $("[data-nav]");
  const story = $("[data-story]");
  const steps = $$("[data-step]");
  const screens = $$("[data-screen]");
  const rail = $("[data-rail]");
  const phoneFrame = $(".phone__frame");
  const trip = $("[data-trip]");
  const tripBar = $(".trip__bar");
  const kinetic = $("[data-kinetic]");
  const kline = $("[data-kline]");
  const footWord = $("[data-footword]");
  const lightSections = $$(".partners, .download");
  const heroContent = $(".hero__content");

  let lastY = window.scrollY;
  let activeStep = -1;

  const sectionProgress = (el) => {
    const r = el.getBoundingClientRect();
    const total = r.height - vh;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  const update = () => {
    const y = window.scrollY;

    // Nav state
    if (nav) {
      nav.classList.toggle("is-scrolled", y > 20);
      const goingDown = y > lastY;
      nav.classList.toggle("is-hidden", goingDown && y > 200 && !document.body.classList.contains("is-loading"));
      const navH = nav.offsetHeight;
      const onLight = lightSections.some((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= navH / 2 && r.bottom >= navH / 2;
      });
      nav.classList.toggle("on-light", onLight);
    }
    lastY = y;

    // Hero parallax
    if (hero && !reduced) {
      const p = clamp(y / vh);
      heroContent.style.transform = `translate3d(0, ${p * -80}px, 0)`;
      heroContent.style.opacity = `${1 - p * 1.2}`;
      mapWrap.style.transform = `scale(${1 + p * .12})`;
    }

    // Statement word fill
    if (fill) {
      const r = fill.getBoundingClientRect();
      const start = vh * .85, end = vh * .3;
      const p = clamp((start - r.top) / (start - end + r.height * .6));
      const n = Math.round(p * fillWords.length);
      fillWords.forEach((w, i) => w.classList.toggle("lit", i < n));
    }

    // Story (pinned)
    if (story) {
      const p = sectionProgress(story);
      const idx = Math.min(steps.length - 1, Math.floor(p * steps.length * .999 + 0.0001));
      if (idx !== activeStep) {
        activeStep = idx;
        steps.forEach((s, i) => {
          s.classList.toggle("is-active", i === idx);
          s.classList.toggle("is-past", i < idx);
        });
        screens.forEach((s, i) => s.classList.toggle("is-active", i === idx));
      }
      if (rail) rail.style.setProperty("--rail", p.toFixed(4));
      if (phoneFrame && !reduced) {
        phoneFrame.style.setProperty("--ry", `${lerp(-10, 10, p).toFixed(2)}deg`);
        phoneFrame.style.setProperty("--rx", `${lerp(6, -2, p).toFixed(2)}deg`);
      }
      if (trip) {
        const tp = clamp((p - .75) / .22);
        const pct = Math.round(lerp(30, 100, tp));
        trip.textContent = pct >= 100 ? "Arrived" : `${pct}% complete`;
        tripBar.style.setProperty("--trip", `${pct}%`);
      }
    }

    // Kinetic band — horizontal type driven by vertical scroll
    if (kinetic && kline) {
      const p = sectionProgress(kinetic);
      kline.style.setProperty("--kx", `${-p * kline.scrollWidth}px`);
    }

    // Footer wordmark rise
    if (footWord) {
      const r = footWord.getBoundingClientRect();
      const p = clamp((vh - r.top) / (r.height + vh * .3));
      footWord.style.setProperty("--fy", `${(1 - p) * 40}%`);
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    vh = window.innerHeight;
    vw = window.innerWidth;
    placePins();
    update();
  });

  /* ---------- Hero map follows the pointer slightly ---------- */
  if (hero && finePointer && !reduced) {
    const svgEl = $(".hero__svg");
    const pinsEl = $("[data-pins]");
    let tx = 0, ty = 0, cx = 0, cy = 0;
    hero.addEventListener("pointermove", (e) => {
      tx = (e.clientX / vw - .5) * -24;
      ty = (e.clientY / vh - .5) * -18;
    });
    const drift = () => {
      cx = lerp(cx, tx, .06);
      cy = lerp(cy, ty, .06);
      const t = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      svgEl.style.transform = t;
      pinsEl.style.transform = t;
      requestAnimationFrame(drift);
    };
    drift();
  }

  /* ---------- Spotlight cards ---------- */
  $$("[data-spot]").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sx", `${e.clientX - r.left}px`);
      card.style.setProperty("--sy", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        el.style.transform = `translate(${(x - r.width / 2) * .18}px, ${(y - r.height / 2) * .28}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- Placeholder links ---------- */
  $$("[data-todo]").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (a.getAttribute("href") === "#download") e.preventDefault();
    })
  );

  /* ---------- Go ---------- */
  update();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { placePins(); update(); });
  }
  runLoader();
})();
