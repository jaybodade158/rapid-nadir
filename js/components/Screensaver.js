export function initScreensaver() {
    let idleTime = 0;
    const idleLimit = 300; // seconds before screensaver (5 minutes)
    const overlay = document.getElementById('screensaver-overlay');

    // Reset idle timer on user activity
    const resetIdle = () => {
        idleTime = 0;
        if (!overlay.classList.contains('hidden')) {
            overlay.classList.add('hidden');
            overlay.innerHTML = ''; // Clear content to stop animations
        }
    };

    window.onload = resetIdle;
    window.onmousemove = resetIdle;
    window.onkeypress = resetIdle;
    window.onclick = resetIdle;

    // Check idle time
    setInterval(() => {
        idleTime++;
        if (idleTime >= idleLimit) {
            if (overlay.classList.contains('hidden')) {
                startScreensaver(overlay);
            }
        }
    }, 1000);
}

function startScreensaver(container) {
    container.classList.remove('hidden');

    // Mock Data
    const content = [
        { type: 'image', src: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?q=80&w=1600&auto=format&fit=crop', caption: 'School Annual Sports Day 2025' },
        { type: 'news', title: 'Science Fair Winners Announced', body: 'Class 9-B takes the trophy with their Hydroponics project.' },
        { type: 'image', src: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=1600&auto=format&fit=crop', caption: 'Alumni Spotlight: Sarah Johnson joins NASA' }
    ];

    let index = 0;

    function showSlide() {
        const item = content[index];
        let html = '';

        if (item.type === 'image') {
            html = `
                <div class="slide fade-in" style="background-image: url('${item.src}')">
                    <div class="slide-caption">
                        <h2>${item.caption}</h2>
                    </div>
                </div>
            `;
        } else if (item.type === 'news') {
            html = `
                <div class="slide news-slide fade-in">
                    <div class="news-content">
                        <h1>NEWS</h1>
                        <h2>${item.title}</h2>
                        <p>${item.body}</p>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
        index = (index + 1) % content.length;
    }

    showSlide();
    setInterval(showSlide, 5000); // Change slide every 5 seconds
}
