/* Spirekeeper site: the two stages (lands, heroes). Pointing at, focusing or tapping a small picture brings its painting up behind and names it in front. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-stage]").forEach((root) => {
    const layers = [...root.querySelectorAll(".stage-bd img")], picks = [...root.querySelectorAll(".stage-picks button")];
    const info = root.querySelector(".stage-info"), fields = [...root.querySelectorAll("[data-f]")], figBox = root.querySelector(".stage-fig"), fig = figBox && figBox.querySelector("img");
    let done = null, top = 0, cur = picks.find((b) => b.getAttribute("aria-pressed") === "true"), wait = 0, near = false;
    // the moving painting: a short silent loop laid over the still one, only for picks that have it
    const vid = root.querySelector(".stage-vid");
    // the moving hero: a see-through loop that sits exactly over the still portrait (Safari cannot show see-through WebM, so it keeps the still)
    const fvid = root.querySelector(".fig-vid"), alpha = !/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) && !!document.createElement("video").canPlayType('video/webm; codecs="vp9"');
    const act = (b) => {
      if (!fvid) return; const src = b && b.dataset.figvid;
      // the hero moves once when picked, then rests on the last frame of the move (no swap back to the picture, so nothing flickers)
      if (done === b && fvid.getAttribute("src") === src) return;
      figBox.classList.remove("live");
      if (!src || reduce || !near || !alpha) { fvid.pause(); return; }
      const ready = () => { if (cur === b && fvid.getAttribute("src") === src) figBox.classList.add("live"); };
      if (fvid.getAttribute("src") !== src) { fvid.src = src; fvid.addEventListener("playing", ready, { once: true }); } else { fvid.currentTime = 0; fvid.addEventListener("playing", ready, { once: true }); }
      fvid.play().catch(() => {});
    };
    if (fvid) fvid.addEventListener("ended", () => { done = cur; });
    // the flame in a hero's hand: drawn live on a small canvas that follows the hand through the loop, frame by frame
    const fx = figBox && figBox.querySelector(".fig-fx"), g = fx && fx.getContext("2d"), tracks = {}; let raf = 0, track = null, sparks = [], then = 0;
    const burn = (now) => {
      raf = requestAnimationFrame(burn); const dt = Math.min(0.05, (now - then) / 1000 || 0.016); then = now;
      const live = figBox.classList.contains("live"), at = track[live ? Math.floor(fvid.currentTime * 24) % track.length : 0];
      // where the picture really sits inside its box (it is fitted to the bottom centre)
      const bw = figBox.clientWidth, bh = figBox.clientHeight, s = Math.min(bw / 784, bh / 1350), w = 784 * s, h = 1350 * s, u = w * 0.085;
      fx.style.width = u * 4 + "px"; fx.style.height = u * 6 + "px"; fx.style.transform = `translate(${(bw - w) / 2 + at[0] * w - u * 2}px, ${bh - h + at[1] * h - u * 4.6}px)`;
      for (let i = 0; i < 2; i++) sparks.push({ x: 60 + (Math.random() - 0.5) * 22, y: 150 + (Math.random() - 0.5) * 5, v: 75 + Math.random() * 60, t: 0, d: 0.55 + Math.random() * 0.45, r: 11 + Math.random() * 6, p: Math.random() * 6.3 });
      g.clearRect(0, 0, 120, 180); g.globalCompositeOperation = "lighter";
      sparks = sparks.filter((q) => (q.t += dt) < q.d);
      for (const q of sparks) {
        const k = q.t / q.d; q.y -= q.v * dt; q.x += (Math.sin(now / 140 + q.p) * 12 + (60 - q.x) * 3.2) * dt;
        const r = q.r * Math.pow(1 - k, 0.8) + 1, c = k < 0.22 ? "255,214,110" : k < 0.55 ? "255,140,36" : "226,62,18", a = (1 - k) * 0.3, f = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        f.addColorStop(0, `rgba(${c},${a})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.beginPath(); g.arc(q.x, q.y, r, 0, 6.3); g.fill();
      }
    };
    const flame = (b) => {
      if (!fx) return; cancelAnimationFrame(raf); fx.classList.remove("on"); const src = b && b.dataset.flame; if (!src || reduce || !near) return;
      (tracks[src] || (tracks[src] = fetch(src).then((r) => r.json()))).then((t) => { if (cur !== b || !near) return; track = t; sparks = []; cancelAnimationFrame(raf); fx.classList.add("on"); raf = requestAnimationFrame(burn); }, () => {});
    };
    const move = (b) => {
      if (!vid) return; vid.classList.remove("on");
      const src = b && b.dataset.vid; if (!src || reduce || !near) { vid.pause(); return; }
      const ready = () => { if (cur !== b || vid.getAttribute("src") !== src) return; vid.classList.add("on"); };
      if (vid.getAttribute("src") !== src) { vid.src = src; vid.addEventListener("playing", ready, { once: true }); } else ready();
      vid.play().catch(() => {});
    };
    const show = (b) => {
      if (b === cur) return; cur = b; done = null;
      picks.forEach((p) => p.setAttribute("aria-pressed", p === b ? "true" : "false"));
      fields.forEach((f) => { f.textContent = b.dataset[f.dataset.f] || ""; });
      root.style.setProperty("--cw", b.dataset.cw || ""); root.style.setProperty("--cs", b.dataset.cs || "transparent");
      move(b); if (fvid) figBox.classList.remove("live"); flame(null);
      if (info && !reduce) { info.classList.remove("swap"); void info.offsetWidth; info.classList.add("swap"); }
      // the painting behind: load it into the hidden layer, then cross-fade
      const next = layers[1 - top], pic = new Image(); pic.src = b.dataset.bg;
      const flip = () => { if (cur !== b) return; next.src = b.dataset.bg; next.classList.add("on"); layers[top].classList.remove("on"); top = 1 - top; };
      pic.decode ? pic.decode().then(flip, flip) : (pic.onload = flip);
      if (fig && b.dataset.fig) {
        const p2 = new Image(); p2.src = b.dataset.fig; figBox.classList.add("swap");
        const put = () => { if (cur !== b) return; fig.src = b.dataset.fig; fig.width = +b.dataset.figw; fig.alt = b.dataset.alt || ""; figBox.classList.remove("swap"); act(b); flame(b); };
        const go = () => setTimeout(put, reduce ? 0 : 120); p2.decode ? p2.decode().then(go, go) : (p2.onload = go);
      }
    };
    picks.forEach((b) => {
      b.addEventListener("click", () => { if (b === cur && done === b) { done = null; act(b); } else show(b); });
      b.addEventListener("focus", () => show(b));
      // a short pause so sweeping the mouse across the row does not flash every painting
      b.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; clearTimeout(wait); wait = setTimeout(() => show(b), 70); });
      b.addEventListener("pointerleave", () => clearTimeout(wait));
    });
    // left and right arrows walk the row
    root.querySelector(".stage-picks").addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      e.preventDefault(); picks[(picks.indexOf(document.activeElement) + d + picks.length) % picks.length].focus();
    });
    // fetch the other paintings once the stage is near, so the first hover is instant
    new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); picks.forEach((b) => { new Image().src = b.dataset.bg; if (b.dataset.fig) new Image().src = b.dataset.fig; }); }, { rootMargin: "600px" }).observe(root);
    // the loop only runs while its stage is on screen
    if (vid) new IntersectionObserver((es) => { near = es[0].isIntersecting; if (near) { move(cur); act(cur); flame(cur); } else { vid.pause(); if (fvid) fvid.pause(); flame(null); } }, { threshold: 0.25 }).observe(root);
  });
})();
