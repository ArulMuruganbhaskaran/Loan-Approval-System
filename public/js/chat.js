(function() {
  // Inject CSS
  const style = document.createElement('style');
  style.innerHTML = `
    .chat-widget-btn {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: var(--grad-primary);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--shadow-primary);
      cursor: pointer;
      z-index: 1000;
      transition: var(--transition);
      border: none;
    }
    .chat-widget-btn:hover {
      transform: translateY(-4px) scale(1.05);
      box-shadow: var(--shadow-lg);
    }
    .chat-window {
      position: fixed;
      bottom: 90px;
      right: 24px;
      width: 340px;
      height: 500px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      z-index: 999;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      transform: translateY(20px);
      opacity: 0;
      pointer-events: none;
      transition: var(--transition);
    }
    .chat-window.open {
      transform: translateY(0);
      opacity: 1;
      pointer-events: all;
    }
    .chat-header {
      background: var(--grad-surface);
      border-bottom: 1px solid var(--border);
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .chat-header h3 { font-size: 1rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px;}
    .chat-close { background: transparent; border: none; color: var(--text-muted); cursor: pointer; font-size: 1.2rem; }
    .chat-messages {
      flex: 1;
      padding: 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .msg {
      max-width: 85%;
      padding: 10px 14px;
      border-radius: 12px;
      font-size: 0.9rem;
      line-height: 1.4;
    }
    .msg-user {
      align-self: flex-end;
      background: var(--grad-primary);
      color: white;
      border-bottom-right-radius: 4px;
    }
    .msg-bot {
      align-self: flex-start;
      background: var(--bg-elevated);
      color: var(--text-primary);
      border: 1px solid var(--border);
      border-bottom-left-radius: 4px;
    }
    .typing-indicator { font-size: 0.8rem; color: var(--text-muted); display: none; margin-left: 4px; }
    .typing-indicator.active { display: block; animation: pulse 1s infinite alternate; }
    @keyframes pulse { 0% { opacity: 0.4; } 100% { opacity: 1; } }
    .chat-input-area {
      /* Hard-override any page-level form styles (e.g. auth.html) */
      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: flex-start !important;
      padding: 12px !important;
      border-top: 1px solid var(--border) !important;
      gap: 8px !important;
      background: var(--bg-elevated) !important;
      overflow: visible !important;
      box-sizing: border-box !important;
      width: 100% !important;
      grid-column: unset !important;
      grid-row: unset !important;
      opacity: 1 !important;
      pointer-events: auto !important;
      position: static !important;
      transform: none !important;
      transition: none !important;
    }
    .chat-input {
      flex: 1;
      background: var(--bg-input);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      padding: 8px 16px;
      color: var(--text-primary);
      outline: none;
    }
    .chat-input:focus { border-color: var(--primary); }
    .chat-send-btn {
      background: var(--primary);
      color: white;
      border: none;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
    }
    .chat-send-btn:hover { background: var(--primary-light); }
    .chat-mic-btn {
      background: transparent;
      color: var(--text-muted);
      border: 1px solid var(--border);
      width: 36px;
      height: 36px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: var(--transition);
    }
    .chat-mic-btn:hover, .chat-mic-btn.listening {
      color: var(--danger);
      border-color: var(--danger);
      background: rgba(239, 68, 68, 0.1);
    }
    .chat-mic-btn.listening { animation: pulse 1s infinite alternate; }
  `;
  document.head.appendChild(style);

  // Widget HTML
  const widgetContainer = document.createElement('div');
  widgetContainer.innerHTML = `
    <button class="chat-widget-btn" id="chat-toggle">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
    </button>
    
    <div class="chat-window" id="chat-window">
      <div class="chat-header">
        <h3><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg> LoanBot AI</h3>
        <button class="chat-close" id="chat-close">&times;</button>
      </div>
      <div class="chat-messages" id="chat-messages">
        <div class="msg msg-bot">Hi there! 👋 I'm LoanBot, your AI application assistant. How can I help you?</div>
      </div>
      <div class="typing-indicator" id="typing-indicator">LoanBot is thinking...</div>
      <form class="chat-input-area" id="chat-form">
        <button type="button" class="chat-mic-btn" id="chat-mic" title="Use Voice">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/><line x1="8" x2="16" y1="22" y2="22"/></svg>
        </button>
        <input type="text" class="chat-input" id="chat-input" placeholder="Type a message..." autocomplete="off">
        <button type="submit" class="chat-send-btn">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(widgetContainer);

  const toggleBtn = document.getElementById('chat-toggle');
  const chatWindow = document.getElementById('chat-window');
  const closeBtn = document.getElementById('chat-close');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatMic = document.getElementById('chat-mic');
  const messagesContainer = document.getElementById('chat-messages');
  const typingIndicator = document.getElementById('typing-indicator');

  let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition;
  let useVoiceReply = false;

  if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onstart = () => {
      chatMic.classList.add('listening');
      chatInput.placeholder = "Listening...";
    };
    
    recognition.onend = () => {
      chatMic.classList.remove('listening');
      chatInput.placeholder = "Type a message...";
    };
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      chatInput.value = transcript;
      useVoiceReply = true;
      chatForm.dispatchEvent(new Event('submit'));
    };
  } else {
    chatMic.style.display = 'none';
  }

  chatMic.addEventListener('click', () => {
    if (recognition) {
      if (chatMic.classList.contains('listening')) {
        recognition.stop();
      } else {
        recognition.start();
      }
    }
  });

  const speakText = (text) => {
    if ('speechSynthesis' in window && useVoiceReply) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
      useVoiceReply = false; // Reset to text-only mode unless voice is used again
    }
  };

  toggleBtn.addEventListener('click', () => {
    chatWindow.classList.toggle('open');
    if(chatWindow.classList.contains('open')) chatInput.focus();
  });
  closeBtn.addEventListener('click', () => chatWindow.classList.remove('open'));

  const appendMsg = (txt, isUser) => {
    const div = document.createElement('div');
    div.className = `msg ${isUser ? 'msg-user' : 'msg-bot'}`;
    div.textContent = txt;
    messagesContainer.appendChild(div);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  };

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    appendMsg(text, true);
    chatInput.value = '';
    
    typingIndicator.classList.add('active');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      });
      const data = await res.json();
      
      typingIndicator.classList.remove('active');
      appendMsg(data.reply, false);
      speakText(data.reply);
    } catch(err) {
      typingIndicator.classList.remove('active');
      const errTxt = "Sorry, I'm having trouble connecting to the server.";
      appendMsg(errTxt, false);
      speakText(errTxt);
    }
  });
})();
