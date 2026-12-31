(() => {
  "use strict";
  const STEP = 6;
  const cards = [...document.querySelectorAll(".news-card")];
  const filter = document.querySelector(".news-filter");
  const more = document.querySelector(".news-more");
  let tag = "", limit = STEP + 1;
  const draw = () => {
    const match = cards.filter((card) => !tag || card.dataset.tag === tag);
    for (const card of cards) {
      card.hidden = !match.slice(0, limit).includes(card);
      card.classList.toggle("is-lead", !tag && card === cards[0]);
    }
    for (const m of document.querySelectorAll(".log-m")) m.hidden = !cards.some((card) => !card.hidden && card.dataset.m === m.dataset.m);
    more.hidden = match.length <= limit;
  };
  filter.hidden = false;
  filter.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    tag = button.dataset.filter;
    limit = tag ? STEP : STEP + 1;
    for (const item of filter.children) item.setAttribute("aria-pressed", String(item === button));
    draw();
  });
  document.getElementById("news-more").addEventListener("click", () => {
    const next = cards.filter((card) => !tag || card.dataset.tag === tag)[limit];
    limit += STEP;
    draw();
    next?.querySelector("a").focus({ preventScroll: true });
  });
  draw();
})();
