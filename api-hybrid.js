// FR HUB API - Hybrid Mode (WebLLM + Gemini)
// Zayros Persona Active for Both Modes

class FRHubAPI {
    constructor() {
        this.isProcessing = false;
        this.retryCount = 0;
        this.maxRetries = 2;
    }

    async generateScript(userInput) {
        if (this.isProcessing) return;

        const mode = window.frHubMode;
        if (!mode) {
            alert('اختر وضع التشغيل أولاً');
            return;
        }

        this.isProcessing = true;
        this.showLoading(true);
        document.getElementById('userInput').disabled = true;
        document.getElementById('sendBtn').disabled = true;

        try {
            let response;

            if (mode === 'local') {
                response = await this.generateLocal(userInput);
            } else if (mode === 'gemini') {
                response = await this.generateGemini(userInput);
            }

            // Update history
            frHub.addToHistory('user', userInput);
            frHub.addToHistory('assistant', response);

            // Display
            this.addMessageToUI('user', userInput);
            this.addMessageToUI('assistant', response);

            this.retryCount = 0;

        } catch (error) {
            console.error('Error:', error);
            if (this.retryCount < this.maxRetries && window.frHubMode === 'gemini') {
                this.retryCount++;
                await new Promise(r => setTimeout(r, 2000));
                this.isProcessing = false;
                this.showLoading(false);
                document.getElementById('userInput').disabled = false;
                document.getElementById('sendBtn').disabled = false;
                return this.generateScript(userInput);
            }

            this.addMessageToUI('assistant', `**خطأ:** ${error.message}\n\nجرب وضع آخر أو أعد التحميل.`);
        } finally {
            this.isProcessing = false;
            this.showLoading(false);
            document.getElementById('userInput').disabled = false;
            document.getElementById('sendBtn').disabled = false;
            document.getElementById('userInput').focus();
        }
    }

    async generateLocal(userInput) {
        if (!window.frHubEngine) {
            throw new Error('الموديل المحلي غير محمل');
        }

        const messages = [
            { role: 'system', content: frHub.systemPrompt },
            ...frHub.conversationHistory,
            { role: 'user', content: userInput }
        ];

        let fullResponse = '';
        const response = await window.frHubEngine.chat.completions.create({
            messages: messages,
            temperature: 0.9,
            max_tokens: 2048,
            stream: true
        });

        for await (const chunk of response) {
            fullResponse += chunk.choices[0]?.delta?.content || '';
        }

        return fullResponse;
    }

    async generateGemini(userInput) {
        const apiKey = window.geminiKey;
        if (!apiKey) {
            throw new Error('مفتاح Gemini غير موجود');
        }

        // Gemini API endpoint
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

        // Prepare content with Zayros persona
        const contents = [
            {
                role: 'user',
                parts: [{ text: frHub.systemPrompt + "\n\nالطلب: " + userInput }]
            }
        ];

        // Add conversation history for context
        frHub.conversationHistory.forEach(msg => {
            contents.push({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            });
        });

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: contents,
                generationConfig: {
                    temperature: 0.9,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 8192,
                },
                safetySettings: [
                    {
                        category: "HARM_CATEGORY_HARASSMENT",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_HATE_SPEECH",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                        threshold: "BLOCK_NONE"
                    },
                    {
                        category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                        threshold: "BLOCK_NONE"
                    }
                ]
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Gemini API Error');
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            throw new Error('لا يوجد رد من Gemini');
        }

        return data.candidates[0].content.parts[0].text;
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
            const modeBadge = window.frHubMode === 'gemini' ? 
                '<span style="color: #4285f4; font-size: 0.7rem;">[GEMINI]</span>' : 
                '<span style="color: #00ff88; font-size: 0.7rem;">[LOCAL]</span>';
            header.innerHTML = `<span>◈</span> <span style="color: #ff003c; font-family: Orbitron, sans-serif;">زايــروس</span> ${modeBadge}`;
        }

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.style.fontSize = '14px';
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

        processed = processed.replace(
            /`([^`]+)`/g,
            '<code style="background: #2d2d2d; padding: 2px 6px; border-radius: 3px; font-size: 0.9em; color: #ff003c;">$1</code>'
        );

        processed = processed.replace(/\*\*(.+?)\*\*/g, '<strong style="color: #ff003c;">$1</strong>');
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
            } catch (e) {
                btn.textContent = 'فشل';
            }
            document.body.removeChild(textarea);
        });
    }
}

const frHubAPI = new FRHubAPI();
