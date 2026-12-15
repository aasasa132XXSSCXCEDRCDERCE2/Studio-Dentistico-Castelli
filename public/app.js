(() => {
  document.documentElement.classList.add("js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Live open / closed status (Europe/Rome) ---------- */
  // 0 = domenica … 6 = sabato. Orari da Google Maps.
  const HOURS = { 1: [10, 20], 2: [10, 20], 3: [10, 20], 4: [10, 20] };
  const DAY_NAMES = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
  const DAY_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function romeNow() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Rome", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return { day: DAY_IDX[get("weekday")], minutes: Number(get("hour")) * 60 + Number(get("minute")) };
  }

  function nextOpening(day, minutes) {
    for (let i = 0; i < 8; i++) {
      const d = (day + i) % 7;
      const h = HOURS[d];
      if (!h) continue;
      if (i === 0 && minutes >= h[0] * 60) continue;
      const when = i === 0 ? "oggi" : i === 1 ? "domani" : DAY_NAMES[d];
      return `Apre ${when} alle ${String(h[0]).padStart(2, "0")}:00`;
    }
    return "";
  }

  function updateStatus() {
    const { day, minutes } = romeNow();
    const h = HOURS[day];
    const open = !!h && minutes >= h[0] * 60 && minutes < h[1] * 60;
    let text, sub;
    if (open) {
      const left = h[1] * 60 - minutes;
      text = "Aperto ora";
      sub = left <= 60 ? `Chiude tra ${left} min, alle ${h[1]}:00` : `Chiude alle ${h[1]}:00`;
    } else {
      text = "Chiuso ora";
      sub = nextOpening(day, minutes);
    }
    $$("[data-status]").forEach((el) => {
      el.dataset.state = open ? "open" : "closed";
      $("[data-status-text]", el).textContent = text;
      $("[data-status-sub]", el).textContent = sub;
    });
    $$(".hours tr").forEach((tr) => tr.classList.toggle("is-today", Number(tr.dataset.day) === day));
  }
  updateStatus();
  setInterval(updateStatus, 30000);

  /* ---------- Nav: scrolled state + active section ---------- */
  const nav = $(".nav");
  const callbar = $(".callbar");
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 10);
    callbar && callbar.classList.toggle("is-on", y > window.innerHeight * 0.6);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const links = $$(".nav__links a");
  const sectionObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${e.target.id}`));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("main section[id]").forEach((s) => sectionObs.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const siblings = $$(".reveal", e.target.parentElement);
        const i = Math.max(0, siblings.indexOf(e.target));
        e.target.style.transitionDelay = `${Math.min(i, 6) * 70}ms`;
        e.target.classList.add("is-in");
        revealObs.unobserve(e.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((el) => revealObs.observe(el));

  /* ---------- Treatments accordion ---------- */
  $$(".cure__item").forEach((item) => {
    const btn = $(".cure__btn", item);
    btn.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");
      $$(".cure__item.is-open").forEach((o) => {
        o.classList.remove("is-open");
        $(".cure__btn", o).setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ---------- Reviews slider ---------- */
  const track = $("[data-track]");
  if (track) {
    const slides = $$(".review", track);
    const dots = $("[data-dots]");
    let idx = 0;
    let timer;
    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", `Recensione ${i + 1} di ${slides.length}`);
      b.addEventListener("click", () => go(i, true));
      dots.appendChild(b);
    });
    function go(i, user) {
      idx = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${idx * 100}%)`;
      slides.forEach((s, j) => s.setAttribute("aria-hidden", j !== idx));
      $$("button", dots).forEach((d, j) => d.setAttribute("aria-current", j === idx));
      if (user) restart();
    }
    function restart() {
      clearInterval(timer);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => go(idx + 1), 7000);
    }
    $("[data-prev]").addEventListener("click", () => go(idx - 1, true));
    $("[data-next]").addEventListener("click", () => go(idx + 1, true));

    let startX = null;
    track.addEventListener("touchstart", (e) => (startX = e.touches[0].clientX), { passive: true });
    track.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1), true);
      startX = null;
    });
    go(0);
    restart();
  }

  /* ---------- Gallery lightbox ---------- */
  const lb = $("[data-lightbox]");
  const items = $$(".gallery__item");
  let cur = 0;
  function show(i) {
    cur = (i + items.length) % items.length;
    const it = items[cur];
    const img = $("[data-lb-img]", lb);
    img.src = `/.netlify/images?url=${encodeURIComponent(it.dataset.full)}&w=1800`;
    img.alt = $("img", it).alt;
    $("[data-lb-cap]", lb).textContent = `${it.dataset.caption} · ${cur + 1}/${items.length}`;
  }
  items.forEach((it, i) =>
    it.addEventListener("click", () => {
      show(i);
      lb.showModal();
    })
  );
  $("[data-close]", lb).addEventListener("click", () => lb.close());
  $("[data-lb-prev]", lb).addEventListener("click", () => show(cur - 1));
  $("[data-lb-next]", lb).addEventListener("click", () => show(cur + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(cur + 1);
    if (e.key === "ArrowLeft") show(cur - 1);
  });

  /* ---------- Copy address ---------- */
  const toast = $("[data-toast]");
  let toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2400);
  }
  $$("[data-copy]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        say("Indirizzo copiato");
      } catch {
        say(b.dataset.copy);
      }
    })
  );
})();
