// ═══════════════════════════════════════════════════════════
//  NoticeBoard.js — School Notice Board
// ═══════════════════════════════════════════════════════════

const NOTICES = [
    {
        id: 'notice-1',
        theme: 'admin',
        icon: 'ph-warning-octagon',
        title: 'PT Meeting – Tomorrow',
        body: 'Mandatory parent-teacher meeting for Class 10-A at 4:00 PM in Conference Room B.',
        time: 'Today, 09:00 AM',
        author: 'Principal Mehta',
        avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Principal&backgroundColor=ffdfbf',
        role: 'Principal',
    },
    {
        id: 'notice-2',
        theme: 'birthday',
        icon: 'ph-confetti',
        title: 'Happy Birthday, Rohan!',
        body: 'Wishing Rohan a fantastic birthday today! Have a great year ahead. 🎂',
        time: 'Today',
        author: 'Class 10-A',
        avatar: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=Rohan&backgroundColor=ffdfbf,ffd5dc,d1d4f9,c0aede,b6e3f4',
        role: 'Student',
    },
    {
        id: 'notice-3',
        theme: 'festival',
        icon: 'ph-sparkle',
        title: 'Happy Diwali!',
        body: 'Wishing everyone a joyous and bright Diwali. School remains closed for 3 days.',
        time: 'Yesterday',
        author: 'Admin Office',
        avatar: 'https://api.dicebear.com/7.x/lorelei/svg?seed=AdminFestive&backgroundColor=b6e3f4,c0aede,d1d4f9',
        role: 'Admin',
    },
    {
        id: 'notice-4',
        theme: 'standard',
        icon: 'ph-flask',
        title: 'Science Fair Winners',
        body: 'Congratulations to the robotics team for securing 1st place district level.',
        time: '2 days ago',
        author: 'Science Dept.',
        avatar: 'https://api.dicebear.com/7.x/micah/svg?seed=Science&backgroundColor=ffdfbf,ffd5dc,d1d4f9,c0aede,b6e3f4',
        role: 'Department',
    }
];

export function renderNoticeBoard(container) {
    if (!container) return;

    container.innerHTML = `
        <div class="nb-list" id="nb-list">
            <div class="nb-track" id="nb-track">
                ${NOTICES.map(renderNotice).join('')}
                <!-- Duplicate for seamless looping CSS marquee -->
                ${NOTICES.map(renderNotice).join('')}
            </div>
        </div>
        <button class="nb-add-btn" id="nb-add-btn" aria-label="Add notice">
            <i class="ph ph-broadcast"></i> Transmit Bulletin
        </button>
    `;

    // Staggered entrance animation & Click listeners for Modal
    const cards = container.querySelectorAll('.nb-card');
    cards.forEach((card, i) => {
        // Only delay the first set to prevent weird pop-ins on the duplicate set
        if (i < NOTICES.length) {
            card.style.animationDelay = `${i * 0.07}s`;
        } else {
            card.style.animationDelay = `0s`;
        }
        card.classList.add('nb-card--enter');

        // Modal Click Trigger
        card.addEventListener('click', (e) => {
            if (e.target.closest('.nb-dismiss')) return; // Ignore if dismissing

            // Find the notice data by ID
            const noticeId = card.id;
            // The split is to handle duplicates which might have the same ID visually
            const realId = noticeId.split('-clone')[0];
            const noticeData = NOTICES.find(n => n.id === realId) || {
                id: realId, title: 'Notice', body: 'Retrieving details...', theme: 'standard', icon: 'ph-note'
            };
            openNoticeModal(noticeData);
        });
    });

    // Dismiss notices
    container.querySelectorAll('.nb-dismiss').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.nb-card');
            card.classList.add('nb-card--exit');
            card.addEventListener('animationend', () => card.remove(), { once: true });
        });
    });

    // Post Notice (demo: adds a generic notice to the top)
    const addBtn = container.querySelector('#nb-add-btn');
    addBtn.addEventListener('click', () => {
        const track = container.querySelector('#nb-track');
        const newCard = document.createElement('div');
        newCard.innerHTML = renderNotice({
            id: 'notice-new-' + Date.now(),
            theme: 'standard',
            icon: 'ph-note-pencil',
            title: 'New Notice',
            body: 'Type your notice content here.',
            time: 'Just now',
            author: 'You',
            avatar: 'https://ui-avatars.com/api/?name=You&background=random',
            role: 'Teacher'
        });
        const cardEl = newCard.firstElementChild;
        track.prepend(cardEl);
        cardEl.classList.add('nb-card--enter');

        cardEl.querySelector('.nb-dismiss').addEventListener('click', (e) => {
            e.stopPropagation();
            cardEl.classList.add('nb-card--exit');
            cardEl.addEventListener('animationend', () => cardEl.remove(), { once: true });
        });
    });

    // --- Continuous Auto-scroll Logic (CSS Controlled) ---
    const list = container.querySelector('#nb-list');
    const track = container.querySelector('#nb-track');

    // Pause CSS animation on hover/touch
    list.addEventListener('mouseenter', () => track.style.animationPlayState = 'paused');
    list.addEventListener('mouseleave', () => track.style.animationPlayState = 'running');
    list.addEventListener('touchstart', () => track.style.animationPlayState = 'paused');
    list.addEventListener('touchend', () => {
        setTimeout(() => track.style.animationPlayState = 'running', 1500);
    });
}

