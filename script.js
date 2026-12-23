(() => {
  const scene = document.getElementById('envelope-scene');
  const stageEl = document.querySelector('.stage');
  const waxSeal = document.getElementById('wax-seal');
  const envelopeWrapper = document.getElementById('envelope-wrapper');
  const letterDeck = document.getElementById('letter-deck');
  const pages = Array.from(document.querySelectorAll('.letter-page'));
  const replayBtn = document.getElementById('replay-btn');
  const secretReplayBtn = document.getElementById('secret-replay-btn');
  const secretLetterScroll = document.getElementById('secret-letter-scroll');
  const finaleHeart = document.getElementById('finale-heart');
  const heartBreakHint = document.getElementById('heart-break-hint');
  const finaleInner = document.querySelector('.page-inner--finale');
  const couponBtn = document.getElementById('coupon-btn');
  const couponBox = document.getElementById('coupon-box');
  const couponCue = document.getElementById('coupon-cue');
  const couponViewIntro = document.getElementById('coupon-view-intro');
  const couponViewForm = document.getElementById('coupon-view-form');
  const wishFooterSlot = document.getElementById('wish-footer-slot');
  const wishTriggerWrap = document.getElementById('wish-trigger-wrap');
  const wishOpenBtn = document.getElementById('wish-open-btn');
  const wishSentNote = document.getElementById('wish-sent-note');
  const wishInput = document.getElementById('wish-input');
  const wishBackBtn = document.getElementById('wish-back-btn');
  const wishSendBtn = document.getElementById('wish-send-btn');
  const waxSealText = document.querySelector('.wax-seal__text');
  const finaleTrashBack = document.getElementById('finale-trash-back');
  const soundToggle = document.getElementById('sound-toggle');
  const fxLayer = document.getElementById('fx-layer') || document.body;

  // Public Google Apps Script Web App URL that forwards the wish to Telegram Bot
  // (BOT_TOKEN and CHAT_ID remain 100% private inside Google Apps Script, never in frontend code)
  const IS_SILENT_PREVIEW = new URLSearchParams(window.location.search).get('silent') === '1';
  const WISH_WEBHOOK_URL = IS_SILENT_PREVIEW
    ? ''
    : 'https://script.google.com/macros/s/AKfycbyuRMTbuC7OG3tiIcFHkmZfqimtwIhpr3-LWJgbHgGh__ytuxN7YsgxEQiOBXyavtfZ/exec';

  const COUPON_PAGE_INDEX = 4;
  const FINALE_PAGE_INDEX = 5;
  const SECRET_PAGE_INDEX = 6;
  const WISH_STORAGE_KEY = 'sasha_ny2027_v3_wish_sent';
  const ENVELOPE_READ_STORAGE_KEY = 'sasha_ny2027_v3_envelope_read';
  const OPEN_COUNT_STORAGE_KEY = 'sasha_ny2027_v3_open_count';
  const RESET_EPOCH_STORAGE_KEY = 'sasha_ny2027_v3_reset_epoch';
  const FOREVER_ANSWER_STORAGE_KEY = 'sasha_ny2027_v3_forever_answer';
  const VISITOR_ID_STORAGE_KEY = 'sasha_ny2027_visitor_id';
  const DEVICE_TOTAL_VISITS_KEY = 'sasha_ny2027_device_total_visits';

  const foreverModal = document.getElementById('forever-modal');
  const foreverButtons = Array.from(document.querySelectorAll('[data-forever-answer]'));
  let isForeverSubmitting = false;
  let foreverAnswered = IS_SILENT_PREVIEW ? false : loadSavedForeverAnswer();

  let isOpen = false;
  let isAnimating = false;
  let isV3IntroGlitch = true;
  let currentIndex = 0;
  let couponActivated = false;
  let wishSent = IS_SILENT_PREVIEW ? false : loadSavedWishState();
  let envelopeRead = IS_SILENT_PREVIEW ? false : loadSavedEnvelopeReadState();
  let hasReportedEntry = false;
  let hasReportedOpen = false;
  let hasReportedFinale = false;
  let hasReportedBreak = false;
  let hasReportedSecret = false;
  let hasReportedClose = false;
  let finaleBroken = false;
  let hasOpenedSecret = false;
  let isDoomedClosing = false;
  let isDestroyed = false;
  let finaleTimers = [];
  let resetPyroFinale = () => {};
  let triggerTreeBurnAndFireworks = () => {};
  let setTrashFirePhase = () => {};
  let triggerTrashCanvasExplosion = () => {};
  let setCountdownGlitchMode = () => {};
  const pageLoadedAtMs = Date.now();
  let openedAtMs = 0;
  let windImpulse = 0;
  let soundEnabled = true;
  let audioCtx = null;
  let rustleBuffer = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let lastFlipAt = 0;

  function getAudioContext() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function getRustleBuffer(ctx) {
    if (rustleBuffer) return rustleBuffer;
    const duration = 0.24;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Smooth brown/pink blend so paper sounds warm & velvety without harsh hiss
      last = (last + 0.16 * white) / 1.16;
      data[i] = last * 2.6;
    }
    rustleBuffer = buffer;
    return rustleBuffer;
  }

  function playPaperRustle(intensity = 1) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getRustleBuffer(ctx);
    src.playbackRate.setValueAtTime(0.92 + Math.random() * 0.16, now);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(1.15, now);
    bandpass.frequency.setValueAtTime(640, now);
    bandpass.frequency.exponentialRampToValueAtTime(1280, now + 0.08);
    bandpass.frequency.exponentialRampToValueAtTime(780, now + 0.2);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2200, now);

    const gain = ctx.createGain();
    const peak = 0.032 * intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.038);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + 0.22);
  }

  function playChime(notes = [523.25, 659.25, 783.99], volumeScale = 1) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    notes.forEach((freq, i) => {
      const now = ctx.currentTime + i * 0.075;

      // Warm celesta fundamental + soft octave shimmer routed through a gentle lowpass filter
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, now);

      const oscMain = ctx.createOscillator();
      const gainMain = ctx.createGain();
      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, now);

      const peak = 0.034 * volumeScale;
      gainMain.gain.setValueAtTime(0.0001, now);
      gainMain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gainMain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

      const oscOver = ctx.createOscillator();
      const gainOver = ctx.createGain();
      oscOver.type = 'sine';
      oscOver.frequency.setValueAtTime(freq * 2, now);
      gainOver.gain.setValueAtTime(0.0001, now);
      gainOver.gain.linearRampToValueAtTime(peak * 0.16, now + 0.014);
      gainOver.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      oscMain.connect(gainMain);
      oscOver.connect(gainOver);
      gainMain.connect(filter);
      gainOver.connect(filter);
      filter.connect(ctx.destination);

      oscMain.start(now);
      oscOver.start(now);
      oscMain.stop(now + 1.0);
      oscOver.stop(now + 0.46);
    });
  }

  function playHeartbreakSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (ctx) {
      const now = ctx.currentTime;
      const crackLen = Math.floor(ctx.sampleRate * 0.09);
      const crackBuf = ctx.createBuffer(1, crackLen, ctx.sampleRate);
      const data = crackBuf.getChannelData(0);
      for (let i = 0; i < crackLen; i++) {
        const env = Math.pow(1 - i / crackLen, 2.4);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = crackBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.2, now);
      bp.frequency.setValueAtTime(1950, now);
      bp.frequency.exponentialRampToValueAtTime(540, now + 0.085);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.095);
    }

    playChime([587.33, 523.25, 440.0, 349.23], 0.92);
  }

  function playEnvelopeRipAndWindSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Thick paper tearing sound (0.0s - 0.44s)
    const ripDur = 0.44;
    const ripLen = Math.floor(ctx.sampleRate * ripDur);
    const ripBuf = ctx.createBuffer(1, ripLen, ctx.sampleRate);
    const ripData = ripBuf.getChannelData(0);
    for (let i = 0; i < ripLen; i++) {
      const t = i / ripLen;
      const grain = 0.45 + 0.55 * Math.abs(Math.sin(t * 78) * Math.cos(t * 131));
      const env = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      ripData[i] = (Math.random() * 2 - 1) * grain * env;
    }

    const ripSrc = ctx.createBufferSource();
    ripSrc.buffer = ripBuf;

    const ripBp = ctx.createBiquadFilter();
    ripBp.type = 'bandpass';
    ripBp.Q.setValueAtTime(1.5, now);
    ripBp.frequency.setValueAtTime(1350, now);
    ripBp.frequency.linearRampToValueAtTime(2350, now + 0.22);
    ripBp.frequency.exponentialRampToValueAtTime(880, now + ripDur);

    const ripGain = ctx.createGain();
    ripGain.gain.setValueAtTime(0.0001, now);
    ripGain.gain.linearRampToValueAtTime(0.075, now + 0.04);
    ripGain.gain.exponentialRampToValueAtTime(0.0001, now + ripDur);

    ripSrc.connect(ripBp);
    ripBp.connect(ripGain);
    ripGain.connect(ctx.destination);
    ripSrc.start(now);
    ripSrc.stop(now + ripDur + 0.02);

    // 2. Cold winter wind gust blowing the torn halves away (0.28s - 1.55s)
    const windDur = 1.28;
    const windLen = Math.floor(ctx.sampleRate * windDur);
    const windBuf = ctx.createBuffer(1, windLen, ctx.sampleRate);
    const windData = windBuf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < windLen; i++) {
      const white = Math.random() * 2 - 1;
      prev = (prev + 0.08 * white) / 1.08;
      windData[i] = prev * 3.2;
    }

    const windStart = now + 0.26;
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuf;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.Q.setValueAtTime(1.8, windStart);
    windBp.frequency.setValueAtTime(290, windStart);
    windBp.frequency.exponentialRampToValueAtTime(590, windStart + 0.42);
    windBp.frequency.exponentialRampToValueAtTime(210, windStart + windDur);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.0001, windStart);
    windGain.gain.linearRampToValueAtTime(0.06, windStart + 0.34);
    windGain.gain.exponentialRampToValueAtTime(0.0001, windStart + windDur);

    windSrc.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(ctx.destination);
    windSrc.start(windStart);
    windSrc.stop(windStart + windDur + 0.02);
  }

  function playTreeFireSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 11.5;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let roar = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = Math.random() * 2 - 1;
      roar = (roar + 0.11 * white) / 1.11;
      const crackle = Math.random() < 0.013 ? (Math.random() * 2 - 1) * 0.92 : 0;
      const env =
        t < 0.05
          ? t / 0.05
          : t < 0.82
            ? 0.9
            : Math.pow(1 - (t - 0.82) / 0.18, 1.4);
      data[i] = (roar * 2.0 + crackle) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1650, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.058, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playTrashIgniteSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 1.68;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = Math.random() * 2 - 1;
      prev = (prev + 0.15 * white) / 1.15;
      const flare = t < 0.18 ? Math.sin((t / 0.18) * Math.PI) * 1.4 : 0.75 * (1 - t * 0.45);
      const crackle = Math.random() < 0.022 ? (Math.random() * 2 - 1) * 0.95 : 0;
      data[i] = (prev * 2.4 * flare + crackle) * Math.min(1, (1 - t) * 3.5);
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(0.9, now);
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1180, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(680, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playTrashPressureSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.86;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(245, now + dur);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.exponentialRampToValueAtTime(1250, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.075, now + dur * 0.92);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  function playTrashExplosionSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Sub-bass shockwave punch
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(165, now);
    subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.56);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.6);

    // 2. Wideband fiery explosion blast roar
    const dur = 1.25;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.18 * white) / 1.18;
      const crack = t < 0.08 ? white * (1 - t / 0.08) * 1.1 : 0;
      const env = Math.pow(1 - t, 1.65);
      data[i] = Math.max(-1, Math.min(1, (brown * 2.8 + crack) * env));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + dur);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);

    // 3. Flying steel shrapnel clatter
    [430, 785, 1320, 1980].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(freq, now + 0.015 * idx);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.82, now + 0.36);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(3.8, now);
      bp.frequency.setValueAtTime(freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.032, now + 0.015 * idx);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(now + 0.015 * idx);
      osc.stop(now + 0.4);
    });
  }

  function playFireworkLaunchSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.6;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(1420, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.024, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playFireworkBurstSound(volume = 1) {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Deep resonant mortar thump
    const boomOsc = ctx.createOscillator();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(128, now);
    boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.36);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.11 * volume, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(now);
    boomOsc.stop(now + 0.4);

    // Shimmering pyrotechnic crackle shower
    const dur = 0.95;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const pop = t < 0.16 ? (1 - t / 0.16) * 0.75 : 0;
      const sparkle = Math.random() < 0.045 * (1 - t * 0.7) ? 0.9 : 0.12;
      const env = Math.pow(1 - t, 1.5);
      data[i] = (Math.random() * 2 - 1) * (pop + sparkle) * env;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(920, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.072 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playTrashOpenSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [520, 790].forEach((freq, idx) => {
      const t0 = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.24, t0 + 0.08);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.036, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    });
  }

  function playTrashPlopSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.11);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
    playPaperRustle(0.55);
  }

  function playTrashLidSlamSound() {
    if (!soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Hollow metal drum body thud
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(196, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(58, now + 0.22);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.11, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.25);

    // 2. Inharmonic steel lid clang partials
    [612, 1085, 1640].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 1 ? 'square' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.28);

      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.Q.setValueAtTime(4.5, now);
      lp.frequency.setValueAtTime(freq, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(i === 1 ? 0.024 : 0.034, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 - i * 0.04);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    // 3. Crisp metallic impact transient
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.8, now);
    bp.frequency.setValueAtTime(2400, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.075, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.09);
  }

  function resetFinaleBreakUI() {
    finaleBroken = false;
    hasOpenedSecret = false;
    if (finaleHeart) {
      finaleHeart.classList.remove('is-broken', 'is-nudge');
      finaleHeart.setAttribute('aria-label', 'Секретное послание');
      finaleHeart.removeAttribute('title');
    }
    if (heartBreakHint) {
      heartBreakHint.classList.remove('is-visible', 'is-nudge');
      heartBreakHint.tabIndex = -1;
    }
    if (replayBtn) {
      replayBtn.classList.remove('is-broken');
      replayBtn.disabled = false;
      replayBtn.removeAttribute('aria-disabled');
      replayBtn.tabIndex = 0;
    }
    if (finaleInner) {
      finaleInner.classList.remove('is-shattering');
    }
  }

  function spawnSealRipple(originX, originY) {
    const ring = document.createElement('span');
    ring.className = 'seal-ripple';
    ring.style.left = `${originX}px`;
    ring.style.top = `${originY}px`;
    fxLayer.appendChild(ring);

    const anim = ring.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.75)', opacity: 0.95 },
        { transform: 'translate(-50%, -50%) scale(2.45)', opacity: 0 }
      ],
      {
        duration: 680,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'forwards'
      }
    );

    anim.onfinish = () => ring.remove();
  }

  function incrementOpenCount() {
    if (IS_SILENT_PREVIEW) return 1;
    try {
      const prev = parseInt(window.localStorage.getItem(OPEN_COUNT_STORAGE_KEY) || '0', 10) || 0;
      const next = prev + 1;
      window.localStorage.setItem(OPEN_COUNT_STORAGE_KEY, String(next));
      return next;
    } catch {
      return 1;
    }
  }

  function resetOpenCount() {
    try {
      window.localStorage.removeItem(OPEN_COUNT_STORAGE_KEY);
    } catch {}
  }

  function formatDurationRu(totalSec) {
    if (totalSec < 60) {
      return `${totalSec} сек`;
    }
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return secs > 0 ? `${mins} мин ${secs} сек` : `${mins} мин`;
  }

  function burstParticles(originX, originY, count = 18, customSymbols = null) {
    const symbols = customSymbols || ['✨', '❄️', '💛', '❤️', '⭐'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'spark-particle';
      el.textContent = symbols[i % symbols.length];
      el.style.left = `${originX}px`;
      el.style.top = `${originY}px`;
      fxLayer.appendChild(el);

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const distance = 65 + Math.random() * 115;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance - 25;
      const rot = (Math.random() - 0.5) * 260;

      const anim = el.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 1 },
          {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.1) rotate(${rot}deg)`,
            opacity: 0
          }
        ],
        {
          duration: 900 + Math.random() * 400,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards'
        }
      );

      anim.onfinish = () => el.remove();
    }
  }

  function updatePagesState() {
    pages.forEach((page, idx) => {
      page.classList.remove('is-active', 'is-flipped');

      if (idx < currentIndex) {
        page.classList.add('is-flipped');
      } else if (idx === currentIndex) {
        page.classList.add('is-active');
      }
    });

    const isSecretPage =
      isV3IntroGlitch || isDestroyed || isDoomedClosing || (isOpen && currentIndex === SECRET_PAGE_INDEX);
    scene.classList.toggle('is-finale', isOpen && currentIndex >= FINALE_PAGE_INDEX);
    scene.classList.toggle('is-secret', isOpen && currentIndex === SECRET_PAGE_INDEX);
    setCountdownGlitchMode(isSecretPage);
  }

  // =========================================================================
  // Detailed Visitor Identification (Device ID, Model, OS, App, GPU, GeoIP)
  // =========================================================================
  const visitorMeta = {
    id: getOrCreateVisitorId(),
    deviceVisits: incrementPermanentDeviceVisits(),
    gpu: detectCleanGpuName(),
    hintModel: '',
    hintPlatform: '',
    hintPlatformVersion: '',
    ip: '',
    city: '',
    region: '',
    country: '',
    isp: ''
  };

  function getOrCreateVisitorId() {
    try {
      const existing = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
      if (existing && /^#[0-9A-Z]{4,6}$/.test(existing)) {
        return existing;
      }
      const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      const bytes = new Uint8Array(4);
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        window.crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      let tag = '#';
      for (let i = 0; i < 4; i++) {
        tag += alphabet[bytes[i] % alphabet.length];
      }
      if (!IS_SILENT_PREVIEW) {
        window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, tag);
      }
      return tag;
    } catch {
      return '#ANON';
    }
  }

  function incrementPermanentDeviceVisits() {
    if (IS_SILENT_PREVIEW) return 1;
    try {
      const prev = parseInt(window.localStorage.getItem(DEVICE_TOTAL_VISITS_KEY) || '0', 10) || 0;
      const next = prev + 1;
      window.localStorage.setItem(DEVICE_TOTAL_VISITS_KEY, String(next));
      return next;
    } catch {
      return 1;
    }
  }

  function detectCleanGpuName() {
    try {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      const gl =
        c.getContext('webgl', { powerPreference: 'low-power' }) ||
        c.getContext('experimental-webgl');
      if (!gl) return '';
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      let raw = String(
        (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) || ''
      ).trim();
      if (!raw) return '';
      const angleMatch = raw.match(/^ANGLE\s*\([^,]+,\s*([^,)]+)/i);
      if (angleMatch && angleMatch[1]) {
        raw = angleMatch[1].trim();
      }
      raw = raw
        .replace(/\s+Direct3D\d*.*$/i, '')
        .replace(/\s+OpenGL.*$/i, '')
        .replace(/\s+\(0x[0-9a-f]+\).*$/i, '')
        .replace(/\/PCIe.*$/i, '')
        .replace(/\s+vs_\d+_\d+.*$/i, '')
        .trim();
      return raw.slice(0, 48);
    } catch {
      return '';
    }
  }

  function guessIphoneSeries(shortPx, longPx, dpr) {
    const key = `${shortPx}x${longPx}@${Math.round(dpr)}`;
    const map = {
      '320x568@2': 'SE 1 / 5s',
      '375x667@2': 'SE / 7 / 8',
      '414x736@3': '7/8 Plus',
      '375x812@3': 'X / XS / 11 Pro / mini',
      '414x896@2': '11 / XR',
      '414x896@3': '11 Pro Max / XS Max',
      '390x844@3': '12 / 13 / 14 / 16e',
      '428x926@3': '12–13 Pro Max / 14 Plus',
      '393x852@3': '14 Pro / 15 / 15 Pro / 16',
      '430x932@3': '14–15 Pro Max / 15–16 Plus',
      '402x874@3': '16 Pro',
      '440x956@3': '16 Pro Max'
    };
    return map[key] || '';
  }

  function cleanAndroidModel(rawModel) {
    const m = String(rawModel || '')
      .replace(/Build\/.*$/i, '')
      .replace(/\bwv\b/gi, '')
      .trim();
    if (!m || /^(K|Mobile|Linux|Android|U|[a-z]{2}-[a-z]{2})$/i.test(m)) return '';
    if (/^SM-/i.test(m)) return `Samsung ${m}`;
    if (/^(21|22|23|24|25)\d{3}[A-Z0-9]+$/i.test(m)) return `Xiaomi/Redmi (${m})`;
    if (/^RMX/i.test(m)) return `Realme ${m}`;
    if (/^CPH/i.test(m)) return `OPPO/OnePlus ${m}`;
    return m.slice(0, 42);
  }

  function detectHardwareAndOsLine() {
    const ua = navigator.userAgent || '';
    const sw = Math.min(window.screen.width || 0, window.screen.height || 0);
    const sh = Math.max(window.screen.width || 0, window.screen.height || 0);
    const dpr = Number((window.devicePixelRatio || 1).toFixed(2));
    const screenTag = `${sw}×${sh} (@${dpr}x)`;

    if (/iPhone/i.test(ua)) {
      const iosMatch = ua.match(/CPU (?:iPhone )?OS (\d+_[0-9_]+)/i);
      const iosVer = iosMatch ? `iOS ${iosMatch[1].replace(/_/g, '.')}` : 'iOS';
      const series = guessIphoneSeries(sw, sh, dpr);
      return series
        ? `📱 iPhone (${iosVer} · ${series}) · ${screenTag}`
        : `📱 iPhone (${iosVer}) · ${screenTag}`;
    }

    if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      const ipadMatch = ua.match(/OS (\d+_[0-9_]+)/i);
      const ipadVer = ipadMatch ? `iPadOS ${ipadMatch[1].replace(/_/g, '.')}` : 'iPadOS';
      return `📱 iPad (${ipadVer}) · ${screenTag}`;
    }

    if (/Android/i.test(ua)) {
      const andMatch = ua.match(/Android\s+([0-9.]+)/i);
      let andVer = andMatch ? `Android ${andMatch[1]}` : 'Android';
      if (visitorMeta.hintPlatformVersion) {
        const major = visitorMeta.hintPlatformVersion.split('.')[0];
        if (major && Number(major) > 0) andVer = `Android ${major}`;
      }
      let model = cleanAndroidModel(visitorMeta.hintModel);
      if (!model) {
        const uaModelMatch = ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/|\))/i);
        if (uaModelMatch) model = cleanAndroidModel(uaModelMatch[1]);
      }
      return model
        ? `📱 ${model} (${andVer}) · ${screenTag}`
        : `📱 Android-смартфон (${andVer}) · ${screenTag}`;
    }

    if (/Windows/i.test(ua)) {
      let winLabel = 'Windows';
      if (visitorMeta.hintPlatformVersion) {
        const major = parseInt(visitorMeta.hintPlatformVersion.split('.')[0], 10);
        if (major >= 13) winLabel = 'Windows 11';
        else if (major > 0) winLabel = 'Windows 10';
      } else if (/Windows NT 10\.0/i.test(ua)) {
        winLabel = 'Windows 10/11';
      }
      return `💻 ПК (${winLabel}) · ${screenTag}`;
    }

    if (/Macintosh|Mac OS/i.test(ua)) {
      return `💻 Mac (macOS) · ${screenTag}`;
    }

    if (/Linux/i.test(ua)) {
      return `💻 Linux · ${screenTag}`;
    }

    return `🌐 Устройство · ${screenTag}`;
  }

  function detectBrowserAndSourceLine() {
    const ua = navigator.userAgent || '';
    let app = '';
    if (
      /Telegram/i.test(ua) ||
      typeof window.TelegramWebviewProxy !== 'undefined' ||
      typeof window.TelegramWebview !== 'undefined'
    ) {
      app = 'Telegram (встроенный браузер)';
    } else if (/VKAndroidApp|VKClient/i.test(ua)) {
      app = 'VK (встроенный браузер)';
    } else if (/Instagram/i.test(ua)) {
      app = 'Instagram';
    } else if (/WhatsApp/i.test(ua)) {
      app = 'WhatsApp';
    }

    let browser = 'Браузер';
    if (/YaBrowser\//i.test(ua)) browser = 'Яндекс Браузер';
    else if (/Edg\//i.test(ua) || /EdgiOS\//i.test(ua) || /EdgA\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua) || /OPT\//i.test(ua)) browser = 'Opera';
    else if (/SamsungBrowser\//i.test(ua)) browser = 'Samsung Internet';
    else if (/FxiOS\//i.test(ua) || /Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/CriOS\//i.test(ua)) browser = 'Chrome (iOS)';
    else if (/Chrome\//i.test(ua)) browser = /\bwv\b/i.test(ua) ? 'Android WebView' : 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    let refTag = '';
    try {
      if (document.referrer) {
        const refHost = new URL(document.referrer).hostname.replace(/^www\./i, '');
        if (refHost && refHost !== window.location.hostname) {
          refTag = ` · переход с ${refHost}`;
        }
      }
    } catch {}

    return app ? `${app} · ${browser}${refTag}` : `${browser}${refTag}`;
  }

  function detectTimezoneAndSystemLine() {
    let tz = '';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {}
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const absH = Math.floor(Math.abs(offsetMin) / 60);
    const absM = Math.abs(offsetMin) % 60;
    const utcTag = absM ? `UTC${sign}${absH}:${String(absM).padStart(2, '0')}` : `UTC${sign}${absH}`;
    const lang = navigator.language || '';
    const cores = navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} ядер` : '';
    const ram = navigator.deviceMemory ? `${navigator.deviceMemory} ГБ ОЗУ` : '';
    const hwParts = [visitorMeta.gpu ? `GPU: ${visitorMeta.gpu}` : '', cores, ram].filter(Boolean);
    const tzPart = tz ? `${tz} (${utcTag})` : utcTag;
    const sysLine = `🕰 Пояс: ${tzPart}${lang ? ` · ${lang}` : ''}`;
    return hwParts.length > 0 ? `⚙️ ${hwParts.join(' · ')}\n${sysLine}` : sysLine;
  }

  function formatGeoBlock(compact = false) {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const netType = conn && conn.effectiveType ? String(conn.effectiveType).toUpperCase() : '';

    if (!visitorMeta.ip) {
      return netType ? `🌐 IP: не определён · Сеть: ${netType}` : '🌐 IP: скрыт / не определён';
    }

    const locParts = [];
    if (visitorMeta.city) locParts.push(visitorMeta.city);
    if (visitorMeta.region && visitorMeta.region !== visitorMeta.city) {
      locParts.push(visitorMeta.region);
    }
    const countrySuffix = visitorMeta.country ? ` (${visitorMeta.country})` : '';
    const locText = locParts.length > 0 ? `${locParts.join(', ')}${countrySuffix}` : visitorMeta.country || 'Локация';
    const ispText = visitorMeta.isp ? ` · ${visitorMeta.isp}` : '';
    const netText = netType ? ` · ${netType}` : '';

    if (compact) {
      return `📍 ${locText}${ispText} · IP: ${visitorMeta.ip}`;
    }
    return `📍 ${locText}${ispText}\n🌐 IP: ${visitorMeta.ip}${netText}`;
  }

  function fetchJsonWithTimeout(url, timeoutMs) {
    return new Promise((resolve, reject) => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = window.setTimeout(() => {
        if (ctrl) ctrl.abort();
        reject(new Error('timeout'));
      }, timeoutMs);

      fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error('http'))))
        .then((json) => {
          window.clearTimeout(timer);
          resolve(json);
        })
        .catch((err) => {
          window.clearTimeout(timer);
          reject(err);
        });
    });
  }

  const visitorClientHintsPromise = (() => {
    try {
      if (
        navigator.userAgentData &&
        typeof navigator.userAgentData.getHighEntropyValues === 'function'
      ) {
        return Promise.race([
          navigator.userAgentData
            .getHighEntropyValues(['model', 'platform', 'platformVersion'])
            .then((vals) => {
              if (vals) {
                if (vals.model) visitorMeta.hintModel = String(vals.model);
                if (vals.platform) visitorMeta.hintPlatform = String(vals.platform);
                if (vals.platformVersion) {
                  visitorMeta.hintPlatformVersion = String(vals.platformVersion);
                }
              }
            })
            .catch(() => {}),
          new Promise((r) => window.setTimeout(r, 400))
        ]);
      }
    } catch {}
    return Promise.resolve();
  })();

  const visitorGeoPromise = (() => {
    if (!WISH_WEBHOOK_URL) return Promise.resolve();
    return fetchJsonWithTimeout('https://ipwho.is/?lang=ru', 1100)
      .then((d) => {
        if (!d || d.success === false || !d.ip) throw new Error('ipwho_empty');
        visitorMeta.ip = String(d.ip);
        visitorMeta.city = String(d.city || '');
        visitorMeta.region = String(d.region || '');
        visitorMeta.country = String(d.country_code || d.country || '');
        visitorMeta.isp = String((d.connection && (d.connection.isp || d.connection.org)) || '');
      })
      .catch(() =>
        fetchJsonWithTimeout('https://ipinfo.io/json', 1100).then((d) => {
          if (!d || !d.ip) throw new Error('ipinfo_empty');
          visitorMeta.ip = String(d.ip);
          visitorMeta.city = String(d.city || '');
          visitorMeta.region = String(d.region || '');
          visitorMeta.country = String(d.country || '');
          visitorMeta.isp = String(d.org || '').replace(/^AS\d+\s+/i, '');
        })
      )
      .catch(() =>
        fetchJsonWithTimeout('https://api.db-ip.com/v2/free/self', 1100).then((d) => {
          if (!d || !d.ipAddress) return;
          visitorMeta.ip = String(d.ipAddress);
          visitorMeta.city = String(d.city || '');
          visitorMeta.region = String(d.stateProv || '');
          visitorMeta.country = String(d.countryCode || '');
        })
      )
      .catch(() => {});
  })();

  const visitorEnrichPromise = Promise.all([visitorClientHintsPromise, visitorGeoPromise]);

  function detectDeviceLabel(mode = 'compact') {
    const hwLine = detectHardwareAndOsLine();
    const srcLine = detectBrowserAndSourceLine();
    const idLine = `🆔 Устройство: ${visitorMeta.id} (вход с него: ${visitorMeta.deviceVisits}-й)`;

    if (mode === 'full') {
      return [
        idLine,
        hwLine,
        `🧭 Откуда: ${srcLine}`,
        formatGeoBlock(false),
        detectTimezoneAndSystemLine()
      ].join('\n');
    }

    return [`🆔 ${visitorMeta.id} · ${hwLine}`, `🧭 ${srcLine} · ${formatGeoBlock(true)}`].join(
      '\n'
    );
  }

  function loadSavedWishState() {
    try {
      return window.localStorage.getItem(WISH_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function saveWishState(sent) {
    if (IS_SILENT_PREVIEW) return;
    try {
      if (sent) {
        window.localStorage.setItem(WISH_STORAGE_KEY, '1');
      } else {
        window.localStorage.removeItem(WISH_STORAGE_KEY);
      }
    } catch {}
  }

  function loadSavedEnvelopeReadState() {
    try {
      return window.localStorage.getItem(ENVELOPE_READ_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function saveEnvelopeReadState(read) {
    if (IS_SILENT_PREVIEW) return;
    try {
      if (read) {
        window.localStorage.setItem(ENVELOPE_READ_STORAGE_KEY, '1');
      } else {
        window.localStorage.removeItem(ENVELOPE_READ_STORAGE_KEY);
      }
    } catch {}
  }

  function applyEnvelopePostreadUI() {
    scene.classList.toggle('is-postread', envelopeRead);
    if (waxSealText) {
      waxSealText.textContent = envelopeRead ? 'Перечитать' : 'Открыть';
    }
  }

  function applySavedWishUI() {
    if (wishSent) {
      couponActivated = true;
      if (couponBox) {
        couponBox.classList.add('is-activated');
      }
      if (couponBtn) {
        couponBtn.disabled = false;
        couponBtn.classList.remove('is-disabled', 'is-shake');
        couponBtn.classList.add('is-done');
        couponBtn.removeAttribute('aria-disabled');
        couponBtn.textContent = 'Купон активирован ❤️';
      }
      if (wishOpenBtn) {
        wishOpenBtn.disabled = false;
        wishOpenBtn.classList.remove('is-disabled', 'is-shake');
        wishOpenBtn.removeAttribute('aria-disabled');
      }
      if (wishTriggerWrap) {
        wishTriggerWrap.classList.remove('is-visible');
      }
      if (wishFooterSlot) {
        wishFooterSlot.classList.remove('is-collapsed');
        wishFooterSlot.classList.add('is-open');
      }
      if (wishSentNote) {
        wishSentNote.classList.add('is-visible');
      }
      return;
    }

    if (couponBtn) {
      couponBtn.disabled = false;
      couponBtn.classList.remove('is-done', 'is-shake', 'is-disabled');
      couponBtn.removeAttribute('aria-disabled');
      couponBtn.textContent = 'Активировать купон ✨';
    }
    if (couponBox) {
      couponBox.classList.remove('is-activated');
    }
    if (wishOpenBtn) {
      wishOpenBtn.disabled = false;
      wishOpenBtn.classList.remove('is-shake', 'is-disabled');
      wishOpenBtn.removeAttribute('aria-disabled');
    }
    if (wishTriggerWrap) {
      wishTriggerWrap.classList.remove('is-visible');
    }
    if (wishFooterSlot) {
      wishFooterSlot.classList.remove('is-open', 'is-collapsed');
    }
    if (wishSentNote) {
      wishSentNote.classList.remove('is-visible');
    }
  }

  function nudgeCoupon() {
    let targetBtn = couponBtn;
    let message = 'Сначала активируй купон ↑';

    if (couponActivated && !wishSent) {
      const formOpen = !couponViewForm.classList.contains('is-hidden');
      targetBtn = formOpen ? wishSendBtn : wishOpenBtn;
      message = formOpen
        ? 'Введи и отправь желание, чтобы перелистнуть дальше ↑'
        : 'Теперь напиши и отправь желание ↓';
    }

    targetBtn.classList.remove('is-shake');
    void targetBtn.offsetWidth;
    targetBtn.classList.add('is-shake');
    if (couponCue) {
      couponCue.textContent = message;
      couponCue.classList.remove('is-ready');
    }
    playChime([392.0, 349.23]);
  }

  function loadSavedForeverAnswer() {
    try {
      return Boolean(window.localStorage.getItem(FOREVER_ANSWER_STORAGE_KEY));
    } catch {
      return false;
    }
  }

  function saveForeverAnswerState(answerText) {
    if (IS_SILENT_PREVIEW) return;
    try {
      if (answerText) {
        window.localStorage.setItem(FOREVER_ANSWER_STORAGE_KEY, answerText);
      } else {
        window.localStorage.removeItem(FOREVER_ANSWER_STORAGE_KEY);
      }
    } catch {}
  }

  function openForeverModal() {
    if (!foreverModal || foreverAnswered || !isOpen || isAnimating) return;
    isForeverSubmitting = false;
    foreverButtons.forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove('is-selected');
    });
    foreverModal.classList.remove('is-closing');
    foreverModal.classList.add('is-visible');
    foreverModal.setAttribute('aria-hidden', 'false');
    playChime([523.25, 659.25, 783.99], 0.72);
  }

  function closeForeverModal() {
    if (!foreverModal) return;
    foreverModal.classList.add('is-closing');
    foreverModal.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      foreverModal.classList.remove('is-visible', 'is-closing');
    }, 360);
  }

  function sendForeverAnswerToTelegram(answerText) {
    if (!WISH_WEBHOOK_URL) return Promise.resolve(true);
    const emoji = answerText === 'Конечно' ? '❤️' : answerText === 'Мб' ? '🤔' : '💔';
    const nowStr = new Date().toLocaleString('ru-RU');
    const device = detectDeviceLabel('full');
    const sentAt = `${nowStr}\n${device}`;
    const statusTitle = `💌 Ответ Саши на вопрос «Что бы ни было, вместе навсегда?»:\n\n${emoji} Ответ: «${answerText}»`;
    const payload = JSON.stringify({
      type: 'status',
      text: `${statusTitle}\n\n🕒 ${sentAt}`,
      wish: `[Финальный вопрос v3] «Что бы ни было, вместе навсегда?» → ${emoji} ${answerText}`,
      device,
      source: 'Открытка для Саши · 2027 (v3)',
      sentAt
    });

    return fetch(WISH_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload
    }).catch(() => {});
  }

  function initForeverModal() {
    if (!foreverModal) return;
    foreverButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isForeverSubmitting) return;
        const answerText = btn.getAttribute('data-forever-answer') || '';
        if (!answerText) return;

        isForeverSubmitting = true;
        foreverAnswered = true;
        saveForeverAnswerState(answerText);
        btn.classList.add('is-selected');
        foreverButtons.forEach((b) => {
          b.disabled = true;
        });

        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;

        if (answerText === 'Конечно') {
          playChime([523.25, 659.25, 783.99, 1046.5], 0.92);
          burstParticles(cx, cy, 22, ['❤️', '✨', '💛', '⭐']);
        } else if (answerText === 'Мб') {
          playChime([523.25, 659.25], 0.68);
          burstParticles(cx, cy, 12, ['✨', '❄️']);
        } else {
          playChime([440.0, 392.0], 0.62);
        }

        sendForeverAnswerToTelegram(answerText);

        window.setTimeout(() => {
          closeForeverModal();
        }, 260);
      });
    });
  }

  function resetAllLocalProgress() {
    saveWishState(false);
    saveEnvelopeReadState(false);
    saveForeverAnswerState('');
    foreverAnswered = false;
    isForeverSubmitting = false;
    if (foreverModal) {
      foreverModal.classList.remove('is-visible', 'is-closing');
      foreverModal.setAttribute('aria-hidden', 'true');
    }
    resetOpenCount();
    couponActivated = false;
    wishSent = false;
    envelopeRead = false;
    if (!isOpen) {
      hasReportedEntry = false;
      hasReportedOpen = false;
      openedAtMs = 0;
    } else if (!openedAtMs) {
      openedAtMs = Date.now();
    }
    hasReportedFinale = false;
    hasReportedBreak = false;
    hasReportedSecret = false;
    hasReportedClose = false;
    isDoomedClosing = false;
    isDestroyed = false;
    finaleTimers.forEach((id) => window.clearTimeout(id));
    finaleTimers = [];
    scene.classList.remove(
      'is-doomed-close',
      'is-ripping',
      'is-gone',
      'is-trash-open',
      'is-trash-burning',
      'is-trash-closed',
      'is-trash-pressurized',
      'is-trash-exploded',
      'is-trash-impact',
      'is-trash-gulp',
      'is-dumping-shots'
    );
    if (stageEl) {
      stageEl.classList.remove('is-blast-shake');
    }
    resetPyroFinale();
    resetFinaleBreakUI();
    if (secretLetterScroll) {
      secretLetterScroll.scrollTop = 0;
    }
    setCountdownGlitchMode(false);
    applyEnvelopePostreadUI();

    couponBox.classList.remove('is-activated');
    couponBtn.disabled = false;
    couponBtn.classList.remove('is-done', 'is-shake', 'is-disabled');
    couponBtn.removeAttribute('aria-disabled');
    couponBtn.textContent = 'Активировать купон ✨';
    wishInput.value = '';
    toggleWishForm(false);
    if (wishOpenBtn) {
      wishOpenBtn.disabled = false;
      wishOpenBtn.classList.remove('is-shake', 'is-disabled');
      wishOpenBtn.removeAttribute('aria-disabled');
    }
    wishTriggerWrap.classList.remove('is-visible');
    if (wishFooterSlot) {
      wishFooterSlot.classList.remove('is-open', 'is-collapsed');
    }
    if (wishSentNote) {
      wishSentNote.classList.remove('is-visible');
    }
    if (couponCue) {
      couponCue.textContent = '';
      couponCue.classList.remove('is-ready');
    }
  }

  // Sync with remote reset triggered from the Telegram Bot button
  async function syncRemoteResetEpoch() {
    if (!WISH_WEBHOOK_URL) return;
    try {
      const res = await fetch(WISH_WEBHOOK_URL, { method: 'GET', cache: 'no-store' });
      if (!res.ok) return;
      const info = await res.json();
      if (!info || !info.resetEpoch) return;

      const remoteEpoch = String(info.resetEpoch);
      const localEpoch = window.localStorage.getItem(RESET_EPOCH_STORAGE_KEY);
      if (localEpoch === null) {
        // First visit on this device — simply store baseline epoch without interrupting the v3 intro!
        window.localStorage.setItem(RESET_EPOCH_STORAGE_KEY, remoteEpoch);
        return;
      }
      if (localEpoch !== remoteEpoch) {
        window.localStorage.setItem(RESET_EPOCH_STORAGE_KEY, remoteEpoch);
        if (isV3IntroGlitch || isAnimating) {
          // Intro rewind is currently playing: clear saved storage flags quietly without killing timers!
          saveWishState(false);
          saveEnvelopeReadState(false);
          saveForeverAnswerState('');
          foreverAnswered = false;
          isForeverSubmitting = false;
          envelopeRead = false;
          resetOpenCount();
        } else {
          resetAllLocalProgress();
        }
      }
    } catch {}
  }

  function notifyStatusSilently(statusTitle, fallbackLabel, eventType = 'status') {
    if (!WISH_WEBHOOK_URL) return;
    const nowStr = new Date().toLocaleString('ru-RU');
    const device = detectDeviceLabel(eventType === 'open' ? 'full' : 'compact');
    const sentAt = `${nowStr}\n${device}`;
    const payload = JSON.stringify({
      type: eventType,
      text: `${statusTitle}\n\n🕒 ${sentAt}`,
      wish: fallbackLabel,
      device,
      source: 'Открытка для Саши · 2027 (v3)',
      sentAt
    });

    fetch(WISH_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload
    }).catch(() => {});
  }

  function openEnvelope() {
    if (isOpen || isAnimating || isDestroyed) return;
    isOpen = true;
    isAnimating = true;
    currentIndex = 0;
    lastFlipAt = Date.now();
    updatePagesState();

    scene.classList.remove('is-closing', 'is-sealing', 'is-resetting');
    scene.classList.add('is-open', 'is-opening');

    const rect = waxSeal.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    spawnSealRipple(centerX, centerY);
    burstParticles(centerX, centerY, 22);
    windImpulse = 0.85;
    playPaperRustle(1.15);
    playChime([523.25, 659.25, 783.99, 1046.5], 0.95);

    openedAtMs = Date.now();
    hasReportedClose = false;

    if (!hasReportedOpen) {
      hasReportedOpen = true;
      const openCount = incrementOpenCount();
      if (openCount >= 2) {
        notifyStatusSilently(
          `🔁 Саша снова открыла открытку перечитать (уже ${openCount}-й раз)!`,
          `[Повторное чтение] Саша снова открыла открытку (уже ${openCount}-й раз)! 🔁`,
          'open'
        );
      } else {
        notifyStatusSilently(
          '🔓 Саша только что открыла новогодний конверт!',
          '[Статус] Саша только что открыла конверт! 🔓',
          'open'
        );
      }
    }

    window.setTimeout(() => {
      scene.classList.remove('is-opening');
      isAnimating = false;
    }, 660);
  }

  function closeEnvelope() {
    if (!isOpen || isAnimating) return;
    isAnimating = true;

    pages.forEach((p) => p.classList.remove('is-v3-revealed'));
    if (finaleHeart) {
      finaleHeart.classList.remove('is-v3-healed');
    }
    if (foreverModal && foreverModal.classList.contains('is-visible')) {
      closeForeverModal();
    }

    const finishedReading = currentIndex >= FINALE_PAGE_INDEX || (couponActivated && wishSent);
    if (finishedReading) {
      envelopeRead = true;
      saveEnvelopeReadState(true);
      applyEnvelopePostreadUI();
    }

    if (!hasReportedClose) {
      hasReportedClose = true;
      const startRef = openedAtMs || pageLoadedAtMs;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startRef) / 1000));
      const durationStr = formatDurationRu(elapsedSec);
      const readSummary =
        currentIndex === SECRET_PAGE_INDEX
          ? '💔 Саша дочитала секретную страницу и сложила открытку в конверт!'
          : currentIndex >= FINALE_PAGE_INDEX
            ? '✉️ Саша дочитала и сложила основную открытку в конверт!'
            : '✉️ Саша сложила основную открытку обратно в конверт!';
      notifyStatusSilently(
        `${readSummary}\n\n⏱ Время в открытке: ${durationStr}`,
        `[Статус] ${readSummary} (⏱ Время в открытке: ${durationStr})`,
        'status'
      );
    }

    // Phase 1 (0–320ms): active card shrinks & tucks inside rising pocket while flap stays open behind
    scene.classList.remove('is-opening', 'is-open', 'is-sealing', 'is-finale', 'is-secret');
    scene.classList.add('is-closing');
    playPaperRustle(1.05);
    playChime([659.25, 523.25], 0.85);

    // Phase 2 (320–720ms): card is inside pocket, bring flap to front & fold shut + stamp wax seal
    window.setTimeout(() => {
      scene.classList.add('is-sealing');
    }, 320);

    // Silent reset once envelope is completely sealed
    window.setTimeout(() => {
      scene.classList.add('is-resetting');
      scene.classList.remove('is-closing', 'is-sealing');
      isOpen = false;
      currentIndex = 0;
      resetFinaleBreakUI();
      if (secretLetterScroll) {
        secretLetterScroll.scrollTop = 0;
      }
      updatePagesState();
      void scene.offsetHeight;

      requestAnimationFrame(() => {
        scene.classList.remove('is-resetting');
        isAnimating = false;

        if (envelopeRead && waxSeal) {
          const rect = waxSeal.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          spawnSealRipple(cx, cy);
          burstParticles(cx, cy, 14, ['❤️', '✨', '🤍', '⭐']);
        }
      });
    }, 780);
  }

  function closeAndRipEnvelope() {
    if (!isOpen || isAnimating || isDestroyed) return;
    isAnimating = true;
    isDoomedClosing = true;

    envelopeRead = true;
    saveEnvelopeReadState(true);

    if (!hasReportedClose) {
      hasReportedClose = true;
      const startRef = openedAtMs || pageLoadedAtMs;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startRef) / 1000));
      const durationStr = formatDurationRu(elapsedSec);
      notifyStatusSilently(
        `💔 Саша дочитала секретную страницу и нажала «Сложить в конверт» — конверт разорвался и улетел в мусорку!\n\n⏱ Время в открытке: ${durationStr}`,
        `[Финал] Саша закрыла секретную страницу — конверт разорвался и улетел в мусорку 🗑️💔 (⏱ ${durationStr})`,
        'status'
      );
    }

    // Stage 1 (0–800ms): torn secret letter folds inside pocket & 3D flap seals shut
    scene.classList.remove('is-opening', 'is-open', 'is-sealing', 'is-finale', 'is-secret');
    scene.classList.add('is-closing', 'is-doomed-close');
    playPaperRustle(1.08);
    playChime([440.0, 349.23], 0.8);

    window.setTimeout(() => {
      scene.classList.add('is-sealing');
    }, 320);

    // Stage 2 (800–2300ms): sealed envelope trembles, rips in half, trash can opens, halves plunge in & lid slams shut
    const stage2Timer = window.setTimeout(() => {
      isOpen = false;
      scene.classList.remove('is-closing', 'is-sealing', 'is-doomed-close');
      scene.classList.add('is-ripping');
      updatePagesState();

      // 1. Envelope cracks & rips open down the middle + Christmas tree catches fire
      const ripTimer = window.setTimeout(() => {
        playEnvelopeRipAndWindSound();
        triggerTreeBurnAndFireworks();
        const envRect = envelopeWrapper.getBoundingClientRect();
        const cx = envRect.left + envRect.width / 2;
        const cy = envRect.top + envRect.height / 2;
        burstParticles(cx, cy - 42, 8, ['💔', '🥀', '❄️']);
        burstParticles(cx, cy + 4, 10, ['💔', '🥀', '✨', '❄️']);
        burstParticles(cx, cy + 48, 8, ['🥀', '❄️', '💔']);
      }, 220);

      // 2. Trash can rises underneath the ripped halves & flips its lid wide open
      const trashOpenTimer = window.setTimeout(() => {
        scene.classList.add('is-trash-open');
        playTrashOpenSound();
      }, 360);

      // 3. Left & Right ripped halves plop down inside the open metal bin
      const pulseTrashGulp = () => {
        scene.classList.remove('is-trash-gulp');
        void scene.offsetWidth;
        scene.classList.add('is-trash-gulp');
        playTrashPlopSound();
      };

      const plopLeftTimer = window.setTimeout(pulseTrashGulp, 1140);
      const plopRightTimer = window.setTimeout(pulseTrashGulp, 1240);

      // 4. All 4 chat screenshots cascade onto screen above the open Trash Can, hold clearly, then dive in one-by-one
      const shotsStartTimer = window.setTimeout(() => {
        scene.classList.add('is-dumping-shots');
        [0, 110, 220, 330].forEach((delayMs, idx) => {
          const popTimer = window.setTimeout(() => {
            playPaperRustle(0.5);
            playChime([523.25 - idx * 32], 0.35);
          }, delayMs);
          finaleTimers.push(popTimer);
        });
      }, 1260);

      const shotPlop4 = window.setTimeout(pulseTrashGulp, 3340);
      const shotPlop3 = window.setTimeout(pulseTrashGulp, 3530);
      const shotPlop2 = window.setTimeout(pulseTrashGulp, 3720);
      const shotPlop1 = window.setTimeout(pulseTrashGulp, 3920);

      // 4b. 5th featured screenshot ("никогда не говори никогда") pops center-stage, holds ~4.1s readable, then plunges in!
      const shot5PopTimer = window.setTimeout(() => {
        playPaperRustle(0.68);
        playChime([392.0, 311.13], 0.52);
      }, 3980);

      const shotPlop5 = window.setTimeout(pulseTrashGulp, 8630);

      // 5. Everything inside the open Trash Can erupts into roaring flames!
      const burnTrashTimer = window.setTimeout(() => {
        scene.classList.remove('is-trash-gulp', 'is-dumping-shots');
        scene.classList.add('is-trash-burning');
        setTrashFirePhase('burning');
        playTrashIgniteSound();

        if (finaleTrashBack) {
          const tRect = finaleTrashBack.getBoundingClientRect();
          burstParticles(
            tRect.left + tRect.width * 0.5,
            tRect.top + tRect.height * 0.34,
            14,
            ['🔥', '✨', '💨']
          );
        }
      }, 8780);

      // 6. Lid slams shut on the blazing fire -> bin glows red-hot, bulges & rattles under pressure!
      const slamTimer = window.setTimeout(() => {
        scene.classList.remove('is-trash-open', 'is-trash-burning');
        scene.classList.add('is-trash-closed', 'is-trash-pressurized');
        setTrashFirePhase('pressurized');
        playTrashLidSlamSound();
        playTrashPressureSound();
      }, 10430);

      // 7. KABOOM! The pressurized Trash Can explodes into flying metal shrapnel!
      const explodeTimer = window.setTimeout(() => {
        windImpulse = 7.4;
        setTrashFirePhase('none');
        scene.classList.remove('is-trash-closed', 'is-trash-pressurized');
        scene.classList.add('is-trash-exploded');
        playTrashExplosionSound();
        triggerTrashCanvasExplosion();

        if (stageEl) {
          stageEl.classList.remove('is-blast-shake');
          void stageEl.offsetWidth;
          stageEl.classList.add('is-blast-shake');
          const clearShakeTimer = window.setTimeout(() => {
            stageEl.classList.remove('is-blast-shake');
          }, 580);
          finaleTimers.push(clearShakeTimer);
        }

        if (finaleTrashBack) {
          const tRect = finaleTrashBack.getBoundingClientRect();
          const tx = tRect.left + tRect.width * 0.5;
          const ty = tRect.top + tRect.height * 0.52;
          burstParticles(tx, ty, 24, ['💥', '🔥', '💨', '💔', '✨']);
        }
      }, 11320);

      // 8. Finalize destroyed scene state once metal shards have blasted off-screen
      const goneTimer = window.setTimeout(() => {
        isDoomedClosing = false;
        isDestroyed = true;
        isAnimating = false;
        scene.classList.remove('is-ripping');
        scene.classList.add('is-gone');
        updatePagesState();
      }, 12420);

      finaleTimers.push(
        ripTimer,
        trashOpenTimer,
        plopLeftTimer,
        plopRightTimer,
        shotsStartTimer,
        shotPlop4,
        shotPlop3,
        shotPlop2,
        shotPlop1,
        shot5PopTimer,
        shotPlop5,
        burnTrashTimer,
        slamTimer,
        explodeTimer,
        goneTimer
      );
    }, 800);

    finaleTimers.push(stage2Timer);
  }

  function goToPage(index, allowSecret = false) {
    if (!isOpen || isAnimating) return;
    if (index < 0 || index >= pages.length || index === currentIndex) return;
    // Once Secret Page 7 is open, there is no going back — only folding into the envelope
    if (currentIndex === SECRET_PAGE_INDEX) return;
    // Secret Page 7 is hidden and opens exclusively when clicking the broken heart on Page 6
    if (index === SECRET_PAGE_INDEX && !allowSecret) return;
    const now = Date.now();
    if (now - lastFlipAt < 260) return;

    // Prevent flipping past Page 5 until coupon is activated and wish is sent
    if (index > COUPON_PAGE_INDEX && (!couponActivated || !wishSent)) {
      nudgeCoupon();
      return;
    }

    windImpulse = index > currentIndex ? -2.4 : 2.1;
    lastFlipAt = now;
    currentIndex = index;
    updatePagesState();
    playPaperRustle(0.95);
    if (index === SECRET_PAGE_INDEX) {
      playChime([587.33, 523.25, 440.0, 392.0], 0.85);
    } else {
      playChime(
        index === FINALE_PAGE_INDEX ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 783.99],
        index === FINALE_PAGE_INDEX ? 0.95 : 0.65
      );
    }

    if (index === FINALE_PAGE_INDEX) {
      const rect = scene.getBoundingClientRect();
      burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);

      if (!hasReportedFinale) {
        hasReportedFinale = true;
        const startRef = openedAtMs || pageLoadedAtMs;
        const elapsedSec = Math.max(1, Math.round((Date.now() - startRef) / 1000));
        const durationStr = formatDurationRu(elapsedSec);
        notifyStatusSilently(
          `❤️ Саша дочитала открытку до последней страницы!\n\n⏱ Пролистала за: ${durationStr}`,
          `[Статус] Саша дочитала открытку до конца! ❤️ (⏱ Пролистала за: ${durationStr})`
        );
      }
    }
  }

  // Click on wax seal or closed envelope opens it
  waxSeal.addEventListener('click', (e) => {
    e.stopPropagation();
    openEnvelope();
  });

  envelopeWrapper.addEventListener('click', () => {
    if (!isOpen) {
      openEnvelope();
    }
  });

  // Click on active page flips to next page up to Finale Page 6 (never into Secret Page 7)
  pages.forEach((page, idx) => {
    page.addEventListener('click', (e) => {
      if (!isOpen || isAnimating) return;
      if (
        e.target.closest(
          'button, textarea, input, label, .wish-composer, #finale-heart, #heart-break-hint, #wish-sent-note, .secret-letter-card, .secret-letter-scroll'
        )
      ) {
        return;
      }
      if (idx === currentIndex && currentIndex < FINALE_PAGE_INDEX) {
        goToPage(currentIndex + 1);
      }
    });
  });

  // Heart on Page 6: whole sparkle at first, opens Secret Page 7 once shattered
  const handleFinaleHeartActivate = (e) => {
    e.stopPropagation();
    if (!isOpen || isAnimating || !finaleHeart) return;
    const rect = finaleHeart.getBoundingClientRect();

    if (!finaleBroken) {
      burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 20, [
        '❤️',
        '💖',
        '✨',
        '🤍',
        '💛'
      ]);
      playChime([659.25, 830.61, 987.77, 1318.51], 0.9);
      return;
    }

    hasOpenedSecret = true;
    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 20, [
      '💔',
      '🥀',
      '✨',
      '🤍'
    ]);
    if (secretLetterScroll) {
      secretLetterScroll.scrollTop = 0;
    }
    goToPage(SECRET_PAGE_INDEX, true);

    if (!hasReportedSecret) {
      hasReportedSecret = true;
      const startRef = openedAtMs || pageLoadedAtMs;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startRef) / 1000));
      const durationStr = formatDurationRu(elapsedSec);
      notifyStatusSilently(
        `💔 Саша нажала на разбитое сердечко и открыла секретную страницу...\n\n⏱ Спустя: ${durationStr}`,
        `[Секретная страница] Саша открыла последнее секретное письмо 💔 (⏱ Спустя: ${durationStr})`,
        'status'
      );
    }
  };

  if (finaleHeart) {
    finaleHeart.addEventListener('click', handleFinaleHeartActivate);
    finaleHeart.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleFinaleHeartActivate(e);
      }
    });
  }

  if (heartBreakHint) {
    heartBreakHint.addEventListener('click', handleFinaleHeartActivate);
  }

  // Swipe navigation for touch devices (disabled on Secret Page 7; ignore vertical scrolling)
  letterDeck.addEventListener(
    'touchstart',
    (e) => {
      if (!isOpen || currentIndex === SECRET_PAGE_INDEX || e.touches.length !== 1) return;
      if (e.target.closest('textarea, input, .secret-letter-scroll')) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  letterDeck.addEventListener(
    'touchmove',
    (e) => {
      if (!isOpen || currentIndex === SECRET_PAGE_INDEX || e.touches.length !== 1) return;
      if (e.target.closest('textarea, input, .secret-letter-scroll')) return;
      const dx = e.touches[0].clientX - touchStartX;
      const dy = e.touches[0].clientY - touchStartY;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        if (e.cancelable) e.preventDefault();
      }
    },
    { passive: false }
  );

  letterDeck.addEventListener(
    'touchend',
    (e) => {
      if (!isOpen || currentIndex === SECRET_PAGE_INDEX || e.changedTouches.length !== 1) return;
      if (e.target.closest('textarea, input, .secret-letter-scroll')) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          goToPage(currentIndex + 1);
        } else {
          goToPage(currentIndex - 1);
        }
      }
    },
    { passive: true }
  );

  function triggerFinaleHeartbreak() {
    finaleBroken = true;
    replayBtn.classList.add('is-broken');
    replayBtn.disabled = true;
    replayBtn.setAttribute('aria-disabled', 'true');
    replayBtn.tabIndex = -1;
    replayBtn.blur();

    if (finaleHeart) {
      finaleHeart.classList.add('is-broken');
      finaleHeart.setAttribute('aria-label', 'Открыть секретную страницу');
      finaleHeart.setAttribute('title', 'Нажми, чтобы открыть секретную страницу');
      const heartRect = finaleHeart.getBoundingClientRect();
      burstParticles(heartRect.left + heartRect.width / 2, heartRect.top + heartRect.height / 2, 18, [
        '💔',
        '🥀',
        '✨',
        '🤍'
      ]);
    }

    const btnRect = replayBtn.getBoundingClientRect();
    burstParticles(btnRect.left + btnRect.width / 2, btnRect.top + btnRect.height / 2, 14, [
      '💔',
      '✨',
      '🥀'
    ]);

    if (finaleInner) {
      finaleInner.classList.remove('is-shattering');
      void finaleInner.offsetWidth;
      finaleInner.classList.add('is-shattering');
      window.setTimeout(() => {
        finaleInner.classList.remove('is-shattering');
      }, 480);
    }

    if (heartBreakHint) {
      heartBreakHint.classList.add('is-visible');
      heartBreakHint.tabIndex = 0;
    }

    playHeartbreakSound();

    if (!hasReportedBreak) {
      hasReportedBreak = true;
      const startRef = openedAtMs || pageLoadedAtMs;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startRef) / 1000));
      const durationStr = formatDurationRu(elapsedSec);
      notifyStatusSilently(
        `💔 Саша нажала «Сложить обратно в конверт» — кнопка и сердце раскололись!\n\n⏱ Спустя: ${durationStr}`,
        `[Статус] Кнопка и сердце раскололись при нажатии «Сложить в конверт» 💔`,
        'status'
      );
    }
  }

  replayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!isOpen || isAnimating) return;
    closeEnvelope();
  });

  if (secretReplayBtn) {
    secretReplayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAndRipEnvelope();
    });
  }

  function toggleWishForm(open) {
    couponViewIntro.classList.toggle('is-hidden', open);
    couponViewForm.classList.toggle('is-hidden', !open);
    if (wishFooterSlot) {
      wishFooterSlot.classList.toggle('is-collapsed', open);
      wishFooterSlot.classList.toggle('is-open', !open && (couponActivated || wishSent));
    }
    if (open) {
      wishTriggerWrap.classList.remove('is-visible');
    } else if (couponActivated && !wishSent) {
      wishTriggerWrap.classList.add('is-visible');
    }
    if (couponCue) {
      couponCue.textContent = '';
      couponCue.classList.remove('is-ready');
    }
  }

  async function sendWishToTelegram(wishText) {
    if (!WISH_WEBHOOK_URL) {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      return true;
    }

    const nowStr = new Date().toLocaleString('ru-RU');
    const device = detectDeviceLabel('full');
    const sentAt = `${nowStr}\n${device}`;
    const payload = JSON.stringify({
      type: 'wish',
      text: `💌 Новое желание от Саши!\n\n✨ ${wishText}\n\n🕒 ${sentAt}`,
      wish: wishText,
      source: 'Открытка для Саши · 2027 (v3)',
      sentAt
    });

    await fetch(WISH_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload
    });
    return true;
  }

  // Step 1: Coupon activation button
  couponBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = couponBtn.getBoundingClientRect();

    if (!couponActivated) {
      couponActivated = true;
      couponBox.classList.add('is-activated');
      couponBtn.classList.add('is-done');
      couponBtn.classList.remove('is-shake');
      couponBtn.textContent = 'Купон активирован ❤️';

      if (!wishSent && (wishFooterSlot || wishTriggerWrap)) {
        requestAnimationFrame(() => {
          if (wishFooterSlot) {
            wishFooterSlot.classList.remove('is-collapsed');
            wishFooterSlot.classList.add('is-open');
          }
          if (wishTriggerWrap) {
            wishTriggerWrap.classList.add('is-visible');
          }
        });
      }

      if (couponCue) {
        couponCue.textContent = '';
        couponCue.classList.remove('is-ready');
      }
      updatePagesState();
      playChime([659.25, 783.99, 987.77, 1318.5]);
    }

    burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
  });

  // Step 2: Wish trigger button (active immediately)
  wishOpenBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleWishForm(true);
    playChime([587.33, 783.99]);
    window.setTimeout(() => {
      wishInput.focus();
    }, 60);
  });

  // Click on green "Желание у меня..." pill opens wish form again to add another wish
  if (wishSentNote) {
    const reopenWishFromNote = (e) => {
      e.stopPropagation();
      if (!wishSent) return;
      toggleWishForm(true);
      playChime([587.33, 783.99], 0.75);
      window.setTimeout(() => {
        wishInput.focus();
      }, 60);
    };

    wishSentNote.addEventListener('click', reopenWishFromNote);
    wishSentNote.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        reopenWishFromNote(e);
      }
    });
  }

  // Return from wish form back to certificate view
  wishBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleWishForm(false);
  });

  // Snap iOS Safari viewport cleanly when closing mobile keyboard
  wishInput.addEventListener('blur', () => {
    window.setTimeout(() => {
      window.scrollTo(0, 0);
    }, 80);
  });

  // Step 3: Send wish -> unlocks flipping to Page 6 and shows confirmation note
  wishSendBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const wishText = wishInput.value.trim();

    if (!wishText) {
      wishSendBtn.classList.remove('is-shake');
      void wishSendBtn.offsetWidth;
      wishSendBtn.classList.add('is-shake');
      if (couponCue) {
        couponCue.textContent = 'Напиши хотя бы пару слов перед отправкой ✨';
        couponCue.classList.remove('is-ready');
      }
      wishInput.focus();
      playChime([392.0, 349.23]);
      return;
    }

    wishSendBtn.disabled = true;
    const originalLabel = wishSendBtn.textContent;
    wishSendBtn.textContent = 'Отправляю… ✨';
    if (couponCue) {
      couponCue.textContent = '';
      couponCue.classList.remove('is-ready');
    }

    try {
      await sendWishToTelegram(wishText);
      wishSent = true;
      saveWishState(true);
      wishInput.value = '';
      toggleWishForm(false);
      wishTriggerWrap.classList.remove('is-visible');
      if (wishFooterSlot) {
        wishFooterSlot.classList.remove('is-collapsed');
        wishFooterSlot.classList.add('is-open');
      }
      if (wishSentNote) {
        requestAnimationFrame(() => {
          wishSentNote.classList.add('is-visible');
        });
      }
      if (couponCue) {
        couponCue.textContent = 'Теперь можно перелистнуть к финалу →';
        couponCue.classList.add('is-ready');
      }
      updatePagesState();

      const rect = couponBox.getBoundingClientRect();
      burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);
      playChime([659.25, 783.99, 987.77, 1318.5]);
    } catch {
      if (couponCue) {
        couponCue.textContent = 'Не удалось отправить — проверь интернет и нажми ещё раз';
        couponCue.classList.remove('is-ready');
      }
    } finally {
      wishSendBtn.disabled = false;
      wishSendBtn.textContent = originalLabel;
    }
  });

  // Sound toggle
  soundToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundToggle.classList.toggle('is-muted', !soundEnabled);
    if (soundEnabled) {
      playChime([659.25, 880]);
    }
  });

  // Keyboard navigation (ignore when typing wish or scrolling secret letter with Up/Down)
  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.closest && e.target.closest('textarea, input')) {
      return;
    }
    if (
      currentIndex === SECRET_PAGE_INDEX &&
      (e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp' || e.key === 'ArrowDown' || e.key === 'ArrowUp')
    ) {
      return;
    }
    if (!isOpen && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openEnvelope();
      return;
    }
    if (!isOpen) return;
    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      goToPage(currentIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToPage(currentIndex - 1);
    } else if (e.key === 'Escape') {
      if (foreverModal && foreverModal.classList.contains('is-visible')) {
        return;
      }
      closeEnvelope();
    }
  });

  // Snowfall + Crystalline Flakes + Card-Flip Breeze + Shooting Star (Retina-aware)
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let finaleMix = 0;
  let shootingStar = null;
  let nextShootingStarAt = performance.now() + 3600;

  function spawnShootingStar(nowMs) {
    const fromLeft = Math.random() < 0.65;
    const startX = fromLeft
      ? viewW * (0.08 + Math.random() * 0.48)
      : viewW * (0.44 + Math.random() * 0.48);
    const startY = viewH * (0.05 + Math.random() * 0.22);
    const angle = fromLeft
      ? 0.32 + Math.random() * 0.18
      : Math.PI - (0.32 + Math.random() * 0.18);
    const distance = Math.min(viewW, 560) * (0.38 + Math.random() * 0.22);

    shootingStar = {
      startX,
      startY,
      vx: Math.cos(angle) * distance,
      vy: Math.sin(angle) * distance,
      tailLen: 68 + Math.random() * 44,
      angle,
      startedAt: nowMs,
      duration: 980 + Math.random() * 260
    };
  }

  function drawShootingStar(nowMs) {
    if (!shootingStar) {
      if (nowMs >= nextShootingStarAt) {
        spawnShootingStar(nowMs);
      }
      return;
    }

    const t = (nowMs - shootingStar.startedAt) / shootingStar.duration;
    if (t >= 1) {
      shootingStar = null;
      nextShootingStarAt = nowMs + 8500 + Math.random() * 4500;
      return;
    }

    // Smooth ease-out position & bell-curve fade
    const eased = 1 - Math.pow(1 - t, 1.65);
    const headX = shootingStar.startX + shootingStar.vx * eased;
    const headY = shootingStar.startY + shootingStar.vy * eased;
    const alpha = Math.sin(t * Math.PI) * 0.82;
    const curTail = shootingStar.tailLen * (0.45 + 0.55 * Math.sin(t * Math.PI));
    const tailX = headX - Math.cos(shootingStar.angle) * curTail;
    const tailY = headY - Math.sin(shootingStar.angle) * curTail;

    ctx.save();
    const grad = ctx.createLinearGradient(tailX, tailY, headX, headY);
    grad.addColorStop(0, 'rgba(246, 218, 148, 0)');
    grad.addColorStop(0.65, `rgba(248, 224, 166, ${(alpha * 0.38).toFixed(3)})`);
    grad.addColorStop(1, `rgba(255, 252, 242, ${alpha.toFixed(3)})`);

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();

    // Soft starlight head spark
    ctx.fillStyle = `rgba(255, 252, 240, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(headX, headY, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticles() {
    const count = Math.min(126, Math.max(58, Math.floor((viewW * viewH) / 7200)));
    particles = Array.from({ length: count }, (_, idx) => {
      const isWarmBokeh = idx % 13 === 0;
      const isCrystal = !isWarmBokeh && idx % 9 === 0;
      const isGold = !isWarmBokeh && !isCrystal && idx % 7 === 0;
      const isBokeh = !isWarmBokeh && !isCrystal && !isGold && idx % 10 === 0;
      return {
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        r: isWarmBokeh
          ? 10 + Math.random() * 14
          : isCrystal
          ? 4.4 + Math.random() * 3.4
          : isBokeh
          ? 3.2 + Math.random() * 3.2
          : 1.1 + Math.random() * 2.2,
        speedY: isWarmBokeh
          ? 0.12 + Math.random() * 0.22
          : isCrystal
          ? 0.35 + Math.random() * 0.45
          : isBokeh
          ? 0.25 + Math.random() * 0.45
          : 0.42 + Math.random() * 0.92,
        drift: (Math.random() - 0.5) * 0.45,
        alpha: isWarmBokeh
          ? 0.05 + Math.random() * 0.07
          : isCrystal
          ? 0.28 + Math.random() * 0.28
          : isBokeh
          ? 0.12 + Math.random() * 0.14
          : 0.34 + Math.random() * 0.56,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        isWarmBokeh,
        isCrystal,
        isGold,
        isBokeh
      };
    });
  }

  function drawCrystal(x, y, radius, rotation, alpha, goldBlend) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const g = Math.round(250 - goldBlend * 26);
    const b = Math.round(240 - goldBlend * 92);
    ctx.strokeStyle = `rgba(255, ${g}, ${b}, ${alpha + goldBlend * 0.12})`;
    ctx.lineWidth = 0.9 + goldBlend * 0.2;
    ctx.lineCap = 'round';

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.lineTo(0, radius);
      ctx.stroke();

      // Tiny frost branches
      const bOffset = radius * 0.52;
      const bLen = radius * 0.32;
      ctx.beginPath();
      ctx.moveTo(-bLen * 0.7, -bOffset - bLen * 0.5);
      ctx.lineTo(0, -bOffset);
      ctx.lineTo(bLen * 0.7, -bOffset - bLen * 0.5);
      ctx.moveTo(-bLen * 0.7, bOffset + bLen * 0.5);
      ctx.lineTo(0, bOffset);
      ctx.lineTo(bLen * 0.7, bOffset + bLen * 0.5);
      ctx.stroke();

      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  const landscapeSvg = document.querySelector('.winter-landscape');
  // =========================================================================
  // Photorealistic Pixel-Level Paper Burn Dissolve Engine (#secret-burn-canvas)
  // =========================================================================
  const secretCrumpleWrap = document.getElementById('secret-crumple-wrap');
  const secretBurnCanvas = document.getElementById('secret-burn-canvas');
  const secretBurnCtx = secretBurnCanvas ? secretBurnCanvas.getContext('2d') : null;
  const BALL_RES = 260;
  const ballBufCanvas = document.createElement('canvas');
  ballBufCanvas.width = BALL_RES;
  ballBufCanvas.height = BALL_RES;
  const ballBufCtx = ballBufCanvas.getContext('2d', { willReadFrequently: true });

  let ballOrigRGBA = null;
  let ballWorkImageData = null;
  let ballBurnField = null;
  let ballReady = false;
  let ballReadyPromise = Promise.resolve();
  let secretBurnState = 'idle'; // 'idle' | 'unburned' | 'burning'
  let secretBurnStartMs = 0;
  const SECRET_BURN_DURATION_MS = 2250;
  let localFlameWisps = [];
  let localMicroSparks = [];

  function hash2D(ix, iy) {
    const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise2D(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2D(ix, iy);
    const b = hash2D(ix + 1, iy);
    const c = hash2D(ix, iy + 1);
    const d = hash2D(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbmPaperNoise(x, y) {
    return (
      0.55 * valueNoise2D(x, y) +
      0.3 * valueNoise2D(x * 2.13 + 11.7, y * 2.13 + 5.3) +
      0.15 * valueNoise2D(x * 4.37 + 23.1, y * 4.37 + 17.9)
    );
  }

  function initPhotorealisticPaperBall() {
    if (!secretBurnCanvas || !secretBurnCtx) return Promise.resolve();
    ballReadyPromise = new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        ballBufCtx.clearRect(0, 0, BALL_RES, BALL_RES);
        ballBufCtx.drawImage(img, 0, 0, BALL_RES, BALL_RES);
        const srcData = ballBufCtx.getImageData(0, 0, BALL_RES, BALL_RES);
        ballOrigRGBA = new Uint8ClampedArray(srcData.data);
        ballWorkImageData = ballBufCtx.createImageData(BALL_RES, BALL_RES);
        ballBurnField = new Float32Array(BALL_RES * BALL_RES);

        let minVal = 1e9;
        let maxVal = -1e9;
        for (let y = 0; y < BALL_RES; y++) {
          const ny = y / (BALL_RES - 1); // 0 top .. 1 bottom
          const dy = (y - BALL_RES * 0.54) / (BALL_RES * 0.5);
          for (let x = 0; x < BALL_RES; x++) {
            const idx = y * BALL_RES + x;
            if (ballOrigRGBA[idx * 4 + 3] < 10) {
              ballBurnField[idx] = -1;
              continue;
            }
            const dx = (x - BALL_RES * 0.5) / (BALL_RES * 0.5);
            const radial = Math.min(1.15, Math.hypot(dx, dy));
            const n = fbmPaperNoise(x * 0.036, y * 0.036);
            // Ignite at bottom torn edges first, eating raggedly upward & inward through creases
            const raw = (1.0 - ny) * 0.54 + (1.08 - radial) * 0.24 + n * 0.42;
            ballBurnField[idx] = raw;
            if (raw < minVal) minVal = raw;
            if (raw > maxVal) maxVal = raw;
          }
        }

        const span = Math.max(0.001, maxVal - minVal);
        for (let i = 0; i < ballBurnField.length; i++) {
          if (ballBurnField[i] >= 0) {
            ballBurnField[i] = 0.02 + 0.9 * ((ballBurnField[i] - minVal) / span);
          }
        }

        ballReady = true;
        if (secretBurnState === 'unburned') {
          renderSecretBurnCanvas(performance.now());
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = 'crumpled-parchment-ball.webp?v=303';
    });
    return ballReadyPromise;
  }

  function renderSecretBurnCanvas(nowMs) {
    if (!secretBurnCanvas || !secretBurnCtx || secretBurnState === 'idle') return;
    const W = secretBurnCanvas.width; // 640 (2x Retina for 320px CSS)
    const H = secretBurnCanvas.height; // 720 (2x Retina for 360px CSS)
    secretBurnCtx.clearRect(0, 0, W, H);
    if (!ballReady) return;

    const drawSize = 428; // 214px CSS diameter
    const centerX = W * 0.5;
    const centerY = H * 0.54;

    if (secretBurnState === 'unburned') {
      ballWorkImageData.data.set(ballOrigRGBA);
      ballBufCtx.putImageData(ballWorkImageData, 0, 0);
      secretBurnCtx.drawImage(
        ballBufCanvas,
        centerX - drawSize * 0.5,
        centerY - drawSize * 0.5,
        drawSize,
        drawSize
      );
      return;
    }

    // Active pixel-level organic burn dissolve
    const elapsed = Math.max(0, nowMs - secretBurnStartMs);
    const pNorm = Math.min(1.12, elapsed / SECRET_BURN_DURATION_MS);
    const progress = -0.01 + 1.02 * Math.pow(Math.min(1, pNorm), 0.94);

    const out = ballWorkImageData.data;
    const src = ballOrigRGBA;
    const field = ballBurnField;
    const rimCoords = [];
    const flicker = 0.88 + 0.12 * Math.sin(nowMs * 0.032);

    for (let i = 0, total = BALL_RES * BALL_RES; i < total; i++) {
      const p4 = i * 4;
      const a0 = src[p4 + 3];
      if (a0 < 10) {
        out[p4 + 3] = 0;
        continue;
      }

      const d = field[i] - progress;
      if (d <= 0) {
        // Completely burned away -> real jagged hole through the paper ball!
        out[p4 + 3] = 0;
      } else if (d <= 0.038) {
        // Incandescent glowing ember rim eating across the paper!
        const u = d / 0.038;
        if (u < 0.36) {
          const k = u / 0.36;
          out[p4] = 255;
          out[p4 + 1] = Math.round((246 - 78 * k) * flicker);
          out[p4 + 2] = Math.round((186 - 148 * k) * flicker);
        } else {
          const k = (u - 0.36) / 0.64;
          out[p4] = Math.round((255 - 165 * k) * flicker);
          out[p4 + 1] = Math.round((168 - 148 * k) * flicker);
          out[p4 + 2] = Math.round(38 * (1 - k));
        }
        out[p4 + 3] = a0;

        if ((i & 15) === 0 && Math.random() < 0.16) {
          rimCoords.push(i);
        }
      } else if (d <= 0.1) {
        // Brittle blackened charcoal band (retaining 3D crease relief!)
        const u = (d - 0.038) / 0.062;
        const origLum = (src[p4] * 0.3 + src[p4 + 1] * 0.59 + src[p4 + 2] * 0.11) / 255;
        const charShade = 10 + origLum * 18;
        const brownR = 54 * origLum;
        const brownG = 28 * origLum;
        const brownB = 13 * origLum;
        out[p4] = Math.round(charShade * (1 - u) + brownR * u);
        out[p4 + 1] = Math.round(charShade * 0.85 * (1 - u) + brownG * u);
        out[p4 + 2] = Math.round(charShade * 0.78 * (1 - u) + brownB * u);
        out[p4 + 3] = a0;
      } else if (d <= 0.215) {
        // Warm toasted / scorched brown heat halo ahead of the char band
        const u = (d - 0.1) / 0.115;
        const r0 = src[p4];
        const g0 = src[p4 + 1];
        const b0 = src[p4 + 2];
        out[p4] = Math.round(r0 * (0.24 + 0.76 * u));
        out[p4 + 1] = Math.round(g0 * (0.13 + 0.87 * u * u));
        out[p4 + 2] = Math.round(b0 * (0.06 + 0.94 * u * u * u));
        out[p4 + 3] = a0;
      } else {
        out[p4] = src[p4];
        out[p4 + 1] = src[p4 + 1];
        out[p4 + 2] = src[p4 + 2];
        out[p4 + 3] = a0;
      }
    }

    ballBufCtx.putImageData(ballWorkImageData, 0, 0);

    // Slight thermal shrink & upward draft as paper turns to ash
    const shrink = 1 - 0.13 * Math.min(1, pNorm * pNorm);
    const curSize = drawSize * shrink;
    const curY = centerY - 18 * Math.min(1, pNorm * pNorm);
    const leftX = centerX - curSize * 0.5;
    const topY = curY - curSize * 0.5;

    // 1. Soft warm ambient firelight behind the burning paper ball
    const auraAlpha = Math.sin(Math.min(1, pNorm) * Math.PI) * 0.42;
    if (auraAlpha > 0.01) {
      const ag = secretBurnCtx.createRadialGradient(
        centerX,
        curY - 12,
        12,
        centerX,
        curY - 12,
        curSize * 0.68
      );
      ag.addColorStop(0, `rgba(255, 134, 32, ${auraAlpha.toFixed(3)})`);
      ag.addColorStop(0.55, `rgba(218, 52, 12, ${(auraAlpha * 0.42).toFixed(3)})`);
      ag.addColorStop(1, 'rgba(180, 24, 6, 0)');
      secretBurnCtx.fillStyle = ag;
      secretBurnCtx.beginPath();
      secretBurnCtx.arc(centerX, curY - 12, curSize * 0.68, 0, Math.PI * 2);
      secretBurnCtx.fill();
    }

    // 2. Draw the burning, charring, hole-eaten photorealistic crumpled paper ball
    secretBurnCtx.drawImage(ballBufCanvas, leftX, topY, curSize, curSize);

    // 3. Spawn translucent wispy flame licks & micro-sparks directly off the live glowing ember rim!
    if (rimCoords.length > 0) {
      const spawnCount = Math.min(9, rimCoords.length);
      for (let k = 0; k < spawnCount; k++) {
        const pick = rimCoords[(Math.random() * rimCoords.length) | 0];
        const bx = pick % BALL_RES;
        const by = (pick / BALL_RES) | 0;
        const sx = leftX + (bx / BALL_RES) * curSize;
        const sy = topY + (by / BALL_RES) * curSize;

        localFlameWisps.push({
          x: sx + (Math.random() - 0.5) * 6,
          y: sy,
          vx: (Math.random() - 0.5) * 1.1 + (centerX - sx) * 0.008,
          vy: -(2.4 + Math.random() * 3.2),
          rx: 13 + Math.random() * 15,
          ry: 24 + Math.random() * 28,
          alpha: 0.24 + Math.random() * 0.14,
          decay: 0.022 + Math.random() * 0.012,
          phase: Math.random() * Math.PI * 2
        });

        if (Math.random() < 0.55) {
          localMicroSparks.push({
            x: sx,
            y: sy,
            vx: (Math.random() - 0.5) * 2.6,
            vy: -(2.2 + Math.random() * 4.2),
            r: 1.4 + Math.random() * 2.2,
            alpha: 1,
            decay: 0.026 + Math.random() * 0.018,
            hot: Math.random() < 0.5
          });
        }
      }

      // Also feed global sky canvas ash flakes & smoke from the exact burn front
      if (secretCrumpleWrap && Math.random() < 0.78) {
        const wr = secretCrumpleWrap.getBoundingClientRect();
        const pick = rimCoords[(Math.random() * rimCoords.length) | 0];
        const bx = pick % BALL_RES;
        const by = (pick / BALL_RES) | 0;
        const screenX = wr.left + ((leftX + (bx / BALL_RES) * curSize) / W) * wr.width;
        const screenY = wr.top + ((topY + (by / BALL_RES) * curSize) / H) * wr.height;
        paperAshFlakes.push({
          x: screenX,
          y: screenY,
          vx: (Math.random() - 0.5) * 1.8,
          vy: -(1.4 + Math.random() * 2.2),
          size: 3.5 + Math.random() * 4.8,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          alpha: 0.92,
          decay: 0.013 + Math.random() * 0.009
        });
      }
    }

    // 4. Render translucent additive wispy flames licking upward from the ember front (never hiding the paper!)
    secretBurnCtx.save();
    secretBurnCtx.globalCompositeOperation = 'lighter';

    for (let i = localFlameWisps.length - 1; i >= 0; i--) {
      const w = localFlameWisps[i];
      w.phase += 0.24;
      w.x += w.vx + Math.sin(w.phase) * 0.95;
      w.y += w.vy;
      w.rx *= 0.965;
      w.ry *= 0.985;
      w.alpha -= w.decay;
      if (w.alpha <= 0.008 || w.rx < 2) {
        localFlameWisps.splice(i, 1);
        continue;
      }

      secretBurnCtx.save();
      secretBurnCtx.translate(w.x, w.y);
      secretBurnCtx.rotate(Math.sin(w.phase * 0.7) * 0.18);
      secretBurnCtx.scale(1, w.ry / Math.max(1, w.rx));
      const fg = secretBurnCtx.createRadialGradient(0, 0, 0, 0, 0, w.rx);
      fg.addColorStop(0, `rgba(255, 238, 162, ${(w.alpha * 0.95).toFixed(3)})`);
      fg.addColorStop(0.42, `rgba(255, 132, 28, ${(w.alpha * 0.78).toFixed(3)})`);
      fg.addColorStop(0.8, `rgba(220, 42, 10, ${(w.alpha * 0.34).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(180, 18, 4, 0)');
      secretBurnCtx.fillStyle = fg;
      secretBurnCtx.beginPath();
      secretBurnCtx.arc(0, 0, w.rx, 0, Math.PI * 2);
      secretBurnCtx.fill();
      secretBurnCtx.restore();
    }

    for (let i = localMicroSparks.length - 1; i >= 0; i--) {
      const sp = localMicroSparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.97;
      sp.alpha -= sp.decay;
      if (sp.alpha <= 0.02) {
        localMicroSparks.splice(i, 1);
        continue;
      }
      secretBurnCtx.fillStyle = sp.hot
        ? `rgba(255, 246, 200, ${sp.alpha.toFixed(3)})`
        : `rgba(255, 138, 36, ${sp.alpha.toFixed(3)})`;
      secretBurnCtx.beginPath();
      secretBurnCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      secretBurnCtx.fill();
    }

    secretBurnCtx.restore();
  }
  let treeFirePhase = 'none'; // 'none' | 'burning' | 'smoldering'
  let trashFirePhase = 'none'; // 'none' | 'burning' | 'pressurized'
  let secretWadFirePhase = 'none'; // 'none' | 'burning'
  let fireEmbers = [];
  let paperAshFlakes = [];
  let smokeWisps = [];
  let fireworkRockets = [];
  let radialFireworkSparks = [];
  let shapedHeartSparks = [];
  let skyFlashes = [];
  let skyGreeting = null;
  let smolderFrameTick = 0;

  setTrashFirePhase = (phase) => {
    trashFirePhase = phase;
  };

  function getTrashScreenAnchors() {
    if (finaleTrashBack) {
      const r = finaleTrashBack.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        return {
          x: r.left + r.width * 0.5,
          mouthY: r.top + r.height * 0.38,
          centerY: r.top + r.height * 0.56
        };
      }
    }
    const sRect = scene.getBoundingClientRect();
    const cx = sRect.left + sRect.width * 0.5;
    const cy = sRect.top + sRect.height * 0.5 + 158;
    return {
      x: cx,
      mouthY: cy - 18,
      centerY: cy + 8
    };
  }

  triggerTrashCanvasExplosion = () => {
    const tr = getTrashScreenAnchors();
    const nowMs = performance.now();

    skyFlashes.push({
      x: tr.x,
      y: tr.centerY,
      radius: Math.min(340, viewW * 0.8),
      startedAt: nowMs,
      duration: 680,
      color: '255, 156, 68'
    });

    // High-velocity fiery blast sparks & burning paper fragments
    const blastColors = [
      '255, 246, 198',
      '255, 196, 78',
      '255, 108, 32',
      '238, 48, 22'
    ];
    for (let i = 0; i < 96; i++) {
      const angle = (Math.PI * 2 * i) / 96 + (Math.random() - 0.5) * 0.16;
      const speed = 2.6 + Math.random() * 8.4;
      radialFireworkSparks.push({
        x: tr.x + (Math.random() - 0.5) * 14,
        y: tr.centerY + (Math.random() - 0.5) * 14,
        prevX: tr.x,
        prevY: tr.centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.9,
        drag: 0.948 + Math.random() * 0.02,
        gravity: 0.065 + Math.random() * 0.035,
        alpha: 1,
        decay: 0.011 + Math.random() * 0.01,
        size: 1.6 + Math.random() * 2.1,
        color: blastColors[i % blastColors.length],
        phase: Math.random() * Math.PI * 2
      });
    }

    // Billowing dark explosion smoke clouds
    for (let i = 0; i < 28; i++) {
      const angle = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.3;
      const speed = 0.7 + Math.random() * 3.1;
      smokeWisps.push({
        x: tr.x + (Math.random() - 0.5) * 20,
        y: tr.centerY + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.65,
        r: 14 + Math.random() * 18,
        grow: 0.28,
        alpha: 0.42,
        decay: 0.0038
      });
    }
  };

  function getTreeScreenAnchors() {
    if (!landscapeSvg) {
      return {
        x: viewW * 0.5,
        topY: viewH - 115,
        midY: viewH - 68,
        baseY: viewH - 24
      };
    }
    const rect = landscapeSvg.getBoundingClientRect();
    const scale = Math.max(rect.width / 1440, rect.height / 250);
    return {
      x: rect.left + rect.width * 0.5,
      topY: rect.bottom - (250 - 128) * scale,
      midY: rect.bottom - (250 - 176) * scale,
      baseY: rect.bottom - (250 - 222) * scale
    };
  }

  resetPyroFinale = () => {
    treeFirePhase = 'none';
    trashFirePhase = 'none';
    secretWadFirePhase = 'none';
    fireEmbers = [];
    paperAshFlakes = [];
    smokeWisps = [];
    fireworkRockets = [];
    radialFireworkSparks = [];
    shapedHeartSparks = [];
    skyFlashes = [];
    skyGreeting = null;
    document.body.classList.remove('is-tree-burning', 'is-tree-burned');
  };

  function spawnPeonyBurst(cx, cy, count, palette, speedMin, speedMax) {
    skyFlashes.push({
      x: cx,
      y: cy,
      radius: 145,
      startedAt: performance.now(),
      duration: 520,
      color: '255, 198, 124'
    });

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      radialFireworkSparks.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        drag: 0.962 + Math.random() * 0.014,
        gravity: 0.032 + Math.random() * 0.018,
        alpha: 1,
        decay: 0.0085 + Math.random() * 0.006,
        size: 1.4 + Math.random() * 1.3,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnBrokenHeartAndNewYearBurst(cx, cy, nowMs) {
    playFireworkBurstSound(1);
    playChime([587.33, 523.25, 440.0, 392.0, 349.23], 0.82);

    skyFlashes.push({
      x: cx,
      y: cy + 20,
      radius: Math.min(290, viewW * 0.68),
      startedAt: nowMs,
      duration: 760,
      color: '255, 142, 136'
    });

    // Outer golden & crimson chrysanthemum crown
    spawnPeonyBurst(
      cx,
      cy,
      68,
      ['255, 224, 142', '255, 92, 112', '255, 245, 214', '255, 168, 96'],
      2.2,
      5.4
    );

    // Parametric giant Broken-Heart firework constellation
    const scale = Math.min(viewW * 0.0114, 5.3);
    const pivotY = 15 * scale;

    const pushHeartPoint = (rawX, rawY, isLeft, color, sizeScale = 1) => {
      const shiftX = isLeft ? -8.5 : 8.5;
      const tilt = isLeft ? -0.118 : 0.125;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const px = rawX * scale;
      const py = rawY * scale - pivotY;
      const rotX = px * cosT - py * sinT;
      const rotY = px * sinT + py * cosT + pivotY;

      shapedHeartSparks.push({
        originX: cx,
        originY: cy,
        targetX: cx + rotX + shiftX + (Math.random() - 0.5) * 2.2,
        targetY: cy + rotY + (isLeft ? -1 : 1.5) + (Math.random() - 0.5) * 2.2,
        startedAt: nowMs,
        expandMs: 520 + Math.random() * 110,
        holdMs: 4700 + Math.random() * 500,
        fadeMs: 1550 + Math.random() * 350,
        driftVx: (Math.random() - 0.5) * 0.14,
        driftVy: 0.055 + Math.random() * 0.05,
        size: (1.75 + Math.random() * 1.15) * sizeScale,
        color,
        phase: Math.random() * Math.PI * 2
      });
    };

    const halfCount = 58;
    for (let i = 0; i < halfCount; i++) {
      // Right half: t in [0.04, PI - 0.05]
      const tr = 0.04 + (i / (halfCount - 1)) * (Math.PI - 0.09);
      const rx = 16 * Math.pow(Math.sin(tr), 3);
      const ry = -(13 * Math.cos(tr) - 5 * Math.cos(2 * tr) - 2 * Math.cos(3 * tr) - Math.cos(4 * tr));
      pushHeartPoint(
        rx,
        ry,
        false,
        i % 4 === 0 ? '255, 224, 168' : i % 2 === 0 ? '255, 68, 92' : '255, 118, 134'
      );

      // Left half: t in [PI + 0.05, 2*PI - 0.04]
      const tl = Math.PI + 0.05 + (i / (halfCount - 1)) * (Math.PI - 0.09);
      const lx = 16 * Math.pow(Math.sin(tl), 3);
      const ly = -(13 * Math.cos(tl) - 5 * Math.cos(2 * tl) - 2 * Math.cos(3 * tl) - Math.cos(4 * tl));
      pushHeartPoint(
        lx,
        ly,
        true,
        i % 4 === 0 ? '255, 224, 168' : i % 2 === 0 ? '255, 68, 92' : '255, 118, 134'
      );
    }

    // Jagged lightning fracture sparks right down the split center of the broken heart
    const crackVertices = [
      [0, -9.8],
      [-2.3, -3.6],
      [2.5, 2.4],
      [-2.0, 8.6],
      [0, 14.8]
    ];
    for (let seg = 0; seg < crackVertices.length - 1; seg++) {
      const [ax, ay] = crackVertices[seg];
      const [bx, by] = crackVertices[seg + 1];
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const jx = (ax + (bx - ax) * u) * scale;
        const jy = (ay + (by - ay) * u) * scale;
        shapedHeartSparks.push({
          originX: cx,
          originY: cy,
          targetX: cx + jx + (Math.random() - 0.5) * 1.6,
          targetY: cy + jy + (Math.random() - 0.5) * 1.6,
          startedAt: nowMs,
          expandMs: 460 + Math.random() * 80,
          holdMs: 4700 + Math.random() * 450,
          fadeMs: 1450 + Math.random() * 300,
          driftVx: (Math.random() - 0.5) * 0.1,
          driftVy: 0.05 + Math.random() * 0.04,
          size: 1.55 + Math.random() * 0.9,
          color: s % 2 === 0 ? '255, 246, 214' : '255, 98, 116',
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // Luminous pyrotechnic sky-writing "С наступающим Новым годом" right beneath the broken heart
    const textY = Math.min(viewH - 255, cy + 16.5 * scale + 44);
    skyGreeting = {
      text: 'С наступающим Новым годом',
      x: cx,
      y: textY,
      startedAt: nowMs + 120,
      holdMs: 4900,
      fadeMs: 1550
    };

    // Horizontal sparkler burst along the "С наступающим Новым годом" lettering
    const textHalfW = Math.min(168, viewW * 0.41);
    for (let i = 0; i < 48; i++) {
      const lx = cx + (Math.random() * 2 - 1) * textHalfW;
      const ly = textY - 6 + (Math.random() * 2 - 1) * 12;
      radialFireworkSparks.push({
        x: lx,
        y: ly,
        prevX: lx,
        prevY: ly,
        vx: (Math.random() - 0.5) * 1.7,
        vy: (Math.random() - 0.5) * 1.5 - 0.25,
        drag: 0.94,
        gravity: 0.025,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.008,
        size: 1.3 + Math.random() * 1.1,
        color: i % 3 === 0 ? '255, 112, 128' : '255, 232, 162',
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  triggerTreeBurnAndFireworks = () => {
    treeFirePhase = 'burning';
    document.body.classList.remove('is-tree-burned');
    document.body.classList.add('is-tree-burning');
    playTreeFireSound();

    // Launch main firework rocket out of the burning Christmas tree right as the Trash Can explodes!
    const mainLaunchId = window.setTimeout(() => {
      const tree = getTreeScreenAnchors();
      const nowMs = performance.now();
      playFireworkLaunchSound();
      fireworkRockets.push({
        startX: tree.x,
        startY: tree.midY,
        targetX: viewW * 0.5,
        targetY: Math.max(180, Math.min(285, viewH * 0.29)),
        wobble: 10,
        startedAt: nowMs,
        duration: 640,
        color: '255, 214, 132',
        onExplode: (tx, ty, tNow) => spawnBrokenHeartAndNewYearBurst(tx, ty, tNow)
      });
    }, 11130);

    // Secondary left golden-crimson firework shell from the burning tree
    const leftLaunchId = window.setTimeout(() => {
      const tree = getTreeScreenAnchors();
      playFireworkLaunchSound();
      fireworkRockets.push({
        startX: tree.x - 4,
        startY: tree.topY + 14,
        targetX: viewW * 0.2,
        targetY: Math.max(160, viewH * 0.23),
        wobble: -8,
        startedAt: performance.now(),
        duration: 590,
        color: '255, 186, 112',
        onExplode: (tx, ty) => {
          playFireworkBurstSound(0.62);
          spawnPeonyBurst(
            tx,
            ty,
            44,
            ['255, 224, 146', '255, 102, 118', '255, 245, 210'],
            1.6,
            3.8
          );
        }
      });
    }, 11410);

    // Secondary right rose-gold firework shell from the burning tree
    const rightLaunchId = window.setTimeout(() => {
      const tree = getTreeScreenAnchors();
      playFireworkLaunchSound();
      fireworkRockets.push({
        startX: tree.x + 4,
        startY: tree.topY + 14,
        targetX: viewW * 0.8,
        targetY: Math.max(170, viewH * 0.25),
        wobble: 8,
        startedAt: performance.now(),
        duration: 610,
        color: '255, 152, 132',
        onExplode: (tx, ty) => {
          playFireworkBurstSound(0.62);
          spawnPeonyBurst(
            tx,
            ty,
            44,
            ['255, 118, 134', '255, 218, 142', '255, 242, 216'],
            1.6,
            3.8
          );
        }
      });
    }, 11650);

    // Flames consume the foliage and subside into charred smoldering tree skeleton
    const charTimerId = window.setTimeout(() => {
      treeFirePhase = 'smoldering';
      document.body.classList.remove('is-tree-burning');
      document.body.classList.add('is-tree-burned');
    }, 12020);

    finaleTimers.push(mainLaunchId, leftLaunchId, rightLaunchId, charTimerId);
  };

  function drawTreeFireAndFireworks(nowMs) {
    if (
      treeFirePhase === 'none' &&
      trashFirePhase === 'none' &&
      secretWadFirePhase === 'none' &&
      fireEmbers.length === 0 &&
      paperAshFlakes.length === 0 &&
      smokeWisps.length === 0 &&
      fireworkRockets.length === 0 &&
      radialFireworkSparks.length === 0 &&
      shapedHeartSparks.length === 0 &&
      skyFlashes.length === 0 &&
      !skyGreeting
    ) {
      return;
    }

    const tree = getTreeScreenAnchors();

    // Spawn live embers & smoke from the burning or smoldering tree
    if (treeFirePhase === 'burning') {
      for (let i = 0; i < 3; i++) {
        fireEmbers.push({
          x: tree.x + (Math.random() * 2 - 1) * 22,
          y: tree.baseY - Math.random() * (tree.baseY - tree.topY),
          vx: (Math.random() - 0.5) * 1.1 + windImpulse * 0.16,
          vy: -(1.2 + Math.random() * 2.1),
          r: 1.1 + Math.random() * 1.7,
          alpha: 0.95,
          decay: 0.016 + Math.random() * 0.016,
          color: Math.random() < 0.45 ? '255, 212, 102' : '255, 96, 36',
          phase: Math.random() * Math.PI * 2
        });
      }
      if (Math.random() < 0.55) {
        smokeWisps.push({
          x: tree.x + (Math.random() * 2 - 1) * 14,
          y: tree.topY + Math.random() * 18,
          vx: (Math.random() - 0.5) * 0.45 + windImpulse * 0.12,
          vy: -(0.55 + Math.random() * 0.65),
          r: 8 + Math.random() * 8,
          grow: 0.16,
          alpha: 0.24,
          decay: 0.0026
        });
      }
    } else if (treeFirePhase === 'smoldering') {
      smolderFrameTick += 1;
      if (smolderFrameTick % 8 === 0) {
        smokeWisps.push({
          x: tree.x + (Math.random() * 2 - 1) * 9,
          y: tree.topY + 10 + Math.random() * 22,
          vx: (Math.random() - 0.35) * 0.28 + windImpulse * 0.08,
          vy: -(0.35 + Math.random() * 0.35),
          r: 6 + Math.random() * 6,
          grow: 0.11,
          alpha: 0.18,
          decay: 0.0018
        });
      }
      if (smolderFrameTick % 15 === 0) {
        fireEmbers.push({
          x: tree.x + (Math.random() * 2 - 1) * 14,
          y: tree.midY + (Math.random() * 2 - 1) * 18,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(0.55 + Math.random() * 0.8),
          r: 0.9 + Math.random() * 1.1,
          alpha: 0.85,
          decay: 0.015,
          color: '255, 104, 38',
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // Spawn live burning paper sparks & dark smoke pouring out of the Trash Can!
    if (trashFirePhase === 'burning') {
      const tr = getTrashScreenAnchors();
      for (let i = 0; i < 4; i++) {
        fireEmbers.push({
          x: tr.x + (Math.random() * 2 - 1) * 28,
          y: tr.mouthY - Math.random() * 34,
          vx: (Math.random() - 0.5) * 1.5,
          vy: -(1.6 + Math.random() * 2.6),
          r: 1.2 + Math.random() * 1.9,
          alpha: 0.98,
          decay: 0.017 + Math.random() * 0.016,
          color: Math.random() < 0.5 ? '255, 224, 114' : '255, 94, 32',
          phase: Math.random() * Math.PI * 2
        });
      }
      if (Math.random() < 0.75) {
        smokeWisps.push({
          x: tr.x + (Math.random() * 2 - 1) * 18,
          y: tr.mouthY - 22 - Math.random() * 20,
          vx: (Math.random() - 0.5) * 0.65,
          vy: -(0.9 + Math.random() * 0.9),
          r: 10 + Math.random() * 10,
          grow: 0.2,
          alpha: 0.3,
          decay: 0.0032
        });
      }
    } else if (trashFirePhase === 'pressurized') {
      const tr = getTrashScreenAnchors();
      for (let i = 0; i < 2; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        fireEmbers.push({
          x: tr.x + side * (32 + Math.random() * 10),
          y: tr.mouthY + (Math.random() - 0.5) * 5,
          vx: side * (1.2 + Math.random() * 1.8),
          vy: -(0.3 + Math.random() * 0.9),
          r: 1.1 + Math.random() * 1.3,
          alpha: 0.95,
          decay: 0.032,
          color: '255, 168, 62',
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // Spawn live burning paper embers, curling charred ash flakes & smoke from the crumpled Secret Page!
    if (secretWadFirePhase === 'burning') {
      let wx = viewW * 0.5;
      let wy = viewH * 0.48;
      if (secretCrumpleWrap) {
        const wr = secretCrumpleWrap.getBoundingClientRect();
        if (wr.width > 10) {
          wx = wr.left + wr.width * 0.5;
          wy = wr.top + wr.height * 0.52;
        }
      }
      for (let i = 0; i < 6; i++) {
        fireEmbers.push({
          x: wx + (Math.random() * 2 - 1) * 44,
          y: wy + (Math.random() * 2 - 1) * 38,
          vx: (Math.random() - 0.5) * 2.1,
          vy: -(1.8 + Math.random() * 3.1),
          r: 1.3 + Math.random() * 2.2,
          alpha: 0.98,
          decay: 0.017 + Math.random() * 0.015,
          color: Math.random() < 0.52 ? '255, 224, 118' : '255, 92, 28',
          phase: Math.random() * Math.PI * 2
        });
      }
      if (Math.random() < 0.85) {
        paperAshFlakes.push({
          x: wx + (Math.random() * 2 - 1) * 42,
          y: wy + (Math.random() * 2 - 1) * 32,
          vx: (Math.random() - 0.5) * 1.9,
          vy: -(1.3 + Math.random() * 2.3),
          size: 4 + Math.random() * 5.5,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.14,
          alpha: 0.95,
          decay: 0.014 + Math.random() * 0.01
        });
      }
      if (Math.random() < 0.72) {
        smokeWisps.push({
          x: wx + (Math.random() * 2 - 1) * 24,
          y: wy - 20 - Math.random() * 22,
          vx: (Math.random() - 0.5) * 0.75,
          vy: -(1.0 + Math.random() * 1.0),
          r: 12 + Math.random() * 13,
          grow: 0.22,
          alpha: 0.28,
          decay: 0.0036
        });
      }
    }

    // 1. Rising smoke wisps
    for (let i = smokeWisps.length - 1; i >= 0; i--) {
      const s = smokeWisps[i];
      s.x += s.vx + windImpulse * 0.05;
      s.y += s.vy;
      s.r += s.grow;
      s.alpha -= s.decay;
      if (s.alpha <= 0.005) {
        smokeWisps.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      g.addColorStop(0, `rgba(42, 46, 58, ${s.alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(42, 46, 58, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1b. Charred burning paper-ash flakes drifting up from the burning secret page
    for (let i = paperAshFlakes.length - 1; i >= 0; i--) {
      const f = paperAshFlakes[i];
      f.x += f.vx + Math.sin(nowMs * 0.006 + i) * 0.35;
      f.y += f.vy;
      f.rot += f.vRot;
      f.alpha -= f.decay;
      if (f.alpha <= 0.01) {
        paperAshFlakes.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = `rgba(22, 16, 14, ${f.alpha.toFixed(3)})`;
      ctx.strokeStyle = `rgba(255, 112, 28, ${(f.alpha * 0.88).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-f.size, -f.size * 0.5);
      ctx.lineTo(f.size * 0.9, -f.size * 0.2);
      ctx.lineTo(f.size * 0.3, f.size * 0.8);
      ctx.lineTo(-f.size * 0.7, f.size * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 2. Atmospheric firework sky flashes
    for (let i = skyFlashes.length - 1; i >= 0; i--) {
      const fl = skyFlashes[i];
      const p = (nowMs - fl.startedAt) / fl.duration;
      if (p >= 1) {
        skyFlashes.splice(i, 1);
        continue;
      }
      const a = Math.pow(1 - p, 2) * 0.34;
      const g = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.radius);
      g.addColorStop(0, `rgba(${fl.color}, ${a.toFixed(3)})`);
      g.addColorStop(0.5, `rgba(${fl.color}, ${(a * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${fl.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Swirling fire embers rising from the tree
    for (let i = fireEmbers.length - 1; i >= 0; i--) {
      const e = fireEmbers[i];
      e.phase += 0.14;
      e.x += e.vx + Math.sin(e.phase) * 0.45 + windImpulse * 0.14;
      e.y += e.vy;
      e.alpha -= e.decay;
      if (e.alpha <= 0.01) {
        fireEmbers.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(${e.color}, ${e.alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Ascending firework rockets shooting out of the burning tree
    for (let i = fireworkRockets.length - 1; i >= 0; i--) {
      const r = fireworkRockets[i];
      const t = Math.max(0, (nowMs - r.startedAt) / r.duration);
      if (t >= 1) {
        fireworkRockets.splice(i, 1);
        r.onExplode(r.targetX, r.targetY, nowMs);
        continue;
      }
      const eased = 1 - Math.pow(1 - t, 1.45);
      const rx =
        r.startX + (r.targetX - r.startX) * eased + Math.sin(t * Math.PI * 2) * r.wobble * (1 - t);
      const ry = r.startY + (r.targetY - r.startY) * eased;

      for (let k = 0; k < 3; k++) {
        fireEmbers.push({
          x: rx + (Math.random() - 0.5) * 3,
          y: ry + (Math.random() - 0.5) * 3,
          vx: (Math.random() - 0.5) * 0.8,
          vy: 0.6 + Math.random() * 1.1,
          r: 1.1 + Math.random() * 1.2,
          alpha: 0.9,
          decay: 0.045 + Math.random() * 0.025,
          color: k === 0 ? '255, 248, 220' : r.color,
          phase: Math.random() * Math.PI * 2
        });
      }

      ctx.fillStyle = 'rgba(255, 250, 232, 0.98)';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Radial chrysanthemum firework streamers
    for (let i = radialFireworkSparks.length - 1; i >= 0; i--) {
      const sp = radialFireworkSparks[i];
      sp.prevX = sp.x;
      sp.prevY = sp.y;
      sp.vx *= sp.drag;
      sp.vy = sp.vy * sp.drag + sp.gravity;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.phase += 0.25;
      sp.alpha -= sp.decay;
      if (sp.alpha <= 0.01) {
        radialFireworkSparks.splice(i, 1);
        continue;
      }
      const twinkle = 0.72 + 0.28 * Math.sin(sp.phase);
      const a = Math.max(0, sp.alpha * twinkle);
      ctx.strokeStyle = `rgba(${sp.color}, ${(a * 0.85).toFixed(3)})`;
      ctx.lineWidth = sp.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.prevX, sp.prevY);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
    }

    // 6. Parametric Broken-Heart firework constellation (supports both bloom & reverse rewind implosion)
    for (let i = shapedHeartSparks.length - 1; i >= 0; i--) {
      const hs = shapedHeartSparks[i];
      let x;
      let y;
      let alpha = 1;

      if (hs.implodeStartAt) {
        const ip = (nowMs - hs.implodeStartAt) / hs.implodeDuration;
        if (ip >= 1) {
          shapedHeartSparks.splice(i, 1);
          continue;
        }
        const ease = ip * ip;
        const prevEase = Math.max(0, ip - 0.1) * Math.max(0, ip - 0.1);
        x = hs.fromX + (hs.originX - hs.fromX) * ease;
        y = hs.fromY + (hs.originY - hs.fromY) * ease;
        const px = hs.fromX + (hs.originX - hs.fromX) * prevEase;
        const py = hs.fromY + (hs.originY - hs.fromY) * prevEase;
        ctx.strokeStyle = `rgba(${hs.color}, 0.82)`;
        ctx.lineWidth = hs.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        const elapsed = nowMs - hs.startedAt;
        const totalMs = hs.expandMs + hs.holdMs + hs.fadeMs;
        if (elapsed >= totalMs) {
          shapedHeartSparks.splice(i, 1);
          continue;
        }

        if (elapsed < hs.expandMs) {
          const p = elapsed / hs.expandMs;
          const ease = 1 - Math.pow(1 - p, 3);
          const prevEase = 1 - Math.pow(1 - Math.max(0, p - 0.09), 3);
          x = hs.originX + (hs.targetX - hs.originX) * ease;
          y = hs.originY + (hs.targetY - hs.originY) * ease;
          const px = hs.originX + (hs.targetX - hs.originX) * prevEase;
          const py = hs.originY + (hs.targetY - hs.originY) * prevEase;
          ctx.strokeStyle = `rgba(${hs.color}, 0.78)`;
          ctx.lineWidth = hs.size * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
        } else {
          const afterSec = (elapsed - hs.expandMs) / 1000;
          x = hs.targetX + hs.driftVx * afterSec * 16 + Math.sin(hs.phase + afterSec * 2.2) * 0.9;
          y = hs.targetY + hs.driftVy * afterSec * 22;
          if (elapsed > hs.expandMs + hs.holdMs) {
            const fp = (elapsed - hs.expandMs - hs.holdMs) / hs.fadeMs;
            alpha = Math.pow(1 - fp, 1.5);
            y += fp * fp * 18;
          }
        }
        hs.curX = x;
        hs.curY = y;
      }

      hs.phase += 0.22;
      const strobe = 0.74 + 0.26 * Math.sin(hs.phase);
      const finalA = Math.max(0, Math.min(1, alpha * strobe));

      // Soft outer firework halo + crisp hot spark core
      ctx.fillStyle = `rgba(${hs.color}, ${(finalA * 0.34).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, hs.size * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 248, 236, ${(finalA * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, hs.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Luminous pyrotechnic sky-writing "С наступающим Новым годом"
    if (skyGreeting) {
      if (skyGreeting.implodeStartAt) {
        const ip = (nowMs - skyGreeting.implodeStartAt) / skyGreeting.implodeDuration;
        if (ip >= 1) {
          skyGreeting = null;
        } else {
          const inv = 1 - ip;
          const curA = inv * inv;
          const scale = 0.25 + 0.75 * inv;
          const pullY = skyGreeting.y + (skyGreeting.apexY - skyGreeting.y) * (ip * ip);
          let fontSize = Math.min(44, Math.max(30, Math.round(viewW * 0.088)));
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.translate(skyGreeting.x, pullY);
          ctx.scale(scale, scale);
          ctx.font = `400 ${fontSize}px "Great Vibes", "Marck Script", cursive`;
          const maxTextW = viewW * 0.86;
          const measuredW = ctx.measureText(skyGreeting.text).width;
          if (measuredW > maxTextW && measuredW > 0) {
            fontSize = Math.max(24, Math.floor(fontSize * (maxTextW / measuredW)));
            ctx.font = `400 ${fontSize}px "Great Vibes", "Marck Script", cursive`;
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = `rgba(255, 72, 98, ${(curA * 0.85).toFixed(3)})`;
          ctx.shadowBlur = 20;
          ctx.fillStyle = `rgba(255, 250, 236, ${curA.toFixed(3)})`;
          ctx.fillText(skyGreeting.text, 0, 0);
          ctx.restore();
        }
      } else {
        const elapsed = nowMs - skyGreeting.startedAt;
        if (elapsed >= 0) {
          const totalMs = 420 + skyGreeting.holdMs + skyGreeting.fadeMs;
          if (elapsed >= totalMs) {
            skyGreeting = null;
          } else {
            let alpha = 1;
            let scale = 1;
            let driftY = 0;

            if (elapsed < 420) {
              const p = elapsed / 420;
              alpha = Math.min(1, p * 1.35);
              scale = 0.86 + 0.14 * (1 - Math.pow(1 - p, 3));
            } else if (elapsed > 420 + skyGreeting.holdMs) {
              const fp = (elapsed - 420 - skyGreeting.holdMs) / skyGreeting.fadeMs;
              alpha = Math.pow(1 - fp, 1.45);
              driftY = fp * 12;
            } else {
              driftY = ((elapsed - 420) / 1000) * 1.3;
            }

            const shimmer = 0.9 + 0.1 * Math.sin(nowMs * 0.012);
            const curA = alpha * shimmer;
            let fontSize = Math.min(44, Math.max(30, Math.round(viewW * 0.088)));

            // Occasional live crackling micro-sparks falling off the glowing sky letters
            if (Math.random() < 0.44 * alpha) {
              const halfW = Math.min(164, viewW * 0.4);
              fireEmbers.push({
                x: skyGreeting.x + (Math.random() * 2 - 1) * halfW,
                y: skyGreeting.y + driftY + (Math.random() * 2 - 1) * 8,
                vx: (Math.random() - 0.5) * 0.7,
                vy: 0.35 + Math.random() * 0.75,
                r: 0.9 + Math.random() * 1.0,
                alpha: 0.85 * alpha,
                decay: 0.028,
                color: Math.random() < 0.5 ? '255, 226, 152' : '255, 108, 124',
                phase: Math.random() * Math.PI * 2
              });
            }

            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(skyGreeting.x, skyGreeting.y + driftY);
            ctx.scale(scale, scale);
            ctx.font = `400 ${fontSize}px "Great Vibes", "Marck Script", cursive`;
            const maxTextW = viewW * 0.86;
            const measuredW = ctx.measureText(skyGreeting.text).width;
            if (measuredW > maxTextW && measuredW > 0) {
              fontSize = Math.max(24, Math.floor(fontSize * (maxTextW / measuredW)));
              ctx.font = `400 ${fontSize}px "Great Vibes", "Marck Script", cursive`;
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Outer crimson-rose firework bloom
            ctx.shadowColor = `rgba(255, 72, 98, ${(curA * 0.88).toFixed(3)})`;
            ctx.shadowBlur = 24;
            ctx.fillStyle = `rgba(255, 214, 150, ${(curA * 0.92).toFixed(3)})`;
            ctx.fillText(skyGreeting.text, 0, 0);

            // Inner bright golden-white sparkler core
            ctx.shadowColor = `rgba(255, 212, 118, ${(curA * 0.95).toFixed(3)})`;
            ctx.shadowBlur = 10;
            ctx.fillStyle = `rgba(255, 250, 236, ${curA.toFixed(3)})`;
            ctx.fillText(skyGreeting.text, 0, 0);
            ctx.restore();
          }
        }
      }
    }

    ctx.restore();
  }

  function drawSnow(nowMs = performance.now()) {
    ctx.clearRect(0, 0, viewW, viewH);

    drawShootingStar(nowMs);

    const targetMix = isOpen && currentIndex >= FINALE_PAGE_INDEX ? 1 : 0;
    finaleMix += (targetMix - finaleMix) * 0.035;
    windImpulse *= 0.942;
    if (Math.abs(windImpulse) < 0.008) {
      windImpulse = 0;
    }

    for (const p of particles) {
      const depthFactor = p.isWarmBokeh ? 0.35 : p.isCrystal ? 1.2 : p.isBokeh ? 0.55 : 0.88;
      p.phase += 0.015;
      p.y += p.speedY * (1 - finaleMix * 0.18) - Math.abs(windImpulse) * 0.12 * depthFactor;
      p.x += p.drift + Math.sin(p.phase) * 0.35 + windImpulse * depthFactor;
      p.rot += p.rotSpeed + windImpulse * 0.011;

      const margin = p.isWarmBokeh ? 28 : 12;
      if (p.y > viewH + margin) {
        p.y = -margin;
        p.x = Math.random() * viewW;
      }
      if (p.x > viewW + margin) p.x = -margin;
      if (p.x < -margin) p.x = viewW + margin;

      if (p.isWarmBokeh) {
        const pulse = 0.78 + Math.sin(p.phase * 1.4) * 0.22;
        const bokehAlpha = p.alpha * pulse * (1 + finaleMix * 0.45);
        const bg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        bg.addColorStop(0, `rgba(255, 228, 162, ${bokehAlpha.toFixed(3)})`);
        bg.addColorStop(0.55, `rgba(246, 198, 108, ${(bokehAlpha * 0.45).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(246, 198, 108, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.isCrystal) {
        drawCrystal(p.x, p.y, p.r, p.rot, p.alpha, finaleMix);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 + finaleMix * 0.18), 0, Math.PI * 2);
        if (p.isGold) {
          const pulse = 0.7 + Math.sin(p.phase * 2) * 0.3;
          ctx.fillStyle = `rgba(246, 216, 140, ${Math.min(0.95, p.alpha * pulse + finaleMix * 0.22)})`;
        } else {
          // Smoothly warm snow ivory (255,250,240) toward golden candlelight (248,218,146) on Page 6
          const rCol = Math.round(255 - finaleMix * 7);
          const gCol = Math.round(250 - finaleMix * 32);
          const bCol = Math.round(240 - finaleMix * 94);
          const pulse = finaleMix > 0.05 ? 0.85 + Math.sin(p.phase * 1.8) * 0.15 * finaleMix : 1;
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${p.alpha * pulse})`;
        }
        ctx.fill();
      }
    }

    drawTreeFireAndFireworks(nowMs);
    renderSecretBurnCanvas(nowMs);

    requestAnimationFrame(drawSnow);
  }

  function initNewYearCountdown() {
    const badgeEl = document.getElementById('ny-countdown');
    const labelEl = document.getElementById('ny-countdown-label');
    const timeEl = document.getElementById('ny-countdown-time');
    if (!labelEl || !timeEl) return;

    const GLITCH_CHARS = [
      '?',
      'Ø',
      '§',
      '×',
      '¤',
      '#',
      '¥',
      '∆',
      'Ω',
      'Ψ',
      'Σ',
      'λ',
      '±',
      '∞',
      '¿',
      '‡',
      '¶',
      '≡'
    ];
    const glitchSlots = Array.from(
      { length: 12 },
      (_, idx) => GLITCH_CHARS[idx % GLITCH_CHARS.length]
    );
    let glitchActive = false;
    let glitchIntervalId = 0;
    let glitchTick = 0;

    const pickRandomSymbol = (prevChar) => {
      let next = GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
      if (next === prevChar) {
        next = GLITCH_CHARS[(GLITCH_CHARS.indexOf(next) + 5) % GLITCH_CHARS.length];
      }
      return next;
    };

    const renderGlitchFrame = (fullBurst = false) => {
      labelEl.textContent = 'До Нового года:';
      if (fullBurst) {
        for (let i = 0; i < glitchSlots.length; i++) {
          glitchSlots[i] = pickRandomSymbol(glitchSlots[i]);
        }
      } else {
        for (let k = 0; k < 5; k++) {
          const idx = Math.floor(Math.random() * glitchSlots.length);
          glitchSlots[idx] = pickRandomSymbol(glitchSlots[idx]);
        }
      }
      timeEl.textContent =
        `${glitchSlots[0]}${glitchSlots[1]}${glitchSlots[2]} ` +
        `${glitchSlots[3]}${glitchSlots[4]}${glitchSlots[5]} ` +
        `${glitchSlots[6]}${glitchSlots[7]}${glitchSlots[8]} ` +
        `${glitchSlots[9]}${glitchSlots[10]}${glitchSlots[11]}`;
    };

    const targetMs = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
    const pad2 = (value) => String(value).padStart(2, '0');

    const renderCountdown = () => {
      const diffSeconds = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      if (diffSeconds <= 0) {
        labelEl.textContent = 'С Новым 2027 годом!';
        timeEl.textContent = '✨';
        return false;
      }

      const days = Math.floor(diffSeconds / 86400);
      const hours = Math.floor((diffSeconds % 86400) / 3600);
      const minutes = Math.floor((diffSeconds % 3600) / 60);
      const seconds = diffSeconds % 60;

      labelEl.textContent = 'До Нового года:';
      timeEl.textContent = `${days}д ${pad2(hours)}ч ${pad2(minutes)}м ${pad2(seconds)}с`;
      return true;
    };

    setCountdownGlitchMode = (enable) => {
      if (enable === glitchActive) return;
      glitchActive = enable;

      if (enable) {
        const measuredW = timeEl.getBoundingClientRect().width;
        if (measuredW > 20) {
          timeEl.style.width = `${Math.ceil(measuredW + 4)}px`;
        }
        if (badgeEl) {
          badgeEl.classList.add('is-glitch');
        }
        glitchTick = 0;
        renderGlitchFrame(true);
        window.clearInterval(glitchIntervalId);
        glitchIntervalId = window.setInterval(() => {
          glitchTick += 1;
          renderGlitchFrame(glitchTick % 8 === 0);
        }, 85);
      } else {
        window.clearInterval(glitchIntervalId);
        glitchIntervalId = 0;
        if (badgeEl) {
          badgeEl.classList.remove('is-glitch');
        }
        timeEl.style.width = '';
        renderCountdown();
      }
    };

    if (renderCountdown()) {
      const timerId = window.setInterval(() => {
        if (glitchActive) return;
        if (!renderCountdown()) {
          window.clearInterval(timerId);
        }
      }, 1000);
    }
  }

  resizeCanvas();
  createParticles();
  drawSnow();

  window.addEventListener('resize', () => {
    resizeCanvas();
    createParticles();
    if (
      isV3IntroGlitch &&
      !document.body.classList.contains('is-v3-rewinding') &&
      shapedHeartSparks.length > 0 &&
      viewW > 80 &&
      viewH > 80
    ) {
      shapedHeartSparks = [];
      skyGreeting = null;
      spawnInitialAftermathSky();
    }
  });

  function playTapeRewindSound(durSec = 5.0) {
    if (!soundEnabled) return;
    const aCtx = getAudioContext();
    if (!aCtx || aCtx.state !== 'running') return;
    const now = aCtx.currentTime;

    const osc = aCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + durSec * 0.45);
    osc.frequency.exponentialRampToValueAtTime(310, now + durSec * 0.92);
    osc.frequency.exponentialRampToValueAtTime(140, now + durSec);

    const lfo = aCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(15, now);
    const lfoGain = aCtx.createGain();
    lfoGain.gain.setValueAtTime(34, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = aCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.2, now);
    bp.frequency.setValueAtTime(920, now);

    const g = aCtx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.14);
    g.gain.setValueAtTime(0.028, now + durSec - 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(bp);
    bp.connect(g);
    g.connect(aCtx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + durSec + 0.02);
    lfo.stop(now + durSec + 0.02);
  }

  function playPaperCrumpleSound() {
    if (!soundEnabled) return;
    const aCtx = getAudioContext();
    if (!aCtx || aCtx.state !== 'running') return;
    const now = aCtx.currentTime;

    [0, 0.13, 0.27, 0.42, 0.56].forEach((offset, idx) => {
      const dur = 0.14;
      const len = Math.floor(aCtx.sampleRate * dur);
      const buf = aCtx.createBuffer(1, len, aCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.sin(t * Math.PI);
        const burst = Math.random() < 0.35 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.28;
        data[i] = burst * env;
      }
      const src = aCtx.createBufferSource();
      src.buffer = buf;
      const bp = aCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.4, now + offset);
      bp.frequency.setValueAtTime(1400 + idx * 260, now + offset);
      const g = aCtx.createGain();
      g.gain.setValueAtTime(0.095, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      src.connect(bp);
      bp.connect(g);
      g.connect(aCtx.destination);
      src.start(now + offset);
      src.stop(now + offset + dur + 0.01);
    });
  }

  function spawnInitialAftermathSky() {
    const nowMs = performance.now();
    const cx = viewW * 0.5;
    const cy = Math.max(180, Math.min(285, viewH * 0.29));
    const scale = Math.min(3.85, Math.max(2.65, (viewW * 0.26) / 34));
    const pivotY = 15 * scale;

    treeFirePhase = 'smoldering';
    document.body.classList.add('is-tree-burned');

    const pushPreBloomedPoint = (rawX, rawY, isLeft, color, sizeScale = 1) => {
      const shiftX = isLeft ? -8.5 : 8.5;
      const tilt = isLeft ? -0.118 : 0.125;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const px = rawX * scale;
      const py = rawY * scale - pivotY;
      const rotX = px * cosT - py * sinT;
      const rotY = px * sinT + py * cosT + pivotY;
      const tx = cx + rotX + shiftX + (Math.random() - 0.5) * 2.0;
      const ty = cy + rotY + (isLeft ? -1 : 1.5) + (Math.random() - 0.5) * 2.0;

      shapedHeartSparks.push({
        originX: cx,
        originY: cy,
        targetX: tx,
        targetY: ty,
        curX: tx,
        curY: ty,
        startedAt: nowMs - 650,
        expandMs: 500,
        holdMs: 12000,
        fadeMs: 1600,
        driftVx: (Math.random() - 0.5) * 0.08,
        driftVy: 0.03 + Math.random() * 0.03,
        size: (1.75 + Math.random() * 1.1) * sizeScale,
        color,
        phase: Math.random() * Math.PI * 2
      });
    };

    const halfCount = 58;
    for (let i = 0; i < halfCount; i++) {
      const tr = 0.04 + (i / (halfCount - 1)) * (Math.PI - 0.09);
      const rx = 16 * Math.pow(Math.sin(tr), 3);
      const ry = -(13 * Math.cos(tr) - 5 * Math.cos(2 * tr) - 2 * Math.cos(3 * tr) - Math.cos(4 * tr));
      pushPreBloomedPoint(
        rx,
        ry,
        false,
        i % 4 === 0 ? '255, 224, 168' : i % 2 === 0 ? '255, 68, 92' : '255, 118, 134'
      );

      const tl = Math.PI + 0.05 + (i / (halfCount - 1)) * (Math.PI - 0.09);
      const lx = 16 * Math.pow(Math.sin(tl), 3);
      const ly = -(13 * Math.cos(tl) - 5 * Math.cos(2 * tl) - 2 * Math.cos(3 * tl) - Math.cos(4 * tl));
      pushPreBloomedPoint(
        lx,
        ly,
        true,
        i % 4 === 0 ? '255, 224, 168' : i % 2 === 0 ? '255, 68, 92' : '255, 118, 134'
      );
    }

    const crackVertices = [
      [0, -9.8],
      [-2.3, -3.6],
      [2.5, 2.4],
      [-2.0, 8.6],
      [0, 14.8]
    ];
    for (let seg = 0; seg < crackVertices.length - 1; seg++) {
      const [ax, ay] = crackVertices[seg];
      const [bx, by] = crackVertices[seg + 1];
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const tx = cx + (ax + (bx - ax) * u) * scale;
        const ty = cy + (ay + (by - ay) * u) * scale;
        shapedHeartSparks.push({
          originX: cx,
          originY: cy,
          targetX: tx,
          targetY: ty,
          curX: tx,
          curY: ty,
          startedAt: nowMs - 650,
          expandMs: 460,
          holdMs: 12000,
          fadeMs: 1500,
          driftVx: (Math.random() - 0.5) * 0.06,
          driftVy: 0.03,
          size: 1.55 + Math.random() * 0.85,
          color: s % 2 === 0 ? '255, 246, 214' : '255, 98, 116',
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    const textY = Math.min(viewH - 255, cy + 16.5 * scale + 44);
    skyGreeting = {
      text: 'С наступающим Новым годом',
      x: cx,
      y: textY,
      apexY: cy,
      startedAt: nowMs - 550,
      holdMs: 12000,
      fadeMs: 1550
    };
  }

  function implodeSkyFireworkToTree() {
    const nowMs = performance.now();
    const apexX = viewW * 0.5;
    const apexY = Math.max(180, Math.min(285, viewH * 0.29));

    shapedHeartSparks.forEach((hs) => {
      hs.fromX = hs.curX !== undefined ? hs.curX : hs.targetX;
      hs.fromY = hs.curY !== undefined ? hs.curY : hs.targetY;
      hs.originX = apexX;
      hs.originY = apexY;
      hs.implodeStartAt = nowMs;
      hs.implodeDuration = 520;
    });

    if (skyGreeting) {
      skyGreeting.apexY = apexY;
      skyGreeting.implodeStartAt = nowMs;
      skyGreeting.implodeDuration = 440;
    }

    const rocketBackTimer = window.setTimeout(() => {
      const tree = getTreeScreenAnchors();
      fireworkRockets.push({
        startX: apexX,
        startY: apexY,
        targetX: tree.x,
        targetY: tree.midY,
        wobble: -9,
        startedAt: performance.now(),
        duration: 440,
        color: '255, 214, 132',
        onExplode: () => {
          treeFirePhase = 'burning';
          document.body.classList.remove('is-tree-burned');
          document.body.classList.add('is-tree-burning');
        }
      });
    }, 460);

    finaleTimers.push(rocketBackTimer);
  }

  function preloadV3CriticalAssets() {
    const urls = [
      'crumpled-parchment-ball.webp?v=303',
      'card-secret-torn.webp?v=209',
      'trash-shot-1.webp?v=216',
      'trash-shot-2.webp?v=216',
      'trash-shot-3.webp?v=216',
      'trash-shot-4.webp?v=216',
      'trash-shot-5.webp?v=220',
      'envelope-pocket.webp?v=98',
      'envelope-flap.webp?v=98',
      'envelope-wreath.webp?v=98',
      'envelope-seal.webp?v=99',
      'card-frame.jpg?v=105'
    ];

    const imgTasks = urls.map(
      (src) =>
        new Promise((resolve) => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => {
            if (typeof im.decode === 'function') {
              im.decode().then(resolve, resolve);
            } else {
              resolve();
            }
          };
          im.onerror = resolve;
          im.src = src;
        })
    );

    const fontTask =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => {})
        : Promise.resolve();

    const minAftermathHold = new Promise((resolve) => window.setTimeout(resolve, 950));
    const maxNetworkWait = new Promise((resolve) => window.setTimeout(resolve, 2600));

    return Promise.all([
      minAftermathHold,
      Promise.race([Promise.all([...imgTasks, fontTask, ballReadyPromise]), maxNetworkWait])
    ]);
  }

  function startV3RewindIntro() {
    // Unlock Web Audio seamlessly on any user gesture during or after the intro
    const unlockAudioOnce = () => {
      const aCtx = getAudioContext();
      if (aCtx && aCtx.state === 'suspended') {
        aCtx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlockAudioOnce, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudioOnce, { once: true, passive: true });

    isAnimating = true;
    isOpen = false;
    isV3IntroGlitch = true;
    setCountdownGlitchMode(true);
    spawnInitialAftermathSky();

    // Instant notification right when someone opens the v3 link (waits up to 1.15s for GeoIP + Client Hints, or fires immediately on tab hide)
    const sendEntryNotificationOnce = () => {
      if (hasReportedEntry) return;
      hasReportedEntry = true;
      const hadGeoAtSend = Boolean(visitorMeta.ip);
      const visitCount = incrementOpenCount();
      if (visitCount >= 2) {
        notifyStatusSilently(
          `👀 Саша снова открыла ссылку 3-й версии (уже ${visitCount}-й раз — пошла перемотка назад)!`,
          `[Вход v3] Саша снова зашла по ссылке (уже ${visitCount}-й раз)! 👀`,
          'open'
        );
      } else {
        notifyStatusSilently(
          '👀 Саша только что зашла по ссылке в 3-ю версию открытки (пошла перемотка назад)!',
          '[Вход v3] Саша только что зашла по ссылке в 3-ю версию! 👀',
          'open'
        );
      }

      if (!hadGeoAtSend && WISH_WEBHOOK_URL) {
        visitorGeoPromise.then(() => {
          if (visitorMeta.ip) {
            notifyStatusSilently(
              `📍 Догрузились IP и город для входа (${visitorMeta.id}):\n${formatGeoBlock(false)}`,
              `[Гео входа ${visitorMeta.id}] ${formatGeoBlock(true)}`,
              'status'
            );
          }
        });
      }
    };

    window.addEventListener('pagehide', sendEntryNotificationOnce, { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        sendEntryNotificationOnce();
      }
    });

    Promise.race([
      visitorEnrichPromise,
      new Promise((resolve) => window.setTimeout(resolve, 1150))
    ]).then(sendEntryNotificationOnce);

    // Wait until all critical textures & fonts are decoded on cold cache before kicking off rewind!
    preloadV3CriticalAssets().then(() => {
      // +0.00s: Start cinematic backwards rewind!
      document.body.classList.add('is-v3-rewinding');
      windImpulse = 3.2;
      playTapeRewindSound(5.2);
      implodeSkyFireworkToTree();

      // +0.75s: 5 blown-off metal shards fly INWARDS from off-screen to reassemble Trash Can
      const tShardsIn = window.setTimeout(() => {
        scene.classList.remove('is-gone');
        scene.classList.add('is-ripping', 'is-rewind-shards');
      }, 750);

      // +1.47s: Pressurized red-hot closed Trash Can shrinks & cools back to 1.0x
      const tPressureDown = window.setTimeout(() => {
        scene.classList.remove('is-rewind-shards');
        scene.classList.add('is-trash-closed', 'is-trash-pressurized', 'is-rewind-pressure');
        setTrashFirePhase('pressurized');
      }, 1470);

      // +1.95s: Lid pops open (-56deg) & roaring dumpster flames suck back inside
      const tLidOpenFire = window.setTimeout(() => {
        scene.classList.remove('is-trash-closed', 'is-trash-pressurized', 'is-rewind-pressure');
        scene.classList.add('is-trash-open', 'is-trash-burning', 'is-rewind-fire');
        setTrashFirePhase('burning');
      }, 1950);

      const tFireOut = window.setTimeout(() => {
        scene.classList.remove('is-trash-burning');
        setTrashFirePhase('none');
      }, 2410);

      // +2.47s: 5th captioned screenshot ("никогда не говори никогда") flies UP out of open Trash Can
      const tShot5Out = window.setTimeout(() => {
        scene.classList.remove('is-rewind-fire');
        scene.classList.add('is-rewind-shot5');
        playPaperRustle(0.6);
      }, 2470);

      // +3.59s: 4 horizontal chat screenshots fly UP out of open Trash Can in reverse cascade
      const tStripsOut = window.setTimeout(() => {
        scene.classList.remove('is-rewind-shot5');
        scene.classList.add('is-rewind-strips');
        playPaperRustle(0.75);
      }, 3590);

      // +4.59s: Ripped envelope halves leap UP out of Trash Can & zip their jagged tear shut + Tree heals green!
      const tUnrip = window.setTimeout(() => {
        scene.classList.remove('is-rewind-strips', 'is-trash-open');
        scene.classList.add('is-rewind-unrip');
        playPaperRustle(0.95);
      }, 4590);

      const tTreeHeal = window.setTimeout(() => {
        treeFirePhase = 'none';
        document.body.classList.remove('is-tree-burning', 'is-tree-burned');
      }, 5010);

      // +5.51s: Intact envelope unseals & unfolds right onto Secret Page 7!
      const tOpenSecret = window.setTimeout(() => {
        scene.classList.remove('is-ripping', 'is-rewind-unrip');
        currentIndex = SECRET_PAGE_INDEX;
        isOpen = true;
        updatePagesState();
        scene.classList.add('is-open', 'is-opening', 'is-secret');
        playPaperRustle(1.0);
      }, 5510);

      const tRewindStop = window.setTimeout(() => {
        scene.classList.remove('is-opening');
        document.body.classList.remove('is-v3-rewinding', 'is-v3-boot');
      }, 5970);

      // +6.57s: Rewound Secret Page 7 starts trembling right before ripping apart
      const tSecretShake = window.setTimeout(() => {
        scene.classList.add('is-secret-shaking');
      }, 6570);

      // +6.87s: "разрывается" — Secret Page 7 rips into 4 jagged torn pieces with real cloned typography!
      const tSecretTear = window.setTimeout(() => {
        const secretInner = document.querySelector('.page-inner--secret');
        const scrapInks = document.querySelectorAll('.secret-scrap__ink');
        if (secretInner && scrapInks.length > 0) {
          scrapInks.forEach((slot) => {
            slot.innerHTML = '';
            const clone = secretInner.cloneNode(true);
            clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
            slot.appendChild(clone);
          });
        }
        scene.classList.remove('is-secret-shaking');
        scene.classList.add('is-secret-tearing');
        playEnvelopeRipAndWindSound();
        const sRect = letterDeck.getBoundingClientRect();
        burstParticles(
          sRect.left + sRect.width * 0.5,
          sRect.top + sRect.height * 0.5,
          14,
          ['✨', '💨']
        );
      }, 6870);

      // +7.65s: "скомкивается" — All 4 torn pieces wrinkle, fold in 3D & crunch into the photorealistic 3D paper ball!
      const tSecretCrumple = window.setTimeout(() => {
        secretBurnState = 'unburned';
        localFlameWisps = [];
        localMicroSparks = [];
        renderSecretBurnCanvas(performance.now());
        scene.classList.remove('is-secret-tearing');
        scene.classList.add('is-secret-crumpling');
        playPaperCrumpleSound();
      }, 7650);

      // +8.61s: "и сгорает" — Glowing molten ember front ignites at bottom & eats organically across the 3D paper folds!
      const tSecretBurn = window.setTimeout(() => {
        secretBurnState = 'burning';
        secretBurnStartMs = performance.now();
        scene.classList.remove('is-secret-crumpling');
        scene.classList.add('is-secret-burning');
        playTrashIgniteSound();
      }, 8610);

      // +10.83s: "открывается 6 страница" — Burned ball finishes turning to drifting ash, timer heals & Page 6 blooms open!
      const tRevealPage6 = window.setTimeout(() => {
        secretBurnState = 'idle';
        secretWadFirePhase = 'none';
        if (secretBurnCtx && secretBurnCanvas) {
          secretBurnCtx.clearRect(0, 0, secretBurnCanvas.width, secretBurnCanvas.height);
        }
        isV3IntroGlitch = false;
        couponActivated = true;
        wishSent = true;
        applySavedWishUI();
        resetFinaleBreakUI();

        scene.classList.remove('is-secret-burning', 'is-secret');
        currentIndex = FINALE_PAGE_INDEX;
        updatePagesState();

        const page6El = pages[FINALE_PAGE_INDEX];
        if (page6El) {
          page6El.classList.remove('is-v3-revealed');
          void page6El.offsetWidth;
          page6El.classList.add('is-v3-revealed');
        }
        if (finaleHeart) {
          finaleHeart.classList.remove('is-v3-healed');
          void finaleHeart.offsetWidth;
          finaleHeart.classList.add('is-v3-healed');
        }

        const sRect = scene.getBoundingClientRect();
        burstParticles(
          sRect.left + sRect.width * 0.5,
          sRect.top + sRect.height * 0.48,
          20,
          ['✨', '❤️', '❄️', '⭐']
        );
        playPaperRustle(0.95);
        playChime([523.25, 659.25, 783.99, 1046.5], 0.95);

        if (!hasReportedOpen) {
          hasReportedOpen = true;
          openedAtMs = Date.now();
          notifyStatusSilently(
            '⏪✨ У Саши доиграла перемотка — секретная страница сгорела и открылась 6-я страница!',
            '[v3] Перемотка назад завершена — секретная страница сгорела, открыта 6-я страница ✨',
            'status'
          );
        }
      }, 10830);

      const tUnlock = window.setTimeout(() => {
        const page6El = pages[FINALE_PAGE_INDEX];
        if (page6El) {
          page6El.classList.remove('is-v3-revealed');
        }
        if (finaleHeart) {
          finaleHeart.classList.remove('is-v3-healed');
        }
        isAnimating = false;
      }, 11530);

      // +12.33s (~1.5s after Page 6 opens): Show final question modal automatically over Page 6!
      const tForeverModal = window.setTimeout(() => {
        openForeverModal();
      }, 12330);

      finaleTimers.push(
        tShardsIn,
        tPressureDown,
        tLidOpenFire,
        tFireOut,
        tShot5Out,
        tStripsOut,
        tUnrip,
        tTreeHeal,
        tOpenSecret,
        tRewindStop,
        tSecretShake,
        tSecretTear,
        tSecretCrumple,
        tSecretBurn,
        tRevealPage6,
        tUnlock,
        tForeverModal
      );
    });
  }

  initPhotorealisticPaperBall();
  initForeverModal();
  initNewYearCountdown();
  applySavedWishUI();
  applyEnvelopePostreadUI();
  startV3RewindIntro();
  syncRemoteResetEpoch();
})();
