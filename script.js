import { animate, inView } from "https://cdn.jsdelivr.net/npm/motion@11.18.2/+esm";

const video = document.getElementById("film");
const cards = document.querySelectorAll("[data-card]");
const cue = document.getElementById("scrollCue");

let duration = 12;
let ready = false;
let targetTime = 0;
let currentSmoothed = 0;

// ---------- iOS Safari unlock ----------
// Mobile Safari only renders frames after the video has been played at least
// once. We try autoplay first (allowed because muted + playsinline), then fall
// back to unlocking on the user's first touch/click.

async function unlockVideo() {
  try {
    await video.play();
    video.pause();
  } catch (_) { /* ignore */ }
}

function bindGestureUnlock() {
  const handler = async () => {
    await unlockVideo();
    window.removeEventListener("touchstart", handler);
    window.removeEventListener("click", handler);
  };
  window.addEventListener("touchstart", handler, { once: true, passive: true });
  window.addEventListener("click", handler, { once: true });
}

video.addEventListener("loadedmetadata", async () => {
  duration = video.duration || 12;
  await unlockVideo();
  bindGestureUnlock();
  ready = true;
  computeTarget();
  currentSmoothed = targetTime;
  try { video.currentTime = targetTime; } catch (_) {}
  requestAnimationFrame(tick);
});

// Some iOS versions need loadeddata too
video.addEventListener("loadeddata", () => { ready = true; });

// ---------- Scroll → target time ----------

function computeTarget() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0
    ? Math.min(1, Math.max(0, window.scrollY / scrollable))
    : 0;
  const eased = 0.5 - Math.cos(progress * Math.PI) / 2;
  targetTime = eased * Math.max(0, duration - 0.02);

  if (cue) {
    if (window.scrollY > 60) cue.classList.add("fade");
    else cue.classList.remove("fade");
  }
}

window.addEventListener("scroll", computeTarget, { passive: true });
window.addEventListener("resize", computeTarget);

// ---------- Continuous lerp loop ----------

const LERP = 0.18;

function tick() {
  if (!ready) {
    requestAnimationFrame(tick);
    return;
  }
  const delta = targetTime - currentSmoothed;
  if (Math.abs(delta) > 0.001) {
    currentSmoothed += delta * LERP;
    if (Math.abs(video.currentTime - currentSmoothed) > 0.012) {
      try { video.currentTime = currentSmoothed; } catch (_) {}
    }
  }
  requestAnimationFrame(tick);
}

// ---------- Card reveals via Motion ----------

cards.forEach((card) => {
  inView(
    card,
    () => {
      animate(
        card,
        { opacity: [0, 1], transform: ["translateY(36px)", "translateY(0px)"] },
        { duration: 0.9, easing: [0.2, 0.65, 0.2, 1] }
      );
      return () => {
        animate(
          card,
          { opacity: [null, 0], transform: [null, "translateY(36px)"] },
          { duration: 0.5, easing: "ease-in" }
        );
      };
    },
    { margin: "-35% 0px -35% 0px" }
  );
});
