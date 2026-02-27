// ═══════════════════════════════════════════════════════════
//  SoundEngine.js — High-Fidelity Procedural Audio
//  Inspired by console UIs (Glassy, Airy, Woody textures)
// ═══════════════════════════════════════════════════════════

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let masterGain = null;
let masterComp = null;
let uiReverb = null; // New: UI Space Convolver
let isMuted = false;
let isPlaying = false;
let currentTheme = null;
let ambientNodes = [];

// ─── Constants for Console Feel ─────────────────────────────
const REVERB_SECONDS = 0.8; // Short, tight room
const REVERB_DECAY = 4.0;

export function ensureContext() {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        // Master Chain: Comp -> Limiter -> Master
        masterComp = audioCtx.createDynamicsCompressor();
        masterComp.threshold.value = -12;
        masterComp.knee.value = 30;
        masterComp.ratio.value = 12;
        masterComp.attack.value = 0.003;
        masterComp.release.value = 0.25;

        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.5;

        // UI Reverb (Procedural Impulse Response)
        uiReverb = audioCtx.createConvolver();
        uiReverb.buffer = createImpulseResponse(audioCtx, REVERB_SECONDS, REVERB_DECAY);

        // Dry/Wet Mix (Paraellel)
        const dryGain = audioCtx.createGain(); dryGain.gain.value = 0.8;
        const wetGain = audioCtx.createGain(); wetGain.gain.value = 0.15; // Subtle air

        masterComp.connect(dryGain);
        masterComp.connect(uiReverb);
        uiReverb.connect(wetGain);

        dryGain.connect(masterGain);
        wetGain.connect(masterGain);
        masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

// ─── Procedural Reverb IR ───────────────────────────────────
function createImpulseResponse(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = rate * duration;
    const impulse = ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
        const n = i / length;
        // Exponential decay noise
        const env = Math.pow(1 - n, decay);
        left[i] = (Math.random() * 2 - 1) * env;
        right[i] = (Math.random() * 2 - 1) * env;
    }
    return impulse;
}

// ─── Haptic Feedback (Refined & Sharper) ────────────────────
const hapticPatterns = {
    hover: [2],               // Extremely subtle
    nav: [4],                 // Crisp mechanical tick
    click: [8],               // Solid confirmation
    success: [10, 40, 10, 40, 20], // Celebration ripple
    error: [30, 20, 30],
    modal: [6],
    sent: [8, 30, 4],         // Double tap for sending
};

export function haptic(type = 'click') {
    if (!navigator.vibrate) return;
    const p = hapticPatterns[type] || hapticPatterns.click;
    try { navigator.vibrate(p); } catch (e) { /* fail silent */ }
}

// ─── UI Sound Synthesis (The "Premium" Feel) ────────────────

const createOsc = (ctx, type, freq, dest) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.connect(dest);
    return osc;
};

const createEnv = (ctx, dest, attack, decay, vol = 1) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + attack + decay);
    gain.connect(dest);
    return gain;
};

// 1. Hover: "Airy Swish" (Added Stereo Pan)
function playHover() {
    const ctx = ensureContext();
    const bufferSize = ctx.sampleRate * 0.1; // 100ms noise burst
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Filter Sweep
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3000, ctx.currentTime + 0.1);
    filter.Q.value = 1.0;

    // Stereo Panner (Subtle movement)
    const panner = ctx.createStereoPanner();
    panner.pan.value = (Math.random() * 0.4) - 0.2; // +/- 0.2 Center

    const gain = createEnv(ctx, panner, 0.02, 0.08, 0.05);

    noise.connect(filter);
    filter.connect(gain);
    // Connect to Master Comp (which feeds reverb)
    panner.connect(masterComp);

    noise.start();
    noise.stop(ctx.currentTime + 0.15);
}

// 2. Navigation: "Crystalline Glass" (FM Bell - Light & Airy)
function playNav() {
    const ctx = ensureContext();

    // FM Synthesis for Glass Texture
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();

    const freq = 1100; // High, clear tone

    carrier.frequency.setValueAtTime(freq, ctx.currentTime);
    modulator.frequency.setValueAtTime(freq * 2.5, ctx.currentTime); // 2.5 ratio for bell harmonics

    modGain.gain.setValueAtTime(300, ctx.currentTime);
    modGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.1);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    const gain = createEnv(ctx, masterComp, 0.001, 0.08, 0.15); // Fast, percussive

    carrier.connect(gain);
    carrier.start();
    carrier.stop(ctx.currentTime + 0.15);
    modulator.start();
    modulator.stop(ctx.currentTime + 0.15);
}

