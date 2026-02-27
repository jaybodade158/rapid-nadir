import { haptic, ensureContext } from './SoundEngine.js?v=4';

/* ═══════════════════════════════════════════════════════════
 *  ExerciseBreak.js — AI Avatar Exercise Break
 *  A canvas-drawn stick-figure avatar performs exercises
 *  that students mirror. Triggers after long class sessions.
 * ═══════════════════════════════════════════════════════════ */

// ─── Exercise Definitions ─────────────────────────────────
const EXERCISES = [
    {
        name: 'Kinetic Calibration',
        instruction: 'Elevate upper manipulators!',
        icon: '🙆',
        reps: 8,
        duration: 4000, // ms per rep
        animate(avatar, t, rep) {
            // Arms go up and down
            const phase = (t % 1);
            const up = Math.sin(phase * Math.PI);
            avatar.leftArm.shoulder = -170 * up;
            avatar.rightArm.shoulder = -170 * up;
            avatar.leftArm.elbow = -10 * up;
            avatar.rightArm.elbow = -10 * up;
            // Slight body bounce
            avatar.bodyOffsetY = -8 * up;
        }
    },
    {
        name: 'Cervical Alignment',
        instruction: 'Oscillate optical sensors side to side',
        icon: '🧘',
        reps: 6,
        duration: 3500,
        animate(avatar, t) {
            const tilt = Math.sin(t * Math.PI * 2) * 25;
            avatar.headTilt = tilt;
            // Arms relaxed
            avatar.leftArm.shoulder = 5;
            avatar.rightArm.shoulder = 5;
        }
    },
    {
        name: 'Upper Torso Sync',
        instruction: 'Elevate joint actuators!',
        icon: '💪',
        reps: 8,
        duration: 3000,
        animate(avatar, t) {
            const lift = Math.sin(t * Math.PI * 2) * 0.5 + 0.5;
            avatar.shoulderLift = lift * 18;
            avatar.leftArm.shoulder = 5;
            avatar.rightArm.shoulder = 5;
        }
    },
    {
        name: 'Axial Rotation',
        instruction: 'Rotate core mechanism left and right!',
        icon: '🔄',
        reps: 8,
        duration: 4000,
        animate(avatar, t) {
            const twist = Math.sin(t * Math.PI * 2) * 0.3;
            avatar.torsoTwist = twist;
            // Arms follow twist
            avatar.leftArm.shoulder = -90 + twist * 40;
            avatar.rightArm.shoulder = -90 - twist * 40;
            avatar.leftArm.elbow = -30;
            avatar.rightArm.elbow = -30;
        }
    },
    {
        name: 'Pneumatic Regulation',
        instruction: 'Draw in O2... Vent CO2...',
        icon: '🌬️',
        reps: 5,
        duration: 6000,
        animate(avatar, t) {
            const breathe = Math.sin(t * Math.PI * 2) * 0.5 + 0.5;
            avatar.chestExpand = breathe * 12;
            // Arms rise gently with breath
            avatar.leftArm.shoulder = -45 * breathe;
            avatar.rightArm.shoulder = -45 * breathe;
            avatar.leftArm.elbow = -20 * breathe;
            avatar.rightArm.elbow = -20 * breathe;
            avatar.bodyOffsetY = -4 * breathe;
        }
    },
    {
        name: 'System Reboot',
        instruction: 'Perform anti-gravity jump simulation!',
        icon: '🤸',
        reps: 10,
        duration: 2500,
        animate(avatar, t) {
            const phase = t % 1;
            const jump = Math.sin(phase * Math.PI);
            avatar.bodyOffsetY = -30 * jump;
            // Arms flail
            avatar.leftArm.shoulder = -120 * jump + Math.sin(t * 8) * 30;
            avatar.rightArm.shoulder = -120 * jump + Math.cos(t * 8) * 30;
            avatar.leftArm.elbow = -40 * jump;
            avatar.rightArm.elbow = -40 * jump;
            // Legs spread on jump
            avatar.leftLeg.hip = -15 * jump;
            avatar.rightLeg.hip = 15 * jump;
        }
    }
];

const SESSION_DURATION = 120; // 2 minutes total

