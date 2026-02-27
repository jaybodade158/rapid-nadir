import VibeRegenerator from './components/VibeRegenerator.js?v=4';
import ExerciseBreak from './components/ExerciseBreak.js?v=4';
import { renderTimetable } from './components/Timetable.js?v=4';
import { renderNoticeBoard } from './components/NoticeBoard.js';
import { renderMoodSensor } from './components/MoodSensor.js?v=4';
import { renderCenterStage, initCenterStageEvents, updateHeroContent, updateHeroTheme, switchToLiveMode } from './components/CenterStage.js?v=5';

import { initScreensaver } from './components/Screensaver.js?v=4';
import { haptic, playClickSound, playUIFeedback, toggleMute, getMuteState } from './components/SoundEngine.js?v=4';

// --- Smartboard Sync Modal Logic ---
const syncModal = {
    backdrop: document.getElementById('sync-modal-backdrop'),
    modalCard: null, // Will be set in init
    currentClassData: null,

    init() {
        if (!this.backdrop) return;
        this.modalCard = this.backdrop.querySelector('.modal-card');

        // Backdrop click close
        this.backdrop.addEventListener('click', (e) => {
            if (e.target === this.backdrop) this.hide();
        });

        // Delegate click events inside modal
        this.backdrop.addEventListener('click', (e) => {
            if (e.target.closest('.close-modal-btn')) this.hide();
            if (e.target.closest('.btn-cancel')) this.hide();
            if (e.target.closest('.btn-sync')) this.simulateConnection();
            if (e.target.closest('.btn-dismiss-summary')) this.hide();
        });

        // Expose to window for Timetable.js
        window.showSyncModal = (classData) => this.show(classData);
    },

    show(classData) {
        this.currentClassData = classData;
        haptic('modal');

        const status = classData.status || (classData.isCurrent ? 'current' : 'upcoming');

        if (status === 'completed') {
            this.renderCompletedMode(classData);
        } else {
            // Both 'current' and 'upcoming' show OTP sync
            this.renderOTPMode(classData, status);
        }

        this.backdrop.classList.add('active');
    },

    hide() {
        haptic('lightTap');
        this.backdrop.classList.remove('active');
        this.currentClassData = null;
    },

    // ─── OTP MODE (Current & Upcoming Periods) ────────────
    renderOTPMode(classData, status) {
        const code = Math.floor(1000 + Math.random() * 9000).toString();
        const digits = code.split('');
        const isCurrent = status === 'current';

        const title = isCurrent ? 'Ready to Teach?' : 'Prepare for Class';
        const subtitle = isCurrent
            ? `Enter this code on your tablet to connect to the smartboard.`
            : `${classData.subject} starts at ${classData.time}. Connect your tablet now.`;
        const waitingText = isCurrent
            ? 'Ensure your tablet is on the same Wi-Fi network.'
            : `Get ready early — connect before ${classData.time}.`;

        this.modalCard.innerHTML = `
            <button class="close-modal-btn" aria-label="Close modal">
                <i class="ph ph-x"></i>
            </button>
            <div class="modal-header">
                <div class="icon-wrapper icon-sync">
                    <i class="ph ph-broadcast"></i>
                </div>
                <h2 class="modal-title">${title}</h2>
                <p class="modal-subtitle">${subtitle}</p>
            </div>
            <div class="otp-container display-mode">
                ${digits.map(d => `<div class="otp-digit-box">${d}</div>`).join('')}
            </div>
            <div class="info-banner">
                <i class="ph ph-device-tablet-camera" style="font-size: 24px;"></i>
                <p><strong>Waiting for connection...</strong><br>${waitingText}</p>
            </div>
            <div class="modal-footer">
                <button class="btn-cancel">Dismiss</button>
                <button class="btn-sync">
                    <i class="ph ph-spinner-gap"></i>
                    <span>Waiting for Tablet...</span>
                </button>
            </div>
        `;

        // Animate OTP digits in
        setTimeout(() => {
            const boxes = this.modalCard.querySelectorAll('.otp-digit-box');
            boxes.forEach((box, i) => {
                box.style.opacity = '0';
                box.style.transform = 'translateY(10px)';
                setTimeout(() => {
                    box.style.transition = 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
                    box.style.opacity = '1';
                    box.style.transform = 'translateY(0)';
                }, i * 100);
            });
        }, 50);
    },

    // ─── COMPLETED MODE (Past Periods) ─────────────────────
    renderCompletedMode(classData) {
        const summary = classData.summary || {};
        const teacher = classData.teacher;
        const teacherName = typeof teacher === 'object' ? teacher.name : (teacher || 'Teacher');

        // Activity badge config
        const activityConfig = {
            'Lecture': { icon: 'ph-chalkboard-teacher', color: '#3b82f6' },
            'Group Discussion': { icon: 'ph-users-three', color: '#8b5cf6' },
            'Lab Work': { icon: 'ph-flask', color: '#ef4444' },
            'Lab Practical': { icon: 'ph-desktop-tower', color: '#f97316' },
            'Class Test': { icon: 'ph-exam', color: '#ef4444' },
            'Reading & Analysis': { icon: 'ph-book-open-text', color: '#0ea5e9' },
            'Practical': { icon: 'ph-paint-brush', color: '#ec4899' },
            'Break': { icon: 'ph-coffee', color: '#78716c' },
        };

        const actCfg = activityConfig[summary.activity] || { icon: 'ph-info', color: '#6b7280' };

        this.modalCard.innerHTML = `
            <button class="close-modal-btn" aria-label="Close modal">
                <i class="ph ph-x"></i>
            </button>
            <div class="modal-header">
                <div class="icon-wrapper icon-completed">
                    <i class="ph ${classData.icon}"></i>
                </div>
                <h2 class="modal-title">${classData.subject}</h2>
                <p class="modal-subtitle">
                    ${classData.time} · ${classData.room}
                    <span class="period-status completed"><i class="ph ph-check-circle"></i> Completed</span>
                </p>
            </div>

            <div class="completed-banner">
                <i class="ph ph-check-circle"></i>
                <div>
                    <strong>Class Completed</strong>
                    <p>${teacherName}'s ${classData.subject} session has ended.</p>
                </div>
            </div>

            <div class="summary-content">
                <!-- Activity Badge -->
                <div class="summary-row">
                    <div class="activity-tag" style="--tag-color: ${actCfg.color}">
                        <i class="ph ${actCfg.icon}"></i>
                        ${summary.activity}
                    </div>
                </div>

                <!-- Topic -->
                <div class="summary-item">
                    <div class="summary-item-icon">
                        <i class="ph ph-book-bookmark"></i>
                    </div>
                    <div class="summary-item-body">
                        <span class="summary-label">Topic Covered</span>
                        <span class="summary-value">${summary.topic || '—'}</span>
                    </div>
                </div>

                <!-- Homework -->
                ${summary.homework ? `
                <div class="summary-item">
                    <div class="summary-item-icon">
                        <i class="ph ph-pencil-line"></i>
                    </div>
                    <div class="summary-item-body">
                        <span class="summary-label">Homework Assigned</span>
                        <span class="summary-value">${summary.homework}</span>
                    </div>
                </div>
                ` : ''}

                <!-- Notes -->
                ${summary.notes ? `
                <div class="summary-item">
                    <div class="summary-item-icon">
                        <i class="ph ph-note"></i>
                    </div>
                    <div class="summary-item-body">
                        <span class="summary-label">Note</span>
                        <span class="summary-value">${summary.notes}</span>
                    </div>
                </div>
                ` : ''}
            </div>

            <div class="modal-footer">
                <button class="btn-dismiss-summary btn-got-it" style="width:100%">
                    <i class="ph ph-check"></i>
                    <span>Got It</span>
                </button>
            </div>
        `;
    },

    simulateConnection() {
        const btn = this.modalCard.querySelector('.btn-sync');
        if (!btn) return;
        haptic('tap');
        playClickSound();
        btn.innerHTML = `<span>Connecting...</span>`;
        btn.disabled = true;

        setTimeout(() => {
            btn.innerHTML = `<span>Connected!</span>`;
            btn.style.backgroundColor = '#22c55e';
            btn.classList.add('synced');
            haptic('celebration');
            playUIFeedback('success');

            setTimeout(() => {
                this.hide();
                liveClassTransition(this.currentClassData);
            }, 800);
        }, 1500);
    }
};

