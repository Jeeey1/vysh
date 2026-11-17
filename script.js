/* =========================================================
   VYSH PORTFOLIO — interaction layer
   ========================================================= */

const splash = document.getElementById("splash");
const enterButton = document.getElementById("enterButton");
const splashPrompt = document.getElementById("splashPrompt");
let entered = false;

function launchPortfolio() {
  if (entered) return;
  entered = true;

  enterButton.classList.add("is-clicked");
  splash.classList.add("is-launching");
  splashPrompt.style.opacity = "0";
  splashPrompt.style.transform = "translateY(10px)";

  window.setTimeout(() => enterButton.classList.remove("is-clicked"), 240);
  document.body.classList.add("transitioning");

  window.setTimeout(() => {
    document.body.classList.add("site-ready");
    splash.setAttribute("aria-hidden", "true");
  }, 280);

  window.setTimeout(() => {
    splash.remove();
    document.body.classList.remove("transitioning");
    initReveal();
    initAutomaticGlitches();
  }, 1050);
}

enterButton?.addEventListener("click", launchPortfolio);

/* ---------------------------------------------------------
   Custom cursor — used throughout the portfolio, not splash tilt
   --------------------------------------------------------- */
const cursor = document.querySelector(".cursor");
const ring = document.querySelector(".cursor-ring");

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

if (hasFinePointer && !prefersReducedMotion) {
  document.body.classList.add("cursor-ready");

  window.addEventListener("pointermove", (event) => {
    if (!cursor || !ring) return;
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
    ring.style.left = `${event.clientX}px`;
    ring.style.top = `${event.clientY}px`;
  });

  document.addEventListener("pointerover", (event) => {
    if (event.target.closest("a, button, .video-card, .contact-card")) {
      document.body.classList.add("cursor-link");
    }
  });

  document.addEventListener("pointerout", (event) => {
    if (event.target.closest("a, button, .video-card, .contact-card")) {
      document.body.classList.remove("cursor-link");
    }
  });
} else {
  // Esconde os elementos de cursor customizado quando não aplicáveis
  if (cursor) cursor.style.display = "none";
  if (ring) ring.style.display = "none";
}

/* ---------------------------------------------------------
   Scroll reveal
   --------------------------------------------------------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal-on-scroll");
  if (!items.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  items.forEach((item) => observer.observe(item));
}

/* ---------------------------------------------------------
   Automatic glitch triggers
   --------------------------------------------------------- */
function initAutomaticGlitches() {
  const glitchTargets = document.querySelectorAll(
    ".glitch-text, .organic-mirror-frame",
  );

  if (!glitchTargets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-glitching", entry.isIntersecting);
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -8% 0px",
    },
  );

  glitchTargets.forEach((target) => observer.observe(target));
}

/* ---------------------------------------------------------
   Video carousel — horizontal reels / 9:16
   --------------------------------------------------------- */
const reelViewport = document.getElementById("reelViewport");
const reelTrack = document.getElementById("reelTrack");
const reelCards = [...document.querySelectorAll(".video-card")];
const previousVideo = document.getElementById("prevVideo");
const nextVideo = document.getElementById("nextVideo");
const reelCurrent = document.getElementById("reelCurrent");
const reelTotal = document.getElementById("reelTotal");
const reelProgress = document.getElementById("reelProgress");

let activeVideoIndex = 0;
let dragStartX = 0;
let dragDeltaX = 0;
let dragging = false;
let dragStartTime = 0;
let lastPointerX = 0;
let velocity = 0;

if (reelTotal)
  reelTotal.textContent = String(reelCards.length).padStart(2, "0");

function getCardStep() {
  const firstCard = reelCards[0];
  if (!firstCard || !reelTrack) return 0;
  const style = window.getComputedStyle(reelTrack);
  const gap = parseFloat(style.gap) || 0;
  return firstCard.getBoundingClientRect().width + gap;
}

