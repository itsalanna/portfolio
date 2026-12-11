/* ==========================================================================
   Builds the project list from the <article> blocks in index.html,
   shows one article at a time, and runs the clock.
   You shouldn't need to edit this file.
   ========================================================================== */
{
  const main = document.getElementById("main");
  const articles = [...main.querySelectorAll("article")];
  const projects = articles.filter((a) => !a.hasAttribute("data-page"));
  const name = "Alanna Garrigan";
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");

  /* --- Left-hand project list (titles come from data-title) ----------- */
  const navList = document.querySelector("[data-nav]");
  navList.innerHTML = projects
    .map((a) => '<li><a href="#' + a.id + '">' + esc(a.dataset.title) + "</a></li>")
    .join("");
  const navLinks = [...document.querySelectorAll(".nav a")];

  /* --- "Next project" link at the bottom of each project ---------------- */
  projects.forEach((a, i) => {
    const next = projects[(i + 1) % projects.length];
    if (next === a) return;
    const el = document.createElement("p");
    el.className = "next";
    el.innerHTML = '<span></span><a href="#' + next.id + '">Next: ' + esc(next.dataset.title) + " →</a>";
    a.appendChild(el);
  });

  /* --- Show one page at a time ------------------------------------------ */
  function show(hash, fromClick) {
    // A hash can name an article (#deals) or something inside one (#references)
    const el = hash && document.getElementById(hash);
    const target = (el && el.closest("article")) || articles[0];
    articles.forEach((a) => (a.hidden = a !== target));
    navLinks.forEach((t) =>
      t.getAttribute("href") === "#" + target.id
        ? t.setAttribute("aria-current", "page")
        : t.removeAttribute("aria-current"));
    document.title = (target.dataset.title || "") + ", " + name;

    if (el && el !== target) el.scrollIntoView();
    else if (fromClick) {
      // On phones the right column sits below the left, so jump to it
      const stacked = window.matchMedia("(max-width: 820px)").matches;
      stacked ? main.scrollIntoView() : window.scrollTo(0, 0);
    }
  }
  window.addEventListener("hashchange", () => show(location.hash.slice(1), true));
  show(location.hash.slice(1), false);

  /* --- Clock + year ------------------------------------------------------ */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: clock.dataset.clock,
    });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick();
    setInterval(tick, 1000);
  }
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  /* --- Lottie animations: load when near the screen, loop while visible --- */
  const lotties = document.querySelectorAll("[data-lottie]");
  if (lotties.length && window.lottie && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting && !target.anim) {
          target.anim = lottie.loadAnimation({
            container: target, renderer: "svg", loop: true, autoplay: true,
            path: target.dataset.lottie,
          });
        } else if (target.anim) {
          isIntersecting ? target.anim.play() : target.anim.pause();
        }
      });
    }, { rootMargin: "200px" });
    lotties.forEach((el) => io.observe(el));
  }

  /* --- Light / dark toggle ------------------------------------------------ */
  const root = document.documentElement;
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const buttons = document.querySelectorAll("[data-theme-set]");
  const current = () => root.dataset.theme || (dark.matches ? "dark" : "light");
  const mark = () => buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.themeSet === current()));
  buttons.forEach((b) => b.addEventListener("click", () => {
    root.dataset.theme = b.dataset.themeSet;
    try { localStorage.setItem("theme", b.dataset.themeSet); } catch (e) {}
    mark();
  }));
  dark.addEventListener("change", mark);
  mark();
}
