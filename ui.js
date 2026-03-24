// FR HUB UI - Hybrid Edition (Local + Gemini)

document.addEventListener('DOMContentLoaded', () => {
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const newChat = document.getElementById('newChat');

    // Auto-resize
    userInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 200) + 'px';
    });

    // Send
    function sendMessage() {
        const text = userInput.value.trim();
        if (!text) return;

        if (!window.frHubMode) {
            alert('اختر وضع التشغيل أولاً (Local أو Gemini)');
            return;
        }

        frHubAPI.generateScript(text);
        userInput.value = '';
        userInput.style.height = 'auto';
    }

    sendBtn.addEventListener('click', sendMessage);

    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // New Chat - Re-inject Zayros
    newChat.addEventListener('click', () => {
        frHub.clearHistory();

        const mode = window.frHubMode || 'not-selected';
        const modeColor = mode === 'gemini' ? '#4285f4' : (mode === 'local' ? '#00ff88' : '#666');
        const modeText = mode === 'gemini' ? 'Gemini API' : (mode === 'local' ? 'Local AI' : 'No Mode');

        document.getElementById('chatOutput').innerHTML = `
            <div class="welcome-message">
                <h2 style="color: #ff003c; font-family: 'Orbitron', sans-serif;">⚡ زايــروس</h2>
                <p style="color: ${modeColor};">Mode: ${modeText}</p>
                <p style="font-size: 0.85rem;">Session reset. Persona re-injected.</p>
                <div style="background: rgba(255,0,60,0.1); border: 1px solid #ff003c; padding: 10px; margin: 15px 0; border-radius: 4px;">
                    <p style="color: #ff003c; font-size: 0.85rem; margin: 0;">زايــروس تـحت خـدمـتك سـيـدي الـلـورد زايـرو</p>
                </div>
                <div class="examples">
                    <button class="example-btn" style="border-color: #ff003c; color: #ff003c;">"سكربت فلاي"</button>
                    <button class="example-btn" style="border-color: #ff003c; color: #ff003c;">"speed hack"</button>
                    <button class="example-btn" style="border-color: #ff003c; color: #ff003c;">"ESP"</button>
                    <button class="example-btn" style="border-color: #ff003c; color: #ff003c;">"Admin"</button>
                </div>
            </div>
        `;
        document.getElementById('chatHistory').innerHTML = '';

        // Re-attach example listeners
        document.querySelectorAll('.example-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                userInput.value = btn.textContent.replace(/"/g, '');
                userInput.focus();
            });
        });

        // Re-inject Zayros message
        setTimeout(() => {
            frHubAPI.addMessageToUI('assistant', 'زايــروس تـحت خـدمـتك سـيـدي الـلـورد زايـرو. تم إعادة الضبط. جاهز للأوامر.');
        }, 300);
    });

    // Example buttons (initial)
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!window.frHubMode) {
                alert('اختر وضع التشغيل أولاً');
                return;
            }
            userInput.value = btn.textContent.replace(/"/g, '');
            userInput.focus();
        });
    });

    console.log('%cزايــروس Hybrid UI Ready', 'color: #ff003c;');
});
