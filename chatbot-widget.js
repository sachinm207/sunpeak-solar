/**
 * LeadQualifier Chat Widget — Embeddable chatbot for any website.
 *
 * INTEGRATION (add before </body>):
 *
 *   <script>
 *     window.LeadQualifierConfig = {
 *       botId: "your-bot-id",
 *       serverUrl: "https://your-backend-url.com",
 *       brandName: "Your Company",    // optional
 *       brandColor: "#2980b9",        // optional
 *       position: "right",            // optional: "right" or "left"
 *     };
 *   </script>
 *   <script src="https://your-backend-url.com/widget/chatbot-widget.js"></script>
 */
(function () {
  const config = window.LeadQualifierConfig || {};
  const BOT_ID = config.botId || "bot-sales";
  const SERVER = (config.serverUrl || "http://localhost:8000").replace(/\/$/, "");
  const BRAND = config.brandName || "Support";
  const COLOR = config.brandColor || "#2980b9";
  const POS = config.position || "right";

  let conversationId = null;
  let isOpen = false;
  let isLoading = false;
  let ws = null;
  let pollInterval = null;
  let renderedMessageIds = new Set();

  // ---------- Styles ----------
  const style = document.createElement("style");
  style.textContent = `
    #lq-widget-bubble {
      position: fixed;
      bottom: 24px;
      ${POS}: 24px;
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: ${COLOR};
      color: white;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      transition: transform 0.2s;
      font-size: 28px;
    }
    #lq-widget-bubble:hover { transform: scale(1.1); }

    #lq-widget-container {
      position: fixed;
      bottom: 96px;
      ${POS}: 24px;
      width: 380px;
      height: 520px;
      border-radius: 16px;
      background: #fff;
      box-shadow: 0 8px 40px rgba(0,0,0,0.2);
      display: none;
      flex-direction: column;
      overflow: hidden;
      z-index: 99999;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    #lq-widget-container.open { display: flex; }

    #lq-widget-header {
      background: ${COLOR};
      color: white;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    #lq-widget-header .avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    }
    #lq-widget-header .info h4 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }
    #lq-widget-header .info p {
      margin: 2px 0 0;
      font-size: 12px;
      opacity: 0.85;
    }
    #lq-widget-close {
      margin-left: auto;
      background: none;
      border: none;
      color: white;
      font-size: 22px;
      cursor: pointer;
      opacity: 0.8;
      line-height: 1;
    }
    #lq-widget-close:hover { opacity: 1; }

    #lq-widget-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #f5f6f8;
    }

    .lq-msg-row {
      display: flex;
      flex-direction: column;
      max-width: 80%;
    }
    .lq-msg-row.from-them { align-self: flex-start; }
    .lq-msg-row.from-me { align-self: flex-end; }

    .lq-msg-label {
      font-size: 11px;
      color: #999;
      margin-bottom: 2px;
    }

    .lq-msg-bubble {
      padding: 10px 14px;
      border-radius: 16px;
      font-size: 14px;
      line-height: 1.5;
      word-wrap: break-word;
    }
    .lq-msg-row.from-them .lq-msg-bubble {
      background: white;
      color: #333;
      border-bottom-left-radius: 4px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    }
    .lq-msg-row.from-me .lq-msg-bubble {
      background: ${COLOR};
      color: white;
      border-bottom-right-radius: 4px;
    }

    #lq-widget-typing {
      align-self: flex-start;
      padding: 10px 14px;
      border-radius: 16px;
      background: white;
      font-size: 14px;
      color: #999;
      display: none;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    }
    #lq-widget-typing.show { display: block; }

    #lq-widget-quick-replies {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0 16px 8px;
      background: #f5f6f8;
    }
    .lq-qr {
      padding: 6px 14px;
      border-radius: 20px;
      border: 1px solid ${COLOR};
      background: white;
      color: ${COLOR};
      font-size: 13px;
      cursor: pointer;
      transition: background 0.2s, color 0.2s;
    }
    .lq-qr:hover {
      background: ${COLOR};
      color: white;
    }

    #lq-widget-input-area {
      display: flex;
      padding: 12px 16px;
      gap: 8px;
      border-top: 1px solid #eee;
      background: white;
    }
    #lq-widget-input {
      flex: 1;
      border: 1px solid #ddd;
      border-radius: 24px;
      padding: 10px 16px;
      font-size: 14px;
      outline: none;
      font-family: inherit;
    }
    #lq-widget-input:focus { border-color: ${COLOR}; }
    #lq-widget-send {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: ${COLOR};
      color: white;
      border: none;
      cursor: pointer;
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.2s;
    }
    #lq-widget-send:disabled { opacity: 0.5; cursor: not-allowed; }
    #lq-widget-send:hover:not(:disabled) { opacity: 0.9; }

    #lq-widget-powered {
      text-align: center;
      padding: 6px;
      font-size: 11px;
      color: #aaa;
      background: white;
    }
  `;
  document.head.appendChild(style);

  // ---------- HTML ----------
  const bubble = document.createElement("button");
  bubble.id = "lq-widget-bubble";
  bubble.innerHTML = "💬";
  bubble.title = "Chat with us";
  document.body.appendChild(bubble);

  const container = document.createElement("div");
  container.id = "lq-widget-container";
  container.innerHTML = `
    <div id="lq-widget-header">
      <div class="avatar">🤖</div>
      <div class="info">
        <h4>${BRAND}</h4>
        <p>Online — typically replies instantly</p>
        <p style="font-weight:700;font-size:11px;margin-top:4px;opacity:0.95;">Conversation will be available at LeadQualifier App</p>
      </div>
      <button id="lq-widget-close">&times;</button>
    </div>
    <div id="lq-widget-messages"></div>
    <div id="lq-widget-typing">Typing...</div>
    <div id="lq-widget-quick-replies"></div>
    <div id="lq-widget-input-area">
      <input id="lq-widget-input" type="text" placeholder="Type your message..." />
      <button id="lq-widget-send" disabled>&#10148;</button>
    </div>
    <div id="lq-widget-powered">Powered by LeadQualifier</div>
  `;
  document.body.appendChild(container);

  // ---------- Elements ----------
  const msgContainer = container.querySelector("#lq-widget-messages");
  const typingEl = container.querySelector("#lq-widget-typing");
  const qrContainer = container.querySelector("#lq-widget-quick-replies");
  const input = container.querySelector("#lq-widget-input");
  const sendBtn = container.querySelector("#lq-widget-send");
  const closeBtn = container.querySelector("#lq-widget-close");

  // ---------- Toggle ----------
  bubble.addEventListener("click", () => {
    isOpen = !isOpen;
    container.classList.toggle("open", isOpen);
    if (isOpen && !conversationId) startChat();
    if (isOpen) input.focus();
  });
  closeBtn.addEventListener("click", () => {
    isOpen = false;
    container.classList.remove("open");
  });

  // ---------- Input ----------
  input.addEventListener("input", () => {
    sendBtn.disabled = !input.value.trim();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && input.value.trim()) {
      e.preventDefault();
      sendMessage(input.value.trim());
    }
  });
  sendBtn.addEventListener("click", () => {
    if (input.value.trim()) sendMessage(input.value.trim());
  });

  // ---------- API ----------
  async function startChat() {
    isLoading = true;
    try {
      const res = await fetch(`${SERVER}/api/widget/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId: BOT_ID }),
      });
      const data = await res.json();
      conversationId = data.conversationId;

      // Fetch full conversation to get real message IDs
      await syncMessages();
      connectWebSocket();
      startPolling();
    } catch (err) {
      renderMessage("error", "bot", "Sorry, our chat is temporarily unavailable. Please make sure the backend server is running at " + SERVER);
      console.error("Widget start error:", err);
    }
    isLoading = false;
  }

  async function sendMessage(text) {
    if (!conversationId || isLoading) return;

    // Render customer message immediately with a temp ID
    const tempId = "local-" + Date.now();
    renderMessage(tempId, "customer", text);
    input.value = "";
    sendBtn.disabled = true;
    qrContainer.innerHTML = "";
    showTyping(true);

    try {
      await fetch(`${SERVER}/api/widget/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    } catch (err) {
      showTyping(false);
      renderMessage("err-" + Date.now(), "bot", "Sorry, something went wrong. Please try again.");
      console.error("Widget send error:", err);
    }
  }

  // ---------- Sync & Polling ----------
  let serverMessageIds = new Set();

  async function syncMessages() {
    if (!conversationId) return;
    try {
      const res = await fetch(`${SERVER}/api/widget/conversations/${conversationId}`);
      const data = await res.json();

      for (const m of data.messages) {
        if (serverMessageIds.has(m.id)) continue;
        serverMessageIds.add(m.id);

        if (m.sender === "customer") {
          // Customer messages are already rendered locally when sent — skip
          continue;
        }

        if (!renderedMessageIds.has(m.id)) {
          renderMessage(m.id, m.sender, m.text);
        }
      }

      showTyping(false);

      qrContainer.innerHTML = "";
      if (data.quickReplies && data.quickReplies.length > 0) {
        renderQuickReplies(data.quickReplies);
      }
    } catch (err) {
      console.error("Widget sync error:", err);
    }
  }

  function startPolling() {
    if (pollInterval) return;
    pollInterval = setInterval(syncMessages, 2000);
  }

  // ---------- WebSocket ----------
  function connectWebSocket() {
    if (!conversationId) return;
    try {
      const wsUrl = SERVER.replace(/^http/, "ws") + "/ws?userId=widget-" + conversationId;
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "new_message" && data.data.conversationId === conversationId) {
            const msg = data.data.message;
            if (msg.sender !== "customer" && !renderedMessageIds.has(msg.id)) {
              showTyping(false);
              renderMessage(msg.id, msg.sender, msg.text);
              // Sync to pick up quick replies
              syncMessages();
            }
          }
          if (data.type === "bot_typing" && data.data.conversationId === conversationId) {
            showTyping(data.data.typing);
          }
        } catch (e) {}
      };

      ws.onclose = () => {
        setTimeout(() => { if (conversationId) connectWebSocket(); }, 5000);
      };
    } catch (e) {
      console.error("Widget WS error:", e);
    }
  }

  // ---------- UI Helpers ----------
  function renderMessage(id, sender, text) {
    if (renderedMessageIds.has(id)) return;
    renderedMessageIds.add(id);

    const row = document.createElement("div");
    row.className = `lq-msg-row ${sender === "customer" ? "from-me" : "from-them"}`;

    if (sender === "rep") {
      const label = document.createElement("div");
      label.className = "lq-msg-label";
      label.textContent = "Support Agent";
      row.appendChild(label);
    }

    const bubble = document.createElement("div");
    bubble.className = "lq-msg-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);

    msgContainer.appendChild(row);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function showTyping(show) {
    typingEl.classList.toggle("show", show);
    if (show) msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  function renderQuickReplies(replies) {
    qrContainer.innerHTML = "";
    replies.forEach((text) => {
      const btn = document.createElement("button");
      btn.className = "lq-qr";
      btn.textContent = text;
      btn.addEventListener("click", () => sendMessage(text));
      qrContainer.appendChild(btn);
    });
  }
})();