// 3. Click/Confirm: "Glassy Clunk" (Refined: Additive Harmonics)
function playClick() {
    const ctx = ensureContext();

    // 1. Low Punch (Triangle - Body)
    const low = ctx.createOscillator();
    low.type = 'triangle';
    low.frequency.setValueAtTime(180, ctx.currentTime);
    const lowGain = createEnv(ctx, masterComp, 0.005, 0.15, 0.25);
    low.connect(lowGain);
    low.start();
    low.stop(ctx.currentTime + 0.2);

    // 2. Fundamental Ping (Sine)
    const high = ctx.createOscillator();
    high.type = 'sine';
    high.frequency.setValueAtTime(1200, ctx.currentTime);
    const highGain = createEnv(ctx, masterComp, 0.002, 0.12, 0.15);
    high.connect(highGain);
    high.start();
    high.stop(ctx.currentTime + 0.15);

    // 3. Harmonic Overtone (New Layer - PS5 Glass)
    const octave = ctx.createOscillator();
    octave.type = 'sine';
    octave.frequency.setValueAtTime(2400, ctx.currentTime); // 2x Freq
    const octGain = createEnv(ctx, masterComp, 0.002, 0.08, 0.08); // Shorter decay
    octave.connect(octGain);
    octave.start();
    octave.stop(ctx.currentTime + 0.1);
}

// 4. Back/Cancel: "Dampened Thud"
function playBack() {
    const ctx = ensureContext();
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.1);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;

    const gain = createEnv(ctx, masterComp, 0.01, 0.1, 0.15);

    osc.connect(filter);
    filter.connect(gain);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
}

// 5. Success: "Magical Sparkle" (Arpeggio)
function playSuccess() {
    const ctx = ensureContext();
    // Major 9th Arp: C5, E5, G5, B5, D6
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];

    notes.forEach((freq, i) => {
        setTimeout(() => {
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = freq;

            // FM Synthesis layer for sparkle
            const mod = ctx.createOscillator();
            mod.frequency.value = freq * 2.5;
            const modGain = ctx.createGain();
            modGain.gain.value = 200;
            mod.connect(modGain);
            modGain.connect(osc.frequency);
            mod.start();
            mod.stop(ctx.currentTime + 0.3);

            const gain = createEnv(ctx, masterComp, 0.02, 0.8, 0.08);
            osc.connect(gain);
            osc.start();
            osc.stop(ctx.currentTime + 0.9);
        }, i * 60);
    });
}

// ─── Unified API ────────────────────────────────────────────

export function playUIFeedback(type) {
    if (isMuted) return;
    try {
        switch (type) {
            case 'hover': playHover(); break;
            case 'nav': playNav(); break;
            case 'click': playClick(); break;
            case 'back': playBack(); break;
            case 'success': playSuccess(); break;
            case 'toggle': playNav(); break;
            default: playClick();
        }
    } catch (e) { /* ignore */ }
}

// Deprecated alias for backward compat
export function playClickSound() { playUIFeedback('click'); }
export function playSuccessChime() { playUIFeedback('success'); }

// ─── Context-Aware Tile Navigation ──────────────────────────
export function playTileNavigation(index, total) {
    if (isMuted) return;
    try {
        const ctx = ensureContext();
        // Base freq drops slightly per index
        const baseFreq = 1000 - (index / total) * 200;

        // FM Glass Recipe
        const carrier = ctx.createOscillator();
        const modulator = ctx.createOscillator();
        const modGain = ctx.createGain();

        carrier.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        modulator.frequency.setValueAtTime(baseFreq * 2.0, ctx.currentTime); // 2.0 ratio (Octave)

        modGain.gain.setValueAtTime(200, ctx.currentTime);
        modGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.08);

        modulator.connect(modGain);
        modGain.connect(carrier.frequency);

        const gain = createEnv(ctx, masterComp, 0.001, 0.06, 0.12);

        carrier.connect(gain);
        carrier.start();
        carrier.stop(ctx.currentTime + 0.1);
        modulator.start();
        modulator.stop(ctx.currentTime + 0.1);

    } catch (e) { /* ignore */ }
}

// ─── Helper: White Noise Buffer ─────────────────────────────
function createNoise(ctx) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start();
    return source;
}

