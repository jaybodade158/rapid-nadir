/**
 * DynamicBackground — Vibrant animated gradient orbs
 * Uses Motion One (Framer) for fluid, organic animations
 * Theme-aware: colors shift based on current schedule period
 */
export class DynamicBackground {
    constructor(canvasId) {
        // We replace the canvas with DOM-based blobs
        this.canvas = document.getElementById(canvasId);
        if (this.canvas) this.canvas.style.display = 'none';

        this.container = document.getElementById('bg-container');
        if (!this.container) return;

        this.theme = 'math';
        this.blobs = [];
        this.blobElements = [];

        // Theme color palettes — vibrant gradients
        this.themes = {
            math: {
                bg: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 40%, #7dd3fc 100%)',
                blobs: [
                    ['#38bdf8', '#0ea5e9', '#0284c7'],  // Sky blues
                    ['#818cf8', '#6366f1', '#4f46e5'],  // Indigo
                    ['#a5b4fc', '#93c5fd', '#60a5fa'],  // Soft blue-violet
                    ['#22d3ee', '#06b6d4', '#0891b2'],  // Cyan
                    ['#c4b5fd', '#a78bfa', '#7c3aed'],  // Purple
                ]
            },
            science: {
                bg: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 40%, #86efac 100%)',
                blobs: [
                    ['#34d399', '#10b981', '#059669'],  // Emerald
                    ['#4ade80', '#22c55e', '#16a34a'],  // Green
                    ['#2dd4bf', '#14b8a6', '#0d9488'],  // Teal
                    ['#a7f3d0', '#6ee7b7', '#34d399'],  // Mint
                    ['#67e8f9', '#22d3ee', '#06b6d4'],  // Cyan-teal
                ]
            },
            history: {
                bg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 40%, #fbbf24 100%)',
                blobs: [
                    ['#fbbf24', '#f59e0b', '#d97706'],
                    ['#fb923c', '#f97316', '#ea580c'],
                    ['#fcd34d', '#fbbf24', '#f59e0b'],
                    ['#fdba74', '#fb923c', '#f97316'],
                    ['#fca5a1', '#f87171', '#ef4444'],
                ]
            },
            literature: {
                bg: 'linear-gradient(135deg, #f3e8ff 0%, #e9d5ff 40%, #d8b4fe 100%)',
                blobs: [
                    ['#c084fc', '#a855f7', '#9333ea'],
                    ['#d8b4fe', '#c084fc', '#a855f7'],
                    ['#e879f9', '#d946ef', '#c026d3'],
                    ['#a78bfa', '#8b5cf6', '#7c3aed'],
                    ['#f0abfc', '#e879f9', '#d946ef'],
                ]
            },
            physics: {
                bg: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 40%, #c7d2fe 100%)',
                blobs: [
                    ['#818cf8', '#6366f1', '#4f46e5'],
                    ['#a5b4fc', '#818cf8', '#6366f1'],
                    ['#93c5fd', '#60a5fa', '#3b82f6'],
                    ['#c4b5fd', '#a78bfa', '#8b5cf6'],
                    ['#6366f1', '#4f46e5', '#4338ca'],
                ]
            },
            art: {
                bg: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 40%, #fecdd3 100%)',
                blobs: [
                    ['#fb7185', '#f43f5e', '#e11d48'],
                    ['#fda4af', '#fb7185', '#f43f5e'],
                    ['#f9a8d4', '#f472b6', '#ec4899'],
                    ['#fca5a1', '#f87171', '#ef4444'],
                    ['#fdba74', '#fb923c', '#f97316'],
                ]
            },
            cs: {
                bg: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 40%, #a5f3fc 100%)',
                blobs: [
                    ['#22d3ee', '#06b6d4', '#0891b2'],
                    ['#2dd4bf', '#14b8a6', '#0d9488'],
                    ['#34d399', '#10b981', '#059669'],
                    ['#67e8f9', '#22d3ee', '#06b6d4'],
                    ['#5eead4', '#2dd4bf', '#14b8a6'],
                ]
            },
            neutral: {
                bg: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 40%, #e5e7eb 100%)',
                blobs: [
                    ['#d1d5db', '#9ca3af', '#6b7280'],
                    ['#e5e7eb', '#d1d5db', '#9ca3af'],
                    ['#c7d2fe', '#a5b4fc', '#818cf8'],
                    ['#cbd5e1', '#94a3b8', '#64748b'],
                    ['#ddd6fe', '#c4b5fd', '#a78bfa'],
                ]
            }
        };

        this.init();
    }

    init() {
        // Create blob elements
        this.createBlobs();
        this.setTheme('math');
    }

    createBlobs() {
        // Remove existing blobs
        this.blobElements.forEach(el => el.remove());
        this.blobElements = [];

        const count = 5;
        for (let i = 0; i < count; i++) {
            const blob = document.createElement('div');
            blob.className = 'bg-blob';
            blob.style.cssText = `
                position: absolute;
                border-radius: 50%;
                filter: blur(80px);
                opacity: 0.6;
                mix-blend-mode: normal;
                will-change: transform;
                pointer-events: none;
            `;

            // Varied sizes — large enough to be noticeable
            const sizes = [300, 350, 400, 250, 320];
            const size = sizes[i];
            blob.style.width = `${size}px`;
            blob.style.height = `${size}px`;

            this.container.appendChild(blob);
            this.blobElements.push(blob);
        }
    }

