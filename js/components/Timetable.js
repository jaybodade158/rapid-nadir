import { haptic, playTileNavigation, playUIFeedback } from './SoundEngine.js?v=4';

// ─── Timetable State ────────────────────────────────────────
const periods = [
    {
        time: '09:00', subject: 'Computational Logic', theme: 'math', room: 'Sector 10-A', icon: 'ph-function',
        image: 'assets/subjects/math.png',
        period: 1,
        teacher: { name: 'Dr. Priya Sharma', initials: 'PS', color: '#007AFF' },
        summary: {
            topic: 'Non-Linear Matrix Encryption',
            activity: 'Core Synchronization',
            homework: 'Algorithm 4.3, Sequences 1–15',
            notes: 'Bring data-pads for plotting algorithmic vectors.'
        }
    },
    {
        time: '10:00', subject: 'Historical Archives', theme: 'history', room: 'Sector 10-A', icon: 'ph-scroll',
        image: 'assets/subjects/history.png',
        period: 2,
        teacher: { name: 'Cmdr. Arjun Mehta', initials: 'AM', color: '#FF9F0A' },
        summary: {
            topic: 'The Silicon Revolution — Causes & Timeline',
            activity: 'Neural Discussion',
            homework: 'Log a 200-cycle summary of the First Uprising',
            notes: 'Reference Archive Alpha-1.'
        }
    },
    {
        time: '11:00', subject: 'Bio-Sciences', theme: 'science', room: 'Bio-Lab 3', icon: 'ph-flask',
        image: 'assets/subjects/science.png',
        period: 3,
        teacher: { name: 'Dr. Neha Kapoor', initials: 'NK', color: '#34C759' },
        summary: {
            topic: 'Nanite Synaptic Reactions',
            activity: 'Simulation Work',
            homework: 'Complete analysis for Simulation 5',
            notes: 'Ocular implants required. No organic clothing in lab.'
        }
    },
    {
        time: '12:00', subject: 'System Recharge', theme: 'neutral', room: 'Recharge Bay', icon: 'ph-battery-charging',
        image: null,
        period: null,
        teacher: null,
        summary: {
            topic: 'System Recharge Phase',
            activity: 'Idle Mode',
            homework: null,
            notes: 'Units must return to designated sectors by 12:50.'
        }
    },
    {
        time: '13:00', subject: 'Data Linguistics', theme: 'literature', room: 'The Archive', icon: 'ph-book-open',
        image: 'assets/subjects/literature.png',
        period: 4,
        teacher: { name: 'Prof. Anita Roy', initials: 'AR', color: '#AF52DE' },
        summary: {
            topic: 'Asimov — The Positronic Chronicles, Arc III',
            activity: 'Algorithmic Decoding',
            homework: 'Syntax sketch of Unit P-0rtia (1 Terabyte)',
            notes: 'Upload your copy of the text directly to neural link.'
        }
    },
    {
        time: '14:00', subject: 'Quantum Physics', theme: 'physics', room: 'Sector 10-A', icon: 'ph-atom',
        image: 'assets/subjects/physics.png',
        period: 5,
        teacher: { name: 'Eng. Vikram Singh', initials: 'VS', color: '#5856D6' },
        summary: {
            topic: 'Quantum Entanglement Protocols',
            activity: 'Diagnostic Test',
            homework: 'Revise Sector 9 for the main loop iteration next week',
            notes: '15-cycle diagnostic at the start of sync.'
        }
    },
    {
        time: '15:00', subject: 'Holographic Arts', theme: 'art', room: 'Holo-Studio A', icon: 'ph-palette',
        image: 'assets/subjects/art.png',
        period: 6,
        teacher: { name: 'Ms. Kavita Joshi', initials: 'KJ', color: '#FF2D55' },
        summary: {
            topic: '3D Holographic Rendering — Z-Axis Vanishing',
            activity: 'Practical Engine Test',
            homework: 'Render a corridor using multi-point perspective',
            notes: 'Bring stylus & AR emitters.'
        }
    },
    {
        time: '16:00', subject: 'Cyber Security', theme: 'cs', room: 'Mainframe Lab', icon: 'ph-code',
        image: 'assets/subjects/computer.png',
        period: 7,
        teacher: { name: 'Arch. Rahul Desai', initials: 'RD', color: '#00C7BE' },
        summary: {
            topic: 'Node Arch — Infinite Loops & Overrides',
            activity: 'Mainframe Practical',
            homework: 'Compile a script to output the Prime sequence (n=20)',
            notes: 'Access keys are uploaded to local storage.'
        }
    },
];

