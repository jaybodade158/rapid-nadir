// ═══════════════════════════════════════════════════════════
//  CenterStage.js — Hero Cinematic Portal + Mission Control
// ═══════════════════════════════════════════════════════════
import { haptic, playUIFeedback, playAmbient } from './SoundEngine.js?v=4';


// ─── Helpers ────────────────────────────────────────────────
class Point3D {
    constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
    rotateX(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const y = this.y * cos - this.z * sin;
        const z = this.y * sin + this.z * cos;
        return new Point3D(this.x, y, z);
    }
    rotateY(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = this.x * cos - this.z * sin;
        const z = this.x * sin + this.z * cos;
        return new Point3D(x, this.y, z);
    }
    rotateZ(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = this.x * cos - this.y * sin;
        const y = this.x * sin + this.y * cos;
        return new Point3D(x, y, this.z);
    }
    project(w, h, fov, viewDist) {
        const factor = fov / (viewDist + this.z);
        const x = this.x * factor + w / 2;
        const y = this.y * factor + h / 2;
        return { x, y, scale: factor };
    }
}

// ─── Procedural Cinematic Engines ───────────────────────────
const subjectAnimations = {
    math: {
        name: 'Mathematical Universe',
        init() {
            this.symbols = [];
            const chars = ['π', '∞', '∑', '∫', '∆', 'Ω', '√', '≈', '≠', '≤'];
            for (let i = 0; i < 60; i++) {
                this.symbols.push({
                    char: chars[Math.floor(Math.random() * chars.length)],
                    x: (Math.random() - 0.5) * 10,
                    y: (Math.random() - 0.5) * 10,
                    z: (Math.random() - 0.5) * 10,
                    rotX: Math.random() * Math.PI,
                    rotY: Math.random() * Math.PI,
                    size: 0.5 + Math.random() * 1.5,
                    color: `hsla(${180 + Math.random() * 40}, 100%, 70%, 0.8)`
                });
            }
        },
        render(ctx, w, h, time) {
            // Deep Void
            const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w);
            g.addColorStop(0, '#0a1520');
            g.addColorStop(1, '#000000');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);

            const fov = 300;
            const viewDist = 5;
            const rotY = time * 0.2;
            const rotX = Math.sin(time * 0.15) * 0.2;

            // Sort by depth
            const projected = this.symbols.map(s => {
                // Homemade 3D rotation
                let x = s.x, y = s.y, z = s.z;

                // Rotate Y
                let tx = x * Math.cos(rotY) - z * Math.sin(rotY);
                let tz = x * Math.sin(rotY) + z * Math.cos(rotY);
                x = tx; z = tz;

                // Rotate X
                let ty = y * Math.cos(rotX) - z * Math.sin(rotX);
                tz = y * Math.sin(rotX) + z * Math.cos(rotX);
                y = ty; z = tz;

                // Apply perspective
                const scale = fov / (viewDist + z + 10); // +10 push back
                const screenX = w / 2 + x * scale * 40; // World scale
                const screenY = h / 2 + y * scale * 40;

                return { ...s, screenX, screenY, scale, depth: z };
            }).sort((a, b) => b.depth - a.depth);

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            projected.forEach(p => {
                if (p.scale <= 0) return;
                const alpha = Math.max(0, Math.min(1, (p.depth + 5) / 5)); // Fade distance

                ctx.font = `bold ${24 * p.scale * p.size}px "Outfit", sans-serif`;

                // Glow effect
                ctx.shadowBlur = 10 * p.scale;
                ctx.shadowColor = p.color;
                ctx.fillStyle = p.color.replace('0.8)', `${alpha})`);

                ctx.fillText(p.char, p.screenX, p.screenY);
            });
            ctx.shadowBlur = 0;
        }
    },

    history: {
        name: 'Epic of Empires',
        init() {
            // Setup layers for Parallax
            this.layers = [
                { color: '#2a1a0a', speed: 10, yOffset: 0.4 }, // Far
                { color: '#1a0f05', speed: 25, yOffset: 0.55 }, // Mid
                { color: '#0f0500', speed: 60, yOffset: 0.75 }  // Close
            ];
            // Embers
            this.embers = Array.from({ length: 80 }, () => ({
                x: Math.random() * 1000, y: Math.random() * 600,
                vx: -1 - Math.random(), vy: -0.5 - Math.random(),
                life: Math.random(), size: Math.random() * 2
            }));
            // Video check
            this.video = document.getElementById('history-video'); // Placeholder
        },
        render(ctx, w, h, time) {
            // If video playing, skip canvas clear (video is behind)
            // But we simulate here

            // Dramatic Sky
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#331a00'); // Dark Orange/Brown
            g.addColorStop(0.5, '#663300'); // Sunset
            g.addColorStop(1, '#110500'); // Ground
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);

            // Sun/Moon
            ctx.shadowBlur = 40;
            ctx.shadowColor = '#ffaa00';
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(w * 0.7, h * 0.3, 40, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Parallax Ground Layers
            this.layers.forEach((layer, i) => {
                ctx.fillStyle = layer.color;
                ctx.beginPath();
                ctx.moveTo(0, h);
                const baseY = h * layer.yOffset;
                for (let x = 0; x <= w; x += 10) {
                    // Perlin-ish noise for hills
                    const n = Math.sin(x * 0.01 + time * 0.05 * (i + 1)) * 20
                        + Math.cos(x * 0.005) * 40;
                    ctx.lineTo(x, baseY + n);
                }
                ctx.lineTo(w, h);
                ctx.fill();

                // Draw Soldiers/Horses on the ridge (simple silhouettes)
                // Moving across screen
                const scrollX = time * layer.speed;
                const gap = 150 - i * 30; // Closer layers more dense
                const count = Math.ceil(w / gap) + 2;
                const startIdx = Math.floor(scrollX / gap);

                for (let j = 0; j < count; j++) {
                    const idx = startIdx + j;
                    const x = (idx * gap) - scrollX;
                    const y = baseY + Math.sin(x * 0.01 + time * 0.05 * (i + 1)) * 20 + Math.cos(x * 0.005) * 40;

                    if (x > -50 && x < w + 50) {
                        // Draw unit shape (randomize by index hash)
                        const type = (idx * 15485863) % 3; // 0: foot, 1: horse, 2: banner
                        ctx.fillStyle = layer.color;
                        ctx.save();
                        ctx.translate(x, y);

                        // Horse/Rider Silhouette (Procedural shapes)
                        if (type === 1) {
                            ctx.beginPath();
                            ctx.ellipse(0, -15, 20, 10, 0, 0, Math.PI * 2); // Body
                            ctx.ellipse(10, -25, 8, 12, -0.2, 0, Math.PI * 2); // Neck/Head
                            ctx.rect(5, -35, 2, 15); // Rider
                            ctx.fill();
                        } else if (type === 2) {
                            ctx.fillRect(0, -40, 2, 40); // Pole
                            ctx.beginPath();
                            ctx.moveTo(0, -40); ctx.lineTo(20, -35 + Math.sin(time * 5 + idx) * 5); ctx.lineTo(0, -30);
                            ctx.fill(); // Flag
                        } else {
                            ctx.beginPath();
                            ctx.arc(0, -10, 5, 0, Math.PI * 2); // Head
                            ctx.rect(-3, -10, 6, 12); // Body
                            ctx.fill();
                            // Spear
                            ctx.strokeStyle = layer.color;
                            ctx.lineWidth = 2;
                            ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(5, -25); ctx.stroke();
                        }
                        ctx.restore();
                    }
                }
            });

            // Embers overlay
            ctx.globalCompositeOperation = 'lighter';
            this.embers.forEach(p => {
                p.x += p.vx; p.y += p.vy;
                p.life -= 0.01;
                if (p.x < 0 || p.y < 0 || p.life <= 0) {
                    p.x = Math.random() * w;
                    p.y = h + 10;
                    p.life = 1;
                    p.vx = -1 - Math.random();
                }
                ctx.fillStyle = `rgba(255, 100, 0, ${p.life})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalCompositeOperation = 'source-over';
        }
    },

    science: {
        name: 'Bio-Network',
        init() {
            this.nodes = Array.from({ length: 60 }, () => ({
                x: Math.random() * 800, y: Math.random() * 600,
                vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
                r: 2 + Math.random() * 4
            }));
        },
        render(ctx, w, h, time) {
            ctx.fillStyle = '#051814';
            ctx.fillRect(0, 0, w, h);

            // Move nodes
            this.nodes.forEach(n => {
                n.x += n.vx; n.y += n.vy;
                if (n.x < 0 || n.x > w) n.vx *= -1;
                if (n.y < 0 || n.y > h) n.vy *= -1;
            });

            // Draw connections
            ctx.lineWidth = 1;
            this.nodes.forEach((n, i) => {
                this.nodes.slice(i + 1).forEach(n2 => {
                    const dx = n.x - n2.x;
                    const dy = n.y - n2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 150) {
                        const alpha = 1 - dist / 150;
                        ctx.strokeStyle = `rgba(50, 255, 180, ${alpha * 0.4})`;
                        ctx.beginPath();
                        ctx.moveTo(n.x, n.y);
                        ctx.lineTo(n2.x, n2.y);
                        ctx.stroke();
                    }
                });
            });

            // Draw nodes
            this.nodes.forEach(n => {
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#00ffaa';
                ctx.fillStyle = '#ccffee';
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            });
        }
    },

    physics: {
        name: 'Orbital Mechanics',
        init() {
            this.particles = Array.from({ length: 400 }, () => ({
                angle: Math.random() * Math.PI * 2,
                radius: 50 + Math.random() * 300,
                speed: (0.5 + Math.random()) * 0.005,
                size: Math.random() * 2,
                hue: 240 + Math.random() * 60
            }));
        },
        render(ctx, w, h, time) {
            ctx.fillStyle = 'rgba(10, 5, 20, 0.2)'; // Trailing effect
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'lighter';

            const cx = w / 2, cy = h / 2;

            this.particles.forEach(p => {
                p.angle += p.speed;
                const x = cx + Math.cos(p.angle + time * 0.1) * p.radius * (1 + Math.sin(time * 0.5) * 0.1);
                const y = cy + Math.sin(p.angle + time * 0.1) * p.radius * 0.6; // Elliptical

                ctx.fillStyle = `hsl(${p.hue}, 80%, 60%)`;
                ctx.beginPath();
                ctx.arc(x, y, p.size, 0, Math.PI * 2);
                ctx.fill();
            });

            // Central Sun
            const sunG = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
            sunG.addColorStop(0, '#fff');
            sunG.addColorStop(1, 'rgba(100, 150, 255, 0)');
            ctx.fillStyle = sunG;
            ctx.beginPath();
            ctx.arc(cx, cy, 40, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalCompositeOperation = 'source-over';
        }
    },

    art: {
        name: 'Living Canvas',
        init() {
            this.particles = Array.from({ length: 1000 }, () => ({
                x: Math.random() * 1000, y: Math.random() * 800,
                vx: 0, vy: 0,
                color: `hsl(${Math.random() * 360}, 70%, 50%)`
            }));
        },
        render(ctx, w, h, time) {
            // Very slow fade for paint trail effect
            ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
            ctx.fillRect(0, 0, w, h);

            this.particles.forEach(p => {
                const angle = (Math.sin(p.x * 0.005 + time) + Math.cos(p.y * 0.005 + time)) * Math.PI * 2;
                p.vx += Math.cos(angle) * 0.1;
                p.vy += Math.sin(angle) * 0.1;
                p.vx *= 0.95; p.vy *= 0.95; // Friction

                p.x += p.vx;
                p.y += p.vy;

                if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
                if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;

                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, 2, 2);
            });
        }
    },

    cs: {
        name: 'Matrix 2.0',
        init() {
            this.drops = [];
        },
        render(ctx, w, h, time) {
            ctx.fillStyle = 'rgba(0, 8, 8, 0.2)'; // Good trail fade
            ctx.fillRect(0, 0, w, h);

            ctx.font = '15px monospace';
            const cols = Math.floor(w / 15);

            if (this.drops.length !== cols) {
                this.drops = new Array(cols).fill(0).map(() => Math.random() * -100);
            }

            ctx.shadowBlur = 8;
            ctx.shadowColor = '#00ffaa';

            for (let i = 0; i < cols; i++) {
                const char = String.fromCharCode(0x30A0 + Math.random() * 96); // Katakana
                const x = i * 15;
                const y = this.drops[i];

                // Random glowing logic
                if (Math.random() > 0.95) {
                    ctx.fillStyle = '#eaffff'; // Bright White head
                } else {
                    ctx.fillStyle = '#00ffaa'; // Standard Green
                }

                ctx.fillText(char, x, y);

                if (y > h + Math.random() * 100) {
                    this.drops[i] = 0;
                }
                this.drops[i] += 15; // Speed
            }
            ctx.shadowBlur = 0;
        }
    },

    literature: {
        name: 'Ink Cloud',
        init() {
            this.particles = Array.from({ length: 100 }, () => ({
                x: Math.random() * 800, y: Math.random() * 600,
                r: 20 + Math.random() * 60,
                vx: 0.5 + Math.random(),
                alpha: Math.random() * 0.5
            }));
        },
        render(ctx, w, h, time) {
            ctx.fillStyle = '#f5f0e6'; // Paper color
            ctx.fillRect(0, 0, w, h);

            this.particles.forEach(p => {
                p.x += p.vx;
                p.y += Math.sin(time + p.x * 0.01) * 0.5;
                if (p.x > w + 100) p.x = -100;

                const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                g.addColorStop(0, `rgba(50, 0, 80, ${p.alpha})`); // Ink purple
                g.addColorStop(1, 'rgba(50, 0, 80, 0)');

                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // Text Layer
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.font = 'italic 24px Georgia';
            ctx.fillText("Though this be madness, yet there is method in 't.", w / 2 - 200, h / 2);
        }
    },

    break: {
        name: 'Zen Garden',
        init() {
            this.petals = Array.from({ length: 80 }, () => ({
                x: Math.random() * 1000, y: Math.random() * -800,
                size: 4 + Math.random() * 6,
                speed: 1 + Math.random() * 2,
                sway: Math.random() * 2,
                rotation: Math.random() * 6
            }));
        },
        render(ctx, w, h, time) {
            // Calm Gradient
            const g = ctx.createLinearGradient(0, 0, 0, h);
            g.addColorStop(0, '#ffd1dc'); // Light pink
            g.addColorStop(1, '#ff99aa'); // Darker pink
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            this.petals.forEach(p => {
                p.y += p.speed;
                p.x += Math.sin(time + p.sway) * 1.5;
                p.rotation += 0.02;

                if (p.y > h) { p.y = -50; p.x = Math.random() * w; }

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.beginPath();
                ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });
        }
    }
};

// Map theme names to animation keys
const themeToAnim = {
    math: 'math', history: 'history', science: 'science',
    literature: 'literature', physics: 'physics', art: 'art', cs: 'cs',
    neutral: 'break', break: 'break'
};

// ─── Timetable Data (mirrored from Timetable.js for pre-class context) ──────
const todayPeriods = [
    {
        time: '09:00', subject: 'Computational Logic', theme: 'math', room: 'Sector 10-A', icon: 'ph-function',
        teacher: 'Dr. Priya Sharma', topic: 'Non-Linear Matrix Encryption',
        activity: 'Core Synchronization', homework: 'Algorithm 4.3, Sequences 1–15',
        notes: 'Bring data-pads for plotting algorithmic vectors.'
    },
    {
        time: '10:00', subject: 'Historical Archives', theme: 'history', room: 'Sector 10-A', icon: 'ph-scroll',
        teacher: 'Cmdr. Arjun Mehta', topic: 'The Silicon Revolution — Causes & Timeline',
        activity: 'Neural Discussion', homework: 'Log a 200-cycle summary of the First Uprising',
        notes: 'Reference Archive Alpha-1.'
    },
    {
        time: '11:00', subject: 'Bio-Sciences', theme: 'science', room: 'Bio-Lab 3', icon: 'ph-flask',
        teacher: 'Dr. Neha Kapoor', topic: 'Nanite Synaptic Reactions',
        activity: 'Simulation Work', homework: 'Complete analysis for Simulation 5',
        notes: 'Ocular implants required. No organic clothing in lab.'
    },
    {
        time: '13:00', subject: 'Data Linguistics', theme: 'literature', room: 'The Archive', icon: 'ph-book-open',
        teacher: 'Prof. Anita Roy', topic: 'Asimov — The Positronic Chronicles, Arc III',
        activity: 'Algorithmic Decoding', homework: 'Syntax sketch of Unit P-0rtia (1 Terabyte)',
        notes: 'Upload your copy of the text directly to neural link.'
    },
    {
        time: '14:00', subject: 'Quantum Physics', theme: 'physics', room: 'Sector 10-A', icon: 'ph-atom',
        teacher: 'Eng. Vikram Singh', topic: 'Quantum Entanglement Protocols',
        activity: 'Diagnostic Test', homework: 'Revise Sector 9 for the main loop iteration next week',
        notes: '15-cycle diagnostic at the start of sync.'
    },
    {
        time: '15:00', subject: 'Holographic Arts', theme: 'art', room: 'Holo-Studio A', icon: 'ph-palette',
        teacher: 'Ms. Kavita Joshi', topic: '3D Holographic Rendering — Z-Axis Vanishing',
        activity: 'Practical Engine Test', homework: 'Render a corridor using multi-point perspective',
        notes: 'Bring stylus & AR emitters.'
    },
    {
        time: '16:00', subject: 'Cyber Security', theme: 'cs', room: 'Mainframe Lab', icon: 'ph-code',
        teacher: 'Arch. Rahul Desai', topic: 'Node Arch — Infinite Loops & Overrides',
        activity: 'Mainframe Practical', homework: 'Compile a script to output the Prime sequence (n=20)',
        notes: 'Access keys are uploaded to local storage.'
    },
];

function getNextPeriod() {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (const p of todayPeriods) {
        const [h, m] = p.time.split(':').map(Number);
        const pMin = h * 60 + m;
        // Show classes that haven't ended yet (assume 55 min duration)
        if (pMin + 55 >= nowMin) return p;
    }
    return todayPeriods[0]; // Fallback to first
}

const activityIcons = {
    'Lecture': '🎤', 'Group Discussion': '💬', 'Lab Work': '🔬',
    'Reading & Analysis': '📖', 'Class Test': '📝', 'Practical': '🎨',
    'Lab Practical': '💻'
};

// ─── Animation State ────────────────────────────────────────
let heroCanvas = null;
let heroCtx = null;
let heroAnimId = null;
let currentAnim = 'math';

// ─── Render Center Stage ────────────────────────────────────
export function renderCenterStage(container) {
    if (!container) return;




    const next = getNextPeriod();
    const totalClasses = todayPeriods.length;
    const actIcon = activityIcons[next.activity] || '📋';

    container.innerHTML = `
        <!-- Hero Cinematic Portal -->
        <div class="hero-portal">
            <video id="history-video" class="hero-video-bg" loop muted playsinline style="display:none;"></video>
            <canvas class="hero-canvas" id="hero-anim-canvas"></canvas>

            <div class="hero-glass-overlay">
                <span class="hero-period-badge" id="hero-badge">Period 3</span>
                <h1 class="hero-title" id="hero-title">Quadratic Equations</h1>
                <p class="hero-subtitle" id="hero-subtitle">Mathematics • Ms. Kavita Joshi</p>
            </div>
        </div>

        <!-- Today at a Glance -->
        <div class="glance-grid">
            <!-- Column A: Next Up -->
            <div class="glance-card">
                <div class="glance-card-header">
                    <span class="glance-card-title">Next Up</span>
                    <span class="glance-card-badge">${next.time} · ${next.room}</span>
                </div>
                <div class="next-up-content">
                    <div class="next-up-subject">
                        <div class="next-up-icon">
                            <i class="ph ${next.icon}"></i>
                        </div>
                        <div class="next-up-info">
                            <div class="next-up-name">${next.subject}</div>
                            <div class="next-up-teacher">${next.teacher}</div>
                        </div>
                    </div>
                    <div class="next-up-details">
                        <div class="detail-row">
                            <span class="detail-icon">📚</span>
                            <div>
                                <div class="detail-label">Topic</div>
                                <div class="detail-value">${next.topic}</div>
                            </div>
                        </div>
                        <div class="detail-row">
                            <span class="detail-icon">${actIcon}</span>
                            <div>
                                <div class="detail-label">Activity</div>
                                <div class="detail-value">${next.activity} · ${next.notes}</div>
                            </div>
                        </div>
                        ${next.homework ? `
                        <div class="detail-row">
                            <span class="detail-icon">📝</span>
                            <div>
                                <div class="detail-label">Homework to Review</div>
                                <div class="detail-value">${next.homework}</div>
                            </div>
                        </div>
                        ` : ''}
                    </div>
                    <button class="start-class-btn" id="start-class-btn">
                        <i class="ph ph-play-circle"></i>
                        Start Class
                    </button>
                </div>
            </div>

            <!-- Column B: Today's Snapshot -->
            <div class="glance-card">
                <div class="glance-card-header">
                    <span class="glance-card-title">Today's Snapshot</span>
                </div>
                <div class="snapshot-stats">
                    <div class="stat-item">
                        <div class="stat-icon classes">📚</div>
                        <div class="stat-info">
                            <div class="stat-number">${totalClasses}</div>
                            <div class="stat-label">Classes Today</div>
                        </div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-icon students">👥</div>
                        <div class="stat-info">
                            <div class="stat-number">32</div>
                            <div class="stat-label">Students in Class</div>
                        </div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-icon assignments">📝</div>
                        <div class="stat-info">
                            <div class="stat-number">3</div>
                            <div class="stat-label">Assignments Due</div>
                        </div>
                    </div>

                </div>
            </div>
        </div>

        <!-- Toast -->
        <div class="nudge-toast" id="nudge-toast"></div>
    `;

    // Init canvas animation
    heroCanvas = document.getElementById('hero-anim-canvas');
    if (heroCanvas) {
        heroCtx = heroCanvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        startAnimation('math');
    }


}

function resizeCanvas() {
    if (!heroCanvas) return;
    const rect = heroCanvas.parentElement.getBoundingClientRect();
    heroCanvas.width = rect.width * (window.devicePixelRatio || 1);
    heroCanvas.height = rect.height * (window.devicePixelRatio || 1);
    if (heroCtx) {
        heroCtx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);

        // Re-init current animation if it depends on dimensions
        const anim = subjectAnimations[currentAnim];
        if (anim && anim.init) anim.init();
    }
}

function startAnimation(animKey) {
    currentAnim = animKey;
    const anim = subjectAnimations[animKey] || subjectAnimations.math;
    if (anim.init) anim.init(); // Initialize geometry/particles

    if (heroAnimId) cancelAnimationFrame(heroAnimId);
    const startTime = performance.now();

    function loop() {
        if (!heroCanvas) return; // Cleanup check
        const t = (performance.now() - startTime) / 1000;
        const w = heroCanvas.width / (window.devicePixelRatio || 1);
        const h = heroCanvas.height / (window.devicePixelRatio || 1);
        anim.render(heroCtx, w, h, t);
        heroAnimId = requestAnimationFrame(loop);
    }
    heroAnimId = requestAnimationFrame(loop);
}


// ─── Init Events ────────────────────────────────────────────
export function initCenterStageEvents() {
    // Start Class button → trigger sync modal
    const startBtn = document.getElementById('start-class-btn');
    if (startBtn) {
        startBtn.addEventListener('mouseenter', () => playUIFeedback('hover'));
        startBtn.addEventListener('click', () => {
            haptic('success');
            playUIFeedback('click');
            const next = getNextPeriod();
            // Build classData in the shape the sync modal expects
            if (window.showSyncModal) {
                window.showSyncModal({
                    subject: next.subject,
                    theme: next.theme,
                    period: todayPeriods.indexOf(next) + 1,
                    time: next.time,
                    room: next.room,
                    icon: next.icon,
                    image: null,
                    teacher: { name: next.teacher },
                    summary: {
                        topic: next.topic,
                        activity: next.activity,
                        homework: next.homework,
                        notes: next.notes
                    },
                    status: 'upcoming'
                });
            }
        });
    }

    const soundBtn = document.querySelector('.toggle-sound-btn');
    if (soundBtn) {
        soundBtn.addEventListener('mouseenter', () => playUIFeedback('hover'));
        soundBtn.addEventListener('click', () => {
            // Toggle icon state
            const icon = soundBtn.querySelector('i');
            if (icon.classList.contains('ph-speaker-high')) {
                icon.classList.replace('ph-speaker-high', 'ph-speaker-slash');
                // Mute logic handled by app.js global toggle
            } else {
                icon.classList.replace('ph-speaker-slash', 'ph-speaker-high');
            }
            playUIFeedback('toggle');
        });
    }
}

// ─── Public API for theme changes ───────────────────────────
export function updateHeroTheme(themeName) {
    const animKey = themeToAnim[themeName] || 'math';
    if (animKey !== currentAnim && heroCanvas) {
        startAnimation(animKey);
    }
}

// Subject display names
const subjectNames = {
    math: 'Computational Logic', science: 'Bio-Sciences', history: 'Historical Archives',
    literature: 'Data Linguistics', physics: 'Quantum Physics', art: 'Holographic Arts',
    cs: 'Cyber Security', neutral: 'System Recharge'
};

const topicNames = {
    math: 'Non-Linear Matrix Encryption', science: 'Nanite Synaptic Reactions',
    history: 'The Silicon Revolution', literature: 'Algorithmic Decoding',
    physics: 'Quantum Entanglement Protocols', art: '3D Holographic Rendering',
    cs: 'Node Arch — Infinite Loops', neutral: 'Idle Mode'
};

export function updateHeroContent(themeName, periodLabel) {
    const title = document.getElementById('hero-title');
    const subtitle = document.getElementById('hero-subtitle');
    const badge = document.getElementById('hero-badge');

    if (title) title.textContent = topicNames[themeName] || 'Welcome, Class.';
    if (subtitle) subtitle.textContent = `${subjectNames[themeName] || 'General'} • Ms. Kavita Joshi`;
    if (badge && periodLabel) badge.textContent = periodLabel;

    updateHeroTheme(themeName);
}


// ═══════════════════════════════════════════════════════════
//  POST-LOGIN: Switch to Live In-Class Mode
// ═══════════════════════════════════════════════════════════

const mockQuests = [
    { name: 'Lab: Bridge Construction', type: 'lab', meta: '25 min • Hands-on', status: 'active' },
    { name: 'Peer Review: Draft Essay', type: 'review', meta: '15 min • Partner work', status: 'pending' },
    { name: 'Discussion: Key Themes', type: 'discuss', meta: '10 min • Group', status: 'pending' },
    { name: 'Practice Problems Set 4', type: 'practice', meta: '20 min • Individual', status: 'pending' },
];

const mockHomework = { complete: 22, pending: 8, flagged: 2, cells: [] };
for (let i = 0; i < 32; i++) {
    if (i < 22) mockHomework.cells.push('complete');
    else if (i < 30) mockHomework.cells.push('pending');
    else mockHomework.cells.push('flagged');
}

const mockStudents = [
    { name: 'Arjun M.', initials: 'AM', context: 'Stuck on Task 2 for 8 min', type: 'needs-help' },
    { name: 'Priya S.', initials: 'PS', context: 'High performance — give feedback', type: 'high-perf' },
    {
        name: 'Riya K.', initials: 'RK', context: 'Hasn\'t interacted in 12 min', type: 'quiet'
    },
    { name: 'Vihan D.', initials: 'VD', context: 'Struggling with Q3 concepts', type: 'struggling' },
    { name: 'Ananya R.', initials: 'AR', context: 'Completed all tasks early', type: 'high-perf' },
];

const arcStages = [
    { name: 'Intro', time: '15:00 – 15:08', duration: 8 },
    { name: 'Activity', time: '15:08 – 15:30', duration: 22 },
    { name: 'Quiz', time: '15:30 – 15:40', duration: 10 },
    { name: 'Homework', time: '15:40 – 15:45', duration: 5 },
];

let arcUpdateInterval = null;

export function switchToLiveMode(classData) {
    // Add immersive full-screen class to body
    document.body.classList.add('live-mode-active');

    // Find the glance grid and replace it with bento grid
    const glanceGrid = document.querySelector('.glance-grid');
    if (!glanceGrid) return;

    const questIcons = { lab: '🔬', review: '📝', discuss: '💬', practice: '📐' };

    const bentoHTML = `
        <div class="cockpit-container">
            <!-- Curriculum Header (New) -->
            <div class="curriculum-header">
                <div class="curriculum-progress-label">Module 3 / Week 4</div>
                <div class="curriculum-title">${classData?.title || 'Quadratic Equations'} — Live Session</div>
                <div class="curriculum-subtitle">Focus: Practical Applications & Problem Solving</div>
            </div>

            <div class="bento-grid">
                <!-- Column A: Today's Agenda (replaces Mission Hub) -->
                <div class="bento-card bento-agenda">
                    <div class="bento-card-title">Today's Agenda</div>
                    <div class="agenda-list">
                        <div class="agenda-item">
                            <div class="agenda-icon">📝</div>
                            <div class="agenda-details">
                                <span class="agenda-name">Class Test: Fundamental Concepts</span>
                                <span class="agenda-type">Assessment • 15 mins</span>
                            </div>
                        </div>
                        <div class="agenda-item">
                            <div class="agenda-icon">▶️</div>
                            <div class="agenda-details">
                                <span class="agenda-name">Concept Video: Real World Quadratics</span>
                                <span class="agenda-type">Multimedia • 8 mins</span>
                            </div>
                        </div>
                        <div class="agenda-item">
                            <div class="agenda-icon">🎮</div>
                            <div class="agenda-details">
                                <span class="agenda-name">Parabola Constructor Game</span>
                                <span class="agenda-type">Interactive Learning • 12 mins</span>
                            </div>
                        </div>
                        <div class="agenda-item">
                            <div class="agenda-icon">💬</div>
                            <div class="agenda-details">
                                <span class="agenda-name">Group Problem Solving</span>
                                <span class="agenda-type">Class Activity • 10 mins</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Column B: Lesson Arc Tracker -->
                <div class="bento-card bento-arc">
                    <div class="bento-header" style="display: flex; justify-content: space-between; align-items: center;">
                        <div class="bento-card-title">Lesson Arc</div>
                        <button id="end-class-btn" style="background:#ef4444; color:white; border:none; padding:6px 12px; border-radius:8px; font-weight:600; cursor:pointer; font-size:12px; display:flex; align-items:center; gap:4px;">
                            <i class="ph ph-stop-circle"></i> End Class
                        </button>
                    </div>
                    <div class="lesson-arc" id="lesson-arc">
                        <div class="arc-line"></div>
                        <div class="arc-line-fill" id="arc-fill"></div>
                        <div class="arc-progress-dot" id="arc-dot"></div>
                        ${arcStages.map((s, i) => `
                            <div class="arc-stage ${i === 0 ? 'completed' : i === 1 ? 'active' : ''}" data-index="${i}">
                                <div class="arc-stage-dot"></div>
                                <div class="arc-stage-info">
                                    <span class="arc-stage-name">${s.name}</span>
                                    <span class="arc-stage-time">${s.time}</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <!-- Column C: Student Spotlight -->
                <div class="bento-card bento-spotlight">
                    <div class="bento-card-title">Who to Engage</div>
                    <div class="spotlight-list">
                        ${mockStudents.map(s => `
                            <div class="spotlight-item">
                                <div class="spotlight-avatar ${s.type}">${s.initials}</div>
                                <div class="spotlight-info">
                                    <div class="spotlight-name">${s.name}</div>
                                    <div class="spotlight-context">${s.context}</div>
                                </div>
                                <button class="nudge-btn" data-student="${s.name}" title="Send encouragement">
                                    <i class="ph ph-hand-waving"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>

        <!-- Stretch Break Banner (hidden initially) -->
        <div class="stretch-break-banner" id="stretch-break-banner" style="display: none;">
            <div class="stretch-banner-icon">🏃‍♂️</div>
            <div class="stretch-banner-text">
                <div class="stretch-banner-title">⏰ Time for a stretch break!</div>
                <div class="stretch-banner-subtitle">Class has been running a while — let's move!</div>
            </div>
            <div class="stretch-banner-arrow"><i class="ph ph-arrow-right"></i></div>
        </div>
    `;

    // Swap content
    glanceGrid.outerHTML = bentoHTML;

    // Start subject-specific ambient music
    const themeKey = classData?.theme || classData?.subject?.toLowerCase() || 'math';
    const themeMap = {
        'Mathematics': 'math', 'Science': 'science', 'History': 'history',
        'Literature': 'literature', 'Physics': 'physics', 'Art': 'art', 'Computer Science': 'cs'
    };
    // Removed playAmbient call as it was irritating users

    // Init bento events
    initBentoEvents();

    // Start class duration timer — show stretch break banner after 15s (demo: simulates 25 min)
    setTimeout(() => {
        const banner = document.getElementById('stretch-break-banner');
        if (banner) {
            banner.style.display = 'flex';
            banner.addEventListener('click', () => {
                if (window.triggerExerciseBreak) {
                    window.triggerExerciseBreak();
                    banner.style.display = 'none';
                }
            });
        }
    }, 15000);
}

function initBentoEvents() {
    // End Class button
    const endClassBtn = document.getElementById('end-class-btn');
    if (endClassBtn) {
        endClassBtn.addEventListener('click', () => {
            playUIFeedback('click');
            document.body.classList.remove('live-mode-active');

            // Provide a short delay for the reverse animation before reloading
            setTimeout(() => {
                window.location.reload();
            }, 600);
        });
    }

    // Tab switching
    const tabs = document.querySelectorAll('.task-tab');
    tabs.forEach(tab => {
        tab.addEventListener('mouseenter', () => playUIFeedback('hover'));
        tab.addEventListener('click', () => {
            haptic('lightTap');
            playUIFeedback('click');
            document.querySelectorAll('.task-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.task-tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.tab;
            const content = document.getElementById(`tab-${target}`);
            if (content) content.classList.add('active');
        });
    });

    // Nudge buttons
    const nudges = document.querySelectorAll('.nudge-btn');
    nudges.forEach(btn => {
        btn.addEventListener('mouseenter', () => playUIFeedback('hover'));
        btn.addEventListener('click', () => {
            const student = btn.dataset.student;
            const icon = btn.querySelector('i');
            const originalClass = icon.className;

            // Visual feedback
            icon.className = 'ph ph-check-circle';
            btn.style.background = 'rgba(52, 199, 89, 0.2)';
            btn.style.color = '#34C759';

            playUIFeedback('back'); // Using 'back' sound for subtle feedback
            haptic('sent'); // Distinct double tap

            const toast = document.getElementById('nudge-toast');
            if (toast) {
                toast.textContent = `👋 Sent encouragement to ${student}!`;
                toast.classList.add('visible');
                setTimeout(() => toast.classList.remove('visible'), 2500);
            }

            // Revert visual state after a short delay
            setTimeout(() => {
                icon.className = originalClass;
                btn.style.background = '';
                btn.style.color = '';
            }, 1500);
        });
    });

    // Lesson Arc progress
    updateLessonArc();
    if (arcUpdateInterval) clearInterval(arcUpdateInterval);
    arcUpdateInterval = setInterval(updateLessonArc, 60000);
}

function updateLessonArc() {
    const now = new Date();
    const currentMin = now.getHours() * 60 + now.getMinutes();
    const classStart = 15 * 60;
    const classDuration = 45;
    const elapsed = Math.max(0, Math.min(classDuration, currentMin - classStart));
    const progress = elapsed / classDuration;

    const arcFill = document.getElementById('arc-fill');
    const arcDot = document.getElementById('arc-dot');
    const arcContainer = document.getElementById('lesson-arc');

    if (arcFill && arcContainer) {
        const totalHeight = arcContainer.offsetHeight;
        arcFill.style.height = `${totalHeight * progress}px`;
    }

    if (arcDot && arcContainer) {
        arcDot.style.top = `${arcContainer.offsetHeight * progress}px`;
    }

    let accum = 0;
    document.querySelectorAll('.arc-stage').forEach((stage, i) => {
        const dur = arcStages[i].duration;
        const stageEnd = accum + dur;
        stage.classList.remove('completed', 'active');
        if (elapsed >= stageEnd) stage.classList.add('completed');
        else if (elapsed >= accum) stage.classList.add('active');
        accum = stageEnd;
    });
}
