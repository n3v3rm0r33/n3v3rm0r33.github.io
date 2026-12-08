// Довгі відгуки згорнуті до однакової висоти; кнопка розгортає повний текст.
for (const text of document.querySelectorAll(".review-text")) {
  const line = parseFloat(getComputedStyle(text).lineHeight) || 24;
  if (text.scrollHeight - text.clientHeight < line / 2) {  // влазить «тютілька в тютільку»: без кнопки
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