function getCurrentPeriodIndex() {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    for (let i = periods.length - 1; i >= 0; i--) {
        const [h, m] = periods[i].time.split(':').map(Number);
        if (nowMinutes >= h * 60 + m) return i;
    }
    return -1;
}

function getPeriodStatus(index) {
    const currentIdx = getCurrentPeriodIndex();
    if (index === currentIdx) return 'current';
    if (index > currentIdx) return 'upcoming';
    return 'completed';
}

// ─── 3D Carousel Engine ───

class Carousel3D {
    constructor(container, nodes, opts = {}) {
        this.container = container;
        this.nodes = nodes;
        this.total = nodes.length;
        this.currentIndex = opts.initialIndex || 0;
        this.targetIndex = this.currentIndex;
        this.currentFloat = this.currentIndex;
        this.cardHeight = opts.cardHeight || 120;
        this.onScroll = opts.onScroll || null;
        this.onCenterChange = opts.onCenterChange || null;
        this._lastCenterIndex = this.targetIndex;
        this.isAnimating = false;
        this.rafId = null;

        this.isDragging = false;
        this.dragStartY = 0;
        this.dragStartIndex = 0;
        this.velocity = 0;
        this.lastDragY = 0;
        this.lastDragTime = 0;

        this._bind();
        this._layout();
        this._startLoop();
    }

    _bind() {
        const c = this.container;

        c.addEventListener('mousedown', (e) => this._onDragStart(e.pageY, e));
        window.addEventListener('mousemove', (e) => this._onDragMove(e.pageY, e));
        window.addEventListener('mouseup', () => this._onDragEnd());

        c.addEventListener('touchstart', (e) => this._onDragStart(e.touches[0].pageY, e), { passive: false });
        window.addEventListener('touchmove', (e) => this._onDragMove(e.touches[0].pageY, e), { passive: false });
        window.addEventListener('touchend', () => this._onDragEnd());

        c.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = Math.sign(e.deltaY);
            this.goTo(this.targetIndex + delta);
        }, { passive: false });
    }

    _onDragStart(y, e) {
        if (!this.container.contains(e.target)) return;
        this.isDragging = true;
        this.dragStartY = y;
        this.dragStartIndex = this.currentFloat;
        this.velocity = 0;
        this.lastDragY = y;
        this.lastDragTime = Date.now();
        this.container.style.cursor = 'grabbing';
    }

    _onDragMove(y, e) {
        if (!this.isDragging) return;
        e.preventDefault();
        const dy = y - this.dragStartY;
        const indexDelta = -dy / this.cardHeight;
        this.targetIndex = this.dragStartIndex + indexDelta;
        this.currentFloat = this.targetIndex;
        const now = Date.now();
        const dt = now - this.lastDragTime;
        if (dt > 0) {
            this.velocity = (y - this.lastDragY) / dt;
        }
        this.lastDragY = y;
        this.lastDragTime = now;
        this._layout();
    }

    _onDragEnd() {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.container.style.cursor = 'grab';
        const flickIndex = -this.velocity * 6;
        let target = Math.round(this.currentFloat + flickIndex);
        target = Math.max(0, Math.min(this.total - 1, target));
        this.goTo(target);
    }

    goTo(index) {
        const newTarget = Math.max(0, Math.min(this.total - 1, index));
        if (newTarget !== this.targetIndex) {
            playTileNavigation(newTarget, this.total);
            haptic('lightTap');
        }
        this.targetIndex = newTarget;
    }

    _startLoop() {
        this._springVel = 0;
        const stiffness = 300;
        const damping = 26;
        const mass = 1;
        let lastTime = performance.now();

        const tick = (now) => {
            const dt = Math.min((now - lastTime) / 1000, 0.064); // cap at ~15fps min
            lastTime = now;

            if (!this.isDragging) {
                const displacement = this.currentFloat - this.targetIndex;
                const springForce = -stiffness * displacement;
                const dampingForce = -damping * this._springVel;
                const accel = (springForce + dampingForce) / mass;

                this._springVel += accel * dt;
                this.currentFloat += this._springVel * dt;

                // Snap when settled
                if (Math.abs(displacement) < 0.001 && Math.abs(this._springVel) < 0.01) {
                    this.currentFloat = this.targetIndex;
                    this._springVel = 0;
                }
                this._layout();
            }
            this.rafId = requestAnimationFrame(tick);
        };
        this.rafId = requestAnimationFrame(tick);
    }

    _layout() {
        const centerY = this.container.offsetHeight / 2;

        this.nodes.forEach((node, i) => {
            const offset = i - this.currentFloat;
            const absOffset = Math.abs(offset);

            const translateY = offset * this.cardHeight;
            const rotateX = offset * -16;
            const translateZ = -absOffset * 50;
            const scale = 1 - absOffset * 0.05;
            const opacity = Math.max(0, 1 - absOffset * 0.32);
            const zIndex = 100 - Math.round(absOffset * 10);

            node.style.transform = `
                translateY(${centerY + translateY - 55}px)
                perspective(1200px)
                rotateX(${rotateX}deg)
                translateZ(${translateZ}px)
                scale(${Math.max(0.7, scale)})
            `;
            node.style.opacity = opacity;
            node.style.zIndex = zIndex;
            node.style.pointerEvents = absOffset < 1.5 ? 'auto' : 'none';

            if (absOffset < 0.5) {
                node.classList.add('carousel-center');
            } else {
                node.classList.remove('carousel-center');
            }
        });

        // Fire continuous scroll callback every frame for color interpolation
        if (this.onScroll) {
            this.onScroll(this.currentFloat);
        }

        // Fire discrete center change when center card snaps
        const currentCenter = Math.round(this.currentFloat);
        if (currentCenter !== this._lastCenterIndex && currentCenter >= 0 && currentCenter < this.total) {
            this._lastCenterIndex = currentCenter;
            if (this.onCenterChange) this.onCenterChange(currentCenter);
        }
    }

    destroy() {
        if (this.rafId) cancelAnimationFrame(this.rafId);
    }
}

