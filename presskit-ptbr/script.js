/* ============================================================
   numa gama — press kit / deck
   ============================================================ */

document.documentElement.classList.add("js");

/* ── deck: qual slide está em cena ─────────────────────────── */
(function deck() {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const dots = Array.from(document.querySelectorAll(".pager__dot"));
  const langLinks = Array.from(document.querySelectorAll("[data-lang-link]"));
  if (!slides.length) return;

  let current = null;
  let targetIndex = 0;

  /* um gesto de trackpad/roda = um slide.
     a inércia do trackpad continua disparando eventos depois que os
     dedos saem, então não dá para esperar o silêncio para navegar
     (era isso que fazia o swipe parecer travado). em vez disso,
     navega assim que o gesto confirma a intenção e engole o resto
     dele — inércia incluída — para não pular dois slides. */
  const WHEEL_STEP = 12;    // px acumulados que confirmam a intenção
  const WHEEL_GAP = 120;    // ms de pausa que separam dois gestos
  let wheelAccum = 0;
  let wheelSign = 0;
  let wheelLast = 0;
  let wheelArmed = true;

  function setActive(slide) {
    if (!slide || slide === current) return;
    current = slide;
    const desktop = matchMedia("(min-width: 761px)").matches;
    slides.forEach((s) => {
      s.classList.toggle("is-active", s === slide);
      s.inert = desktop && s !== slide;
    });

    const i = slides.indexOf(slide);
    dots.forEach((d, n) => d.classList.toggle("is-current", n === i));

    // mantém o idioma no mesmo slide ao trocar de página
    langLinks.forEach((link) => {
      link.href = link.dataset.langLink + "#" + slide.id;
    });
  }

  // o primeiro slide já entra em cena, antes de qualquer scroll
  const fromHash = slides.find((s) => "#" + s.id === location.hash);
  targetIndex = Math.max(0, slides.indexOf(fromHash || slides[0]));
  setActive(slides[targetIndex]);

  // link direto para um slide: o navegador pode tentar rolar antes de o
  // deck assumir a altura da tela, então confirma o destino depois
  if (fromHash) {
    slides[targetIndex].scrollIntoView({ block: "start", behavior: "instant" });
  }

  const desktopQuery = matchMedia("(min-width: 761px)");
  desktopQuery.addEventListener("change", () => {
    slides.forEach((slide) => { slide.inert = desktopQuery.matches && slide !== current; });
  });

  function navigate(direction) {
    const nextIndex = Math.max(0, Math.min(slides.length - 1, targetIndex + direction));
    if (nextIndex === targetIndex) return;

    targetIndex = nextIndex;
    const target = slides[targetIndex];
    setActive(target);
    history.replaceState(null, "", "#" + target.id);
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });
  }

  function isInteractiveTarget(target) {
    return target instanceof Element && target.closest(
      "input, textarea, select, [contenteditable='true'], iframe, audio, video"
    );
  }

  document.addEventListener("wheel", (event) => {
    if (!desktopQuery.matches || event.ctrlKey || isInteractiveTarget(event.target)) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

    event.preventDefault();

    // o Firefox reporta a roda em linhas (deltaMode 1); normaliza para px
    const delta = event.deltaMode === 1 ? event.deltaY * 16
      : event.deltaMode === 2 ? event.deltaY * window.innerHeight
      : event.deltaY;
    const sign = delta > 0 ? 1 : -1;
    const now = performance.now();

    // pausa ou inversão de sentido começam um gesto novo
    if (now - wheelLast > WHEEL_GAP || sign !== wheelSign) {
      wheelArmed = true;
      wheelAccum = 0;
      wheelSign = sign;
    }
    wheelLast = now;

    // o restante deste gesto (a inércia, principalmente) não conta
    if (!wheelArmed) return;

    wheelAccum += delta;
    if (Math.abs(wheelAccum) < WHEEL_STEP) return;

    wheelArmed = false;
    wheelAccum = 0;
    navigate(sign);
  }, { passive: false });

  document.addEventListener("keydown", (event) => {
    if (!matchMedia("(min-width: 761px)").matches || isInteractiveTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = ["ArrowDown", "PageDown", " "].includes(event.key) ? 1
      : ["ArrowUp", "PageUp"].includes(event.key) ? -1
      : 0;
    if (!direction) return;
    event.preventDefault();
    navigate(direction);
  });

  let touchStart = null;
  document.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1 || isInteractiveTarget(event.target)) {
      touchStart = null;
      return;
    }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });

  document.addEventListener("touchmove", (event) => {
    if (!matchMedia("(min-width: 761px)").matches || !touchStart || event.touches.length !== 1) return;
    const deltaY = touchStart.y - event.touches[0].clientY;
    const deltaX = touchStart.x - event.touches[0].clientX;
    if (Math.abs(deltaY) > 8 && Math.abs(deltaY) > Math.abs(deltaX)) event.preventDefault();
  }, { passive: false });

  document.addEventListener("touchend", (event) => {
    if (!matchMedia("(min-width: 761px)").matches) {
      touchStart = null;
      return;
    }
    if (!touchStart || !event.changedTouches.length) return;
    const deltaY = touchStart.y - event.changedTouches[0].clientY;
    const deltaX = touchStart.x - event.changedTouches[0].clientX;
    if (Math.abs(deltaY) > 40 && Math.abs(deltaY) > Math.abs(deltaX)) {
      navigate(deltaY > 0 ? 1 : -1);
    }
    touchStart = null;
  }, { passive: true });

  document.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });

  window.addEventListener("hashchange", () => {
    const index = slides.findIndex((s) => "#" + s.id === location.hash);
    if (index >= 0) {
      targetIndex = index;
      setActive(slides[index]);
    }
  });

  if (!("IntersectionObserver" in window)) return;

  // a faixa central da viewport define quem está "em cena"
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        setActive(entry.target);
      });
    },
    { rootMargin: "-38% 0px -38% 0px", threshold: 0 }
  );

  slides.forEach((s) => io.observe(s));
})();

/* ── ano do rodapé ─────────────────────────────────────────── */
(function year() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = new Date().getFullYear();
})();

/* ── fallback do embed do instagram ──────────────────────────
   se o script do IG não carregar (bloqueador, offline),
   mostra um link direto em vez de um retângulo vazio.
   também dá um título ao iframe que o IG injeta.             */
(function instagram() {
  const card = document.querySelector(".embed--instagram");
  if (!card) return;

  const blockquote = card.querySelector(".instagram-media");
  const fallback = card.querySelector(".embed__credit--fallback");
  if (!blockquote || !fallback) return;

  const label = "publicação de @numagama no Instagram";

  const nameFrame = () => {
    const frame = card.querySelector("iframe");
    if (frame && !frame.title) frame.title = label;
    return frame || null;
  };

  nameFrame();
  const nameTimer = setInterval(nameFrame, 1000);
  setTimeout(() => clearInterval(nameTimer), 12000);

  setTimeout(() => {
    if (nameFrame()) return;

    blockquote.remove();
    fallback.style.display = "block";
    fallback.style.fontSize = "0.85em";
  }, 6000);
})();
