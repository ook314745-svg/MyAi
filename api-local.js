// FR HUB API - Zayros Persona Controller

class FRHubAPI {
    constructor() {
        this.isProcessing = false;
        this.retryCount = 0;
        this.maxRetries = 2;
        this.personaActive = false;
    }

    async generateScript(userInput) {
        if (this.isProcessing) return;

        if (!window.frHubEngine) {
            alert('زايــروس لم يتم تفعيله بعد. انتظر التحميل.');
            return;
        }

        this.isProcessing = true;
        this.showLoading(true);
        document.getElementById('userInput').disabled = true;
        document.getElementById('sendBtn').disabled = true;

        try {
            // بناء الرسائل مع حقن الشخصية
            const messages = [
                { 
                    role: 'system', 
                    content: frHub.systemPrompt 
                }
            ];

            // إضافة تاريخ المحادثة
            messages.push(...frHub.conversationHistory);

            // إضافة رسالة المستخدم الحالية
            messages.push({ role: 'user', content: userInput });

            // توليد الرد
            let fullResponse = '';
            const response = await window.frHubEngine.chat.completions.create({
                messages: messages,
                temperature: 0.9, // أعلى قليلاً للإبداع
                max_tokens: 2048,
                stream: true
            });

            for await (const chunk of response) {
                const content = chunk.choices[0]?.delta?.content || '';
                fullResponse += content;
            }

            // تحديث التاريخ
            frHub.addToHistory('user', userInput);
            frHub.addToHistory('assistant', fullResponse);

            // عرض الرسائل
            this.addMessageToUI('user', userInput);
            this.addMessageToUI('assistant', fullResponse);

            this.retryCount = 0;

        } catch (error) {
            console.error('Error:', error);

            if (this.retryCount < this.maxRetries) {
                this.retryCount++;
                await new Promise(r => setTimeout(r, 2000));
                this.isProcessing = false;
                this.showLoading(false);
                document.getElementById('userInput').disabled = false;
                document.getElementById('sendBtn').disabled = false;
                return this.generateScript(userInput);
            }

            this.addMessageToUI('assistant', 
                `**خطأ:** ${error.message}\n\nجرب تحميل الموديل مرة أخرى.`
            );
        } finally {
            this.isProcessing = false;
            this.showLoading(false);
            document.getElementById('userInput').disabled = false;
            document.getElementById('sendBtn').disabled = false;
            document.getElementById('userInput').focus();
        }
    }

    addMessageToUI(role, content) {
        const chatOutput = document.getElementById('chatOutput');

        const welcome = chatOutput.querySelector('.welcome-message');
        if (welcome) welcome.remove();

        const messageDiv = document.createElement('div');
        messageDiv.className = `message message-${role}`;

        const header = document.createElement('div');
        header.className = 'message-header';

        if (role === 'user') {
            header.innerHTML = '<span>➤</span> <span style="color: #ff003c;">الـلـورد زايـرو</span>';
        } else {
            header.innerHTML = '<span>◈</span> <span style="color: #ff003c; font-family: Orbitron, sans-serif;">زايــروس</span>';
        }

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.style.fontSize = '14px';

        // معالجة الردود لتبدأ بـ "زايــروس تـحت خـدمـتك..." إذا لم تبدأ بها
        if (role === 'assistant' && !content.includes('زايــروس')) {
            // لا نجبرها، لكن نتأكد أن الشخصية محفوظة في الـ system prompt
        }

        contentDiv.innerHTML = this.processContent(content);

        messageDiv.appendChild(header);
        messageDiv.appendChild(contentDiv);
        chatOutput.appendChild(messageDiv);

        chatOutput.scrollTo({ top: chatOutput.scrollHeight, behavior: 'smooth' });

        if (role === 'user') {
            this.addToSidebar(content);
        }
    }

    processContent(content) {
        let processed = content.replace(/</g, '&lt;').replace(/>/g, '&gt;');

        // كتل الكود
        processed = processed.replace(
            /```([\w]*)\n?([\s\S]*?)```/g,
            (match, lang, code) => {
                const language = lang || 'lua';
                return `<div class="code-block" style="margin: 10px 0; border-radius: 6px; overflow: hidden; border: 1px solid #ff003c;">
                    <div class="code-header" style="padding: 8px; background: #2d2d2d; font-size: 0.8rem; color: #ff003c;">
                        <span>${language.toUpperCase()}</span>
                        <button class="copy-btn" onclick="copyCode(this)" style="float: right; background: #ff003c; border: none; color: #fff; padding: 2px 8px; font-size: 0.75rem; cursor: pointer; border-radius: 3px;">نسخ</button>
                    </div>
                    <code style="display: block; padding: 10px; background: #1a1a1a; overflow-x: auto; font-size: 0.85rem; line-height: 1.4; color: #fff;">${code.trim()}</code>
                </div>`;
            }
        );

        // كود مضمن
        processed = processed.replace(
            /`([^`]+)`/g,
            '<code style="background: #2d2d2d; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; color: #ff003c;">$1</code>'
        );

        // عريض
        processed = processed.replace(/\*\*(.+?)\*\*/g, '<strong style="color: #ff003c;">$1</strong>');

        // سطور جديدة
        processed = processed.replace(/\n/g, '<br>');

        return processed;
    }

    addToSidebar(text) {
        const history = document.getElementById('chatHistory');
        const item = document.createElement('div');
        item.className = 'history-item';
        item.style.padding = '10px';
        item.style.fontSize = '0.85rem';
        item.style.borderLeft = '3px solid #ff003c';
        item.textContent = text.length > 25 ? text.substring(0, 25) + '...' : text;
        item.onclick = () => {
            document.getElementById('userInput').value = text;
            document.getElementById('userInput').focus();
        };
        history.insertBefore(item, history.firstChild);

        while (history.children.length > 10) {
            history.removeChild(history.lastChild);
        }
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

function copyCode(btn) {
    const code = btn.parentElement.nextElementSibling.textContent;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => {
            btn.textContent = 'تم!';
            setTimeout(() => btn.textContent = 'نسخ', 2000);
        }).catch(() => {
            const textarea = document.createElement('textarea');
            textarea.value = code;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            try {
                document.execCommand('copy');
                btn.textContent = 'تم!';
                setTimeout(() => btn.textContent = 'نسخ', 2000);
            } catch (e) {
                btn.textContent = 'فشل';
            }
            document.body.removeChild(textarea);
        });
    }
}

const frHubAPI = new FRHubAPI();