function renderNotice({ id, theme, icon, title, body, time, author, avatar, role }) {
    const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(author)}&background=random`;
    const themeClass = theme ? `nb-card--${theme}` : 'nb-card--standard';
    const roleClass = role ? `nb-role--${role.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : '';

    return `
        <article class="nb-card ${themeClass}" id="${id}" role="button" aria-label="${title}">
            <div class="nb-card-inner">
                <div class="nb-avatar-wrapper">
                    <img src="${avatar}" alt="${author}" class="nb-avatar" onerror="this.src='${fallbackAvatar}'" />
                    <div class="nb-theme-icon"><i class="ph ${icon}"></i></div>
                </div>
                <div class="nb-content">
                    <div class="nb-header">
                        <span class="nb-title" title="${title}">${title}</span>
                        <div class="nb-role-badge ${roleClass}">${role}</div>
                    </div>
                    <p class="nb-body" title="${body}">${body}</p>
                    <div class="nb-footer">
                        <span class="nb-meta">${author} &middot; ${time}</span>
                    </div>
                </div>
                <button class="nb-dismiss" aria-label="Dismiss notice">
                    <i class="ph ph-x"></i>
                </button>
            </div>
            <div class="nb-card-bg"></div>
        </article>
    `;
}

// ── Modal & Audio Logic ────────────────────────────────────

function openNoticeModal(notice) {
    // 1. Play Sound Effect based on theme
    playSoundForTheme(notice.theme);

    // 2. Trigger Confetti logic for special events
    if (notice.theme === 'birthday' && window.confetti) {
        window.confetti({
            particleCount: 150,
            spread: 90,
            origin: { y: 0.6 },
            colors: ['#FF9500', '#FF2D55', '#4CD964', '#5AC8FA']
        });
    } else if (notice.theme === 'festival' && window.confetti) {
        const duration = 2000;
        const end = Date.now() + duration;
        (function frame() {
            window.confetti({
                particleCount: 8,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#AF52DE', '#FF2D55', '#FFFFFF']
            });
            window.confetti({
                particleCount: 8,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#AF52DE', '#FF2D55', '#FFFFFF']
            });
            if (Date.now() < end) requestAnimationFrame(frame);
        }());
    }

    // 3. Construct Modal Overlay
    const overlay = document.createElement('div');
    overlay.className = 'nb-modal-overlay';
    overlay.setAttribute('data-theme', notice.theme || 'standard');

    // Safety check for avatars in dynamic data
    const safeAvatar = notice.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(notice.author)}&background=random`;
    const roleBadge = notice.role ? `<span class="nb-role-badge nb-role--${notice.role.toLowerCase().replace(/[^a-z0-9]/g, '-')}">${notice.role}</span>` : '';

    overlay.innerHTML = `
        <div class="nb-modal">
            <div class="nb-modal-controls">
                <button class="nb-modal-btn btn-minimize" aria-label="Close" title="Minimize / Close"><i class="ph ph-minus"></i></button>
                <button class="nb-modal-btn btn-maximize" aria-label="Maximize" title="Maximize"><i class="ph ph-corners-out"></i></button>
            </div>
            
            <div class="nb-modal-header-group">
                <img src="${safeAvatar}" class="nb-modal-avatar" alt="${notice.author}">
                <div>
                    <h2 class="nb-modal-title">${notice.title}</h2>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        ${roleBadge}
                        <span class="nb-modal-meta">${notice.author} &middot; ${notice.time}</span>
                    </div>
                </div>
            </div>
            
            <p class="nb-modal-body">${notice.body}</p>
        </div>
    `;

    document.body.appendChild(overlay);

    // Fade in
    requestAnimationFrame(() => {
        overlay.classList.add('active');
    });

    // 4. Attach Modal Event Listeners
    const modal = overlay.querySelector('.nb-modal');
    const btnMin = overlay.querySelector('.btn-minimize');
    const btnMax = overlay.querySelector('.btn-maximize');

    const closeModal = () => {
        overlay.classList.remove('active');
        // Wait for CSS transition
        setTimeout(() => overlay.remove(), 400);
    };

    btnMin.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal();
    });

    btnMax.addEventListener('click', () => {
        const isMax = modal.classList.toggle('maximized');
        btnMax.innerHTML = isMax ? '<i class="ph ph-corners-in"></i>' : '<i class="ph ph-corners-out"></i>';
    });
}

// Pre-load premium UI sounds using Howler.js for zero-latency, cross-browser overlap playback
let SOUNDS = null;

function initSounds() {
    if (SOUNDS || typeof Howl === 'undefined') return;

    // Using subtle, premium UI interactions from Mixkit SFX
    SOUNDS = {
        // Soft, organic modern UI tap
        standard: new Howl({ src: ['https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3'], volume: 0.4 }),
        // Gentle, transparent glass notification ping
        admin: new Howl({ src: ['https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'], volume: 0.3 }),
        // Soft magical ambient sweep/shimmer
        birthday: new Howl({ src: ['https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3'], volume: 0.3 }),
        // Bright, crisp twinkle
        festival: new Howl({ src: ['https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3'], volume: 0.3 })
    };
}

function playSoundForTheme(theme) {
    try {
        initSounds();
        if (!SOUNDS) {
            console.warn("Howler.js not loaded yet.");
            return;
        }

        const sound = SOUNDS[theme] || SOUNDS.standard;
        sound.play();
    } catch (e) {
        console.error('Error playing premium sound:', e);
    }
}
