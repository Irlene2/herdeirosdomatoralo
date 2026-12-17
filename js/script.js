(function () {
"use strict";

const EVENT_START = new Date("2026-12-20T00:00:00-03:00").getTime();
const EVENT_END = EVENT_START + 24 * 60 * 60 * 1000;
const REGISTRATION_KEY = "herdeiros-mato-ralo:confirmacao:2026";
const PARTICIPATION_TYPES = ["Capoeirista", "Convidado(a)", "Familiar ou visitante"];
const HERO_VIDEO_ID = "I7Wtac-YhJY";

function pad(value) {
  return String(value).padStart(2, "0");
}

function initImageSlots() {
  document.querySelectorAll("[data-image-slot]").forEach((slot) => {
    const image = slot.querySelector("img");
    const placeholder = slot.querySelector("[data-image-placeholder]");
    if (!image || !placeholder) return;

    const update = () => {
      // The supplied 1x1 PNG files reserve paths; real images replace the labels.
      const available = image.complete && image.naturalWidth > 1 && image.naturalHeight > 1;
      image.hidden = !available;
      placeholder.hidden = available;
      slot.classList.toggle("has-image", available);
    };

    image.addEventListener("load", update);
    image.addEventListener("error", update);
    update();
    // Load even a hidden image so replacing its file works without editing JS.
    image.loading = "eager";
  });
}

function initMenu() {
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-navigation");
  if (!toggle || !nav) return;

  const closeMenu = () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menu");
  };

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  });

  document.querySelector(".site-header").addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      closeMenu();
      toggle.focus();
    }
  });
}

function initCountdown() {
  const title = document.getElementById("countdown-title");
  const subtitle = document.getElementById("countdown-subtitle");
  const fields = {
    days: document.getElementById("countdown-days"),
    hours: document.getElementById("countdown-hours"),
    minutes: document.getElementById("countdown-minutes"),
    seconds: document.getElementById("countdown-seconds"),
  };
  if (!title || !subtitle || !fields.days || !fields.hours || !fields.minutes || !fields.seconds) return;

  let timer;
  function render() {
    const now = Date.now();
    const totalSeconds = Math.max(0, Math.ceil((EVENT_START - now) / 1000));

    fields.days.textContent = pad(Math.floor(totalSeconds / 86400));
    fields.hours.textContent = pad(Math.floor(totalSeconds / 3600) % 24);
    fields.minutes.textContent = pad(Math.floor(totalSeconds / 60) % 60);
    fields.seconds.textContent = pad(totalSeconds % 60);

    if (now < EVENT_START) {
      title.textContent = "Contagem regressiva";
      subtitle.textContent = "Até 20 de dezembro";
    } else if (now < EVENT_END) {
      title.textContent = "O dia da roda chegou";
      subtitle.textContent = "20 de dezembro de 2026";
    } else {
      title.textContent = "Data do evento";
      subtitle.textContent = "20 de dezembro de 2026";
      window.clearInterval(timer);
    }
  }

  render();
  if (Date.now() < EVENT_END) timer = window.setInterval(render, 1000);
}

function initScheduleFilters() {
  const buttons = Array.from(document.querySelectorAll("[data-filter]"));
  const rows = Array.from(document.querySelectorAll("[data-category]"));
  const status = document.getElementById("schedule-status");
  if (!buttons.length || !rows.length || !status) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.getAttribute("data-filter");
      buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));

      let visible = 0;
      rows.forEach((row) => {
        const show = filter === "all" || row.getAttribute("data-category") === filter;
        row.hidden = !show;
        if (show) visible += 1;
      });

      status.textContent = visible === 1 ? "1 atividade exibida" : `${visible} atividades exibidas`;
    });
  });
}

function initCalendarLink() {
  const link = document.getElementById("calendar-link");
  if (!link) return;

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const calendar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Herdeiros do Mato Ralo//Evento//PT-BR",
    "BEGIN:VEVENT",
    "UID:batizado-20261220@herdeiros-do-mato-ralo",
    `DTSTAMP:${stamp}`,
    "DTSTART;VALUE=DATE:20261220",
    "DTEND;VALUE=DATE:20261221",
    "SUMMARY:2º Batizado e Troca de Cordas",
    "LOCATION:Praça Rodrigo Ribeiro\\, S/N - Centro - Nilópolis - RJ",
    "DESCRIPTION:Herdeiros do Mato Ralo. Horários a confirmar.",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");

  link.href = `data:text/calendar;charset=utf-8,${encodeURIComponent(calendar)}`;
}