// --- Live Class State Transition ---
function liveClassTransition(classData) {
    const subject = classData ? classData.subject : "Mathematics";
    // Map subject to theme key
    const subjectThemeMap = {
        'Mathematics': 'math', 'Science': 'science', 'History': 'history',
        'Literature': 'literature', 'Physics': 'physics', 'Art': 'art',
        'Computer Science': 'cs'
    };
    const themeKey = subjectThemeMap[subject] || 'math';
    const period = classData ? `Period ${classData.period || 3}` : 'Period 3';

    // Update Header
    const userProfile = document.querySelector('.user-profile span');
    if (userProfile) {
        userProfile.innerHTML = "Class 10-A • <span style='color:#ef4444; font-weight:bold;'>LIVE</span>";
    }

    // Update Hero Portal content
    updateHeroContent(themeKey, period);

    // Switch Center Stage bottom from pre-class → in-class
    switchToLiveMode(classData);

    // Update Footer Status
    const statusDots = document.querySelectorAll('.status-indicator .dot');
    const statusTexts = document.querySelectorAll('.status-indicator span');

    if (statusDots[0]) {
        statusDots[0].style.backgroundColor = '#22c55e';
        statusDots[0].style.boxShadow = '0 0 10px #22c55e';
    }
    if (statusTexts[0]) statusTexts[0].textContent = "Tablet Connected";
}

