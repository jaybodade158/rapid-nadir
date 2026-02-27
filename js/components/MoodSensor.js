export function renderMoodSensor(container) {
    if (!container) return;

    container.innerHTML = `
        <div class="mood-widget">
            <h4>Class Mood</h4>
            <div class="mood-meter">
                <div class="mood-bar" style="width: 75%"></div>
            </div>
            <div class="mood-label">
                <span>Energetic</span> <i class="ph ph-lightning"></i>
            </div>
            
            <div class="suggestion-cards">
                <div class="card active">
                    <span class="icon"><i class="ph ph-rocket-launch"></i></span>
                    <span>Quiz</span>
                </div>
                <div class="card">
                    <span class="icon"><i class="ph ph-flower-lotus"></i></span>
                    <span>Calm</span>
                </div>
            </div>
        </div>
    `;

    const cards = container.querySelectorAll('.suggestion-cards .card');
    cards.forEach(card => {
        card.addEventListener('click', () => {
            cards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            // Optional: visual feedback or log
            console.log(`Selected activity: ${card.querySelector('span:last-child').textContent}`);
        });
    });
}