function setVideoButtonState(card, isPlaying) {
  const playButton = card.querySelector(".video-play");
  card.classList.toggle("is-playing", isPlaying);

  if (playButton) {
    playButton.textContent = isPlaying ? "❚❚" : "▶";
    playButton.setAttribute(
      "aria-label",
      isPlaying
        ? "Pausar vídeo"
        : `Reproduzir vídeo ${Number(card.dataset.index || 0) + 1}`,
    );
  }
}

function setMuteButtonState(card, isMuted) {
  const muteButton = card.querySelector(".video-mute");
  if (!muteButton) return;

  muteButton.classList.toggle("is-muted", isMuted);
  muteButton.setAttribute(
    "aria-label",
    isMuted ? "Ativar som" : "Desativar som",
  );
  muteButton.setAttribute("title", isMuted ? "Ativar som" : "Desativar som");
}

function pauseCard(card) {
  const video = card.querySelector(".portfolio-video");
  if (!video) return;
  video.pause();
  setVideoButtonState(card, false);
}

function syncVideoState() {
  reelCards.forEach((card, index) => {
    const isActive = index === activeVideoIndex;
    card.classList.toggle("is-active", isActive);

  });
}

function getMaxTrackOffset() {
  if (!reelTrack || !reelViewport) return 0;
  return Math.max(0, reelTrack.scrollWidth - reelViewport.clientWidth);
}

function updateReel() {
  if (!reelTrack) return;

  const step = getCardStep();
  const targetOffset = Math.min(activeVideoIndex * step, getMaxTrackOffset());

  reelTrack.style.transform = `translate3d(${-targetOffset}px, 0, 0)`;

  if (reelCurrent) {
    reelCurrent.textContent = String(activeVideoIndex + 1).padStart(2, "0");
  }

  if (reelProgress) {
    reelProgress.style.width = `${((activeVideoIndex + 1) / reelCards.length) * 100}%`;
  }

  syncVideoState();
}

function goToVideo(index) {
  if (!reelCards.length) return;
  activeVideoIndex = (index + reelCards.length) % reelCards.length;
  updateReel();
}

async function toggleVideo(card) {
  const video = card.querySelector(".portfolio-video");
  if (!video) return;

  const index = Number(card.dataset.index || 0);

  if (index !== activeVideoIndex) {
    goToVideo(index);
  }

  if (video.paused) {
    try {
      await video.play();
      setVideoButtonState(card, true);
    } catch (error) {
      setVideoButtonState(card, false);
      console.warn("Não foi possível reproduzir o vídeo.", error);
    }
  } else {
    video.pause();
    setVideoButtonState(card, false);
  }
}

function toggleMute(card) {
  const video = card.querySelector(".portfolio-video");
  if (!video) return;

  video.muted = !video.muted;
  setMuteButtonState(card, video.muted);
}

previousVideo?.addEventListener("click", () => goToVideo(activeVideoIndex - 1));
nextVideo?.addEventListener("click", () => goToVideo(activeVideoIndex + 1));

reelCards.forEach((card) => {
  const playButton = card.querySelector(".video-play");
  const muteButton = card.querySelector(".video-mute");
  const video = card.querySelector(".portfolio-video");

  // Inicializa o estado do botão de mute
  if (video) {
    video.muted = true;
    setMuteButtonState(card, true);
  }

  // Botão de play/pause — sempre funcional
  playButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleVideo(card);
  });

  // Botão de mute/volume
  muteButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    toggleMute(card);
  });

  // Clique direto no vídeo também alterna play/pause
  video?.addEventListener("click", (event) => {
    event.stopPropagation();
    if (dragging) return;
    toggleVideo(card);
  });

  video?.addEventListener("play", () => setVideoButtonState(card, true));
  video?.addEventListener("pause", () => setVideoButtonState(card, false));
  video?.addEventListener("ended", () => setVideoButtonState(card, false));
  video?.addEventListener("volumechange", () => {
    setMuteButtonState(card, video.muted);
  });
});

