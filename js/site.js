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
  // Projects with two or more <h2> sections get section links under them,
  // shown while that project is open
  const slug = (t) => t.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  navList.innerHTML = projects
    .map((a) => {
      const heads = [...a.querySelectorAll("h2")];
      heads.forEach((h) => { if (!h.id) h.id = a.id + "-" + slug(h.textContent); });
      const sub = heads.length < 2 ? "" : '<ul class="sub">' +
        heads.map((h) => '<li><a href="#' + h.id + '">' + esc(h.textContent) + "</a></li>").join("") + "</ul>";
      return '<li><a href="#' + a.id + '">' + esc(a.dataset.title) + "</a>" + sub + "</li>";
    })
    .join("");
  const navLinks = [...document.querySelectorAll(".nav a")].filter((l) => !l.closest(".sub"));

  /* --- Previous / next project links at the bottom of each project ------ */
  projects.forEach((a, i) => {
    const n = projects.length;
    if (n < 2) return;
    const prev = projects[(i - 1 + n) % n];
    const next = projects[(i + 1) % n];
    const el = document.createElement("p");
    el.className = "next";
    el.innerHTML = '<a href="#' + prev.id + '">← ' + esc(prev.dataset.title) + "</a>" +
      '<a href="#' + next.id + '">' + esc(next.dataset.title) + " →</a>";
    a.appendChild(el);
  });

  /* --- Show one page at a time ------------------------------------------ */
  function show(hash, fromClick) {
    // A hash can name an article (#deals) or something inside one (#references)
    const el = hash && document.getElementById(hash);
    const target = (el && el.closest("article")) || articles[0];
    articles.forEach((a) => (a.hidden = a !== target));
    navLinks.forEach((t) => {
      const on = t.getAttribute("href") === "#" + target.id;
      on ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current");
      t.parentElement.classList.toggle("open", on);
    });
    spy();
    document.title = (target.dataset.title || "") + ", " + name;

    if (el && el !== target) {
      el.scrollIntoView();
      // Keep the clicked section marked, even if the page can't scroll far
      // enough to bring it to the top (sections near the end of a page)
      picked = { id: el.id, y: window.scrollY };
      spy();
    }
    else if (fromClick) {
      // On phones the right column sits below the left, so jump to it
      const stacked = window.matchMedia("(max-width: 820px)").matches;
      stacked ? main.scrollIntoView() : window.scrollTo(0, 0);
    }
  }
  // Mark the section you're reading in the left column
  let picked = null;
  function spy() {
    if (picked && Math.abs(window.scrollY - picked.y) > 40) picked = null;
    const open = navList.querySelector(".open .sub");
    navList.querySelectorAll(".sub [aria-current]").forEach((l) => l.removeAttribute("aria-current"));
    if (!open) return;
    const links = [...open.querySelectorAll("a")];
    let cur = null;
    links.forEach((l) => {
      const h = document.getElementById(l.getAttribute("href").slice(1));
      if (picked ? h.id === picked.id : h.getBoundingClientRect().top < 140) cur = l;
    });
    links.forEach((l) => (l === cur ? l.setAttribute("aria-current", "location") : l.removeAttribute("aria-current")));
  }
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { spy(); ticking = false; });
  }, { passive: true });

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