// ─── Avatar Skeleton ──────────────────────────────────────
function createAvatarState() {
    return {
        headTilt: 0,
        shoulderLift: 0,
        torsoTwist: 0,
        chestExpand: 0,
        bodyOffsetY: 0,
        leftArm: { shoulder: 5, elbow: 0 },
        rightArm: { shoulder: 5, elbow: 0 },
        leftLeg: { hip: 0, knee: 0 },
        rightLeg: { hip: 0, knee: 0 },
    };
}

// ─── Draw Avatar ──────────────────────────────────────────
function drawAvatar(ctx, cx, cy, scale, avatar, time) {
    ctx.save();
    ctx.translate(cx, cy + (avatar.bodyOffsetY || 0));

    const S = scale;
    const headR = 28 * S;
    const torsoLen = 80 * S;
    const upperArm = 50 * S;
    const foreArm = 45 * S;
    const upperLeg = 55 * S;
    const lowerLeg = 50 * S;
    const shoulderW = 30 * S;
    const hipW = 18 * S;

    // Glow effect
    const glowPulse = Math.sin(time * 2) * 0.15 + 0.5;
    ctx.shadowColor = `rgba(0, 220, 255, ${glowPulse})`;
    ctx.shadowBlur = 20 * S;

    // --- Limb drawing helpers ---
    function drawLimb(x, y, angle1, len1, angle2, len2, color) {
        const rad1 = (angle1 * Math.PI) / 180;
        const x1 = x + Math.sin(rad1) * len1;
        const y1 = y + Math.cos(rad1) * len1;

        const rad2 = ((angle1 + angle2) * Math.PI) / 180;
        const x2 = x1 + Math.sin(rad2) * len2;
        const y2 = y1 + Math.cos(rad2) * len2;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 6 * S;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Joints
        [{ px: x, py: y }, { px: x1, py: y1 }, { px: x2, py: y2 }].forEach(j => {
            ctx.beginPath();
            ctx.arc(j.px, j.py, 4 * S, 0, Math.PI * 2);
            ctx.fillStyle = '#00e5ff';
            ctx.fill();
        });
    }

    // Torso twist
    ctx.save();
    if (avatar.torsoTwist) {
        ctx.scale(1 - Math.abs(avatar.torsoTwist) * 0.3, 1);
    }

    const shoulderY = -(torsoLen * 0.5) + (avatar.shoulderLift || 0);
    const hipY = torsoLen * 0.5;
    const chestW = (avatar.chestExpand || 0);

    // --- Torso ---
    ctx.beginPath();
    ctx.moveTo(-shoulderW - chestW, shoulderY);
    ctx.lineTo(shoulderW + chestW, shoulderY);
    ctx.lineTo(hipW, hipY);
    ctx.lineTo(-hipW, hipY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 200, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 240, 255, 0.7)';
    ctx.lineWidth = 3 * S;
    ctx.stroke();

    // Spine
    ctx.beginPath();
    ctx.moveTo(0, shoulderY);
    ctx.lineTo(0, hipY);
    ctx.strokeStyle = 'rgba(200, 240, 255, 0.5)';
    ctx.lineWidth = 4 * S;
    ctx.stroke();

    // --- Head ---
    ctx.save();
    ctx.translate(0, shoulderY - headR * 0.8);
    ctx.rotate((avatar.headTilt || 0) * Math.PI / 180);

    // Head circle
    const headGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, headR);
    headGrad.addColorStop(0, 'rgba(0, 230, 255, 0.2)');
    headGrad.addColorStop(1, 'rgba(0, 180, 255, 0.05)');
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 240, 255, 0.7)';
    ctx.lineWidth = 3 * S;
    ctx.stroke();

    // Face - eyes
    const eyeY = -4 * S;
    const eyeX = 9 * S;
    const blink = Math.sin(time * 3) > 0.95 ? 0.2 : 1;
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.ellipse(-eyeX, eyeY, 3 * S, 3 * S * blink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 3 * S, 3 * S * blink, 0, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.beginPath();
    ctx.arc(0, 5 * S, 10 * S, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2 * S;
    ctx.stroke();

    ctx.restore(); // Head

    // --- Arms ---
    const armColor = 'rgba(200, 240, 255, 0.7)';

    // Left arm
    drawLimb(
        -shoulderW - chestW, shoulderY,
        avatar.leftArm.shoulder, upperArm,
        avatar.leftArm.elbow, foreArm,
        armColor
    );

    // Right arm
    drawLimb(
        shoulderW + chestW, shoulderY,
        avatar.rightArm.shoulder, upperArm,
        avatar.rightArm.elbow, foreArm,
        armColor
    );

    // --- Legs ---
    const legColor = 'rgba(200, 240, 255, 0.6)';

    drawLimb(
        -hipW, hipY,
        avatar.leftLeg.hip + 5, upperLeg,
        avatar.leftLeg.knee, lowerLeg,
        legColor
    );

    drawLimb(
        hipW, hipY,
        avatar.rightLeg.hip - 5, upperLeg,
        avatar.rightLeg.knee, lowerLeg,
        legColor
    );

    ctx.restore(); // Torso twist
    ctx.restore(); // Main translate
}

// ─── Particle effects for energy ──────────────────────────
class EnergyParticle {
    constructor(w, h) {
        this.w = w; this.h = h;
        this.reset();
    }
    reset() {
        this.x = Math.random() * this.w;
        this.y = this.h + 20;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = -(Math.random() * 2 + 1);
        this.size = Math.random() * 4 + 2;
        this.life = 0;
        this.maxLife = Math.random() * 150 + 100;
        this.hue = Math.random() * 60 + 160; // cyan-green
    }
    update() {
        this.life++;
        this.x += this.vx;
        this.y += this.vy;
        this.vy -= 0.01; // float up
        if (this.life > this.maxLife) this.reset();
    }
    draw(ctx) {
        const alpha = Math.max(0, 1 - this.life / this.maxLife) * 0.6;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 90%, 65%, ${alpha})`;
        ctx.fill();
    }
}

// ─── Main Module ──────────────────────────────────────────
const ExerciseBreak = {
    isActive: false,
    timer: SESSION_DURATION,
    currentExercise: 0,
    currentRep: 0,
    exerciseStartTime: 0,
    screen: null,
    canvas: null,
    ctx: null,
    animId: null,
    timerInterval: null,
    avatar: null,
    particles: [],
    audioCtx: null,
    audioNodes: [],
    entryPhase: 0, // 0-1 for walk-in animation

    init() {
        // Create the screen container (hidden by default)
        if (document.getElementById('exercise-screen')) return;
        const screen = document.createElement('div');
        screen.id = 'exercise-screen';
        screen.className = 'exercise-screen';
        screen.innerHTML = `
            <canvas id="exercise-canvas"></canvas>
            <div class="exercise-ui">
                <div class="exercise-header">
                    <div class="exercise-icon" id="exercise-icon">🙆</div>
                    <div class="exercise-info">
                        <div class="exercise-name" id="exercise-name">Kinetic Calibration</div>
                        <div class="exercise-instruction" id="exercise-instruction">Synchronize with Avatar!</div>
                    </div>
                </div>
                <div class="exercise-stats">
                    <div class="exercise-reps" id="exercise-reps">0 / 8</div>
                    <div class="exercise-timer" id="exercise-timer">2:00</div>
                </div>
                <div class="exercise-progress-bar">
                    <div class="exercise-progress-fill" id="exercise-progress-fill"></div>
                    <div class="exercise-progress-dots" id="exercise-progress-dots"></div>
                </div>
                <div class="exercise-actions">
                    <button class="exercise-btn skip-btn" id="exercise-skip">
                        <i class="ph ph-skip-forward"></i> Skip
                    </button>
                    <button class="exercise-btn end-btn" id="exercise-end">
                        <i class="ph ph-x-circle"></i> End Session
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(screen);
        this.screen = screen;

        // Build progress dots
        const dotsContainer = document.getElementById('exercise-progress-dots');
        if (dotsContainer) {
            EXERCISES.forEach((ex, i) => {
                const dot = document.createElement('div');
                dot.className = 'progress-dot';
                dot.title = ex.name;
                dot.dataset.index = i;
                dotsContainer.appendChild(dot);
            });
        }

        // Event listeners
        document.getElementById('exercise-skip')?.addEventListener('click', () => {
            haptic('lightTap');
            this.nextExercise();
        });
        document.getElementById('exercise-end')?.addEventListener('click', () => {
            haptic('lightTap');
            this.exit();
        });
    },

    trigger() {
        if (this.isActive) return;
        this.isActive = true;
        this.timer = SESSION_DURATION;
        this.currentExercise = 0;
        this.currentRep = 0;
        this.entryPhase = 0;
        this.avatar = createAvatarState();

        haptic('success');

        // Setup canvas
        this.canvas = document.getElementById('exercise-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', this.resizeCanvas.bind(this));

        // Setup particles
        const w = this.canvas.width / (window.devicePixelRatio || 1);
        const h = this.canvas.height / (window.devicePixelRatio || 1);
        this.particles = [];
        for (let i = 0; i < 40; i++) {
            this.particles.push(new EnergyParticle(w, h));
        }

        // Activate screen
        this.screen.classList.add('active');

        // Update UI
        this.updateExerciseUI();

        // Start timer
        this.timerInterval = setInterval(() => {
            this.timer--;
            this.updateTimerUI();
            if (this.timer <= 0) this.exit();
        }, 1000);

        // Start audio
        this.startAudio();

        // Start render loop
        this.exerciseStartTime = performance.now();
        this.render();
    },

    resizeCanvas() {
        if (!this.canvas) return;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.ctx.scale(dpr, dpr);
    },

    render() {
        if (!this.isActive) return;
        const now = performance.now();
        const ctx = this.ctx;
        const w = this.canvas.width / (window.devicePixelRatio || 1);
        const h = this.canvas.height / (window.devicePixelRatio || 1);

        // Entry animation
        if (this.entryPhase < 1) {
            this.entryPhase = Math.min(1, this.entryPhase + 0.015);
        }

        // Clear with gradient background
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, '#060818');
        bgGrad.addColorStop(0.5, '#0a1628');
        bgGrad.addColorStop(1, '#061220');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        // Subtle grid floor
        this.drawFloor(ctx, w, h, now);

        // Particles
        this.particles.forEach(p => {
            p.update();
            p.draw(ctx);
        });

        // Animate avatar
        const exercise = EXERCISES[this.currentExercise];
        if (exercise) {
            const elapsed = now - this.exerciseStartTime;
            const repDuration = exercise.duration;
            const t = (elapsed % repDuration) / repDuration;

            // Check for rep completion
            const repIndex = Math.floor(elapsed / repDuration);
            if (repIndex > this.currentRep && this.currentRep < exercise.reps) {
                this.currentRep = Math.min(repIndex, exercise.reps);
                this.updateExerciseUI();
                if (this.currentRep >= exercise.reps) {
                    setTimeout(() => this.nextExercise(), 500);
                }
            }

            // Reset avatar state each frame
            this.avatar = createAvatarState();
            exercise.animate(this.avatar, t, this.currentRep);
        }

        // Draw avatar centered, with entry slide-in
        const avatarX = w / 2;
        const avatarY = h * 0.45;
        const scale = Math.min(w / 800, h / 600) * 1.3;
        const slideIn = this.easeOutCubic(this.entryPhase);

        ctx.globalAlpha = slideIn;
        drawAvatar(ctx, avatarX, avatarY, scale * slideIn, this.avatar, now / 1000);
        ctx.globalAlpha = 1;

        // "SYNC" badge
        if (this.entryPhase >= 1) {
            const pulse = Math.sin(now / 500) * 0.1 + 0.9;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = `bold ${14 * scale}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0, 229, 255, 0.7)';
            ctx.fillText('↕ SYNC ENGAGED ↕', avatarX, avatarY + 100 * scale);
            ctx.restore();
        }

        this.animId = requestAnimationFrame(() => this.render());
    },

    drawFloor(ctx, w, h, time) {
        const floorY = h * 0.75;
        const gridSize = 40;
        const scroll = (time * 0.02) % gridSize;

        ctx.save();
        ctx.globalAlpha = 0.1;
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1;

        // Horizontal lines with perspective
        for (let i = 0; i < 8; i++) {
            const y = floorY + i * (gridSize * (1 + i * 0.3));
            if (y > h) break;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
        }

        // Vertical lines converging
        const vanishX = w / 2;
        for (let i = -10; i <= 10; i++) {
            const baseX = vanishX + i * gridSize * 3;
            ctx.beginPath();
            ctx.moveTo(vanishX + (baseX - vanishX) * 0.1, floorY);
            ctx.lineTo(baseX, h);
            ctx.stroke();
        }

        ctx.restore();
    },

    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    },

    nextExercise() {
        this.currentExercise++;
        this.currentRep = 0;
        this.exerciseStartTime = performance.now();

        if (this.currentExercise >= EXERCISES.length) {
            this.exit();
            return;
        }

        this.updateExerciseUI();
        haptic('lightTap');
    },

    updateExerciseUI() {
        const exercise = EXERCISES[this.currentExercise];
        if (!exercise) return;

        const nameEl = document.getElementById('exercise-name');
        const instrEl = document.getElementById('exercise-instruction');
        const iconEl = document.getElementById('exercise-icon');
        const repsEl = document.getElementById('exercise-reps');
        const fillEl = document.getElementById('exercise-progress-fill');

        if (nameEl) nameEl.textContent = exercise.name;
        if (instrEl) instrEl.textContent = exercise.instruction;
        if (iconEl) iconEl.textContent = exercise.icon;
        if (repsEl) repsEl.textContent = `${Math.min(this.currentRep, exercise.reps)} / ${exercise.reps}`;

        // Progress bar
        const progress = (this.currentExercise / EXERCISES.length) * 100;
        if (fillEl) fillEl.style.width = `${progress}%`;

        // Progress dots
        document.querySelectorAll('.progress-dot').forEach((dot, i) => {
            dot.classList.remove('active', 'done');
            if (i < this.currentExercise) dot.classList.add('done');
            if (i === this.currentExercise) dot.classList.add('active');
        });
    },

    updateTimerUI() {
        const el = document.getElementById('exercise-timer');
        if (!el) return;
        const m = Math.floor(this.timer / 60);
        const s = this.timer % 60;
        el.textContent = `${m}:${String(s).padStart(2, '0')}`;
    },

    startAudio() {
        try {
            ensureContext();
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const ctx = this.audioCtx;

            const masterGain = ctx.createGain();
            masterGain.gain.value = 0.08;
            masterGain.connect(ctx.destination);

            // Upbeat bass pulse
            const bassOsc = ctx.createOscillator();
            bassOsc.type = 'sine';
            bassOsc.frequency.value = 80;
            const bassGain = ctx.createGain();
            bassGain.gain.value = 0.4;
            bassOsc.connect(bassGain).connect(masterGain);
            bassOsc.start();

            // Rhythmic LFO on bass
            const lfo = ctx.createOscillator();
            lfo.type = 'square';
            lfo.frequency.value = 2; // 120 BPM feel
            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 0.3;
            lfo.connect(lfoGain).connect(bassGain.gain);
            lfo.start();

            // Bright pad
            const padOsc = ctx.createOscillator();
            padOsc.type = 'triangle';
            padOsc.frequency.value = 220;
            const padGain = ctx.createGain();
            padGain.gain.value = 0.15;
            padOsc.connect(padGain).connect(masterGain);
            padOsc.start();

            // Shimmer
            const shimmer = ctx.createOscillator();
            shimmer.type = 'sine';
            shimmer.frequency.value = 660;
            const shimmerGain = ctx.createGain();
            shimmerGain.gain.value = 0.05;
            shimmer.connect(shimmerGain).connect(masterGain);
            shimmer.start();

            this.audioNodes = [bassOsc, lfo, padOsc, shimmer, masterGain];
        } catch (e) {
            console.warn('ExerciseBreak audio failed:', e);
        }
    },

    stopAudio() {
        this.audioNodes.forEach(node => {
            try { node.stop?.(); } catch (e) { }
            try { node.disconnect(); } catch (e) { }
        });
        this.audioNodes = [];
        if (this.audioCtx) {
            this.audioCtx.close().catch(() => { });
            this.audioCtx = null;
        }
    },

    exit() {
        if (!this.isActive) return;
        this.isActive = false;

        // Stop timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        // Stop animation
        if (this.animId) {
            cancelAnimationFrame(this.animId);
            this.animId = null;
        }

        // Stop audio
        this.stopAudio();

        // Animate out
        this.screen.classList.add('exiting');
        this.screen.classList.remove('active');

        setTimeout(() => {
            this.screen.classList.remove('exiting');
            window.removeEventListener('resize', this.resizeCanvas.bind(this));
        }, 800);

        haptic('lightTap');
    }
};

export default ExerciseBreak;
