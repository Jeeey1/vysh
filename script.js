/* =========================================================
   VYSH PORTFOLIO — interaction layer
   ========================================================= */

const splash = document.getElementById('splash');
const enterButton = document.getElementById('enterButton');
const splashPrompt = document.getElementById('splashPrompt');
let entered = false;

function launchPortfolio() {
  if (entered) return;
  entered = true;

  enterButton.classList.add('is-clicked');
  splash.classList.add('is-launching');
  splashPrompt.style.opacity = '0';
  splashPrompt.style.transform = 'translateY(10px)';

  window.setTimeout(() => enterButton.classList.remove('is-clicked'), 240);
  document.body.classList.add('transitioning');

  window.setTimeout(() => {
    document.body.classList.add('site-ready');
    splash.setAttribute('aria-hidden', 'true');
  }, 280);

  window.setTimeout(() => {
    splash.remove();
    document.body.classList.remove('transitioning');
    initReveal();
  }, 1050);
}

enterButton?.addEventListener('click', launchPortfolio);

/* ---------------------------------------------------------
   Custom cursor — used throughout the portfolio, not splash tilt
   --------------------------------------------------------- */
const cursor = document.querySelector('.cursor');
const ring = document.querySelector('.cursor-ring');

if (window.matchMedia('(pointer:fine)').matches) {
  document.body.classList.add('cursor-ready');

  window.addEventListener('pointermove', (event) => {
    if (!cursor || !ring) return;
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
    ring.style.left = `${event.clientX}px`;
    ring.style.top = `${event.clientY}px`;
  });

  document.addEventListener('pointerover', (event) => {
    if (event.target.closest('a, button, .video-card, .contact-card')) {
      document.body.classList.add('cursor-link');
    }
  });

  document.addEventListener('pointerout', (event) => {
    if (event.target.closest('a, button, .video-card, .contact-card')) {
      document.body.classList.remove('cursor-link');
    }
  });
}

/* ---------------------------------------------------------
   Scroll reveal
   --------------------------------------------------------- */
function initReveal() {
  const items = document.querySelectorAll('.reveal-on-scroll');
  if (!items.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });

  items.forEach((item) => observer.observe(item));
}

/* ---------------------------------------------------------
   Video carousel — modern horizontal reel
   --------------------------------------------------------- */
const reelViewport = document.getElementById('reelViewport');
const reelTrack = document.getElementById('reelTrack');
const reelCards = [...document.querySelectorAll('.video-card')];
const previousVideo = document.getElementById('prevVideo');
const nextVideo = document.getElementById('nextVideo');
const reelCurrent = document.getElementById('reelCurrent');
const reelTotal = document.getElementById('reelTotal');
const reelProgress = document.getElementById('reelProgress');

let activeVideoIndex = 0;
let dragStartX = 0;
let dragDeltaX = 0;
let dragging = false;

if (reelTotal) reelTotal.textContent = String(reelCards.length).padStart(2, '0');

function getCardStep() {
  const firstCard = reelCards[0];
  if (!firstCard) return 0;
  const style = window.getComputedStyle(reelTrack);
  const gap = parseFloat(style.gap) || 0;
  return firstCard.getBoundingClientRect().width + gap;
}

function syncVideoState() {
  reelCards.forEach((card, index) => {
    const video = card.querySelector('.portfolio-video');
    const playButton = card.querySelector('.video-play');
    const poster = card.querySelector('.video-poster');
    const isActive = index === activeVideoIndex;

    card.classList.toggle('is-active', isActive);
    if (!video) return;

    if (!isActive) {
      video.pause();
      card.classList.remove('is-playing');
      if (playButton) playButton.textContent = 'PLAY ↗';
      return;
    }

    if (poster) poster.style.display = 'flex';
  });
}

function updateReel() {
  if (!reelTrack) return;
  const step = getCardStep();
  reelTrack.style.transform = `translate3d(${-activeVideoIndex * step}px, 0, 0)`;
  if (reelCurrent) reelCurrent.textContent = String(activeVideoIndex + 1).padStart(2, '0');
  if (reelProgress) reelProgress.style.width = `${((activeVideoIndex + 1) / reelCards.length) * 100}%`;
  syncVideoState();
}

function goToVideo(index) {
  if (!reelCards.length) return;
  activeVideoIndex = (index + reelCards.length) % reelCards.length;
  updateReel();
}

previousVideo?.addEventListener('click', () => goToVideo(activeVideoIndex - 1));
nextVideo?.addEventListener('click', () => goToVideo(activeVideoIndex + 1));

reelCards.forEach((card) => {
  const playButton = card.querySelector('.video-play');
  const video = card.querySelector('.portfolio-video');

  playButton?.addEventListener('click', () => {
    const index = Number(card.dataset.index || 0);
    goToVideo(index);
    if (!video) return;

    if (video.paused) {
      video.play().then(() => {
        card.classList.add('is-playing');
        playButton.textContent = 'PAUSE ||';
      }).catch(() => {
        // The local video file may not exist yet; the styled poster remains visible.
      });
    } else {
      video.pause();
      card.classList.remove('is-playing');
      playButton.textContent = 'PLAY ↗';
    }
  });

  video?.addEventListener('ended', () => {
    card.classList.remove('is-playing');
    if (playButton) playButton.textContent = 'PLAY ↗';
  });
});

reelViewport?.addEventListener('pointerdown', (event) => {
  dragging = true;
  dragStartX = event.clientX;
  dragDeltaX = 0;
  reelViewport.classList.add('is-dragging');
  reelViewport.setPointerCapture?.(event.pointerId);
});

reelViewport?.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  dragDeltaX = event.clientX - dragStartX;
});

function endDrag() {
  if (!dragging) return;
  dragging = false;
  reelViewport.classList.remove('is-dragging');

  if (Math.abs(dragDeltaX) > 60) {
    goToVideo(activeVideoIndex + (dragDeltaX < 0 ? 1 : -1));
  } else {
    updateReel();
  }
}

reelViewport?.addEventListener('pointerup', endDrag);
reelViewport?.addEventListener('pointercancel', endDrag);
window.addEventListener('resize', updateReel);

/* ---------------------------------------------------------
   Latest Instagram post
   ---------------------------------------------------------
   Preencha a URL abaixo. Exemplo:
   const INSTAGRAM_LATEST_URL = 'https://www.instagram.com/reel/XXXXXXXXXXX/';

   O site não inventa um post real. Enquanto estiver vazio, o jornal mostra
   o módulo editorial de reserva.
   --------------------------------------------------------- */
const INSTAGRAM_LATEST_URL = '';

function renderInstagramLatest() {
  const target = document.getElementById('instagramLatest');
  if (!target || !INSTAGRAM_LATEST_URL) return;

  const embed = document.createElement('iframe');
  embed.className = 'instagram-embed';
  embed.title = 'Último vídeo do Instagram';
  embed.loading = 'lazy';
  embed.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
  embed.src = `${INSTAGRAM_LATEST_URL.replace(/\/$/, '')}/embed/`;
  target.innerHTML = '';
  target.appendChild(embed);
}

renderInstagramLatest();

/* ---------------------------------------------------------
   Initial state
   --------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('js-ready');
  // The splash stays until the chrome key is clicked.
  // The first reveal is intentionally delayed until launch.
  updateReel();
});
