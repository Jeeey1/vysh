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
   ---------------------------------------------------------
   PARA ADICIONAR UM VÍDEO: coloque o arquivo em assets/videos/
   e acrescente uma linha na lista abaixo. Os cards, o contador,
   a barra de progresso e as setas se ajustam sozinhos.
   --------------------------------------------------------- */
const PORTFOLIO_VIDEOS = [
  "assets/videos/video1.mp4",
  "assets/videos/video2.mp4",
  "assets/videos/video3.mp4",
  "assets/videos/video4.mp4",
  "assets/videos/video6.mp4",
  "assets/videos/video7.mp4",
];

const reelViewport = document.getElementById("reelViewport");
const reelTrack = document.getElementById("reelTrack");
const reelControls = document.querySelector(".reel-controls");
const previousVideo = document.getElementById("prevVideo");
const nextVideo = document.getElementById("nextVideo");
const reelCurrent = document.getElementById("reelCurrent");
const reelTotal = document.getElementById("reelTotal");
const reelProgress = document.getElementById("reelProgress");

function buildReelCards() {
  if (!reelTrack) return;
  reelTrack.innerHTML = "";

  PORTFOLIO_VIDEOS.forEach((src, index) => {
    const number = String(index + 1).padStart(2, "0");
    const card = document.createElement("article");
    card.className = "video-card";
    card.dataset.index = String(index);
    card.innerHTML = `
      <div class="video-frame">
        <video class="portfolio-video" playsinline loop muted preload="metadata">
          <source src="${src}" type="video/mp4" />
        </video>
        <button class="video-play" type="button" aria-label="Reproduzir vídeo ${number}">PLAY ↗</button>
        <button class="video-mute" type="button" aria-label="Ativar som" title="Ativar som">
          <i class="fa-solid fa-volume-xmark icon-muted"></i>
          <i class="fa-solid fa-volume-high icon-unmuted"></i>
        </button>
      </div>`;
    reelTrack.appendChild(card);
  });
}

buildReelCards();

const reelCards = [...document.querySelectorAll(".video-card")];

// "position" = quantos cards o carrossel já avançou (0 = início)
let position = 0;
let currentOffset = 0;

// Estado do arraste
let dragging = false;
let dragMoved = false;
let suppressClick = false;
let dragStartX = 0;
let dragDeltaX = 0;
let dragBaseOffset = 0;
let lastPointerX = 0;
let lastMoveTime = 0;
let velocity = 0;

const DRAG_THRESHOLD = 6; // px antes de considerar que é um arraste (e não um clique)
const SWIPE_VELOCITY = 0.5; // px/ms para considerar um "flick" rápido

if (reelTotal)
  reelTotal.textContent = String(reelCards.length).padStart(2, "0");

function getCardStep() {
  const firstCard = reelCards[0];
  if (!firstCard || !reelTrack) return 0;
  const style = window.getComputedStyle(reelTrack);
  const gap = parseFloat(style.gap) || 0;
  return firstCard.getBoundingClientRect().width + gap;
}

function getMaxTrackOffset() {
  if (!reelTrack || !reelViewport) return 0;
  return Math.max(0, reelTrack.scrollWidth - reelViewport.clientWidth);
}