function initRegistrationForm() {
  const form = document.getElementById("registration-form");
  if (!form) return;

  const fields = {
    participation: document.getElementById("registration-participation"),
    name: document.getElementById("registration-name"),
    phone: document.getElementById("registration-phone"),
    graduation: document.getElementById("registration-graduation"),
  };
  const feedback = document.getElementById("registration-feedback");
  const clearButton = document.getElementById("clear-registration");
  const empty = { participation: "", name: "", phone: "", graduation: "" };

  function errorElement(field) {
    return document.getElementById(`registration-${field}-error`);
  }

  function setError(field, message) {
    const input = fields[field];
    const error = errorElement(field);
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    if (error) {
      error.textContent = message || "";
      error.hidden = !message;
    }
  }

  function readSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(REGISTRATION_KEY) || "null");
      if (!saved || typeof saved !== "object") return { ...empty };
      const data = { ...empty };
      Object.keys(data).forEach((field) => {
        if (typeof saved[field] === "string") data[field] = saved[field].slice(0, 120);
      });
      if (!PARTICIPATION_TYPES.includes(data.participation)) data.participation = "";
      return data;
    } catch {
      return { ...empty };
    }
  }

  function fill(data) {
    Object.entries(data).forEach(([field, value]) => {
      if (fields[field]) fields[field].value = value;
    });
    clearButton.hidden = !data.name;
  }

  Object.keys(fields).forEach((field) => {
    fields[field].addEventListener("input", () => {
      setError(field, "");
      feedback.textContent = "";
      feedback.classList.remove("field-error");
    });
    fields[field].addEventListener("change", () => setError(field, ""));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = {
      participation: fields.participation.value,
      name: fields.name.value.trim(),
      phone: fields.phone.value.trim(),
      graduation: fields.graduation.value.trim(),
    };

    const errors = {};
    if (!PARTICIPATION_TYPES.includes(data.participation)) errors.participation = "Escolha o tipo de participação.";
    if (data.name.length < 3) errors.name = "Informe seu nome completo.";
    if (!/^\d{10,11}$/.test(data.phone.replace(/\D/g, ""))) errors.phone = "Informe um WhatsApp com DDD.";

    Object.keys(fields).forEach((field) => setError(field, errors[field] || ""));

    const firstError = Object.keys(errors)[0];
    if (firstError) {
      fields[firstError].focus();
      return;
    }

    try {
      localStorage.setItem(REGISTRATION_KEY, JSON.stringify(data));
      clearButton.hidden = false;
      feedback.textContent = "Confirmação salva neste dispositivo. Ela não foi enviada à organização.";
      feedback.classList.remove("field-error");
    } catch {
      feedback.textContent = "Não foi possível salvar os dados neste navegador.";
      feedback.classList.add("field-error");
    }
  });

  clearButton.addEventListener("click", () => {
    try {
      localStorage.removeItem(REGISTRATION_KEY);
      fill({ ...empty });
      Object.keys(fields).forEach((field) => setError(field, ""));
      feedback.textContent = "Os dados salvos foram apagados deste dispositivo.";
      feedback.classList.remove("field-error");
    } catch {
      feedback.textContent = "Não foi possível apagar os dados neste navegador.";
      feedback.classList.add("field-error");
    }
  });

  fill(readSaved());
}