// --- Init App ---
document.addEventListener('DOMContentLoaded', () => {
    const timetableContainer = document.getElementById('timetable-container');
    const aiChatContainer = document.getElementById('avatar-container');
    const moodContainer = document.getElementById('mood-container');

    // Render Components
    if (timetableContainer) renderTimetable(timetableContainer);
    if (aiChatContainer) renderNoticeBoard(aiChatContainer);
    if (moodContainer) renderMoodSensor(moodContainer);

    // Render Center Stage (Hero Portal + Bento Grid)
    const stageContent = document.getElementById('stage-content');
    if (stageContent) {
        renderCenterStage(stageContent);
    }
    initCenterStageEvents();

    initScreensaver();
    syncModal.init();

    // Sound toggle
    const soundBtn = document.getElementById('sound-toggle');
    if (soundBtn) {
        soundBtn.addEventListener('click', () => {
            haptic('lightTap');
            const muted = toggleMute();
            const icon = soundBtn.querySelector('i');
            if (muted) {
                icon.className = 'ph ph-speaker-slash';
                soundBtn.classList.add('muted');
            } else {
                icon.className = 'ph ph-speaker-high';
                soundBtn.classList.remove('muted');
            }
        });
    }

    // Start Clock
    setInterval(updateClock, 1000);
    updateClock();

    // --- Vibe Regenerator Init ---
    if (VibeRegenerator) {
        VibeRegenerator.init();
        const vibeTile = document.getElementById('vibe-nav-tile');
        if (vibeTile) {
            vibeTile.addEventListener('click', () => {
                VibeRegenerator.trigger();
            });
        }
    }

    // --- Exercise Break Init ---
    if (ExerciseBreak) {
        ExerciseBreak.init();
        window.triggerExerciseBreak = () => ExerciseBreak.trigger();
        const exerciseTile = document.getElementById('exercise-nav-tile');
        if (exerciseTile) {
            exerciseTile.addEventListener('click', () => {
                ExerciseBreak.trigger();
            });
        }
    }
});


// Global State & Helpers
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const clock = document.getElementById('clock-display');
    if (clock) clock.innerText = `${hours}:${minutes}`;
}