reelViewport?.addEventListener("pointerdown", (event) => {
  if (
    event.target.closest(".video-play") ||
    event.target.closest(".video-mute")
  ) {
    return;
  }

  dragging = true;
  dragStartX = event.clientX;
  lastPointerX = event.clientX;
  dragDeltaX = 0;
  dragStartTime = performance.now();
  velocity = 0;

  reelViewport.classList.add("is-dragging");
  reelViewport.setPointerCapture?.(event.pointerId);
});

reelViewport?.addEventListener("pointermove", (event) => {
  if (!dragging) return;

  const now = performance.now();
  const dt = now - dragStartTime;

  dragDeltaX = event.clientX - dragStartX;

  // Calcula velocidade em px/ms
  if (dt > 0) {
    velocity = (event.clientX - lastPointerX) / dt;
  }

  lastPointerX = event.clientX;
  dragStartTime = now;
});

function endDrag() {
  if (!dragging) return;

  dragging = false;
  reelViewport.classList.remove("is-dragging");

  const SWIPE_DISTANCE = 60; // px mínimos para considerar swipe
  const SWIPE_VELOCITY = 0.5; // px/ms mínimos para considerar flick rápido

  const didSwipe =
    Math.abs(dragDeltaX) > SWIPE_DISTANCE ||
    Math.abs(velocity) > SWIPE_VELOCITY;

  if (didSwipe) {
    // Direção: se a velocidade for significativa, usa ela; senão, usa a distância
    const direction =
      Math.abs(velocity) > SWIPE_VELOCITY
        ? velocity < 0
          ? 1
          : -1
        : dragDeltaX < 0
          ? 1
          : -1;

    goToVideo(activeVideoIndex + direction);
  } else {
    // Snap de volta ao card ativo atual
    updateReel();
  }

  // Reseta para o próximo gesto
  dragDeltaX = 0;
  velocity = 0;
}

reelViewport?.addEventListener("pointerup", endDrag);
reelViewport?.addEventListener("pointercancel", endDrag);
window.addEventListener("resize", updateReel);

/* ---------------------------------------------------------
   Latest Instagram post
   ---------------------------------------------------------
   Preencha a URL abaixo. Exemplo:
   const INSTAGRAM_LATEST_URL = 'https://www.instagram.com/reel/XXXXXXXXXXX/';

   O site não inventa um post real. Enquanto estiver vazio, o jornal mostra
   o módulo editorial de reserva.
   --------------------------------------------------------- */
const INSTAGRAM_LATEST_URL = "";

function renderInstagramLatest() {
  const target = document.getElementById("instagramLatest");
  if (!target || !INSTAGRAM_LATEST_URL) return;

  const embed = document.createElement("iframe");
  embed.className = "instagram-embed";
  embed.title = "Último vídeo do Instagram";
  embed.loading = "lazy";
  embed.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
  embed.src = `${INSTAGRAM_LATEST_URL.replace(/\/$/, "")}/embed/`;
  target.innerHTML = "";
  target.appendChild(embed);
}

renderInstagramLatest();

/* ---------------------------------------------------------
   Initial state
   --------------------------------------------------------- */
window.addEventListener("DOMContentLoaded", () => {
  document.body.classList.add("js-ready");
  // Video cards remain paused until the user explicitly starts one.
  updateReel();
});

/* ---------------------------------------------------------
   Autoplay: todos os vídeos juntos, sem som, ao chegar na seção
   --------------------------------------------------------- */
function playMuted(video) {
  if (!video) return;
  video.muted = true;
  const p = video.play();
  if (p && p.catch) p.catch(() => {});
}

function initSectionAutoplay(section, getVideos) {
  if (!section) return;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        getVideos().forEach((video) => {
          if (entry.isIntersecting) playMuted(video);
          else video.pause();
        });
      });
    },
    { threshold: 0.25 },
  );
  observer.observe(section);
}

initSectionAutoplay(document.getElementById("videos"), () => [
  ...document.querySelectorAll("#videos .portfolio-video"),
]);
initSectionAutoplay(document.getElementById("newsVideoWrap"), () =>
  [document.getElementById("newsVideo")].filter(Boolean),
);