function initHeroVideo() {
  const host = document.getElementById("hero-youtube");
  const toggle = document.getElementById("hero-video-toggle");
  const localVideo = document.getElementById("hero-local-video");
  const media = document.querySelector(".hero-media");
  if (!host || !toggle || !localVideo || !media) return;

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let youtubePlayer = null;
  let youtubeActive = false;
  let youtubeStopped = false;
  let youtubeStarted = false;
  let localFailed = false;
  let userPaused = false;
  let isPlaying = false;
  let deadline;

  function updateControl(playing) {
    isPlaying = playing;
    toggle.hidden = motion.matches || (localFailed && !youtubeActive);
    const label = playing ? "Pausar vídeo de fundo" : "Reproduzir vídeo de fundo";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.querySelector("path").setAttribute("d", playing
      ? "M8 5.5h2.5v13H8zm5.5 0H16v13h-2.5z"
      : "m9 5.5 10 6.5-10 6.5z");
  }

  function playLocal() {
    if (motion.matches || userPaused || localFailed || youtubeActive) return;
    localVideo.muted = true;
    void localVideo.play().catch(() => updateControl(false));
  }

  function useLocalVideo() {
    youtubeStopped = true;
    youtubeActive = false;
    window.clearTimeout(deadline);
    host.classList.remove("is-visible");
    try {
      if (youtubePlayer) youtubePlayer.destroy();
    } catch {
      // The external player may already have removed its iframe.
    }
    youtubePlayer = null;
    host.replaceChildren();
    media.classList.add("hero-media-local");
    localVideo.classList.toggle("is-visible", localVideo.readyState >= 2 && !motion.matches);
    updateControl(!localVideo.paused && !localVideo.ended);
    playLocal();
  }

  localVideo.addEventListener("playing", () => {
    if (youtubeActive || motion.matches || userPaused) {
      localVideo.pause();
      return;
    }
    media.classList.add("hero-media-local");
    localVideo.classList.add("is-visible");
    updateControl(true);
  });
  localVideo.addEventListener("pause", () => {
    if (!youtubeActive) updateControl(false);
  });
  localVideo.addEventListener("error", () => {
    localFailed = true;
    localVideo.classList.remove("is-visible");
    if (!youtubeActive) updateControl(false);
  });

  function startYouTube() {
    if (youtubeStarted || youtubeStopped || motion.matches) return;
    if (!/^https?:$/.test(window.location.protocol) || window.location.origin === "null") return;
    youtubeStarted = true;

    const iframe = document.createElement("iframe");
    iframe.title = "Vídeo de fundo: Habana-Malecon: Capoeira al tramonto";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "autoplay; encrypted-media";
    iframe.tabIndex = -1;
    iframe.setAttribute("aria-hidden", "true");
    const params = new URLSearchParams({
      enablejsapi: "1", autoplay: "1", mute: "1", loop: "1",
      playlist: HERO_VIDEO_ID, controls: "0", playsinline: "1",
      rel: "0", disablekb: "1", origin: window.location.origin,
    });
    iframe.src = `https://www.youtube-nocookie.com/embed/${HERO_VIDEO_ID}?${params}`;
    host.appendChild(iframe);
    deadline = window.setTimeout(useLocalVideo, 13000);

    function showYouTube(target) {
      if (youtubeStopped || motion.matches || userPaused) {
        target.pauseVideo();
        return;
      }
      window.clearTimeout(deadline);
      youtubeActive = true;
      localVideo.pause();
      localVideo.classList.remove("is-visible");
      media.classList.remove("hero-media-local");
      host.classList.add("is-visible");
      updateControl(true);
    }

    function createPlayer() {
      if (youtubeStopped || !host.contains(iframe) || !window.YT?.Player) return;
      youtubePlayer = new window.YT.Player(iframe, {
        events: {
          onReady(event) {
            if (youtubeStopped) return;
            event.target.mute();
            if (userPaused || motion.matches) event.target.pauseVideo();
            else if (event.target.getPlayerState() === 1) showYouTube(event.target);
          },
          onStateChange(event) {
            if (youtubeStopped) return;
            if (event.data === 1) showYouTube(event.target);
            else if (event.data === 2 && youtubeActive) updateControl(false);
          },
          onError: useLocalVideo,
          onAutoplayBlocked: useLocalVideo,
        },
      });
    }

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof previous === "function") previous();
        createPlayer();
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = useLocalVideo;
      document.head.appendChild(script);
    }
  }

  toggle.addEventListener("click", () => {
    userPaused = isPlaying;
    if (youtubeActive && youtubePlayer) {
      if (userPaused) youtubePlayer.pauseVideo();
      else youtubePlayer.playVideo();
    } else {
      // A local pause must not be overridden by an embed finishing its load later.
      if (!youtubeStopped) useLocalVideo();
      if (userPaused) localVideo.pause();
      else playLocal();
    }
  });

  motion.addEventListener("change", () => {
    if (motion.matches) {
      useLocalVideo();
      localVideo.pause();
      localVideo.classList.remove("is-visible");
      toggle.hidden = true;
    } else {
      updateControl(false);
      playLocal();
    }
  });

  updateControl(false);
  playLocal();
  startYouTube();
}

function initPage() {
  initImageSlots();
  initMenu();
  initCountdown();
  initScheduleFilters();
  initCalendarLink();
  initRegistrationForm();
  initHeroVideo();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPage, { once: true });
} else {
  initPage();
}
})();

const registrationForm = document.querySelector('#registration-form');

registrationForm.addEventListener('submit', function (event) {
    event.preventDefault();

    // Verifica se todos os campos obrigatórios foram preenchidos
    if (!registrationForm.checkValidity()) {
        registrationForm.reportValidity();
        return;
    }

    // Captura os dados preenchidos
    const formData = new FormData(registrationForm);

    let mensagem = 'Olá! Gostaria de realizar minha inscrição.\n\n';

    formData.forEach((valor, campo) => {
        mensagem += `${campo}: ${valor}\n`;
    });

    // Número do WhatsApp
    const telefone = '5521969895615';

    // Prepara a mensagem
    const url = `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;

    // Abre o WhatsApp com os dados preenchidos
    window.open(url, '_blank');
});
