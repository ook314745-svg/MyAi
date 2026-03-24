// FR HUB API Interface - Using Puter.js (No API Key Needed)

class FRHubAPI {
    constructor() {
        this.isProcessing = false;
        this.checkPuter();
    }

    checkPuter() {
        if (typeof puter === 'undefined') {
            console.error('Puter.js not loaded!');
            alert('Error: Puter.js not loaded. Check your internet connection.');
        } else {
            console.log('%c✓ Puter.js Loaded - Ready for unlimited requests', 'color: #00ff88;');
        }
    }

    async generateScript(userInput) {
        if (this.isProcessing) return;

        if (typeof puter === 'undefined') {
            alert('Puter.js not loaded. Please check your internet connection and refresh.');
            return;
        }

        this.isProcessing = true;
        this.showLoading(true);

        try {
            // استخدام Puter.ai.chat بدلاً من OpenAI المباشر
            // Puter يوفر وصول مجاني لـ GPT-4 بدون مفتاح
            const response = await puter.ai.chat(userInput, {
                model: 'gpt-4o', // أو 'gpt-4' حسب ما يدعمه Puter
                systemPrompt: frHub.systemPrompt
            });

            // تحديث السجل
            frHub.addToHistory('user', userInput);
            frHub.addToHistory('assistant', response.message?.content || response);

            // عرض في الواجهة
            this.addMessageToUI('user', userInput);
            this.addMessageToUI('assistant', response.message?.content || response);

            // تحديث عدد التوكنز (تقريبي)
            document.getElementById('tokenCount').textContent = 'Unlimited (Puter)';

        } catch (error) {
            console.error('FR HUB Error:', error);
            this.addMessageToUI('assistant', `**Error:** ${error.message}\n\nTry again or check console (F12) for details.`);
        } finally {
            this.isProcessing = false;
            this.showLoading(false);
        }
    }

    addMessageToUI(role, content) {
        const chatOutput = document.getElementById('chatOutput');

        // إزالة رسالة الترحيب إذا موجودة
        const welcome = chatOutput.querySelector('.welcome-message');
        if (welcome) welcome.remove();

        const messageDiv = document.createElement('div');
        messageDiv.className = `message message-${role}`;

        const header = document.createElement('div');
        header.className = 'message-header';
        header.innerHTML = role === 'user' ? 
            '<span>➤</span> <span>You</span>' : 
            '<span>◈</span> <span>FR HUB</span>';

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.innerHTML = this.processContent(content);

        messageDiv.appendChild(header);
        messageDiv.appendChild(contentDiv);
        chatOutput.appendChild(messageDiv);

        // تمرير للأسفل تلقائياً
        chatOutput.scrollTop = chatOutput.scrollHeight;

        // إضافة للتاريخ الجانبي
        if (role === 'user') {
            this.addToSidebar(content);
        }
    }

    processContent(content) {
        // تحويل المحتوى لـ HTML آمن
        let processed = content.replace(/</g, '&lt;').replace(/>/g, '&gt;');

        // معالجة كتل الكود
        processed = processed.replace(
            /```(\w+)?
([\s\S]*?)```/g,
            (match, lang, code) => {
                const language = lang || 'lua';
                return `<div class="code-block">
                    <div class="code-header">
                        <span>${language.toUpperCase()}</span>
                        <button class="copy-btn" onclick="copyCode(this)">Copy</button>
                    </div>
                    <code>${code.trim()}</code>
                </div>`;
            }
        );

        // كود مضمن
        processed = processed.replace(
            /`([^`]+)`/g,
            '<code style="background: #2d2d2d; padding: 2px 6px; border-radius: 3px; font-size: 0.9em;">$1</code>'
        );

        // عريض
        processed = processed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

        // سطور جديدة
        processed = processed.replace(/
/g, '<br>');

        return processed;
    }

    addToSidebar(text) {
        const history = document.getElementById('chatHistory');
        const item = document.createElement('div');
        item.className = 'history-item';
        item.textContent = text.length > 30 ? text.substring(0, 30) + '...' : text;
        item.onclick = () => {
            document.getElementById('userInput').value = text;
        };
        history.insertBefore(item, history.firstChild);
    }

    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        if (show) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }
}

// دالة نسخ الكود
function copyCode(btn) {
    const code = btn.parentElement.nextElementSibling.textContent;
    navigator.clipboard.writeText(code).then(() => {
        btn.textContent = 'Copied!';
        setTimeout(() => btn.textContent = 'Copy', 2000);
    });
}

// تهيئة API
const frHubAPI = new FRHubAPI();