// Última posição que ainda muda algo na tela. Evita "cliques mortos"
// quando os últimos cards já estão todos visíveis.
function getMaxPosition() {
  const step = getCardStep();
  if (!step) return 0;
  return Math.max(0, Math.ceil(getMaxTrackOffset() / step - 0.01));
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

function updateReel() {
  if (!reelTrack) return;

  const step = getCardStep();
  const maxPosition = getMaxPosition();
  position = Math.min(position, maxPosition);

  currentOffset = Math.min(position * step, getMaxTrackOffset());
  reelTrack.style.transform = `translate3d(${-currentOffset}px, 0, 0)`;

  if (reelCurrent) {
    reelCurrent.textContent = String(position + 1).padStart(2, "0");
  }

  if (reelProgress) {
    const progress = maxPosition > 0 ? (position + 1) / (maxPosition + 1) : 1;
    reelProgress.style.width = `${progress * 100}%`;
  }

  // Se todos os vídeos já cabem na tela, as setas não fazem sentido
  if (reelControls) reelControls.hidden = maxPosition === 0;
}

function goToPosition(index, wrap = true) {
  if (!reelCards.length) return;
  const total = getMaxPosition() + 1;

  position = wrap
    ? ((index % total) + total) % total
    : Math.min(Math.max(index, 0), total - 1);

  updateReel();
}

async function toggleVideo(card) {
  const video = card.querySelector(".portfolio-video");
  if (!video) return;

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

previousVideo?.addEventListener("click", () => goToPosition(position - 1));
nextVideo?.addEventListener("click", () => goToPosition(position + 1));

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
    toggleVideo(card);
  });

  video?.addEventListener("play", () => setVideoButtonState(card, true));
  video?.addEventListener("pause", () => setVideoButtonState(card, false));
  video?.addEventListener("ended", () => setVideoButtonState(card, false));
  video?.addEventListener("volumechange", () => {
    setMuteButtonState(card, video.muted);
  });
});

/* --- Arraste / swipe: o carrossel acompanha o dedo ou o mouse --- */
reelViewport?.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (
    event.target.closest(".video-play") ||
    event.target.closest(".video-mute")
  ) {
    return;
  }

  dragging = true;
  dragMoved = false;
  suppressClick = false;
  dragStartX = event.clientX;
  lastPointerX = event.clientX;
  lastMoveTime = performance.now();
  dragDeltaX = 0;
  velocity = 0;
  dragBaseOffset = currentOffset;
});

reelViewport?.addEventListener("pointermove", (event) => {
  if (!dragging) return;

  dragDeltaX = event.clientX - dragStartX;

  // Só vira "arraste" depois de mover alguns pixels; antes disso é um clique
  if (!dragMoved) {
    if (Math.abs(dragDeltaX) < DRAG_THRESHOLD) return;
    dragMoved = true;
    reelViewport.classList.add("is-dragging");
    reelViewport.setPointerCapture?.(event.pointerId);
    reelTrack.style.transition = "none";
  }

  const now = performance.now();
  const dt = now - lastMoveTime;
  if (dt > 0) velocity = (event.clientX - lastPointerX) / dt;
  lastPointerX = event.clientX;
  lastMoveTime = now;

  // Resistência elástica nas pontas
  const maxOffset = getMaxTrackOffset();
  const raw = dragBaseOffset - dragDeltaX;
  let offset = raw;
  if (raw < 0) offset = raw * 0.35;
  else if (raw > maxOffset) offset = maxOffset + (raw - maxOffset) * 0.35;

  reelTrack.style.transform = `translate3d(${-offset}px, 0, 0)`;
});

function endDrag() {
  if (!dragging) return;
  dragging = false;

  const moved = dragMoved;
  dragMoved = false;
  reelViewport.classList.remove("is-dragging");
  reelTrack.style.transition = "";

  if (!moved) return;

  // Evita que o fim do arraste dispare um "clique" no vídeo
  suppressClick = true;

  const step = getCardStep() || 1;
  // Se parou de mexer antes de soltar, ignora a velocidade antiga
  const releaseVelocity = performance.now() - lastMoveTime > 80 ? 0 : velocity;

  let target;
  if (Math.abs(releaseVelocity) > SWIPE_VELOCITY) {
    target = position + (releaseVelocity < 0 ? 1 : -1);
  } else {
    // Quanto "do próximo card" foi arrastado; passou de ~20% já avança
    const fraction = position - dragDeltaX / step;
    target =
      fraction > position
        ? Math.floor(fraction + 0.8)
        : Math.ceil(fraction - 0.8);
  }

  // No arraste não dá a volta: trava no primeiro/último
  goToPosition(target, false);

  dragDeltaX = 0;
  velocity = 0;
}

