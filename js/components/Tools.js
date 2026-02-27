export function renderTools(container) {
    // Container is optional if we just want the HTML string
    // if (!container) return;

    const toolsHTML = `
        <div class="tools-grid">
            <div class="tool-card glass-panel" id="smart-timer">
                <h3>Chrono-Sync Module</h3>
                <div class="timer-display">15:00</div>
                <div class="controls">
                    <button class="btn-primary">Initiate</button>
                    <button class="btn-secondary">Abort</button>
                </div>
            </div>

            <div class="tool-card glass-panel" id="student-picker">
                <h3>Neural Selector</h3>
                <div class="picker-display">
                    <span class="placeholder"><i class="ph ph-users-three"></i></span>
                </div>
                <button class="btn-primary" id="pick-btn"><i class="ph ph-shuffle"></i> Initialize Matrix</button>
            </div>
        </div>
    `;

    // Append to container if we were dynamically adding it
    // For this MVP, we might inject it into the main stage
    return toolsHTML;
}

export function initToolsEvents() {
    const pickBtn = document.getElementById('pick-btn');
    const pickerDisplay = document.querySelector('.picker-display');

    if (pickBtn && pickerDisplay) {
        pickBtn.addEventListener('click', () => {
            // Spin animation
            pickerDisplay.innerHTML = '<span class="picker-emoji">🎲</span>';
            const emoji = pickerDisplay.querySelector('.picker-emoji');

            if (window.Motion) {
                window.Motion.animate(emoji, { rotate: 360 }, { duration: 0.5, repeat: Infinity, easing: "linear" });
            }

            setTimeout(() => {
                const names = ['Aiden', 'Sofia', 'Liam', 'Zoe', 'Jackson', 'Olivia'];
                const randomName = names[Math.floor(Math.random() * names.length)];

                pickerDisplay.innerHTML = `<span class="picked-name">${randomName}</span>`;

                if (window.Motion) {
                    window.Motion.animate(
                        ".picked-name",
                        { scale: [0.5, 1.2, 1], opacity: [0, 1] },
                        { duration: 0.6, type: "spring" }
                    );
                }
            }, 1000);
        });
    }
}
