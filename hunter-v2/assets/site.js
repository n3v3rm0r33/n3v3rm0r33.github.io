(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const weekData = $("#week");
  const week = weekData && JSON.parse(weekData.textContent);
  const hoursOf = (day) => (week ? week[(day + 6) % 7] : [0, 1440]);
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

  const HOLIDAYS = ["01-01", "12-25"];

  const CLOSED = ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  const iso = (noon) => new Date(noon).toISOString().slice(0, 10);
  const closed = (noon) => CLOSED.includes(iso(noon));
  const holiday = (noon) => closed(noon) || HOLIDAYS.includes(iso(noon).slice(5));

  function status() {
    const now = kyivNow();
    if (holiday(now.noon) && !closed(now.noon)) return [false, "Свято · графік уточніть телефоном"];
    const today = closed(now.noon) ? null : hoursOf(now.day);
    if (today && now.minutes >= today[0] && now.minutes < today[1]) {
      return [true, today[1] - today[0] === 1440 ? "Відчинено цілодобово" : `Відчинено · до ${clock(today[1])}`];
    }
    if (today && now.minutes < today[0]) return [false, `Зачинено · відкриємось сьогодні о ${clock(today[0])}`];
    for (let i = 1; i <= 7; i++) {
      const day = (now.day + i) % 7;
      if (hoursOf(day) && !holiday(now.noon + i * 864e5)) return [false, `Зачинено · відкриємось ${i === 1 ? "завтра" : `у ${DAY_ACC[day]}`} о ${clock(hoursOf(day)[0])}`];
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
    const { day, noon } = kyivNow();
    for (let i = 0; i < 7; i++) if (closed(noon + i * 864e5)) {
      const cell = $(`[data-day="${(day + i) % 7}"] td`);
      if (cell) cell.textContent = "Зачинено";
    }
    for (const row of $$("[data-day]")) row.classList.toggle("is-today", Number(row.dataset.day) === day);
  }
  if (week) {
    renderStatus();
    setInterval(renderStatus, 60000);
  }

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
  } else {
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const siblings = [...target.parentElement.children].filter((el) => el.classList.contains("reveal"));
        target.style.transitionDelay = `${Math.min(siblings.indexOf(target), 5) * 70}ms`;
        target.classList.add("is-in");
        observer.unobserve(target);
        setTimeout(() => { target.style.transitionDelay = ""; target.classList.add("is-ready"); }, 850);
        const number = $("[data-count]", target);
        if (number) countUp(number);
      }
    }, { threshold: 0.12 });
    for (const el of $$(".reveal")) observer.observe(el);
    document.documentElement.classList.add("has-reveal");
  }

  document.fonts.ready.then(() => {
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

  const box = $("#lightbox");
  if (box) {
    const all = $$(".gallery-slide");
    let slides = all;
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
    all.forEach((slide) => $(".shot", slide).addEventListener("click", (event) => {
      before = event.currentTarget;
      box.hidden = false;
      document.body.classList.add("lb-open");
      const car = slide.closest(".car-card");
      slides = car ? $$(".gallery-slide", car) : all;
      for (const arrow of $$(".lb-arrow")) arrow.hidden = slides.length < 2;
      show(slides.indexOf(slide));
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
      if (event.key === "Tab") {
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

  for (const box of $$(".cmp")) $("input", box).addEventListener("input", (event) => box.style.setProperty("--x", `${event.target.value}%`));
  const deg = (v) => { const n = Math.round(v * 10) / 10; return (n < 0 ? "−" : "") + Math.abs(n).toFixed(1).replace(".", ",") + "°"; };

  const bench = $("#bench");
  if (bench) {
    const cam = $("#i-camber"), toe = $("#i-toe"), vc = $("#v-camber"), vt = $("#v-toe");
    const mix = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k))})`;
    const draw = (smooth) => {
      const c = Number(cam.value), t = Number(toe.value);
      vc.classList.toggle("go", smooth); vt.classList.toggle("go", smooth);
      vc.style.transform = `rotate(${c * 4.5}deg)`;
      vt.style.transform = `rotate(${-t * 4.5}deg)`;
      $("#o-camber").textContent = deg(c); $("#o-toe").textContent = deg(t);
      const side = c + t, bad = Math.min(1, Math.abs(side) / 3);
      for (const g of [vc, vt]) for (let i = 0; i < 5; i++) {
        const near = side < 0 ? (4 - i) / 4 : i / 4;
        $(`.r${i}`, g).style.fill = mix([89, 100, 106], [226, 32, 48], bad * Math.max(0, near * 1.5 - .5));
      }
      const ok = Math.abs(c) < .35 && Math.abs(t) < .35;
      bench.classList.toggle("is-ok", ok);
      const how = [];
      if (Math.abs(c) >= .35) how.push(c < 0 ? "верх колеса завалений до авто" : "верх колеса завалений назовні");
      if (Math.abs(t) >= .35) how.push(t < 0 ? "колесо дивиться назовні" : "колесо дивиться всередину");
      const text = how.join(", ");
      $("#verdict").textContent = ok ? "Колесо стоїть рівно, гума стирається рівномірно."
        : `${text[0].toUpperCase()}${text.slice(1)}. ${Math.abs(side) < .5 ? "Гуму гріє й стирає швидше, ніж мало б." : `Гума стирається ${side < 0 ? "зсередини" : "ззовні"}.`}`;
    };
    for (const i of [cam, toe]) i.addEventListener("input", () => draw(false));
    const put = (c, t) => { cam.value = c; toe.value = t; draw(true); };
    $("#level").addEventListener("click", () => put(0, 0));
    $("#crook").addEventListener("click", () => { const s = Math.random() < .5 ? -1 : 1, r = () => (1.2 + Math.random() * 1.6).toFixed(1); put(s * r(), s * r()); });
    put(-2.4, -1.6);
  }

  for (const media of $$(".car-media")) {
    const track = $(".car-track", media), nav = $(".car-nav", media);
    if (!nav) continue;
    const count = track.children.length;
    const now = () => Math.round(track.scrollLeft / track.clientWidth);
    nav.hidden = false;
    track.addEventListener("scroll", () => { $("span", nav).textContent = `${now() + 1} / ${count}`; }, { passive: true });
    nav.addEventListener("click", (event) => {
      const step = Number(event.target.closest("[data-go]")?.dataset.go);
      if (step) track.scrollTo({ left: ((now() + step + count) % count) * track.clientWidth, behavior: still ? "auto" : "smooth" });
    });
  }
  for (const video of $$(".car-video video")) {
    if (still || !("IntersectionObserver" in window)) continue;
    const manual = () => { video.controls = true; };
    let paused = false;
    video.controls = false;
    video.addEventListener("click", () => {
      if (video.controls) return;
      paused = !video.paused;
      if (paused) video.pause(); else video.play().catch(manual);
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (!paused) video.play().catch((error) => { if (error.name === "NotAllowedError") manual(); });
    }, { threshold: 0.35 }).observe(video);
  }
  for (const link of $$("[data-car]")) link.addEventListener("click", () => {
    const field = $('#booking-form [name="car"]');
    if (field && !field.value) field.value = link.dataset.car;
  });

  const PRESS = ".is-link, .btn, .header-phone, .callbar, .pills label, .shot";
  let pressed = null;
  const release = (wait) => { const el = pressed; pressed = null; if (el) setTimeout(() => el.classList.remove("is-pressed"), wait); };
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") return;
    pressed = event.target.closest(PRESS);
    pressed?.classList.add("is-pressed", "is-ready");
  }, { passive: true });
  document.addEventListener("pointerup", () => release(260), { passive: true });
  document.addEventListener("pointercancel", () => release(0), { passive: true });
  addEventListener("pageshow", () => { for (const el of $$(".is-pressed")) el.classList.remove("is-pressed"); });
  document.addEventListener("click", (event) => {
    const link = event.target.closest(".is-link .text-link");
    if (!link || still || !link.closest(".is-pressed") || event.metaKey || event.ctrlKey) return;
    if (link.target || link.getAttribute("href").startsWith("#")) return;
    event.preventDefault();
    setTimeout(() => { location.href = link.href; }, 170);
  });

  const LEAD_URL = "https://hunter-sto.com/api/lead";
  const form = $("#booking-form");
  const LIVE = /(^|\.)hunter-sto\.com$/.test(location.hostname);
  if (form) {
    const now = kyivNow();
    for (let i = 0, added = 0; added < 7 && i < 14; i++) {
      const date = new Date(now.noon + i * 864e5);
      const span = hoursOf(date.getUTCDay());
      if (!span || holiday(date.getTime()) || (i === 0 && now.minutes >= span[1] - 60)) continue;
      const day = `${String(date.getUTCDate()).padStart(2, "0")}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      const option = new Option(`${["Сьогодні", "Завтра"][i] ?? DAY_SHORT[date.getUTCDay()]}, ${day}`);
      if (!i) option.dataset.today = "1";
      form.elements.day.add(option);
      added++;
    }

    const time = form.elements.time;
    const pastHours = () => {
      const today = form.elements.day.selectedOptions[0]?.dataset.today;
      for (const option of time.options) {
        const end = option.text.match(/–(\d\d):(\d\d)/);
        option.disabled = !!today && !!end && end[1] * 60 + Number(end[2]) <= kyivNow().minutes + 15;
      }
      if (time.selectedOptions[0]?.disabled) time.value = "";
    };
    form.elements.day.addEventListener("change", pastHours);
    form.addEventListener("reset", () => setTimeout(pastHours));
    const phone = form.elements.phone, error = $("#phone-error"), done = $("#booking-done");
    const validPhone = () => /^(?:38)?0\d{9}$/.test(phone.value.replace(/\D/g, ""));
    const mark = (bad) => { error.hidden = !bad; phone.setAttribute("aria-invalid", String(bad)); };
    phone.addEventListener("input", () => validPhone() && mark(false));

    const nick = form.elements.telegram, nickError = $("#tg-error");
    const way = () => form.elements.way.value;
    const nickName = () => nick.value.trim().replace(/^(?:https?:\/\/)?(?:t\.me|telegram\.me)\//i, "").replace(/^@/, "");
    const validNick = () => way() !== "Telegram" || !nickName() || /^[a-z]\w{3,31}$/i.test(nickName());
    const markNick = (bad) => { nickError.hidden = !bad; nick.setAttribute("aria-invalid", String(bad)); };
    const showWay = () => {
      const call = way() === "Телефонний дзвінок";
      $("#tg-field").hidden = way() !== "Telegram";
      $("#when-label").textContent = call ? "Коли вам зателефонувати" : "Коли вам написати";
      $("#booking-step").textContent = call ? "Майстер телефонує вам у цей час." : `Майстер пише вам у ${way()} у цей час.`;
      markNick(false);
    };
    nick.addEventListener("input", () => validNick() && markNick(false));
    form.addEventListener("change", (event) => { if (event.target.name === "way") showWay(); });
    form.addEventListener("reset", () => setTimeout(showWay));
    addEventListener("pageshow", showWay);
    showWay();

    let token = "", widget = null, onToken = () => {};
    const guard = document.createElement("div");
    form.querySelector("[type=submit]").before(guard);
    window.onGuardReady = () => {
      widget = window.turnstile.render(guard, {
        sitekey: "0x4AAAAAAHHjkA729pc1OxGs", appearance: "interaction-only", theme: "dark", language: "uk",
        callback: (value) => { token = value; onToken(); },
        "expired-callback": () => { token = ""; },
        "error-callback": () => { onToken(); return true; },
      });
    };
    const loadGuard = () => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onGuardReady";
      script.async = true;
      script.onerror = () => onToken();
      document.head.append(script);
    };
    if (LIVE) form.addEventListener("focusin", loadGuard, { once: true });
    const guardDone = () => token ? null : new Promise((resolve) => { onToken = resolve; setTimeout(resolve, 5000); });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validPhone()) { mark(true); phone.focus(); return; }
      mark(false);
      if (!validNick()) { markNick(true); nick.focus(); return; }
      const user = way() === "Telegram" && nickName() ? `@${nickName()}` : "";
      const data = new FormData(form), get = (key) => (data.get(key) || "").trim();
      const services = data.getAll("service");
      $("#booking-summary").textContent = [
        services.length && `Послуга: ${services.join(", ")}`,
        get("name") && `Імʼя: ${get("name")}`,
        `Телефон: ${get("phone")}`,
        get("car") && `Авто: ${get("car")}`,
        get("budget") && `Бюджет: ${get("budget")}`,
        `Як поговорити: ${get("way")}${user && `, ${user}`}`,
        `Коли: ${get("day") || "найближчим часом"}, ${get("time") || "будь-коли"}`,
        get("note") && `Коментар: ${get("note")}`,
      ].filter(Boolean).join("\n");
      if (!LIVE) {
        $("#booking-ok").hidden = true; $("#booking-fail").hidden = true;
        $("#booking-done-title").textContent = "Це чернетка, заявку не надіслано";
        form.hidden = true; done.hidden = false; done.focus();
        return;
      }
      const button = form.querySelector("[type=submit]"), label = button.textContent;
      button.disabled = true;
      button.textContent = "Надсилаємо…";
      let sent = false;
      await guardDone();
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 10000);
      try {
        const reply = await fetch(LEAD_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: stop.signal,
          body: JSON.stringify({
            service: services.join(", "), name: get("name"), phone: get("phone"), car: get("car"), budget: get("budget"), way: get("way"), telegram: user,
            when: `${get("day") || "найближчим часом"}, ${get("time") || "будь-коли"}`, note: get("note"), page: document.title.split(" — ")[0], site: get("site"), token,
          }),
        });
        sent = reply.ok && (await reply.json()).ok === true;
      } catch { sent = false; }
      clearTimeout(timer);
      token = "";
      if (widget !== null) window.turnstile.reset(widget);
      button.disabled = false;
      button.textContent = label;
      done.classList.toggle("is-failed", !sent);
      $("#booking-ok").hidden = !sent;
      $("#booking-fail").hidden = sent;
      $("#booking-done-title").textContent = sent ? "Заявку надіслано" : "Заявка не надіслалась";
      if (sent) form.reset();
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });
    $("#booking-again").addEventListener("click", () => { done.hidden = true; form.hidden = false; phone.focus(); });
  }
})();