// ─── Theme Color Interpolation Engine ────────────────────────
let dynamicBgInstance = null;

// Theme order matching the periods array in Timetable.js
const themeOrder = ['math', 'history', 'science', 'neutral', 'literature', 'physics', 'art', 'cs'];

// All theme colors for interpolation (hex values)
const themeColors = {
    math: { primary: '#007AFF', shadow: [0, 122, 255, 0.15], textAccent: '#0066CC' },
    history: { primary: '#FF9F0A', shadow: [255, 159, 10, 0.15], textAccent: '#CC7700' },
    science: { primary: '#34C759', shadow: [52, 199, 89, 0.15], textAccent: '#248A3D' },
    neutral: { primary: '#8E8E93', shadow: [142, 142, 147, 0.1], textAccent: '#636366' },
    literature: { primary: '#AF52DE', shadow: [175, 82, 222, 0.15], textAccent: '#8B3EAF' },
    physics: { primary: '#5856D6', shadow: [88, 86, 214, 0.15], textAccent: '#4642B0' },
    art: { primary: '#FF2D55', shadow: [255, 45, 85, 0.15], textAccent: '#CC2444' },
    cs: { primary: '#00C7BE', shadow: [0, 199, 190, 0.15], textAccent: '#009F98' },
};

// Hex ↔ RGB helpers
function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    return rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
}
function lerpShadow(sA, sB, t) {
    return `rgba(${Math.round(sA[0] + (sB[0] - sA[0]) * t)},${Math.round(sA[1] + (sB[1] - sA[1]) * t)},${Math.round(sA[2] + (sB[2] - sA[2]) * t)},${(sA[3] + (sB[3] - sA[3]) * t).toFixed(2)})`;
}

// Main blend function — called every animation frame
window.updateThemeBlend = function (floatIndex) {
    // Clamp to valid range
    const clamped = Math.max(0, Math.min(themeOrder.length - 1, floatIndex));
    const idxA = Math.floor(clamped);
    const idxB = Math.min(idxA + 1, themeOrder.length - 1);
    const t = clamped - idxA; // fractional blend factor 0..1

    const themeA = themeOrder[idxA];
    const themeB = themeOrder[idxB];
    const colorsA = themeColors[themeA];
    const colorsB = themeColors[themeB];

    // Interpolate CSS variables
    const blendedPrimary = lerpColor(colorsA.primary, colorsB.primary, t);
    const blendedAccent = lerpColor(colorsA.textAccent, colorsB.textAccent, t);
    const blendedShadow = lerpShadow(colorsA.shadow, colorsB.shadow, t);

    const style = document.body.style;
    style.setProperty('--theme-primary', blendedPrimary);
    style.setProperty('--theme-text-accent', blendedAccent);
    style.setProperty('--theme-color-shadow', blendedShadow);

    // Set data-theme to the nearest theme (for any CSS selectors that depend on it)
    const nearestTheme = t < 0.5 ? themeA : themeB;
    if (document.body.getAttribute('data-theme') !== nearestTheme) {
        document.body.setAttribute('data-theme', nearestTheme);
        // Switch hero canvas animation + title to match the new subject
        updateHeroContent(nearestTheme);
    }

    // Blend dynamic background
    if (dynamicBgInstance && dynamicBgInstance.blendThemes) {
        dynamicBgInstance.blendThemes(themeA, themeB, t);
    }
};

// Keep switchTheme as fallback
window.switchTheme = function (themeName) {
    if (dynamicBgInstance) {
        dynamicBgInstance.setTheme(themeName);
    }
    document.body.setAttribute('data-theme', themeName);
};

// Init Dynamic Background
import('./components/DynamicBackground.js?v=23').then(module => {
    dynamicBgInstance = new module.DynamicBackground('dynamic-bg-canvas');
    dynamicBgInstance.setTheme(document.body.getAttribute('data-theme') || 'math');
});

// Initial Background
const bgImage = document.getElementById('bg-image');
if (bgImage) bgImage.style.display = 'none';