// ─── Subject Ambient Soundscapes (Restored) ─────────────────
const soundscapes = {
    math(ctx, dest) {
        const nodes = [];
        const notes = [261.6, 329.6, 392, 523.2];
        let step = 0;
        function scheduleNote() {
            if (!isPlaying || currentTheme !== 'math') return;
            const freq = notes[step % notes.length];
            const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
            const gain = ctx.createGain();
            const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 2000;
            gain.gain.setValueAtTime(0, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.8);
            osc.connect(filter); filter.connect(gain); gain.connect(dest);
            osc.start(); osc.stop(ctx.currentTime + 2);
            step++; setTimeout(scheduleNote, [500, 500, 750, 1000][step % 4]);
        }
        const pad = ctx.createOscillator(); pad.type = 'triangle'; pad.frequency.value = 130.8;
        const padGain = ctx.createGain(); padGain.gain.value = 0.06;
        pad.connect(padGain); padGain.connect(dest); pad.start();
        nodes.push(pad, padGain); scheduleNote();
        return nodes;
    },
    history(ctx, dest) {
        const nodes = [];
        const freqs = [65.4, 98, 130.8];
        freqs.forEach((freq, i) => {
            const osc = ctx.createOscillator(); osc.type = i === 0 ? 'sawtooth' : 'triangle'; osc.frequency.value = freq;
            const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 400; filter.Q.value = 2;
            const gain = ctx.createGain(); gain.gain.value = 0.04;
            const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15 + i * 0.05;
            const lfoGain = ctx.createGain(); lfoGain.gain.value = freq * 0.02;
            lfo.connect(lfoGain); lfoGain.connect(osc.frequency); lfo.start();
            osc.connect(filter); filter.connect(gain); gain.connect(dest); osc.start();
            nodes.push(osc, gain, lfo, lfoGain, filter);
        });
        function rumble() {
            if (!isPlaying || currentTheme !== 'history') return;
            const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(80, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 1.5);
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 2.5);
            setTimeout(rumble, 6000 + Math.random() * 8000);
        }
        setTimeout(rumble, 3000); return nodes;
    },
    science(ctx, dest) {
        const nodes = [];
        const noise = createNoise(ctx);
        const nFilter = ctx.createBiquadFilter(); nFilter.type = 'bandpass'; nFilter.frequency.value = 800; nFilter.Q.value = 5;
        const nGain = ctx.createGain(); nGain.gain.value = 0.03;
        noise.connect(nFilter); nFilter.connect(nGain); nGain.connect(dest);
        nodes.push(noise, nGain, nFilter);
        function ping() {
            if (!isPlaying || currentTheme !== 'science') return;
            const osc = ctx.createOscillator(); osc.frequency.value = 600 + Math.random() * 1800;
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 1);
            setTimeout(ping, 400 + Math.random() * 1200);
        }
        const pad = ctx.createOscillator(); pad.type = 'triangle'; pad.frequency.value = 220;
        const pGain = ctx.createGain(); pGain.gain.value = 0.04;
        pad.connect(pGain); pGain.connect(dest); pad.start();
        nodes.push(pad, pGain); ping(); return nodes;
    },
    literature(ctx, dest) {
        const nodes = [];
        const freqs = [196, 246.9, 293.7, 370];
        freqs.forEach((freq, i) => {
            const osc = ctx.createOscillator(); osc.frequency.value = freq;
            const gain = ctx.createGain(); gain.gain.value = 0.04;
            const lfo = ctx.createOscillator(); lfo.frequency.value = 0.3 + i * 0.1;
            const lMod = ctx.createGain(); lMod.gain.value = 2;
            lfo.connect(lMod); lMod.connect(osc.frequency); lfo.start();
            osc.connect(gain); gain.connect(dest); osc.start();
            nodes.push(osc, gain, lfo, lMod);
        });
        function pluck() {
            if (!isPlaying || currentTheme !== 'literature') return;
            const mid = [392, 440, 493.9, 587.3, 659.3];
            const osc = ctx.createOscillator(); osc.type = 'triangle';
            osc.frequency.value = mid[Math.floor(Math.random() * mid.length)];
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 2);
            setTimeout(pluck, 2000 + Math.random() * 4000);
        }
        setTimeout(pluck, 1500); return nodes;
    },
    physics(ctx, dest) {
        const nodes = [];
        const osc = ctx.createOscillator(); osc.frequency.value = 300;
        const gain = ctx.createGain(); gain.gain.value = 0.06;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
        const lMod = ctx.createGain(); lMod.gain.value = 150;
        lfo.connect(lMod); lMod.connect(osc.frequency); lfo.start();
        osc.connect(gain); gain.connect(dest); osc.start();
        nodes.push(osc, gain, lfo, lMod);
        function blip() {
            if (!isPlaying || currentTheme !== 'physics') return;
            const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(1200, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.6);
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 1);
            setTimeout(blip, 3000 + Math.random() * 5000);
        }
        setTimeout(blip, 2000); return nodes;
    },
    art(ctx, dest) {
        const nodes = [];
        const shimmer1 = ctx.createOscillator(); shimmer1.frequency.value = 440;
        const shimmer2 = ctx.createOscillator(); shimmer2.frequency.value = 442;
        const gain = ctx.createGain(); gain.gain.value = 0.03;
        shimmer1.connect(gain); shimmer2.connect(gain); gain.connect(dest);
        shimmer1.start(); shimmer2.start(); nodes.push(shimmer1, shimmer2, gain);
        function chime() {
            if (!isPlaying || currentTheme !== 'art') return;
            const pent = [523.2, 587.3, 659.2, 783.9, 880];
            const osc = ctx.createOscillator(); osc.type = 'triangle';
            osc.frequency.value = pent[Math.floor(Math.random() * pent.length)];
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 1.5);
            setTimeout(chime, 800 + Math.random() * 2000);
        }
        chime(); return nodes;
    },
    cs(ctx, dest) {
        const nodes = [];
        const bass = ctx.createOscillator(); bass.type = 'square'; bass.frequency.value = 82.4;
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 300;
        const gain = ctx.createGain(); gain.gain.value = 0.04;
        bass.connect(filter); filter.connect(gain); gain.connect(dest); bass.start();
        nodes.push(bass, gain, filter);
        function tick() {
            if (!isPlaying || currentTheme !== 'cs') return;
            const osc = ctx.createOscillator(); osc.type = 'square';
            osc.frequency.value = 2000 + Math.random() * 4000;
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.04, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 0.05);
            setTimeout(tick, 200 + Math.random() * 600);
        }
        tick(); return nodes;
    },
    break(ctx, dest) {
        const nodes = [];
        const noise = createNoise(ctx);
        const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 400; filter.Q.value = 0.5;
        const gain = ctx.createGain(); gain.gain.value = 0.04;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
        const lMod = ctx.createGain(); lMod.gain.value = 200;
        lfo.connect(lMod); lMod.connect(filter.frequency); lfo.start();
        noise.connect(filter); filter.connect(gain); gain.connect(dest);
        nodes.push(noise, filter, gain, lfo, lMod);
        function drop() {
            if (!isPlaying || currentTheme !== 'break') return;
            const freq = 1000 + Math.random() * 2000;
            const osc = ctx.createOscillator(); osc.frequency.setValueAtTime(freq, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + 0.3);
            const gain = ctx.createGain(); gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
            osc.connect(gain); gain.connect(dest); osc.start(); osc.stop(ctx.currentTime + 0.6);
            setTimeout(drop, 2000 + Math.random() * 5000);
        }
        setTimeout(drop, 1500); return nodes;
    }
};

// ─── Play Ambient Method ────────────────────────────────────
export function playAmbient(theme) {
    const ctx = ensureContext();
    if (isMuted) return;
    if (currentTheme && currentTheme !== theme) stopAmbient();
    if (isPlaying && currentTheme === theme) return;

    currentTheme = theme;
    isPlaying = true;
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 2);

    const sceneFn = soundscapes[theme] || soundscapes.break;
    const nodes = sceneFn(ctx, masterGain);
    ambientNodes = nodes || [];
}

export function stopAmbient() {
    isPlaying = false;
    currentTheme = null;
    if (audioCtx && masterGain) {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime); // fixes abrupt stops
        masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
    }
    setTimeout(() => {
        ambientNodes.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) { } });
        ambientNodes = [];
    }, 600);
}

// ─── Mute Utils ─────────────────────────────────────────────
export function toggleMute() {
    isMuted = !isMuted;
    if (isMuted) stopAmbient();
    else if (currentTheme) playAmbient(currentTheme);
    return isMuted;
}
export function getMuteState() { return isMuted; }
