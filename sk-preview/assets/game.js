/* Spirekeeper site: the two stages (lands, heroes). Pointing at, focusing or tapping a small picture brings its painting up behind and names it in front. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-stage]").forEach((root) => {
    const layers = [...root.querySelectorAll(".stage-bd img")], picks = [...root.querySelectorAll(".stage-picks button")];
    const info = root.querySelector(".stage-info"), fields = [...root.querySelectorAll("[data-f]")], figBox = root.querySelector(".stage-fig"), fig = figBox && figBox.querySelector("img");
    let top = 0, cur = picks.find((b) => b.getAttribute("aria-pressed") === "true"), wait = 0, near = false;
    // the moving painting: a short silent loop laid over the still one, only for picks that have it
    const vid = root.querySelector(".stage-vid");
    // the moving hero: a see-through loop that sits exactly over the still portrait (Safari cannot show see-through WebM, so it keeps the still)
    const fvid = root.querySelector(".fig-vid"), alpha = !/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) && !!document.createElement("video").canPlayType('video/webm; codecs="vp9"');
    const act = (b) => {
      if (!fvid) return; figBox.classList.remove("live"); const src = b && b.dataset.figvid;
      if (!src || reduce || !near || !alpha) { fvid.pause(); return; }
      const ready = () => { if (cur === b && fvid.getAttribute("src") === src) figBox.classList.add("live"); };
      if (fvid.getAttribute("src") !== src) { fvid.src = src; fvid.addEventListener("playing", ready, { once: true }); } else ready();
      fvid.play().catch(() => {});
    };
    const move = (b) => {
      if (!vid) return; vid.classList.remove("on");
      const src = b && b.dataset.vid; if (!src || reduce || !near || (b.dataset.fig && !wide())) { vid.pause(); return; }
      const ready = () => { if (cur !== b || vid.getAttribute("src") !== src) return; vid.classList.add("on"); };
      if (vid.getAttribute("src") !== src) { vid.src = src; vid.addEventListener("playing", ready, { once: true }); } else ready();
      vid.play().catch(() => {});
    };
    const show = (b) => {
      if (b === cur) return; cur = b;
      picks.forEach((p) => p.setAttribute("aria-pressed", p === b ? "true" : "false"));
      fields.forEach((f) => { f.textContent = b.dataset[f.dataset.f] || ""; });
      root.style.setProperty("--cw", b.dataset.cw || ""); root.style.setProperty("--cs", b.dataset.cs || "transparent");
      move(b); if (fvid) figBox.classList.remove("live");
      if (info && !reduce) { info.classList.remove("swap"); void info.offsetWidth; info.classList.add("swap"); }
      // the painting behind: load it into the hidden layer, then cross-fade
      const next = layers[1 - top], pic = new Image(); pic.src = b.dataset.bg;
      const flip = () => { if (cur !== b) return; next.src = b.dataset.bg; next.classList.add("on"); layers[top].classList.remove("on"); top = 1 - top; };
      pic.decode ? pic.decode().then(flip, flip) : (pic.onload = flip);
      if (fig && b.dataset.fig) {
        const p2 = new Image(); p2.src = b.dataset.fig; figBox.classList.add("swap");
        const put = () => { if (cur !== b) return; fig.src = b.dataset.fig; fig.width = +b.dataset.figw; fig.alt = b.dataset.alt || ""; figBox.classList.remove("swap"); act(b); };
        const go = () => setTimeout(put, reduce ? 0 : 120); p2.decode ? p2.decode().then(go, go) : (p2.onload = go);
      }
    };
    picks.forEach((b) => {
      b.addEventListener("click", () => show(b));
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
    if (vid) new IntersectionObserver((es) => { near = es[0].isIntersecting; if (near) { move(cur); act(cur); } else { vid.pause(); if (fvid) fvid.pause(); } }, { threshold: 0.25 }).observe(root);
  });
})();
