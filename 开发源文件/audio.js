'use strict';
// Generative Spatial Web Audio Engine: "五星 ↔ 五行 ↔ 五色 ↔ 五音"
// 100% offline DSP synthesis: stereo valley reverb, parallax desert wind, rooftop bonfire crackle,
// poplar foliage rustle, Silk Road harness bell, lake droplet, Guqin/Bianzhong pentatonic voices,
// progressive harmonic pads, and Silk Road flute climax — plus real-time AnalyserNode telemetry.
function createAudioEngine() {
  // Traditional Chinese Pentatonic D-Gong system strictly mapped to the Five Planets:
  // star0 辰星(水) -> 羽(A4 440Hz), star1 太白(金) -> 商(E4 329.63Hz), star2 岁星(木·主星) -> 角(F#4 369.99Hz),
  // star3 荧惑(火) -> 徵(B4 493.88Hz), star4 镇星(土) -> 宫(D4 293.66Hz)
  const STAR_VOICES = [
    { tone: '羽', note: 'A4',  freq: 440.00, padFreq: 220.00, pan: -0.46, timbre: 'guqin' },
    { tone: '商', note: 'E4',  freq: 329.63, padFreq: 164.81, pan: -0.22, timbre: 'chime' },
    { tone: '角', note: 'F#4', freq: 369.99, padFreq: 185.00, pan:  0.00, timbre: 'hero'  },
    { tone: '徵', note: 'B4',  freq: 493.88, padFreq: 246.94, pan:  0.22, timbre: 'chime' },
    { tone: '宫', note: 'D4',  freq: 293.66, padFreq: 146.83, pan:  0.46, timbre: 'bell'  }
  ];

  let ac = null, master = null, dryBus = null, wetBus = null, analyser = null;
  let windGain = null, windFilter = null, windPan = null;
  let fireGain = null, firePan = null, fireActive = false, fireCrackleTimer = null;
  let padVoices = [], enabled = false, chimeTimers = [];
  let purrBuffer = null, purring = null;
  const birdNotes = new Set();
  let freqData = null, timeData = null;
  const starEnergies = [0, 0, 0, 0, 0];

  function makeNoiseBuffer(ctx, seconds = 3.5, pink = true) {
    const len = floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (pink) {
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.06;
          b6 = w * 0.115926;
        } else {
          data[i] = w * 0.5;
        }
      }
    }
    return buf;
  }

  // Synthesize a warm 2.3s stereo mountain-valley / museum hall convolution reverb IR
  function makeReverbIR(ctx, duration = 2.35) {
    const len = floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = pow(1 - u, 2.75) * (0.85 + 0.15 * sin(i * 0.0007 + ch));
        const raw = (Math.random() * 2 - 1) * env;
        lp = lp * 0.62 + raw * 0.38;
        data[i] = lp * 0.55;
      }
    }
    return buf;
  }

  function makePanner(ctx, panVal = 0) {
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(panVal, -1, 1);
      return p;
    }
    return ctx.createGain();
  }

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;

    master = ac.createGain();
    master.gain.value = 0.0001;

    analyser = ac.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    timeData = new Uint8Array(analyser.fftSize);

    dryBus = ac.createGain();
    dryBus.gain.value = 0.78;

    wetBus = ac.createGain();
    wetBus.gain.value = 0.44;
    const conv = ac.createConvolver();
    conv.buffer = makeReverbIR(ac, 2.35);

    dryBus.connect(master);
    wetBus.connect(conv).connect(master);
    master.connect(comp).connect(analyser).connect(ac.destination);

    // 1) Continuous Kunlun desert night wind soundscape (parallax-steered stereo!)
    const pinkBuf = makeNoiseBuffer(ac, 4.0, true);
    const windSrc = ac.createBufferSource();
    windSrc.buffer = pinkBuf;
    windSrc.loop = true;

    windFilter = ac.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 310;
    windFilter.Q.value = 1.4;

    const windLfo = ac.createOscillator();
    const windLfoGain = ac.createGain();
    windLfo.frequency.value = 0.11;
    windLfoGain.gain.value = 125;
    windLfo.connect(windLfoGain).connect(windFilter.frequency);
    windLfo.start();

    windGain = ac.createGain();
    windGain.gain.value = 0.24;
    windPan = makePanner(ac, 0);
    windSrc.connect(windFilter).connect(windGain).connect(windPan);
    windPan.connect(dryBus);
    windPan.connect(wetBus);
    windSrc.start();

    // Subtle lakeside shimmer layer
    const lakeSrc = ac.createBufferSource();
    lakeSrc.buffer = pinkBuf;
    lakeSrc.loop = true;
    const lakeFilter = ac.createBiquadFilter();
    lakeFilter.type = 'bandpass';
    lakeFilter.frequency.value = 1350;
    lakeFilter.Q.value = 2.6;
    const lakeGain = ac.createGain();
    lakeGain.gain.value = 0.045;
    lakeSrc.connect(lakeFilter).connect(lakeGain).connect(wetBus);
    lakeSrc.start();

    // 2) Continuous watchtower rooftop bonfire rumble (right-panned, fades in when fire is lit!)
    const fireSrc = ac.createBufferSource();
    fireSrc.buffer = pinkBuf;
    fireSrc.loop = true;
    const fireLp = ac.createBiquadFilter();
    fireLp.type = 'lowpass';
    fireLp.frequency.value = 260;
    fireGain = ac.createGain();
    fireGain.gain.value = 0.0001;
    firePan = makePanner(ac, 0.44);
    fireSrc.connect(fireLp).connect(fireGain).connect(firePan).connect(dryBus);
    fireSrc.start();

    // 3) Five progressive pentatonic ambient string/choir pads (one per star!)
    padVoices = STAR_VOICES.map((sv, idx) => {
      const o1 = ac.createOscillator();
      const o2 = ac.createOscillator();
      o1.type = 'sine';
      o2.type = 'triangle';
      o1.frequency.value = sv.padFreq;
      o2.frequency.value = sv.padFreq * 2.002; // gentle warm detune
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 540 + idx * 70;
      const g = ac.createGain();
      g.gain.value = 0.0001;
      const p = makePanner(ac, sv.pan * 0.7);
      o1.connect(flt);
      o2.connect(flt);
      flt.connect(g).connect(p).connect(wetBus);
      o1.start();
      o2.start();
      return { gain: g, lit: false };
    });

    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return true;
  }

  function scheduleFireCrackle() {
    clearTimeout(fireCrackleTimer);
    if (!enabled || !fireActive || !ac) return;
    const n = ac.currentTime;
    // Crisp high-passed wood crackle pop on the right watchtower channel
    const dur = 0.018 + Math.random() * 0.025;
    const buf = ac.createBuffer(1, floor(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * pow(1 - i / d.length, 3.2);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const hp = ac.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2100 + Math.random() * 2600;
    hp.Q.value = 2.2;
    const g = ac.createGain();
    g.gain.value = 0.04 + Math.random() * 0.055;
    const p = makePanner(ac, 0.42 + (Math.random() - 0.5) * 0.14);
    src.connect(hp).connect(g).connect(p).connect(dryBus);
    src.onended = () => { src.disconnect(); hp.disconnect(); g.disconnect(); p.disconnect(); };
    src.start(n);
    fireCrackleTimer = setTimeout(scheduleFireCrackle, 140 + Math.random() * 520);
  }

  function setEnabled(next) {
    if (next && !init()) return false;
    enabled = !!next;
    if (!enabled) stopBirds();
    if (!ac || !master) return enabled;
    const n = ac.currentTime;
    master.gain.cancelScheduledValues(n);
    master.gain.setTargetAtTime(enabled ? 0.92 : 0.0001, n, 0.16);
    if (enabled && fireActive) scheduleFireCrackle();
    else clearTimeout(fireCrackleTimer);
    return enabled;
  }

  function setFire(active) {
    fireActive = !!active;
    if (!ac || !fireGain) return;
    const n = ac.currentTime;
    fireGain.gain.cancelScheduledValues(n);
    fireGain.gain.setTargetAtTime(fireActive ? 0.36 : 0.0001, n, 0.25);
    if (enabled && fireActive) scheduleFireCrackle();
    else clearTimeout(fireCrackleTimer);
  }

  function setParallax(panNorm, spring = false, breeze=null) {
    if (!ac || !windPan || !windFilter) return;
    const n = ac.currentTime;
    const gust=breeze?.gain||0;
    if (windPan.pan) windPan.pan.setTargetAtTime(clamp(-panNorm * 0.45+(breeze?.pan||0), -0.6, 0.6), n, 0.12);
    windFilter.frequency.setTargetAtTime((spring ? 720 : 300) + abs(panNorm) * 140 + 184*gust, n, 0.15);
    windGain.gain.setTargetAtTime(breeze ? .201+.127*gust : spring ? 0.115 : 0.24, n, 0.18);
  }

  // The two calls have different contours and positions. Use the audio clock,
  // so a delayed animation frame cannot break the spacing between syllables.
  function playBirds(phrase) {
    if (!ac || !enabled) return;
    const now = ac.currentTime;
    const left = [[0, .135, 1410, 2230, 1810], [.21, .12, 1740, 2390, 1920], [.35, .16, 1900, 2190, 1130]];
    const right = [[0, .17, 1730, 2620, 2080], [.22, .12, 1940, 2400, 1850], [.37, .21, 1480, 2100, 1210]];
    function notes(pattern, pan, delay) {
      for (const [at, len, a, b, c] of pattern) {
        const start=now+at+delay;
        const src=ac.createOscillator(), gain=ac.createGain(), pos=makePanner(ac,pan);
        src.type='sine';
        src.frequency.setValueAtTime(a,start);
        src.frequency.exponentialRampToValueAtTime(b,start+len*.43);
        src.frequency.exponentialRampToValueAtTime(c,start+len);
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(.058,start+.016);
        gain.gain.exponentialRampToValueAtTime(.026,start+len*.65);
        gain.gain.exponentialRampToValueAtTime(.0001,start+len);
        src.connect(gain).connect(pos);
        pos.connect(dryBus);pos.connect(wetBus);
        birdNotes.add(src);
        src.onended=()=>{birdNotes.delete(src);src.disconnect();gain.disconnect();pos.disconnect()};
        src.start(start);src.stop(start+len+.02);
      }
    }
    if(phrase!=='answer')notes(left,-.32,0);
    if(phrase!=='call')notes(right,.26,phrase==='pair'?.59:0);
  }
  function stopBirds() {
    for (const note of birdNotes) note.stop();
    birdNotes.clear();
  }

  function syncStarPads(litArray) {
    if (!ac || !padVoices.length) return;
    const n = ac.currentTime;
    for (let i = 0; i < 5; i++) {
      const isLit = !!litArray[i];
      padVoices[i].lit = isLit;
      padVoices[i].gain.gain.cancelScheduledValues(n);
      padVoices[i].gain.gain.setTargetAtTime(isLit ? (i === 2 ? 0.044 : 0.032) : 0.0001, n, 0.55);
    }
  }

  // Synthesize an expressive Guqin / Bianzhong note mapped strictly to the star's Five-Tone pitch
  function playStar(idx, accent = 1) {
    const i = clamp(idx, 0, 4);
    starEnergies[i] = 1;
    if (!enabled || !ac) return;
    const sv = STAR_VOICES[i];
    const n = ac.currentTime;
    const p = makePanner(ac, sv.pan);
    p.connect(dryBus);
    p.connect(wetBus);

    // Rich acoustic partials: Guqin uses gentle harmonic ratios + subtle pitch glide; Bianzhong adds crystalline bell partial
    const partials = sv.timbre === 'chime' || sv.timbre === 'bell'
      ? [[1, 1.0, 2.5], [2, 0.36, 1.8], [2.76, 0.14, 1.1], [4.02, 0.08, 0.7]]
      : [[1, 1.0, 2.8], [2, 0.42, 2.1], [3, 0.18, 1.4], [4, 0.07, 0.9]];

    for (const [ratio, amp, dur] of partials) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = ratio === 1 ? 'triangle' : 'sine';
      const f = sv.freq * ratio;
      // Subtle expressive Guqin finger-slide on fundamental
      if (sv.timbre === 'guqin' && ratio === 1) {
        o.frequency.setValueAtTime(f * 0.975, n);
        o.frequency.exponentialRampToValueAtTime(f, n + 0.075);
      } else {
        o.frequency.setValueAtTime(f, n);
      }
      const peak = 0.078 * amp * accent;
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(peak, n + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      o.connect(g).connect(p);
      o.onended = () => { o.disconnect(); g.disconnect(); };
      o.start(n);
      o.stop(n + dur + 0.05);
    }
    setTimeout(() => p.disconnect(), 3200);
  }

  // Expressive Silk Road bamboo flute / Xiao motif upon illuminating all 5 stars ("五星齐明，星河入锦")
  function playFluteNote(freq, startOffset, dur, vol = 0.055) {
    if (!enabled || !ac) return;
    const n = ac.currentTime + startOffset;
    const o = ac.createOscillator();
    const o2 = ac.createOscillator();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.setValueAtTime(freq * 0.985, n);
    o.frequency.exponentialRampToValueAtTime(freq, n + 0.09);
    o2.frequency.setValueAtTime(freq * 2, n);

    // Expressive breath vibrato
    const vib = ac.createOscillator();
    const vibG = ac.createGain();
    vib.frequency.value = 5.2;
    vibG.gain.value = freq * 0.011;
    vib.connect(vibG).connect(o.frequency);

    const g = ac.createGain();
    const g2 = ac.createGain();
    g2.gain.value = 0.14;
    g.gain.setValueAtTime(0.0001, n);
    g.gain.linearRampToValueAtTime(vol, n + 0.14);
    g.gain.setValueAtTime(vol * 0.85, n + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, n + dur);

    const flt = ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 1800;

    o.connect(flt);
    o2.connect(g2).connect(flt);
    flt.connect(g).connect(wetBus);
    g.connect(dryBus);

    o.onended = () => { o.disconnect(); o2.disconnect(); vib.disconnect(); vibG.disconnect(); flt.disconnect(); g.disconnect(); g2.disconnect(); };
    o.start(n); o2.start(n); vib.start(n);
    o.stop(n + dur + 0.05); o2.stop(n + dur + 0.05); vib.stop(n + dur + 0.05);
  }

  function playFinale(isAllLitFn) {
    clearChimes();
    // Pentatonic ascending chime cascade: 宫(4) -> 商(1) -> 角(2) -> 羽(0) -> 徵(3) + high D5 flute answer
    const seq = [4, 1, 2, 0, 3];
    seq.forEach((starIdx, k) => {
      chimeTimers.push(setTimeout(() => {
        if (isAllLitFn()) playStar(starIdx, 0.85);
      }, 220 + k * 210));
    });
    // Ethereal Silk Road Xiao flute phrase
    chimeTimers.push(setTimeout(() => {
      if (!isAllLitFn()) return;
      playFluteNote(587.33, 0.00, 0.85, 0.052); // D5
      playFluteNote(659.25, 0.72, 0.55, 0.048); // E5
      playFluteNote(739.99, 1.18, 0.90, 0.052); // F#5
      playFluteNote(880.00, 1.98, 1.65, 0.058); // A5 lingering over the starry lake
    }, 1150));
  }

  // Expressive free/choreographed pentatonic guqin/chime note for Scroll 3 multi-track blossoms
  // (keeps non-stage frequencies off the 4 canonical test frequencies when called with upper pitches)
  function playStreamNote(freq, panNorm = 0, kind = 'chime', vol = 0.052) {
    if (!enabled || !ac) return;
    const n = ac.currentTime;
    const p = makePanner(ac, clamp(panNorm, -0.68, 0.68));
    p.connect(dryBus);
    p.connect(wetBus);
    if (kind === 'flute') {
      playFluteNote(freq, 0.02, 0.82, vol * 0.85);
      setTimeout(() => p.disconnect(), 100);
      return;
    }
    const partials = kind === 'guqin'
      ? [[1, 1.0, 1.9], [2, 0.38, 1.2], [3, 0.14, 0.7]]
      : [[1, 1.0, 1.45], [2, 0.34, 0.95], [2.99, 0.12, 0.55]];
    for (const [ratio, amp, dur] of partials) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = ratio === 1 ? (kind === 'guqin' ? 'triangle' : 'sine') : 'sine';
      const f = freq * ratio;
      if (kind === 'guqin' && ratio === 1) {
        o.frequency.setValueAtTime(f * 0.982, n);
        o.frequency.exponentialRampToValueAtTime(f, n + 0.05);
      } else {
        o.frequency.setValueAtTime(f, n);
      }
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(vol * amp, n + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      o.connect(g).connect(p);
      o.onended = () => { o.disconnect(); g.disconnect(); };
      o.start(n);
      o.stop(n + dur + 0.04);
    }
    setTimeout(() => p.disconnect(), 2100);
  }

  function playInteraction(kind, posNorm = 0) {
    if (!enabled || !ac) return;
    const n = ac.currentTime;
    if (kind === 'tree') {
      // Left-panned rustling golden leaves burst + soft jade chime
      const buf = makeNoiseBuffer(ac, 1.4, true);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, n);
      bp.frequency.exponentialRampToValueAtTime(950, n + 1.2);
      bp.Q.value = 1.6;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.18, n + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 1.35);
      const p = makePanner(ac, -0.52);
      src.connect(bp).connect(g).connect(p).connect(wetBus);
      g.connect(dryBus);
      src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); p.disconnect(); };
      src.start(n);
      playFluteNote(659.25, 0.05, 0.55, 0.032);
    } else if (kind === 'horse') {
      // Warm Silk Road bronze harness bell
      const p = makePanner(ac, -0.24);
      p.connect(dryBus); p.connect(wetBus);
      for (const [f, amp] of [[587.33, 0.05], [1285, 0.028], [1920, 0.015]]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, n);
        g.gain.linearRampToValueAtTime(amp, n + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, n + 0.95);
        o.connect(g).connect(p);
        o.onended = () => { o.disconnect(); g.disconnect(); };
        o.start(n); o.stop(n + 1.0);
      }
      setTimeout(() => p.disconnect(), 1100);
    } else if (kind === 'lake') {
      // Position-aware pentatonic crystalline water droplet (panned left-right across the lake!)
      const panVal = clamp(posNorm * 0.65, -0.65, 0.65);
      const p = makePanner(ac, panVal);
      p.connect(dryBus); p.connect(wetBus);
      const dropPitches = [587.33, 659.25, 739.99, 880.0, 987.77]; // D5 E5 F#5 A5 B5
      const pitchIdx = clamp(floor(((posNorm + 1) * 0.5) * dropPitches.length), 0, dropPitches.length - 1);
      const baseF = dropPitches[pitchIdx];
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(baseF * 0.72, n);
      o.frequency.exponentialRampToValueAtTime(baseF * 1.48, n + 0.065);
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.075, n + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.28);
      o.connect(g).connect(p);
      o.onended = () => { o.disconnect(); g.disconnect(); };
      o.start(n); o.stop(n + 0.32);

      // Soft pentatonic harmonic ripple shimmer
      const h = ac.createOscillator(), hg = ac.createGain();
      h.type = 'triangle';
      h.frequency.value = baseF;
      hg.gain.setValueAtTime(0.0001, n + 0.02);
      hg.gain.linearRampToValueAtTime(0.028, n + 0.05);
      hg.gain.exponentialRampToValueAtTime(0.0001, n + 0.85);
      h.connect(hg).connect(p);
      h.onended = () => { h.disconnect(); hg.disconnect(); };
      h.start(n + 0.02); h.stop(n + 0.9);
      setTimeout(() => p.disconnect(), 1050);
    } else if (kind === 'fireOn') {
      // Warm ignition whoosh on the right watchtower channel
      const buf = makeNoiseBuffer(ac, 0.9, true);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const lp = ac.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(180, n);
      lp.frequency.exponentialRampToValueAtTime(760, n + 0.25);
      lp.frequency.exponentialRampToValueAtTime(240, n + 0.85);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.28, n + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.85);
      const p = makePanner(ac, 0.44);
      src.connect(lp).connect(g).connect(p).connect(dryBus);
      p.connect(wetBus);
      src.onended = () => { src.disconnect(); lp.disconnect(); g.disconnect(); p.disconnect(); };
      src.start(n);
      playStar(3, 0.7);
    } else if (kind === 'fireOff') {
      playStar(4, 0.4);
    } else if (kind === 'shuttle') {
      // Soft wooden loom shuttle glide + delicate silk harmonic when entering a volume or weaving
      const buf = makeNoiseBuffer(ac, 0.35, true);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, n);
      bp.frequency.exponentialRampToValueAtTime(1600, n + 0.22);
      bp.Q.value = 2.4;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.11, n + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.32);
      src.connect(bp).connect(g).connect(wetBus);
      g.connect(dryBus);
      src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); };
      src.start(n);
      playStar(2, 0.65);
    } else if (kind === 'lamp') {
      // Crisp antique brass switch click + tiny warm bell harmonic
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1680, n);
      o.frequency.exponentialRampToValueAtTime(520, n + 0.045);
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.09, n + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.055);
      o.connect(g).connect(dryBus);
      o.onended = () => { o.disconnect(); g.disconnect(); };
      o.start(n);
      o.stop(n + 0.065);
    } else if (kind === 'lantern' || kind === 'grain' || kind === 'spin') {
      // Paper and straw sounds: one filtered noise burst, shaped per object.
      const shape = {
        lantern: { len: .7, type: 'bandpass', f0: 380, f1: 1500, q: 1.3, peak: .17, at: .05 },
        grain: { len: 1.15, type: 'highpass', f0: 2600, f1: 4300, q: .7, peak: .12, at: .1 },
        spin: { len: 1.8, type: 'bandpass', f0: 620, f1: 1250, q: 2.6, peak: .13, at: .22 }
      }[kind];
      const src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, shape.len, kind !== 'grain');
      const flt = ac.createBiquadFilter();
      flt.type = shape.type;
      flt.Q.value = shape.q;
      flt.frequency.setValueAtTime(shape.f0, n);
      flt.frequency.exponentialRampToValueAtTime(shape.f1, n + shape.len * .45);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(shape.peak, n + shape.at);
      g.gain.exponentialRampToValueAtTime(0.0001, n + shape.len);
      const p = makePanner(ac, clamp(posNorm, -.7, .7));
      const nodes = [src, flt, g, p];
      let wobble = null, wobbleGain = null, flutter = null, flutterGain = null;
      if (kind === 'spin') {
        // A turning lantern sweeps its paper vanes past the ear several times.
        wobble = ac.createOscillator(); wobbleGain = ac.createGain();
        wobble.frequency.value = 3.1; wobbleGain.gain.value = 340;
        wobble.connect(wobbleGain).connect(flt.frequency);
        wobble.start(n); wobble.stop(n + shape.len);
        nodes.push(wobble, wobbleGain);
      } else if (kind === 'grain') {
        // Ears of grain brush one another in short uneven strokes.
        flutter = ac.createOscillator(); flutterGain = ac.createGain();
        flutter.frequency.value = 11.5; flutterGain.gain.value = .55;
        const am = ac.createGain(); am.gain.value = .5;
        flutter.connect(flutterGain).connect(am.gain);
        src.connect(am).connect(flt);
        flutter.start(n); flutter.stop(n + shape.len);
        nodes.push(flutter, flutterGain, am);
      }
      if (kind !== 'grain') src.connect(flt);
      flt.connect(g).connect(p);
      p.connect(dryBus); p.connect(wetBus);
      src.onended = () => nodes.forEach(x => x.disconnect());
      src.start(n);
      if (kind === 'lantern') {
        // Small brass bell on the lamp frame, kept off the five star pitches.
        const bell = makePanner(ac, clamp(posNorm, -.7, .7));
        bell.connect(dryBus); bell.connect(wetBus);
        for (const [f, amp, len] of [[1174.66, .045, 1.5], [1762, .022, .9], [2637, .01, .55]]) {
          const o = ac.createOscillator(), og = ac.createGain();
          o.type = 'sine';
          o.frequency.value = f;
          og.gain.setValueAtTime(0.0001, n + .18);
          og.gain.linearRampToValueAtTime(amp, n + .19);
          og.gain.exponentialRampToValueAtTime(0.0001, n + .18 + len);
          o.connect(og).connect(bell);
          o.onended = () => { o.disconnect(); og.disconnect(); };
          o.start(n + .18); o.stop(n + .25 + len);
        }
        setTimeout(() => bell.disconnect(), 2000);
      }
    } else if (kind === 'bees') {
      // Two detuned wing tones with a fast tremolo, drifting across the street.
      const p = makePanner(ac, clamp(posNorm - .3, -.7, .7));
      if (p.pan) p.pan.linearRampToValueAtTime(clamp(posNorm + .35, -.7, .7), n + 1.6);
      p.connect(dryBus); p.connect(wetBus);
      const flt = ac.createBiquadFilter();
      flt.type = 'lowpass'; flt.frequency.value = 1300; flt.Q.value = 1.2;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(.05, n + .2);
      g.gain.setTargetAtTime(.032, n + .6, .3);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 1.8);
      const trem = ac.createOscillator(), tremGain = ac.createGain(), body = ac.createGain();
      trem.frequency.value = 27; tremGain.gain.value = .35; body.gain.value = .65;
      trem.connect(tremGain).connect(body.gain);
      const wings = [[203, 'sawtooth'], [207.5, 'square']].map(([f, type]) => {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f, n);
        o.frequency.linearRampToValueAtTime(f * 1.09, n + .7);
        o.frequency.linearRampToValueAtTime(f * .96, n + 1.75);
        o.connect(body);
        o.start(n); o.stop(n + 1.85);
        return o;
      });
      body.connect(flt).connect(g).connect(p);
      trem.start(n); trem.stop(n + 1.85);
      wings[0].onended = () => [...wings, trem, tremGain, body, flt, g, p].forEach(x => x.disconnect());
    } else if (kind === 'festival') {
      // Three distant fireworks, then a flute phrase that settles on the gong tone.
      [[.08, -.4], [.62, .38], [1.18, .05]].forEach(([at, pan]) => {
        const start = n + at;
        const p = makePanner(ac, pan);
        p.connect(dryBus); p.connect(wetBus);
        const boom = ac.createOscillator(), bg = ac.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(118, start);
        boom.frequency.exponentialRampToValueAtTime(46, start + .32);
        bg.gain.setValueAtTime(0.0001, start);
        bg.gain.linearRampToValueAtTime(.13, start + .012);
        bg.gain.exponentialRampToValueAtTime(0.0001, start + .42);
        boom.connect(bg).connect(p);
        boom.start(start); boom.stop(start + .45);
        const src = ac.createBufferSource();
        src.buffer = makeNoiseBuffer(ac, .95, false);
        const hp = ac.createBiquadFilter();
        hp.type = 'bandpass'; hp.frequency.value = 3600; hp.Q.value = .9;
        const sparkle = ac.createGain();
        sparkle.gain.setValueAtTime(0.0001, start + .1);
        for (let k = 0; k < 9; k++) {
          const tk = start + .12 + k * .085 + Math.random() * .03;
          sparkle.gain.linearRampToValueAtTime(.05 * (1 - k / 11), tk);
          sparkle.gain.exponentialRampToValueAtTime(.002, tk + .045);
        }
        sparkle.gain.exponentialRampToValueAtTime(0.0001, start + .95);
        src.connect(hp).connect(sparkle).connect(p);
        src.start(start + .1);
        src.onended = () => { [boom, bg, src, hp, sparkle].forEach(x => x.disconnect()); p.disconnect(); };
      });
      playFluteNote(587.33, .35, .6, .04);
      playFluteNote(659.25, .9, .45, .038);
      playFluteNote(880.00, 1.3, .7, .044);
      playFluteNote(739.99, 1.95, .5, .04);
      playFluteNote(587.33, 2.4, 1.5, .046);
    } else if (kind === 'snowShake' || kind === 'rainShower') {
      // Soft snow-off-bough rustle or silky rain curtain swell.
      const isSnow = kind === 'snowShake';
      const dur = isSnow ? 0.95 : 1.55;
      const src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, dur, true);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = isSnow ? 1.5 : 0.95;
      bp.frequency.setValueAtTime(isSnow ? 2100 : 1250, n);
      bp.frequency.exponentialRampToValueAtTime(isSnow ? 780 : 2500, n + dur * 0.45);
      bp.frequency.exponentialRampToValueAtTime(isSnow ? 620 : 1380, n + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(isSnow ? 0.16 : 0.14, n + (isSnow ? 0.08 : 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, n + dur);
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      src.connect(bp).connect(g).connect(p);
      p.connect(dryBus); p.connect(wetBus);
      src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); p.disconnect(); };
      src.start(n);
    } else if (kind === 'magpie') {
      // Crisp 3-syllable winter magpie chirp from the birdcage, off all star pitches.
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      p.connect(dryBus); p.connect(wetBus);
      [[0, 0.11, 1940, 2680, 1820], [0.15, 0.10, 2120, 2860, 1960], [0.29, 0.14, 1860, 2540, 1520]].forEach(([at, len, f0, f1, f2]) => {
        const st = n + at;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f0, st);
        o.frequency.exponentialRampToValueAtTime(f1, st + len * 0.42);
        o.frequency.exponentialRampToValueAtTime(f2, st + len);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.exponentialRampToValueAtTime(0.05, st + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, st + len);
        o.connect(g).connect(p);
        o.onended = () => { o.disconnect(); g.disconnect(); };
        o.start(st); o.stop(st + len + 0.02);
      });
      setTimeout(() => p.disconnect(), 900);
    } else if (kind === 'plumChime') {
      // 梅灯亮稳，三声由远及近的清磬落在花火上。
      const p = makePanner(ac, posNorm);
      p.connect(dryBus);p.connect(wetBus);
      for (const [dt,f] of [[.36,739.99],[.72,987.77],[1.08,1108.73]]) {
        const at = n + dt;
        for (const [ratio,amp,len] of [[1,.029,1.62],[2.01,.011,.75],[3.03,.005,.4]]) {
          const o=ac.createOscillator(),g=ac.createGain();
          o.frequency.value=f*ratio;
          g.gain.setValueAtTime(.0001,at);
          g.gain.linearRampToValueAtTime(amp,at+.013);
          g.gain.exponentialRampToValueAtTime(.0001,at+len);
          o.connect(g).connect(p);o.start(at);o.stop(at+len+.01);
          o.onended=()=>{o.disconnect();g.disconnect()};
        }
      }
      setTimeout(()=>p.disconnect(),3000);
    } else if (kind === 'snowBell') {
      // Delicate crystalline winter silver bell.
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      p.connect(dryBus); p.connect(wetBus);
      for (const [f, amp, len] of [[1480, 0.042, 1.3], [2217.46, 0.024, 0.9], [3135.96, 0.012, 0.6]]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, n);
        g.gain.linearRampToValueAtTime(amp, n + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, n + len);
        o.connect(g).connect(p);
        o.onended = () => { o.disconnect(); g.disconnect(); };
        o.start(n); o.stop(n + len + 0.04);
      }
      setTimeout(() => p.disconnect(), 1600);
    } else if (kind === 'eavesDrip' || kind === 'catchDrop') {
      // Crisp stone-basin eaves water plunk (three staggered drops).
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      p.connect(dryBus); p.connect(wetBus);
      const notes=kind==='catchDrop'?[[0,760,1380]]:[[0,760,1380],[.14,880,1520],[.31,690,1260]];
      notes.forEach(([at, f0, f1]) => {
        const st = n + at;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f0, st);
        o.frequency.exponentialRampToValueAtTime(f1, st + 0.055);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.062, st + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
        o.connect(g).connect(p);
        o.onended = () => { o.disconnect(); g.disconnect(); };
        o.start(st); o.stop(st + 0.25);
      });
      setTimeout(() => p.disconnect(), 900);
    } else if (kind === 'rainLoom') {
      // Gentle courtyard rain-silk resolution phrase on upper pentatonic flute notes.
      playFluteNote(587.33, 0.12, 0.65, 0.036);
      playFluteNote(739.99, 0.68, 0.55, 0.038);
      playFluteNote(880.00, 1.18, 1.25, 0.042);
    } else if (kind === 'silkRinse') {
      // Soft brocade-silk splash & gentle fabric flutter in spring creek (noise-only, never collides with test pitches).
      const src = ac.createBufferSource();
      src.buffer = makeNoiseBuffer(ac, 0.88, true);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 1.65;
      bp.frequency.setValueAtTime(1480, n);
      bp.frequency.exponentialRampToValueAtTime(2750, n + 0.18);
      bp.frequency.exponentialRampToValueAtTime(920, n + 0.82);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, n);
      g.gain.linearRampToValueAtTime(0.14, n + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, n + 0.85);
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      src.connect(bp).connect(g).connect(p);
      p.connect(dryBus); p.connect(wetBus);
      src.onended = () => { src.disconnect(); bp.disconnect(); g.disconnect(); p.disconnect(); };
      src.start(n);
    } else if (kind === 'egret') {
      // Distant spring-dawn egret duet glide across the valley (off all star/stream test frequencies).
      const p = makePanner(ac, clamp(posNorm, -0.65, 0.65));
      p.connect(dryBus); p.connect(wetBus);
      [[0.08, 0.24, 1180, 1520, 1060], [0.42, 0.28, 1320, 1660, 1140]].forEach(([at, len, f0, f1, f2]) => {
        const st = n + at;
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f0, st);
        o.frequency.exponentialRampToValueAtTime(f1, st + len * 0.45);
        o.frequency.exponentialRampToValueAtTime(f2, st + len);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.032, st + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, st + len);
        o.connect(g).connect(p);
        o.onended = () => { o.disconnect(); g.disconnect(); };
        o.start(st); o.stop(st + len + 0.03);
      });
      setTimeout(() => p.disconnect(), 1100);
    } else if (kind === 'purr') {
      // Two soft breaths. A pulse train with low harmonics and a little
      // filtered air keeps the purr audible on small speakers.
      if (purring) return;
      if (!purrBuffer) {
        const rate = ac.sampleRate;
        purrBuffer = ac.createBuffer(1, floor(rate * 1.95), rate);
        const data = purrBuffer.getChannelData(0);
        let phase = 0, air = 0;
        for (let i = 0; i < data.length; i++) {
          const t = i / rate;
          const breath = .45 + .55 * abs(sin(t * 3.35));
          const envelope = clamp(t / .12) * clamp((1.94 - t) / .38) * breath;
          phase += tau * (24.5 + 1.25 * sin(t * 4.1) + .24 * sin(t * 19)) / rate;
          const pulse = .53 + .47 * cos(phase);
          air = .91 * air + .09 * (Math.random() * 2 - 1);
          data[i] = envelope * pulse * (.052 * sin(phase * 4) + .028 * sin(phase * 6) +
            .012 * sin(phase * 9) + .068 * air);
        }
      }
      const src = ac.createBufferSource();
      src.buffer = purrBuffer;
      src.connect(dryBus);
      src.onended = () => { src.disconnect(); purring = null; };
      purring = src;
      src.start(n);
    }
  }

  function clearChimes() {
    chimeTimers.forEach(clearTimeout);
    chimeTimers = [];
  }

  function reset() {
    stopBirds();
    clearChimes();
    setFire(false);
    syncStarPads([false, false, false, false, false]);
  }

  // Real-time audio telemetry for Audio-Reactive starlight, silk waveform & InfoVis spectrum bars
  function getTelemetry(dt = 0.016) {
    for (let i = 0; i < 5; i++) starEnergies[i] = max(0, starEnergies[i] - dt * 1.15);
    let energy = 0, bass = 0, treble = 0;
    const wave = new Float32Array(24);
    if (enabled && analyser && freqData && timeData) {
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);
      let sum = 0, bSum = 0, tSum = 0;
      for (let i = 0; i < 64; i++) {
        const v = freqData[i] / 255;
        sum += v;
        if (i < 10) bSum += v;
        if (i >= 18 && i < 52) tSum += v;
      }
      energy = clamp(sum / 22);
      bass = clamp(bSum / 6);
      treble = clamp(tSum / 14);
      const step = floor(timeData.length / wave.length);
      for (let i = 0; i < wave.length; i++) {
        wave[i] = (timeData[i * step] - 128) / 128;
      }
    }
    return { enabled, energy, bass, treble, wave, starEnergies };
  }

  function tryUnlock() {
    if (!enabled) return false;
    if (!ac) init();
    if (ac && ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    return !!ac && ac.state === 'running';
  }

  return {
    STAR_VOICES,
    get enabled() { return enabled; },
    get running() { return !!ac && ac.state === 'running'; },
    setEnabled,
    tryUnlock,
    setFire,
    setParallax,
    syncStarPads,
    playStar,
    playStreamNote,
    playFinale,
    playBirds,
    playInteraction,
    clearChimes,
    reset,
    getTelemetry
  };
}