reelViewport?.addEventListener("pointerup", endDrag);
reelViewport?.addEventListener("pointercancel", endDrag);

reelViewport?.addEventListener(
  "click",
  (event) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.stopPropagation();
    event.preventDefault();
  },
  true,
);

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
   Autoplay (sem som)
   ---------------------------------------------------------
   Carrossel: só toca o que está de fato visível na tela — a seção
   precisa estar à vista E o card precisa estar dentro do carrossel.
   Assim, com 20 vídeos, só 3–4 tocam por vez (leve para o celular).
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

function initReelAutoplay() {
  const section = document.getElementById("videos");
  if (!section || !reelViewport || !reelCards.length) return;

  const visibleCards = new Set();
  let sectionVisible = false;

  const applyPlayback = (card) => {
    const video = card.querySelector(".portfolio-video");
    if (!video) return;
    if (sectionVisible && visibleCards.has(card)) playMuted(video);
    else video.pause();
  };

  // Quais cards estão (≥50%) dentro da janela do carrossel
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleCards.add(entry.target);
        else visibleCards.delete(entry.target);
        applyPlayback(entry.target);
      });
    },
    { root: reelViewport, threshold: 0.5 },
  );
  reelCards.forEach((card) => cardObserver.observe(card));

  // Se a seção inteira está na tela
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        sectionVisible = entry.isIntersecting;
        reelCards.forEach(applyPlayback);
      });
    },
    { threshold: 0.25 },
  );
  sectionObserver.observe(section);
}

initReelAutoplay();
initSectionAutoplay(document.getElementById("newsVideoWrap"), () =>
  [document.getElementById("newsVideo")].filter(Boolean),
);

/* ---------------------------------------------------------
   Controles do vídeo de Últimas Notícias
   --------------------------------------------------------- */
const newsVideo = document.getElementById("newsVideo");
const newsVideoWrap = document.getElementById("newsVideoWrap");
const newsVideoPlay = document.getElementById("newsVideoPlay");
const newsVideoMute = document.getElementById("newsVideoMute");

function setNewsPlayState(isPlaying) {
  newsVideoWrap?.classList.toggle("is-playing", isPlaying);

  if (newsVideoPlay) {
    newsVideoPlay.setAttribute(
      "aria-label",
      isPlaying ? "Pausar vídeo" : "Reproduzir vídeo",
    );
    newsVideoPlay.setAttribute(
      "title",
      isPlaying ? "Pausar vídeo" : "Reproduzir vídeo",
    );
  }
}

function setNewsMuteState(isMuted) {
  newsVideoMute?.classList.toggle("is-muted", isMuted);

  if (newsVideoMute) {
    newsVideoMute.setAttribute(
      "aria-label",
      isMuted ? "Ativar som" : "Desativar som",
    );
    newsVideoMute.setAttribute(
      "title",
      isMuted ? "Ativar som" : "Desativar som",
    );
  }
}

async function toggleNewsVideo() {
  if (!newsVideo) return;

  if (newsVideo.paused) {
    try {
      await newsVideo.play();
    } catch (error) {
      setNewsPlayState(false);
      console.warn("Não foi possível reproduzir o vídeo.", error);
    }
  } else {
    newsVideo.pause();
  }
}

newsVideoPlay?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  toggleNewsVideo();
});

newsVideoMute?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (!newsVideo) return;
  newsVideo.muted = !newsVideo.muted;
});

newsVideo?.addEventListener("click", toggleNewsVideo);
newsVideo?.addEventListener("play", () => setNewsPlayState(true));
newsVideo?.addEventListener("pause", () => setNewsPlayState(false));
newsVideo?.addEventListener("ended", () => setNewsPlayState(false));
newsVideo?.addEventListener("volumechange", () =>
  setNewsMuteState(newsVideo.muted),
);

if (newsVideo) {
  newsVideo.muted = true;
  setNewsPlayState(!newsVideo.paused);
  setNewsMuteState(newsVideo.muted);
}