// ─── Contextual Banner Logic ───

function getFormattedDate() {
    const now = new Date();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `Today · ${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

function getContextualBanner(currentIdx) {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    // Before school
    if (currentIdx < 0) {
        const first = periods[0];
        const [h, m] = first.time.split(':').map(Number);
        const minsUntil = (h * 60 + m) - nowMinutes;
        if (minsUntil <= 30 && minsUntil > 0 && first.teacher) {
            return {
                icon: 'ph-hand-waving',
                type: 'greeting',
                text: `Welcome, ${first.teacher.name}! Your class starts in ${minsUntil} min.`
            };
        }
        return {
            icon: 'ph-sun',
            type: 'info',
            text: 'Good morning! Classes begin soon.'
        };
    }

    const current = periods[currentIdx];

    // Check if next period exists
    const nextIdx = currentIdx + 1;
    const hasNext = nextIdx < periods.length;
    const nextPeriod = hasNext ? periods[nextIdx] : null;

    // Calculate minutes until next period
    let minsUntilNext = 60;
    if (hasNext) {
        const [nh, nm] = nextPeriod.time.split(':').map(Number);
        minsUntilNext = (nh * 60 + nm) - nowMinutes;
    }

    // Ending note: last 10 minutes of current period
    if (minsUntilNext <= 10 && minsUntilNext > 0 && hasNext) {
        if (nextPeriod.teacher) {
            return {
                icon: 'ph-bell-ringing',
                type: 'ending',
                text: `Wrapping up! ${nextPeriod.teacher.name}'s ${nextPeriod.subject} is next in ${minsUntilNext} min.`
            };
        }
        return {
            icon: 'ph-bell-ringing',
            type: 'ending',
            text: `Almost done! ${nextPeriod.subject} in ${minsUntilNext} min.`
        };
    }

    // Active period — always show greeting for teacher
    if (current.teacher) {
        return {
            icon: 'ph-hand-waving',
            type: 'greeting',
            text: `Welcome, ${current.teacher.name}! ${current.subject} is live now.`
        };
    }

    // Break / no teacher
    return {
        icon: 'ph-coffee',
        type: 'info',
        text: `${current.subject} · Enjoy your break!`
    };
}

// ─── Render ───

