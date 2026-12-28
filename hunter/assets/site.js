(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const still = window.stillPage === true || matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Графік: 7 пар [початок, кінець] у хвилинах від понеділка, null — вихідний. Час завжди київський.
  const weekData = $("#week");
  const week = weekData && JSON.parse(weekData.textContent);
  const hoursOf = (day) => (week ? week[(day + 6) % 7] : [0, 1440]); // day: 0 — неділя
  const DAY_ACC = ["неділю", "понеділок", "вівторок", "середу", "четвер", "пʼятницю", "суботу"];
  const DAY_SHORT = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  function kyivNow() {
    const part = {};
    for (const { type, value } of new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date())) part[type] = Number(value);
    const noon = Date.UTC(part.year, part.month - 1, part.day, 12);
    return { day: new Date(noon).getUTCDay(), minutes: part.hour * 60 + part.minute, noon };
  }

  function status() {
    const now = kyivNow();
    const today = hoursOf(now.day);
    if (today && now.minutes >= today[0] && now.minutes < today[1]) {
      return [true, today[1] - today[0] === 1440 ? "Відчинено цілодобово" : `Відчинено · до ${clock(today[1])}`];
    }
    if (today && now.minutes < today[0]) return [false, `Зачинено · відкриємось сьогодні о ${clock(today[0])}`];
    for (let i = 1; i <= 7; i++) {
      const day = (now.day + i) % 7;
      if (hoursOf(day)) return [false, `Зачинено · відкриємось ${i === 1 ? "завтра" : `у ${DAY_ACC[day]}`} о ${clock(hoursOf(day)[0])}`];
    }
    return [false, "Зачинено"];
  }

  function renderStatus() {
    const [open, text] = status();
    for (const el of $$("[data-status]")) {
      el.hidden = false;
      el.classList.toggle("is-open", open);
      el.classList.toggle("is-closed", !open);
      $("[data-status-text]", el).textContent = text;
    }
    const { day } = kyivNow();
    for (const row of $$("[data-day]")) row.classList.toggle("is-today", Number(row.dataset.day) === day);
  }
  if (week && !window.stillPage) { // на знімку для розсилки статус застарів би за годину
    renderStatus();
    setInterval(renderStatus, 60000);
  }

  // Шапка, меню, кнопка дзвінка на телефоні
  const header = $(".header");
  const hero = $(".hero");
  const nav = $("#nav");
  const burger = $("#burger");
  const callbar = $(".callbar");
  function onScroll() {
    header.classList.toggle("is-scrolled", scrollY > 40);
    const nearEnd = innerHeight + scrollY > document.documentElement.scrollHeight - 160;
    callbar?.classList.toggle("is-visible", scrollY > hero.offsetHeight * 0.6 && !nearEnd);
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  function menu(open) {
    nav.classList.toggle("is-open", open);
    header.classList.toggle("is-menu", open);
    burger.setAttribute("aria-expanded", String(open));
  }
  burger.addEventListener("click", () => menu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (event) => event.target.closest("a") && menu(false));
  document.addEventListener("keydown", (event) => event.key === "Escape" && menu(false));

  // Поява блоків і лічильники
  function countUp(el) {
    const target = Number(el.dataset.count), decimals = Number(el.dataset.decimals), start = performance.now();
    (function tick(time) {
      const k = Math.min(Math.max(time - start, 0) / 1100, 1);
      el.textContent = (target * (1 - (1 - k) ** 3)).toFixed(decimals).replace(".", ",");
      if (k < 1) requestAnimationFrame(tick);
    })(start);
  }
  if (still || !("IntersectionObserver" in window)) {
    for (const el of $$(".reveal")) el.classList.add("is-in", "is-ready");
    if (window.stillPage) document.documentElement.classList.add("is-still");
  } else {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const siblings = [...target.parentElement.children].filter((el) => el.classList.contains("reveal"));
        target.style.transitionDelay = `${Math.min(siblings.indexOf(target), 5) * 70}ms`;
        target.classList.add("is-in");
        observer.unobserve(target);
        setTimeout(() => { target.style.transitionDelay = ""; target.classList.add("is-ready"); }, 1150); // далі працює анімація наведення
        const number = $("[data-count]", target);
        if (number) countUp(number);
      }
    }, { threshold: 0.12 });
    for (const el of $$(".reveal")) observer.observe(el);
  }

  // Довгі відгуки згорнуті до однакової висоти
  document.fonts.ready.then(() => { // міряємо висоту, коли шрифт уже завантажено
  for (const text of $$(".review-text")) {
    const line = parseFloat(getComputedStyle(text).lineHeight) || 24;
    if (text.scrollHeight - text.clientHeight < line / 2) {
      text.classList.add("is-open");
      continue;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "review-more";
    button.textContent = "Читати повністю";
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => {
      const open = text.classList.toggle("is-open");
      button.textContent = open ? "Згорнути" : "Читати повністю";
      button.setAttribute("aria-expanded", String(open));
    });
    text.after(button);
  }
  });

  // Перегляд фото
  const box = $("#lightbox");
  if (box) {
    const slides = $$(".gallery-slide");
    let current = 0, before = null, touch = null;
    const show = (index) => {
      current = (index + slides.length) % slides.length;
      const image = $("img", slides[current]);
      $("#lb-image").src = image.src;
      $("#lb-image").alt = image.alt;
      $("#lb-count").textContent = `${current + 1} / ${slides.length}`;
      $("#lb-credit").innerHTML = $("figcaption", slides[current])?.innerHTML ?? "";
    };
    const close = () => {
      box.hidden = true;
      document.body.classList.remove("lb-open");
      before?.focus();
    };
    slides.forEach((slide, index) => $(".shot", slide).addEventListener("click", (event) => {
      before = event.currentTarget;
      box.hidden = false;
      document.body.classList.add("lb-open");
      show(index);
      $(".lb-close").focus();
    }));
    if (slides.length < 2) for (const arrow of $$(".lb-arrow")) arrow.hidden = true;
    box.addEventListener("click", (event) => {
      const action = event.target.closest("[data-lb]")?.dataset.lb;
      if (action === "close" || event.target === box) close();
      if (action === "prev") show(current - 1);
      if (action === "next") show(current + 1);
    });
    document.addEventListener("keydown", (event) => {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") show(current - 1);
      if (event.key === "ArrowRight") show(current + 1);
      if (event.key === "Tab") { // фокус не виходить із вікна перегляду
        const items = $$("button:not([hidden]), a[href]", box);
        event.preventDefault();
        items[(items.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1) + items.length) % items.length].focus();
      }
    });
    box.addEventListener("touchstart", (event) => { touch = event.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (event) => {
      const shift = touch === null ? 0 : event.changedTouches[0].clientX - touch;
      if (Math.abs(shift) > 50) show(current + (shift < 0 ? 1 : -1));
      touch = null;
    });
  }

  // Запис: сайт лише складає текст, нікуди його не надсилає
  const form = $("#booking-form");
  if (form) {
    const now = kyivNow();
    for (let i = 0, added = 0; added < 7 && i < 14; i++) {
      const date = new Date(now.noon + i * 864e5);
      const span = hoursOf(date.getUTCDay());
      if (!span || (i === 0 && now.minutes >= span[1] - 60)) continue;
      const day = `${String(date.getUTCDate()).padStart(2, "0")}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      form.elements.day.add(new Option(`${["Сьогодні", "Завтра"][i] ?? DAY_SHORT[date.getUTCDay()]}, ${day}`));
      added++;
    }
    const message = () => {
      const data = new FormData(form);
      const services = data.getAll("service").map((s) => (/^.[а-яіїєґ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s));
      const car = data.get("car").trim(), note = data.get("note").trim();
      return [
        services.length ? `Добрий день! ${form.dataset.hello || "Хочу записатися"}: ${services.join(", ")}.` : "Добрий день! Хочу записатися на СТО.",
        car && `Авто: ${car}.`,
        `Зручний день: ${data.get("day") || "найближчий вільний"}${data.get("time") ? `, ${data.get("time")}` : ""}.`,
        note && `${form.dataset.note || "Що турбує"}: ${note}`,
      ].filter(Boolean).join("\n");
    };
    const update = () => { $("#message").textContent = message(); };
    form.addEventListener("input", update);
    form.addEventListener("submit", (event) => event.preventDefault());
    update();
    $("#send").addEventListener("click", async () => {
      let copied = true;
      try { await navigator.clipboard.writeText(message()); } catch { copied = false; }
      $("#toast").textContent = copied
        ? "Текст скопійовано, вставте його в повідомлення."
        : "Не вдалося скопіювати: перепишіть текст вище або зателефонуйте.";
    });
  }
})();
