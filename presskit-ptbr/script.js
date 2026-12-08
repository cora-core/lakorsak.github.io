/* ============================================================
   numa gama — press kit
   ============================================================ */

document.documentElement.classList.add("js");

/* ── revelar ao rolar ──────────────────────────────────────── */
(function reveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
  );

  items.forEach((el) => io.observe(el));
})();

/* ── ano do rodapé ─────────────────────────────────────────── */
(function year() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = new Date().getFullYear();
})();

/* ── fallback do embed do instagram ──────────────────────────
   se o script do IG não carregar (bloqueador, offline),
   mostra um link direto em vez de um retângulo vazio        */
(function instagram() {
  const card = document.querySelector(".embed--instagram");
  if (!card) return;

  const blockquote = card.querySelector(".instagram-media");
  const fallback = card.querySelector(".embed__credit--fallback");
  if (!blockquote || !fallback) return;

  setTimeout(() => {
    const replaced =
      !blockquote.isConnected ||
      blockquote.querySelector("iframe") !== null ||
      blockquote.classList.contains("instagram-media-rendered");

    if (!replaced) {
      blockquote.remove();
      fallback.style.display = "block";
      fallback.style.fontSize = "0.85em";
      card.style.padding = "28px 0";
      card.style.borderTop = "1px solid rgba(20,20,20,.14)";
      card.style.borderBottom = "1px solid rgba(20,20,20,.14)";
    }
  }, 4000);
})();