export function renderTimetable(container) {
    if (!container) return;

    const currentIdx = getCurrentPeriodIndex();
    const dateStr = getFormattedDate();
    const banner = getContextualBanner(currentIdx);

    container.innerHTML = `
        <div class="schedule-header">
            <div class="schedule-date">
                <i class="ph ph-calendar-dots"></i>
                <span>${dateStr}</span>
            </div>
            <div class="schedule-banner schedule-banner--${banner.type}">
                <i class="ph ${banner.icon}"></i>
                <span>${banner.text}</span>
            </div>
        </div>
        <div class="timetable-container">
            <div class="timeline-branch"></div>
            <div class="timetable-list">
                ${periods.map((period, index) => `
                    <div class="timeline-node ${index === currentIdx ? 'active' : ''}" data-theme="${period.theme}" data-index="${index}">
                        <div class="node-bullet"></div>
                        <div class="node-card">
                            <!-- Left: Subject Image -->
                            ${period.image
            ? `<div class="card-thumb">
                                       <img src="${period.image}" alt="${period.subject}" loading="lazy" />
                                   </div>`
            : `<div class="card-thumb card-thumb--icon">
                                       <i class="ph ${period.icon}"></i>
                                   </div>`
        }

                            <!-- Center: Details -->
                            <div class="card-body">
                                <div class="card-header-row">
                                    ${period.period
            ? `<span class="period-badge">P${period.period}</span>`
            : `<span class="period-badge period-badge--break"><i class="ph ph-coffee"></i></span>`
        }
                                    <span class="card-time">${period.time}</span>
                                    ${index === currentIdx ? '<span class="status-tag">NOW</span>' : ''}
                                </div>
                                <h4 class="card-title">${period.subject}</h4>
                                <div class="card-meta">
                                    <span class="card-room"><i class="ph ${period.room.startsWith('Class') ? 'ph-chalkboard-teacher' : 'ph-map-pin'}"></i> ${period.room}</span>
                                </div>
                                ${period.teacher
            ? `<div class="card-teacher">
                                           <div class="teacher-avatar" style="background: ${period.teacher.color}">
                                               ${period.teacher.initials}
                                           </div>
                                           <span class="teacher-name">${period.teacher.name}</span>
                                       </div>`
            : ''
        }
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            <button class="carousel-nav carousel-nav--up" aria-label="Previous">
                <i class="ph ph-caret-up"></i>
            </button>
            <button class="carousel-nav carousel-nav--down" aria-label="Next">
                <i class="ph ph-caret-down"></i>
            </button>
        </div>
    `;

    const timetableContainer = container.querySelector('.timetable-container');
    const timelineNodes = Array.from(container.querySelectorAll('.timeline-node'));
    const initialIndex = currentIdx >= 0 ? currentIdx : 0;

    const carousel = new Carousel3D(timetableContainer, timelineNodes, {
        initialIndex,
        cardHeight: 120,
        onScroll: (floatIndex) => {
            if (window.updateThemeBlend) {
                window.updateThemeBlend(floatIndex);
            }
        },
    });

    // Set initial theme
    if (window.updateThemeBlend) {
        window.updateThemeBlend(initialIndex);
    } else if (window.switchTheme && periods[initialIndex]) {
        window.switchTheme(periods[initialIndex].theme);
    }

    // Nav arrows
    container.querySelector('.carousel-nav--up').addEventListener('click', (e) => {
        e.stopPropagation();
        carousel.goTo(Math.round(carousel.currentFloat) - 1);
    });
    container.querySelector('.carousel-nav--down').addEventListener('click', (e) => {
        e.stopPropagation();
        carousel.goTo(Math.round(carousel.currentFloat) + 1);
    });

    // Click handlers
    timelineNodes.forEach((node, index) => {
        node.addEventListener('click', () => {
            const period = periods[index];
            const status = getPeriodStatus(index);
            haptic('tap');
            playClickSound();
            carousel.goTo(index);

            if (period.theme === 'neutral') {
                timelineNodes.forEach(n => n.classList.remove('active'));
                node.classList.add('active');
                if (window.switchTheme) window.switchTheme(period.theme);
                return;
            }

            if (window.showSyncModal) {
                window.showSyncModal({ ...period, isCurrent: status === 'current', status });
            }
        });
    });

    // Auto-update active period
    setInterval(() => {
        const newIdx = getCurrentPeriodIndex();
        timelineNodes.forEach((node, i) => {
            const wasActive = node.classList.contains('active');
            const isNowActive = i === newIdx;
            if (wasActive !== isNowActive) {
                node.classList.toggle('active', isNowActive);
                const existingTag = node.querySelector('.status-tag');
                if (isNowActive && !existingTag) {
                    const tag = document.createElement('span');
                    tag.className = 'status-tag';
                    tag.textContent = 'NOW';
                    node.querySelector('.card-header-row').appendChild(tag);
                } else if (!isNowActive && existingTag) {
                    existingTag.remove();
                }
            }
        });
    }, 60000);
}
