document.addEventListener('DOMContentLoaded', () => {
  initFloatingHearts();
  initPhotoFallbacks();
  initMusicPlayer();
  initTwoPageFlow();
  initGalleryLightbox();
  initReasonCards();
  initLetterEnvelope();
  initCelebrationButton();
});

/**
 * Creates gentle floating hearts & stars in the background.
 */
function initFloatingHearts() {
  const container = document.querySelector('.hearts-bg');
  if (!container) return;

  const symbols = ['♡', '✦', '❤', '🌙'];
  const count = 20;

  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'floating-heart';
    el.textContent = symbols[i % symbols.length];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${14 + Math.random() * 20}px`;
    el.style.animationDuration = `${8 + Math.random() * 10}s`;
    el.style.animationDelay = `${Math.random() * 8}s`;
    container.appendChild(el);
  }
}

/**
 * Shows a clean placeholder inside .photo-box if a photo hasn't been added yet.
 */
function initPhotoFallbacks() {
  document.querySelectorAll('.photo-box img').forEach((img) => {
    const box = img.closest('.photo-box');
    if (!box) return;

    const markMissing = () => box.classList.add('missing');
    img.addEventListener('error', markMissing);

    if (img.complete && img.naturalWidth === 0) {
      markMissing();
    }
  });
}

/**
 * Sets up background music (song.mp3) with smooth volume fade-in.
 */
function initMusicPlayer() {
  const audio = document.createElement('audio');
  audio.id = 'bgMusic';
  audio.src = 'song.mp3';
  audio.loop = true;
  audio.preload = 'auto';
  audio.setAttribute('playsinline', '');
  document.body.appendChild(audio);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'music-toggle is-hidden';
  btn.innerHTML = '<span>🎵</span><span class="music-label">Pause Music</span>';
  document.body.appendChild(btn);

  const label = btn.querySelector('.music-label');
  let audioMissing = false;
  let fadeTimer = null;

  const setVolume = (val) => {
    try {
      audio.volume = Math.max(0, Math.min(1, val));
    } catch (_) {
      // iOS Safari keeps volume read-only (hardware controlled)
    }
  };

  const updateUI = (playing) => {
    if (audioMissing) {
      btn.classList.remove('playing');
      label.textContent = 'Add music/song.mp3';
      return;
    }
    btn.classList.toggle('playing', playing);
    label.textContent = playing ? 'Pause Music' : 'Play Music';
  };

  audio.addEventListener('error', () => {
    audioMissing = true;
    updateUI(false);
  });

  const fadeVolume = (target, durationMs = 1800) => {
    clearInterval(fadeTimer);
    const startVol = audio.volume || 0;
    const steps = 36;
    const stepTime = durationMs / steps;
    let currentStep = 0;

    fadeTimer = setInterval(() => {
      currentStep += 1;
      const progress = Math.min(currentStep / steps, 1);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - progress, 2);
      setVolume(startVol + (target - startVol) * eased);
      if (progress >= 1) {
        clearInterval(fadeTimer);
      }
    }, stepTime);
  };

  btn.addEventListener('click', () => {
    if (audioMissing) {
      alert('Put your audio file inside the "music" folder and name it "song.mp3" (music/song.mp3).');
      return;
    }

    if (audio.paused) {
      setVolume(0);
      audio.play()
        .then(() => {
          fadeVolume(0.75, 1000);
          updateUI(true);
        })
        .catch(() => updateUI(false));
    } else {
      audio.pause();
      updateUI(false);
    }
  });

  // Triggered directly on Page 1 "Accept" click so browsers allow smooth autoplay
  window.startMusicSmoothly = () => {
    btn.classList.remove('is-hidden');
    if (audioMissing) {
      updateUI(false);
      return;
    }

    setVolume(0);
    audio.play()
      .then(() => {
        fadeVolume(0.75, 1800);
        updateUI(true);
      })
      .catch(() => updateUI(false));
  };

  window.stopMusicToggle = () => {
    btn.classList.add('is-hidden');
    audio.pause();
    audio.currentTime = 0;
    updateUI(false);
  };
}

/**
 * Spawns gentle particles around a screen coordinate.
 */
function spawnHeartBurst(x, y, total = 18) {
  const icons = ['🌙', '✨', '💗', '💕', '🤍'];
  for (let i = 0; i < total; i++) {
    const p = document.createElement('span');
    p.className = 'burst-heart';
    p.textContent = icons[i % icons.length];
    const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
    const distance = 60 + Math.random() * 120;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--tx', `${Math.cos(angle) * distance}px`);
    p.style.setProperty('--ty', `${Math.sin(angle) * distance}px`);
    p.style.setProperty('--rot', `${(Math.random() - 0.5) * 90}deg`);
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }
}

/**
 * Two-page transition:
 * - Page 1: Accept opens Page 2 (scrollable single page) and fades in music.
 * - Page 1: Reject stays on Page 1 and displays "I like you".
 */
function initTwoPageFlow() {
  const pageOne = document.getElementById('pageOne');
  const pageTwo = document.getElementById('pageTwo');
  const acceptBtn = document.getElementById('acceptBtn');
  const rejectBtn = document.getElementById('rejectBtn');
  const rejectBox = document.getElementById('rejectMessage');
  const rejectNote = document.getElementById('rejectNote');
  const replayBtn = document.getElementById('replayBtn');

  if (!pageOne || !pageTwo || !acceptBtn || !rejectBtn || !rejectBox) return;

  const sweetNotes = [
    "Just wanted to tell you — I like you.",
    "Still stays the same: I like you.",
    "No rush, just: I like you."
  ];
  let rejectCount = 0;
  let scrollObserver = null;

  const setupScrollAnimations = () => {
    const targets = pageTwo.querySelectorAll('.reveal');
    targets.forEach((el) => el.classList.remove('is-visible'));

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (scrollObserver) scrollObserver.disconnect();

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            scrollObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el) => scrollObserver.observe(el));
  };

  acceptBtn.addEventListener('click', () => {
    const rect = acceptBtn.getBoundingClientRect();
    spawnHeartBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24);

    if (typeof window.startMusicSmoothly === 'function') {
      window.startMusicSmoothly();
    }

    acceptBtn.disabled = true;
    acceptBtn.textContent = 'Opening... ✨';
    pageOne.classList.add('fade-out');

    setTimeout(() => {
      pageOne.classList.add('is-hidden');
      pageOne.classList.remove('fade-out');
      pageTwo.classList.remove('is-hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setupScrollAnimations();
    }, 450);
  });

  rejectBtn.addEventListener('click', () => {
    // Never open Page 2 on reject; show "I like you" instead.
    rejectBox.classList.add('visible');
    rejectBox.classList.remove('shake');
    void rejectBox.offsetWidth;
    rejectBox.classList.add('shake');

    if (rejectNote) {
      rejectNote.textContent = sweetNotes[rejectCount % sweetNotes.length];
    }
    rejectCount += 1;
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      if (typeof window.stopMusicToggle === 'function') {
        window.stopMusicToggle();
      }
      pageTwo.classList.add('is-hidden');
      pageOne.classList.remove('is-hidden');
      acceptBtn.disabled = false;
      acceptBtn.textContent = 'Accept ✨';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

/**
 * Polaroid lightbox viewer.
 */
function initGalleryLightbox() {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('lightboxClose');

  if (!lightbox || !lightboxImg || !lightboxCaption) return;

  document.querySelectorAll('.polaroid').forEach((card) => {
    card.addEventListener('click', () => {
      const box = card.querySelector('.photo-box');
      const img = card.querySelector('img');
      if (!img || !box || box.classList.contains('missing')) return;

      lightboxImg.src = img.src;
      lightboxCaption.textContent = card.dataset.caption || img.alt || '';
      lightbox.classList.add('open');
    });
  });

  const close = () => lightbox.classList.remove('open');
  if (closeBtn) closeBtn.addEventListener('click', close);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  });
}

/**
 * Flip cards for What I Noticed section.
 */
function initReasonCards() {
  document.querySelectorAll('.reason-card').forEach((card) => {
    const toggle = () => card.classList.toggle('flipped');
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });
}

/**
 * Wax-seal envelope reveal.
 */
function initLetterEnvelope() {
  const sealedBox = document.getElementById('sealedBox');
  const letterPaper = document.getElementById('letterPaper');
  if (!sealedBox || !letterPaper) return;

  const openNote = (e) => {
    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    spawnHeartBurst(x, y, 16);
    sealedBox.style.display = 'none';
    letterPaper.classList.add('open');
  };

  sealedBox.addEventListener('click', openNote);
  sealedBox.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openNote(e);
    }
  });
}

/**
 * Smile burst button on the final section.
 */
function initCelebrationButton() {
  const celebrateBtn = document.getElementById('celebrateBtn');
  if (!celebrateBtn) return;

  celebrateBtn.addEventListener('click', (e) => {
    spawnHeartBurst(e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2, 26);
  });
}