    setTheme(themeName) {
        if (!this.themes[themeName]) themeName = 'math';
        this.theme = themeName;
        const palette = this.themes[themeName];

        // Set background gradient
        this.container.style.background = palette.bg;
        this.container.style.transition = 'background 1.5s ease';

        // Apply colors and start animations for each blob
        this.blobElements.forEach((blob, i) => {
            const colors = palette.blobs[i % palette.blobs.length];
            const gradient = `radial-gradient(circle, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`;
            blob.style.background = gradient;
            blob.style.transition = 'background 1.5s ease';

            this.animateBlob(blob, i);
        });
    }

    // ─── Per-frame color morphing between two themes ───
    blendThemes(themeA, themeB, t) {
        const palA = this.themes[themeA] || this.themes.math;
        const palB = this.themes[themeB] || this.themes.math;

        // Interpolate background gradient via two endpoint colors
        // Extract key colors from gradient strings and blend
        const bgA = this._extractGradientColors(palA.bg);
        const bgB = this._extractGradientColors(palB.bg);
        if (bgA && bgB) {
            const blendedBg = `linear-gradient(135deg, ${this._lerpHex(bgA[0], bgB[0], t)} 0%, ${this._lerpHex(bgA[1], bgB[1], t)} 40%, ${this._lerpHex(bgA[2], bgB[2], t)} 100%)`;
            this.container.style.background = blendedBg;
            this.container.style.transition = 'none'; // Per-frame, no CSS transition
        }

        // Interpolate blob colors
        this.blobElements.forEach((blob, i) => {
            const colA = palA.blobs[i % palA.blobs.length];
            const colB = palB.blobs[i % palB.blobs.length];
            const c0 = this._lerpHex(colA[0], colB[0], t);
            const c1 = this._lerpHex(colA[1], colB[1], t);
            const c2 = this._lerpHex(colA[2], colB[2], t);
            blob.style.background = `radial-gradient(circle, ${c0} 0%, ${c1} 50%, ${c2} 100%)`;
            blob.style.transition = 'none';
        });
    }

    // Extract hex colors from a CSS gradient string
    _extractGradientColors(gradStr) {
        const matches = gradStr.match(/#[0-9a-fA-F]{6}/g);
        return matches && matches.length >= 3 ? matches.slice(0, 3) : null;
    }

    // Linear interpolation between two hex colors
    _lerpHex(hexA, hexB, t) {
        const a = this._hexToRgb(hexA), b = this._hexToRgb(hexB);
        const r = Math.round(a[0] + (b[0] - a[0]) * t);
        const g = Math.round(a[1] + (b[1] - a[1]) * t);
        const bl = Math.round(a[2] + (b[2] - a[2]) * t);
        return '#' + [r, g, bl].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
    }

    _hexToRgb(hex) {
        const h = hex.replace('#', '');
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }

    animateBlob(blob, index) {
        // Cancel any existing animation
        if (blob._floatAnim) blob._floatAnim.cancel();

        // Unique starting positions spread around viewport
        const positions = [
            { x: '10%', y: '15%' },
            { x: '65%', y: '10%' },
            { x: '30%', y: '60%' },
            { x: '75%', y: '55%' },
            { x: '45%', y: '35%' },
        ];

        const pos = positions[index % positions.length];
        blob.style.left = pos.x;
        blob.style.top = pos.y;

        // Different animation paths for each blob — organic floating
        const duration = (15 + (index * 5)) * 1000; // ms
        const delay = index * 800;

        // Unique keyframe paths per blob
        const paths = [
            // Blob 0: Wide diagonal sweep
            [
                { transform: 'translate(0, 0) scale(1)' },
                { transform: 'translate(120px, -80px) scale(1.15)', offset: 0.25 },
                { transform: 'translate(-60px, 100px) scale(0.9)', offset: 0.5 },
                { transform: 'translate(80px, 60px) scale(1.1)', offset: 0.75 },
                { transform: 'translate(0, 0) scale(1)' },
            ],
            // Blob 1: Circular float
            [
                { transform: 'translate(0, 0) scale(1)' },
                { transform: 'translate(-100px, 60px) scale(1.2)', offset: 0.25 },
                { transform: 'translate(-50px, 120px) scale(0.95)', offset: 0.5 },
                { transform: 'translate(100px, 40px) scale(1.1)', offset: 0.75 },
                { transform: 'translate(0, 0) scale(1)' },
            ],
            // Blob 2: Gentle pulse and drift
            [
                { transform: 'translate(0, 0) scale(1)' },
                { transform: 'translate(80px, -100px) scale(1.3)', offset: 0.3 },
                { transform: 'translate(-40px, -60px) scale(0.85)', offset: 0.6 },
                { transform: 'translate(0, 0) scale(1)' },
            ],
            // Blob 3: Horizontal emphasis
            [
                { transform: 'translate(0, 0) scale(1)' },
                { transform: 'translate(-150px, 30px) scale(1.1)', offset: 0.33 },
                { transform: 'translate(100px, -50px) scale(1.2)', offset: 0.66 },
                { transform: 'translate(0, 0) scale(1)' },
            ],
            // Blob 4: Vertical emphasis
            [
                { transform: 'translate(0, 0) scale(1)' },
                { transform: 'translate(40px, -120px) scale(1.15)', offset: 0.25 },
                { transform: 'translate(-30px, 80px) scale(1.25)', offset: 0.5 },
                { transform: 'translate(60px, -40px) scale(0.9)', offset: 0.75 },
                { transform: 'translate(0, 0) scale(1)' },
            ],
        ];

        const keyframes = paths[index % paths.length];

        // Use native Web Animations API (same engine Framer Motion uses)
        blob._floatAnim = blob.animate(keyframes, {
            duration: duration,
            iterations: Infinity,
            easing: 'ease-in-out',
            delay: delay,
            fill: 'both',
        });
    }
}
