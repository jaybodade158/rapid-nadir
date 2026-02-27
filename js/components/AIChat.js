export function renderAIChat(container) {
    if (!container) return;

    container.innerHTML = `
        <div class="ai-avatar-wrapper">
            <div class="ai-orb">
                <div class="ring ring-1"></div>
                <div class="ring ring-2"></div>
                <div class="core"></div>
            </div>
            <p class="ai-status">Listening...</p>
        </div>
        
        <div class="ai-chat-window">
            <div class="message ai">
                Hi class! I'm ready to explain <strong>Quadratic Formulas</strong>.
            </div>
            <div class="message user">
                Explain the "b squared" part again?
            </div>
        </div>

        <div class="ai-input-area">
            <input type="text" placeholder="Ask AI anything..." class="glass-input" />
            <button class="icon-btn"><i class="ph ph-microphone"></i></button>
        </div>
    `;

    // Simple interaction simulation
    const input = container.querySelector('input');
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const text = input.value;
            if (!text) return;

            // Add user message with animation
            const chat = container.querySelector('.ai-chat-window');
            const userMsg = document.createElement('div');
            userMsg.className = 'message user';
            userMsg.textContent = text;
            chat.appendChild(userMsg);

            if (window.Motion) {
                window.Motion.animate(userMsg, { opacity: [0, 1], y: [10, 0] }, { duration: 0.4 });
            }

            input.value = '';
            chat.scrollTop = chat.scrollHeight;

            // Mock Response
            setTimeout(() => {
                const aiMsg = document.createElement('div');
                aiMsg.className = 'message ai';
                aiMsg.textContent = "That's a great question! Let me pull up a diagram...";
                chat.appendChild(aiMsg);

                if (window.Motion) {
                    window.Motion.animate(aiMsg, { opacity: [0, 1], y: [10, 0] }, { duration: 0.4 });
                }

                chat.scrollTop = chat.scrollHeight;
            }, 1000);
        }
    });
}
