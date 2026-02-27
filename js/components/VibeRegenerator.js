import { haptic, ensureContext } from './SoundEngine.js?v=4';

/* ═══════════════════════════════════════════════════════════
 *  VibeRegenerator.js — Immersive Full-Screen Calm Experience
 *  A generative-art canvas with procedural ambient audio.
 *  Tapping the tile in the right column launches this screen.
 * ═══════════════════════════════════════════════════════════ */

// ─── Particle class for flowing aurora ─────────────────────
class AuroraParticle {
    constructor(canvas) {
        this.canvas = canvas;
        this.reset();
    }
    reset() {
        this.x = Math.random() * this.canvas.width;
        this.y = Math.random() * this.canvas.height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.2 - 0.15;
        this.radius = Math.random() * 120 + 60;
        this.opacity = Math.random() * 0.12 + 0.04;
        this.hue = Math.random() * 60 + 200; // blue-violet range
        this.life = 0;
        this.maxLife = Math.random() * 600 + 400;
        this.phase = Math.random() * Math.PI * 2;
    }
    update(time) {
        this.life++;
        const breathe = Math.sin(time * 0.0005 + this.phase) * 0.5 + 0.5;
        this.x += this.vx + Math.sin(time * 0.0003 + this.phase) * 0.3;
        this.y += this.vy + Math.cos(time * 0.0004 + this.phase) * 0.15;
        this.currentOpacity = this.opacity * breathe * this.lifeFade();
        this.currentRadius = this.radius * (0.8 + breathe * 0.4);
        if (this.life > this.maxLife || this.y < -this.radius * 2 || this.x < -this.radius * 2 || this.x > this.canvas.width + this.radius * 2) {
            this.reset();
            this.y = this.canvas.height + this.radius;
        }
    }
    lifeFade() {
        const fadeIn = Math.min(this.life / 120, 1);
        const fadeOut = Math.max(0, 1 - (this.life - this.maxLife + 120) / 120);
        return fadeIn * fadeOut;
    }
    draw(ctx) {
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.currentRadius);
        gradient.addColorStop(0, `hsla(${this.hue}, 80%, 65%, ${this.currentOpacity})`);
        gradient.addColorStop(0.5, `hsla(${this.hue + 20}, 70%, 50%, ${this.currentOpacity * 0.4})`);
        gradient.addColorStop(1, `hsla(${this.hue}, 60%, 40%, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(this.x - this.currentRadius, this.y - this.currentRadius, this.currentRadius * 2, this.currentRadius * 2);
    }
}

// ─── Floating text particle for "breathe" cues ────────────
class FloatingWord {
    constructor(canvas) {
        this.canvas = canvas;
        this.words = ['stabilize', 'sync', 'align', 'focus', 'calibrate', 'override'];
        this.reset();
    }
    reset() {
        this.word = this.words[Math.floor(Math.random() * this.words.length)];
        this.x = Math.random() * this.canvas.width * 0.6 + this.canvas.width * 0.2;
        this.y = this.canvas.height + 40;
        this.vy = -(Math.random() * 0.3 + 0.15);
        this.opacity = 0;
        this.maxOpacity = Math.random() * 0.15 + 0.05;
        this.fontSize = Math.random() * 18 + 14;
        this.life = 0;
        this.maxLife = Math.random() * 500 + 300;
    }
    update() {
        this.life++;
        this.y += this.vy;
        if (this.life < 60) this.opacity = (this.life / 60) * this.maxOpacity;
        else if (this.life > this.maxLife - 60) this.opacity = Math.max(0, ((this.maxLife - this.life) / 60) * this.maxOpacity);
        else this.opacity = this.maxOpacity;
        if (this.life > this.maxLife) this.reset();
    }
    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.font = `300 ${this.fontSize}px 'Inter', -apple-system, sans-serif`;
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(this.word, this.x, this.y);
        ctx.restore();
    }
}

// ─── Main VibeRegenerator Module ───────────────────────────
const VibeRegenerator = {
    isActive: false,
    timer: 90,
    interval: null,
    audioNodes: [],
    animFrame: null,
    canvas: null,
    ctx: null,
    particles: [],
    words: [],
    startTime: 0,
    breathPhase: 0,

    init() {
        // Pre-create the full-screen container
        if (!document.getElementById('vibe-screen')) {
            const screen = document.createElement('div');
            screen.id = 'vibe-screen';
            screen.className = 'vibe-screen';
            screen.innerHTML = `
                <canvas id="vibe-canvas"></canvas>
                <div class="vibe-ui">
                    <div class="vibe-breath-ring" id="vibe-breath-ring"></div>
                    <div class="vibe-center-text">
                        <div class="vibe-instruction" id="vibe-instruction">Initiating sync...</div>
                        <div class="vibe-timer-display" id="vibe-timer-display">1:30</div>
                    </div>
                    <button class="vibe-back-btn" id="vibe-back-btn">
                        <i class="ph ph-arrow-left"></i>
                        <span>Terminate Sequence</span>
                    </button>
                </div>
            `;
            document.body.appendChild(screen);
        }
    },

    trigger() {
        if (this.isActive) return;
        this.isActive = true;
        this.timer = 90;
        this.startTime = performance.now();
        haptic('success');

        const screen = document.getElementById('vibe-screen');
        screen.classList.add('active');

        // Setup canvas
        this.canvas = document.getElementById('vibe-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', this._resizeBound = () => this.resizeCanvas());

        // Create particles
        this.particles = [];
        for (let i = 0; i < 25; i++) {
            this.particles.push(new AuroraParticle(this.canvas));
        }
        // Floating words
        this.words = [];
        for (let i = 0; i < 5; i++) {
            const w = new FloatingWord(this.canvas);
            w.life = Math.random() * 200; // stagger
            this.words.push(w);
        }

        // Start render loop
        this.render();

        // Timer
        this.updateTimerDisplay();
        this.interval = setInterval(() => {
            this.timer--;
            this.updateTimerDisplay();
            if (this.timer <= 0) this.exit();
        }, 1000);

        // Breath instruction cycle
        this.breathCycle();

        // Start ambient audio
        this.startAudio();

        // Back button
        setTimeout(() => {
            const btn = document.getElementById('vibe-back-btn');
            if (btn) btn.onclick = () => this.exit();
        }, 100);
    },

    resizeCanvas() {
        if (!this.canvas) return;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.canvas.style.width = window.innerWidth + 'px';
        this.canvas.style.height = window.innerHeight + 'px';
        this.ctx.scale(dpr, dpr);
    },

    render() {
        if (!this.isActive) return;
        const time = performance.now() - this.startTime;
        const ctx = this.ctx;
        const w = window.innerWidth;
        const h = window.innerHeight;

        // Deep dark gradient background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#0a0a1a');
        bgGrad.addColorStop(0.5, '#0d1025');
        bgGrad.addColorStop(1, '#0a0a1a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle breathing glow at center
        const breathe = Math.sin(time * 0.0004) * 0.5 + 0.5;
        const centerGlow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h * 0.5);
        centerGlow.addColorStop(0, `rgba(79, 172, 254, ${0.04 + breathe * 0.03})`);
        centerGlow.addColorStop(0.5, `rgba(100, 120, 200, ${0.02 + breathe * 0.015})`);
        centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = centerGlow;
        ctx.fillRect(0, 0, w, h);

        // Draw aurora particles
        ctx.globalCompositeOperation = 'screen';
        for (const p of this.particles) {
            p.update(time);
            p.draw(ctx);
        }
        ctx.globalCompositeOperation = 'source-over';

        // Floating words
        for (const word of this.words) {
            word.update();
            word.draw(ctx);
        }

        this.animFrame = requestAnimationFrame(() => this.render());
    },

    breathCycle() {
        if (!this.isActive) return;
        const el = document.getElementById('vibe-instruction');
        const ring = document.getElementById('vibe-breath-ring');
        if (!el || !ring) return;

        const phases = [
            { text: 'Initiating sync...', duration: 4000, ringClass: 'inhale' },
            { text: 'Stabilizing...', duration: 4000, ringClass: 'hold' },
            { text: 'Releasing entropy...', duration: 6000, ringClass: 'exhale' },
            { text: 'Stabilizing...', duration: 2000, ringClass: 'hold' },
        ];
        let idx = 0;
        const cycle = () => {
            if (!this.isActive) return;
            const phase = phases[idx % phases.length];
            el.textContent = phase.text;
            ring.className = 'vibe-breath-ring ' + phase.ringClass;
            idx++;
            this._breathTimeout = setTimeout(cycle, phase.duration);
        };
        cycle();
    },

    updateTimerDisplay() {
        const el = document.getElementById('vibe-timer-display');
        if (!el) return;
        const m = Math.floor(this.timer / 60);
        const s = String(this.timer % 60).padStart(2, '0');
        el.textContent = `${m}:${s}`;
    },

    startAudio() {
        try {
            const ctx = ensureContext();
            const now = ctx.currentTime;

            // Master gain with fade-in
            const master = ctx.createGain();
            master.gain.setValueAtTime(0, now);
            master.gain.linearRampToValueAtTime(0.25, now + 3);
            master.connect(ctx.destination);
            this.audioNodes.push(master);

            // Pad 1: Deep sine drone (A1 = 55Hz)
            const pad1 = ctx.createOscillator();
            pad1.type = 'sine';
            pad1.frequency.value = 55;
            const pad1Gain = ctx.createGain();
            pad1Gain.gain.value = 0.35;
            pad1.connect(pad1Gain);
            pad1Gain.connect(master);
            pad1.start();
            this.audioNodes.push(pad1, pad1Gain);

            // Pad 2: Detuned triangle for binaural beating (57Hz)
            const pad2 = ctx.createOscillator();
            pad2.type = 'triangle';
            pad2.frequency.value = 57;
            const pad2Gain = ctx.createGain();
            pad2Gain.gain.value = 0.2;
            pad2.connect(pad2Gain);
            pad2Gain.connect(master);
            pad2.start();
            this.audioNodes.push(pad2, pad2Gain);

            // Pad 3: Higher harmonic shimmer (220Hz sine, very quiet)
            const pad3 = ctx.createOscillator();
            pad3.type = 'sine';
            pad3.frequency.value = 220;
            const pad3Gain = ctx.createGain();
            pad3Gain.gain.value = 0.06;
            pad3.connect(pad3Gain);
            pad3Gain.connect(master);
            pad3.start();
            this.audioNodes.push(pad3, pad3Gain);

            // Subtle LFO modulating master gain for organic pulsing
            const lfo = ctx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.value = 0.08; // Very slow pulse
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 0.05;
            lfo.connect(lfoGain);
            lfoGain.connect(master.gain);
            lfo.start();
            this.audioNodes.push(lfo, lfoGain);

        } catch (e) {
            console.warn('Vibe audio failed:', e);
        }
    },

    exit() {
        if (!this.isActive) return;
        this.isActive = false;
        clearInterval(this.interval);
        clearTimeout(this._breathTimeout);

        // Fade audio
        try {
            const ctx = ensureContext();
            const fadeTime = 1.5;
            this.audioNodes.forEach(node => {
                try {
                    if (node.gain) node.gain.linearRampToValueAtTime(0, ctx.currentTime + fadeTime);
                    if (node.stop) node.stop(ctx.currentTime + fadeTime);
                } catch (e) { }
            });
            setTimeout(() => { this.audioNodes = []; }, fadeTime * 1000);
        } catch (e) { }

        // Cancel animation
        if (this.animFrame) cancelAnimationFrame(this.animFrame);

        // UI transition out
        const screen = document.getElementById('vibe-screen');
        screen.classList.add('exiting');
        screen.classList.remove('active');

        setTimeout(() => {
            screen.classList.remove('exiting');
            this.particles = [];
            this.words = [];
        }, 800);

        window.removeEventListener('resize', this._resizeBound);
        haptic('lightTap');
    }
};

export default VibeRegenerator;
