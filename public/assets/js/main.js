(() => {
  "use strict";
  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const I18N = window.I18N || { ar: {}, en: {}, skills: [] };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGsap && !reduceMotion;
  if (motion) doc.classList.add("motion");

  /* ---------------- i18n ---------------- */
  const EN = {};
  $$("[data-i18n]").forEach((el) => { EN[el.dataset.i18n] = el.textContent; });
  $$("[data-i18n-alt]").forEach((el) => { EN[el.dataset.i18nAlt] = el.alt; });
  $$("[data-i18n-aria]").forEach((el) => { EN[el.dataset.i18nAria] = el.getAttribute("aria-label"); });
  Object.assign(EN, I18N.en || {});
  const EN_TITLE = document.title;
  const EN_DESC = $('meta[name="description"]').content;

  let lang = doc.lang === "ar" ? "ar" : "en";
  const t = (key) => (lang === "ar" ? I18N.ar[key] : EN[key]) ?? EN[key] ?? key;

  function applyLang(next, persist) {
    lang = next;
    doc.lang = lang;
    doc.dir = lang === "ar" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-alt]").forEach((el) => { el.alt = t(el.dataset.i18nAlt); });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    const toggle = $("[data-lang-toggle]");
    toggle.setAttribute("aria-label", lang === "ar" ? "Switch language to English" : "التبديل إلى العربية");
    toggle.setAttribute("lang", lang === "ar" ? "en" : "ar");
    document.title = lang === "ar" ? "سيف نظام الصادق — مهندس برمجيات" : EN_TITLE;
    $('meta[name="description"]').content = lang === "ar"
      ? "سيف نظام الصادق طالب هندسة برمجيات في جامعة فيلادلفيا ومؤسس SAHM Technologies، يبني برمجيات للويب والجوال والأنظمة الخلفية مع تكامل الذكاء الاصطناعي."
      : EN_DESC;
    if (persist) {
      try { localStorage.setItem("lang", lang); } catch (e) { /* ignore */ }
      const url = new URL(location.href);
      if (lang === "ar") url.searchParams.set("lang", "ar"); else url.searchParams.delete("lang");
      history.replaceState(null, "", url);
    }
    splitHeadings();
    renderSkills(currentCat, false);
    if (hasGsap) requestAnimationFrame(() => window.ScrollTrigger.refresh());
  }

  /* ---------------- split headings ---------------- */
  function splitHeadings() {
    $$("[data-split]").forEach((el) => {
      const text = el.textContent.trim();
      el.setAttribute("aria-label", text);
      el.innerHTML = "";
      text.split(/\s+/).forEach((word, i, arr) => {
        const outer = document.createElement("span");
        outer.className = "split-line";
        outer.style.display = "inline-block";
        outer.setAttribute("aria-hidden", "true");
        const inner = document.createElement("span");
        inner.textContent = word;
        outer.appendChild(inner);
        el.appendChild(outer);
        if (i < arr.length - 1) el.appendChild(document.createTextNode(" "));
      });
      if (el.dataset.revealed) return;
      if (motion) window.gsap.set($$(".split-line > span", el), { yPercent: 110 });
    });
  }

  /* ---------------- skills ---------------- */
  let currentCat = 0;
  const tabs = $$('.skill-tabs [role="tab"]');
  function renderSkills(i, animate) {
    currentCat = i;
    const cat = I18N.skills[i];
    if (!cat) return;
    const note = $("[data-sk-note]");
    const list = $("[data-sk-nodes]");
    note.textContent = cat[lang].note;
    list.innerHTML = "";
    cat.items.forEach(([name, tag]) => {
      const li = document.createElement("li");
      li.className = "sk-node";
      const small = document.createElement("small");
      small.textContent = lang === "ar" ? (I18N.skillTagsAr[tag] || tag) : tag;
      const span = document.createElement("span");
      span.textContent = name;
      span.dir = "ltr";
      li.append(small, span);
      list.appendChild(li);
    });
    if (animate && motion) {
      window.gsap.fromTo(list.children, { y: 26, opacity: 0, scale: .94 }, { y: 0, opacity: 1, scale: 1, duration: .7, ease: "power3.out", stagger: .06 });
      window.gsap.fromTo(note, { opacity: 0 }, { opacity: 1, duration: .5 });
    }
  }
  function selectTab(idx, focus) {
    tabs.forEach((tb, j) => {
      const on = j === idx;
      tb.setAttribute("aria-selected", on ? "true" : "false");
      tb.tabIndex = on ? 0 : -1;
    });
    $("#sk-panel").setAttribute("aria-labelledby", "");
    if (focus) tabs[idx].focus();
    tabs[idx].scrollIntoView({ block: "nearest", inline: "nearest" });
    renderSkills(idx, true);
  }
  tabs.forEach((tb, i) => {
    tb.id = "sk-tab-" + i;
    tb.addEventListener("click", () => selectTab(i, false));
    tb.addEventListener("keydown", (e) => {
      const rtl = doc.dir === "rtl";
      const keys = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      if (e.key in keys) { e.preventDefault(); selectTab((i + keys[e.key] + tabs.length) % tabs.length, true); }
      if (e.key === "Home") { e.preventDefault(); selectTab(0, true); }
      if (e.key === "End") { e.preventDefault(); selectTab(tabs.length - 1, true); }
    });
  });

  /* ---------------- services accordion ---------------- */
  $$(".svc-head").forEach((btn, i) => {
    btn.addEventListener("click", () => {
      const li = btn.closest(".svc");
      const open = !li.classList.contains("open");
      $$(".svc.open").forEach((o) => { if (o !== li) { o.classList.remove("open"); $(".svc-head", o).setAttribute("aria-expanded", "false"); } });
      li.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (hasGsap) setTimeout(() => window.ScrollTrigger.refresh(), 650);
    });
    if (i === 0) { btn.closest(".svc").classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
  });

  /* ---------------- nav / menu ---------------- */
  const nav = $(".nav");
  const menuBtn = $(".menu-btn");
  const menu = $("#mobile-menu");
  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("open")); document.body.style.overflow = "hidden"; lenis && lenis.stop(); }
    else { menu.classList.remove("open"); menu.hidden = true; document.body.style.overflow = ""; lenis && lenis.start(); }
  }
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  $("[data-lang-toggle]").addEventListener("click", () => applyLang(lang === "ar" ? "en" : "ar", true));

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on("scroll", window.ScrollTrigger.update);
    window.gsap.ticker.add((time) => lenis.raf(time * 1000));
    window.gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#home" ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      if (!menu.hidden) setMenu(false);
      if (lenis) lenis.scrollTo(id === "#home" ? 0 : target, { offset: id === "#home" ? 0 : -10 });
      else (id === "#home" ? window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }) : target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }));
      if (id !== "#home" && target.tabIndex < 0) { target.setAttribute("tabindex", "-1"); }
      target.focus && target.focus({ preventScroll: true });
    });
  });

  /* nav state + progress */
  const bar = $(".progress span");
  let lastY = 0;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle("scrolled", y > 40);
    nav.classList.toggle("hide", y > 500 && y > lastY + 4 && menu.hidden);
    if (y < lastY - 4) nav.classList.remove("hide");
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const links = $$(".nav-links a");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + en.target.id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["about", "services", "skills", "journey", "sahm", "contact"].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });

  /* timeline line reveal (works without GSAP) */
  const tio = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); tio.unobserve(en.target); } }), { threshold: .4 });
  $$(".tl").forEach((el) => tio.observe(el));

  /* ---------------- copy email ---------------- */
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const span = $("span", btn);
        span.textContent = t("contact.copied");
        setTimeout(() => { span.textContent = t("contact.copy"); }, 1800);
      } catch (e) { location.href = "mailto:" + btn.dataset.copy; }
    });
  });

  /* ---------------- contact form (only shown when backend is configured) ---------------- */
  const form = $("#contact-form");
  fetch("/api/contact", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && d.enabled) { form.hidden = false; $(".contact-grid").classList.add("has-form"); if (hasGsap) window.ScrollTrigger.refresh(); }
    })
    .catch(() => {});
  const started = Date.now();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $(".form-status", form);
    const btn = $('button[type="submit"]', form);
    const data = Object.fromEntries(new FormData(form));
    status.className = "form-status";
    if (!data.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) || data.message.trim().length < 5) {
      status.textContent = t("form.invalid"); status.classList.add("err"); return;
    }
    btn.disabled = true; status.textContent = t("form.sending");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, elapsed: Date.now() - started, lang }) });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) { status.textContent = t("form.ok"); status.classList.add("ok"); form.reset(); }
      else { status.textContent = t("form.fail"); status.classList.add("err"); }
    } catch (err) { status.textContent = t("form.fail"); status.classList.add("err"); }
    btn.disabled = false;
  });

  $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------------- initial language ---------------- */
  if (lang === "ar") applyLang("ar", false); else { splitHeadings(); renderSkills(0, false); }

  /* ---------------- GSAP motion ---------------- */
  if (!motion) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // hero intro
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  tl.from(".hw-in", { yPercent: 40, opacity: 0, duration: 1.6, ease: "power4.out" })
    .from(".hero-portrait", { y: 120, opacity: 0, duration: 1.6 }, "-=1.3")
    .from([".hero-kicker", ".hero-role > *", ".hero-pitch > *", ".scroll-cue"], { y: 24, opacity: 0, duration: 1, stagger: .06 }, "-=1.1");

  // hero scroll parallax
  gsap.to(".hero-word", { yPercent: 30, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-portrait", { y: 80, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".rings", { scale: 1.2, opacity: .3, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // hero pointer parallax (fine pointers only)
  if (window.matchMedia("(pointer: fine)").matches) {
    const hero = $(".hero");
    const qx = gsap.quickTo(".hero-portrait img", "x", { duration: .9, ease: "power3" });
    const qw = gsap.quickTo(".hw-in", "x", { duration: 1.2, ease: "power3" });
    const qg = gsap.quickTo(".g1", "x", { duration: 1.6, ease: "power3" });
    hero.addEventListener("pointermove", (e) => {
      const nx = e.clientX / innerWidth - .5;
      qx(nx * 18); qw(nx * -36); qg(nx * 60);
    });
    // magnetic buttons
    $$(".magnetic").forEach((b) => {
      const mx = gsap.quickTo(b, "x", { duration: .5, ease: "power3" });
      const my = gsap.quickTo(b, "y", { duration: .5, ease: "power3" });
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .25); my((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  // split headings reveal
  $$("[data-split]").forEach((el) => {
    ScrollTrigger.create({
      trigger: el, start: "top 85%", once: true,
      onEnter: () => {
        el.dataset.revealed = "1";
        gsap.to($$(".split-line > span", el), { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: .08 });
      }
    });
  });

  // generic reveals
  const revealGroups = [".glass", ".about-caption", ".svc", ".skill-tabs", ".skill-panel", ".tl", ".edu", ".sahm-copy > *", ".focus li", ".mail-row", ".channels li", ".contact .lede", ".section-head .lede"];
  revealGroups.forEach((sel) => {
    $$(sel).forEach((el) => {
      gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
  });

  // about image mask reveal + parallax
  gsap.to(".about-photo", { clipPath: "inset(0% 0 0 0 round 28px)", duration: 1.6, ease: "expo.inOut", scrollTrigger: { trigger: ".about-photo", start: "top 80%", once: true } });
  gsap.fromTo(".about-photo img", { yPercent: 8, scale: 1.08 }, { yPercent: -2, scale: 1, ease: "none", scrollTrigger: { trigger: ".about", start: "top bottom", end: "bottom top", scrub: true } });

  // SAHM wordmark
  gsap.fromTo(".sahm-word span[aria-hidden]", { xPercent: -8, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1.6, ease: "expo.out", scrollTrigger: { trigger: ".sahm", start: "top 70%", once: true } });
  gsap.to(".aurora", { yPercent: -15, ease: "none", scrollTrigger: { trigger: ".sahm", start: "top bottom", end: "bottom top", scrub: true } });

  // approach pinned story
  const steps = $$(".step");
  let active = 0;
  function showStep(i) {
    if (i === active) return;
    const prev = steps[active], next = steps[i], dir = i > active ? 1 : -1;
    active = i;
    steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
    gsap.killTweensOf([prev, next]);
    gsap.to(prev, { autoAlpha: 0, y: -60 * dir, scale: .96, duration: .6, ease: "power3.in" });
    gsap.fromTo(next, { autoAlpha: 0, y: 80 * dir, scale: 1.04 }, { autoAlpha: 1, y: 0, scale: 1, duration: .9, ease: "expo.out", delay: .15 });
  }
  gsap.set(steps, { autoAlpha: 0 });
  gsap.set(steps[0], { autoAlpha: 1 });
  ScrollTrigger.create({
    trigger: ".approach-stage", start: "top top", end: "+=" + Math.round(innerHeight * 2.2), pin: true, anticipatePin: 1,
    onUpdate: (self) => {
      $(".approach-bar span").style.transform = `scaleX(${self.progress})`;
      showStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length * .999)));
    }
  });
  gsap.to(".sphere.s1", { y: -160, ease: "none", scrollTrigger: { trigger: ".approach", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.to(".sphere.s2", { y: 120, ease: "none", scrollTrigger: { trigger: ".approach", start: "top bottom", end: "bottom top", scrub: true } });

  // ticker speed on scroll velocity
  const track = $(".ticker-track");
  ScrollTrigger.create({ trigger: ".ticker", start: "top bottom", end: "bottom top", onUpdate: (s) => { track.style.animationDuration = Math.max(14, 40 - Math.abs(s.getVelocity()) / 80) + "s"; } });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
