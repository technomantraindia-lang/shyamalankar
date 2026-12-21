/**
 * Shri Shyam Alankar Pvt Ltd. - Luxury Split-Curtain Loader Controller
 * Clean, lightweight, real asset preloading + Jai Shree Krishna audio integration.
 */
(function () {
  const preloader = document.getElementById("divinePreloader");
  if (!preloader) return;

  const audio = document.getElementById("divineAudio");
  const audioBtn = document.getElementById("dpAudioBtn");
  const audioLabel = document.getElementById("dpAudioLabel");
  const audioIconOn = document.getElementById("dpIconSoundOn");
  const audioIconOff = document.getElementById("dpIconSoundOff");
  const skipBtn = document.getElementById("dpSkipBtn");

  const progressFill = document.getElementById("lxProgressFill");
  const pctText = document.getElementById("lxPct");
  const statusText = document.getElementById("lxStatus");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const STATUS_STEPS = [
    "Crafted Since 1979",
    "Preparing Collections",
    "Welcome to Shri Shyam Alankar"
  ];

  let targetProgress = 12;
  let displayProgress = 0;
  let hasExited = false;
  let rafId = null;
  let audioEnabled = false;
  let audioMuted = false;

  document.body.classList.add("is-preloading");

  // ================= AUDIO =================
  function updateAudioUI() {
    if (!audioBtn || !audioLabel) return;
    if (!audioEnabled) {
      audioBtn.classList.add("needs-click");
      audioLabel.textContent = "Enable Sound";
      if (audioIconOn) audioIconOn.style.display = "none";
      if (audioIconOff) audioIconOff.style.display = "block";
    } else if (audioMuted) {
      audioBtn.classList.remove("needs-click");
      audioLabel.textContent = "Muted";
      if (audioIconOn) audioIconOn.style.display = "none";
      if (audioIconOff) audioIconOff.style.display = "block";
    } else {
      audioBtn.classList.remove("needs-click");
      audioLabel.textContent = "Sound On";
      if (audioIconOn) audioIconOn.style.display = "block";
      if (audioIconOff) audioIconOff.style.display = "none";
    }
  }

  function tryStartAudio() {
    if (!audio || hasExited) return;
    audio.volume = 0.5;
    audio.loop = true;
    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        audioEnabled = true;
        audioMuted = false;
        updateAudioUI();
      }).catch(() => {
        audioEnabled = false;
        updateAudioUI();
      });
    }
  }

  function fadeOutAudio() {
    if (!audio || audio.paused) {
      if (audio) audio.currentTime = 0;
      return;
    }
    const startVol = audio.volume;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / 600);
      audio.volume = Math.max(0, startVol * (1 - t));
      if (t < 1) requestAnimationFrame(step);
      else {
        audio.pause();
        audio.currentTime = 0;
      }
    }
    requestAnimationFrame(step);
  }

  audioBtn?.addEventListener("click", () => {
    if (!audio) return;
    if (!audioEnabled) {
      audio.volume = 0.5;
      audio.loop = true;
      audio
        .play()
        .then(() => {
          audioEnabled = true;
          audioMuted = false;
          updateAudioUI();
        })
        .catch(() => {});
    } else {
      audioMuted = !audioMuted;
      audio.muted = audioMuted;
      updateAudioUI();
    }
  });

  tryStartAudio();

  // ================= REAL ASSET PRELOADING =================
  const assets = [
    "imagesss/logo.png",
    "imagesss/banner .png",
    "imagesss/about section .png"
  ];

  let done = 0;
  const total = assets.length + 2;

  function markDone() {
    done = Math.min(total, done + 1);
    targetProgress = Math.max(targetProgress, Math.round((done / total) * 100));
  }

  assets.forEach((src) => {
    const img = new Image();
    img.onload = markDone;
    img.onerror = markDone;
    img.src = src;
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(markDone).catch(markDone);
  } else {
    markDone();
  }

  if (document.readyState === "complete") {
    markDone();
  } else {
    window.addEventListener("load", markDone, { once: true });
  }

  const safetyTimer = setTimeout(() => {
    targetProgress = 100;
  }, 4500);

  // ================= PROGRESS & CURTAIN EXIT =================
  const startTime = performance.now();
  const minIntroMs = prefersReducedMotion ? 400 : 1800;

  function renderProgress(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    if (progressFill) progressFill.style.width = `${clamped.toFixed(1)}%`;
    if (pctText) pctText.textContent = `${Math.round(clamped)}%`;
    if (statusText) {
      if (clamped < 45) statusText.textContent = STATUS_STEPS[0];
      else if (clamped < 85) statusText.textContent = STATUS_STEPS[1];
      else statusText.textContent = STATUS_STEPS[2];
    }
  }

  function exitPreloader() {
    if (hasExited) return;
    hasExited = true;

    clearTimeout(safetyTimer);
    if (rafId) cancelAnimationFrame(rafId);

    fadeOutAudio();
    preloader.classList.add("is-exiting");
    document.body.classList.remove("is-preloading");

    setTimeout(() => {
      preloader.classList.add("is-done");
      preloader.setAttribute("hidden", "");
    }, 1080);
  }

  function tick(now) {
    if (hasExited) return;
    const elapsed = now - startTime;
    const gate = targetProgress >= 100 && elapsed < minIntroMs ? 94 : targetProgress;

    displayProgress += (gate - displayProgress) * 0.14;
    if (Math.abs(gate - displayProgress) < 0.25) {
      displayProgress = gate;
    }

    renderProgress(displayProgress);

    if (targetProgress >= 100 && elapsed >= minIntroMs && displayProgress >= 99.5) {
      renderProgress(100);
      setTimeout(exitPreloader, 180);
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  skipBtn?.addEventListener("click", () => {
    renderProgress(100);
    exitPreloader();
  });
})();
