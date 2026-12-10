const gallery = document.querySelector(".photos");
const slides = Array.from(gallery.querySelectorAll(".gallery-slide"));
const viewers = Array.from(document.querySelectorAll(".photo-viewer"));

function activate(slide, focus = false) {
  for (const item of slides) {
    item.classList.toggle("is-active", item === slide);
  }
  if (focus) slide.focus({ preventScroll: true });
}

function syncHash() {
  activate(slides.find((slide) => "#" + slide.id === location.hash) ?? slides[0]);
}

function moveTo(slide) {
  history.pushState(null, "", "#" + slide.id);
  activate(slide, true);
}

function moveViewer(viewer, step) {
  const nextIndex = Number(viewer.dataset.photoIndex) + step;
  const nextViewer = viewers[nextIndex];
  if (!nextViewer) return;
  viewer.hidePopover();
  moveTo(slides[nextIndex]);
  nextViewer.showPopover({ source: slides[nextIndex].querySelector(".photo-link") });
}

for (const viewer of viewers) {
  viewer.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]");
    if (button) moveViewer(viewer, Number(button.dataset.step));
  });
  viewer.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    moveViewer(viewer, event.key === "ArrowRight" ? 1 : -1);
  });
}

syncHash();
window.addEventListener("hashchange", syncHash);
window.addEventListener("popstate", syncHash);

gallery.addEventListener("click", (event) => {
  const link = event.target.closest(".gallery-arrow[href]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const slide = slides.find((item) => "#" + item.id === link.hash);
  if (!slide) return;
  event.preventDefault();
  moveTo(slide);
});

gallery.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const current = slides.findIndex((slide) => slide.classList.contains("is-active"));
  const next = slides[current + (event.key === "ArrowRight" ? 1 : -1)];
  if (!next) return;
  event.preventDefault();
  moveTo(next);
});
