(function initWidgetFactory() {
  const STYLE_TEXT = `
:host {
  all: initial;
}

* {
  box-sizing: border-box;
  font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
}

.chatbot-root {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 999999;
}

.chatbot-bubble {
  width: 60px;
  height: 60px;
  border: none;
  border-radius: 999px;
  cursor: pointer;
  background: linear-gradient(140deg, #0f766e, #0ea5e9);
  color: #ffffff;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 30px rgba(2, 6, 23, 0.35);
}

.chatbot-panel {
  width: min(360px, calc(100vw - 30px));
  height: min(580px, calc(100vh - 110px));
  border-radius: 18px;
  overflow: hidden;
  margin-bottom: 12px;
  display: none;
  flex-direction: column;
  background: #f8fafc;
  box-shadow: 0 16px 40px rgba(2, 6, 23, 0.3);
  border: 1px solid #cbd5e1;
}

.chatbot-panel.open {
  display: flex;
}

.chatbot-header {
  background: linear-gradient(140deg, #0f766e, #0ea5e9);
  color: #ffffff;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.chatbot-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.chatbot-close {
  border: none;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.22);
  color: #ffffff;
  font-size: 16px;
}

.chatbot-messages {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.chatbot-message {
  max-width: 85%;
  padding: 10px 12px;
  border-radius: 12px;
  line-height: 1.45;
  font-size: 14px;
  white-space: pre-wrap;
}

.chatbot-message.user {
  align-self: flex-end;
  background: #0f172a;
  color: #ffffff;
  border-bottom-right-radius: 3px;
}

.chatbot-message.assistant {
  align-self: flex-start;
  background: #e2e8f0;
  color: #0f172a;
  border-bottom-left-radius: 3px;
}

.chatbot-typing {
  align-self: flex-start;
  color: #334155;
  font-style: italic;
  font-size: 13px;
}

.chatbot-footer {
  border-top: 1px solid #e2e8f0;
  background: #ffffff;
  padding: 10px;
  display: flex;
  gap: 8px;
}

.chatbot-input {
  flex: 1;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 11px;
  font-size: 14px;
  outline: none;
}

.chatbot-input:focus {
  border-color: #0ea5e9;
}

.chatbot-send {
  border: none;
  border-radius: 10px;
  cursor: pointer;
  background: #0f172a;
  color: #ffffff;
  font-weight: 600;
  padding: 10px 14px;
}

.chatbot-send:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .chatbot-root {
    right: 12px;
    bottom: 12px;
  }

  .chatbot-panel {
    width: calc(100vw - 24px);
    height: min(560px, calc(100vh - 88px));
  }
}
`;

  const DEFAULT_CONFIG = {
    apiUrl: "http://localhost:3001/api/chat",
    title: "Tutor de Ingles",
    welcomeMessage:
      "Oi! Eu sou seu tutor de ingles. Manda sua duvida e vamos praticar juntos.",
  };

  function createMessageElement(root, role, text) {
    const messageEl = root.ownerDocument.createElement("div");
    messageEl.className = `chatbot-message ${role}`;
    messageEl.textContent = text;
    return messageEl;
  }

  function mountWidget(userConfig) {
    const config = { ...DEFAULT_CONFIG, ...(userConfig || {}) };
    const host = document.createElement("div");
    host.setAttribute("data-chatbot", "nextstep-english-widget");
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLE_TEXT;
    shadow.appendChild(style);

    const root = document.createElement("div");
    root.className = "chatbot-root";

    root.innerHTML = `
      <section class="chatbot-panel" aria-live="polite">
        <header class="chatbot-header">
          <h2 class="chatbot-title"></h2>
          <button class="chatbot-close" type="button" aria-label="Fechar chat">x</button>
        </header>
        <div class="chatbot-messages"></div>
        <footer class="chatbot-footer">
          <input class="chatbot-input" type="text" maxlength="1200" placeholder="Digite sua pergunta..." />
          <button class="chatbot-send" type="button">Enviar</button>
        </footer>
      </section>
      <button class="chatbot-bubble" type="button" aria-label="Abrir chat">💬</button>
    `;

    shadow.appendChild(root);

    const panel = root.querySelector(".chatbot-panel");
    const bubble = root.querySelector(".chatbot-bubble");
    const closeBtn = root.querySelector(".chatbot-close");
    const title = root.querySelector(".chatbot-title");
    const messagesEl = root.querySelector(".chatbot-messages");
    const inputEl = root.querySelector(".chatbot-input");
    const sendBtn = root.querySelector(".chatbot-send");

    title.textContent = config.title;

    const history = [];

    function scrollToBottom() {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function appendMessage(role, text) {
      const safeRole = role === "user" ? "user" : "assistant";
      messagesEl.appendChild(createMessageElement(root, safeRole, text));
      scrollToBottom();
    }

    function setLoading(isLoading) {
      sendBtn.disabled = isLoading;
      inputEl.disabled = isLoading;

      const existingTyping = messagesEl.querySelector(".chatbot-typing");

      if (isLoading && !existingTyping) {
        const typingEl = root.ownerDocument.createElement("div");
        typingEl.className = "chatbot-typing";
        typingEl.textContent = "Tutor digitando...";
        messagesEl.appendChild(typingEl);
        scrollToBottom();
      }

      if (!isLoading && existingTyping) {
        existingTyping.remove();
      }
    }

    async function sendMessage() {
      const question = inputEl.value.trim();
      if (!question) {
        return;
      }

      appendMessage("user", question);
      history.push({ role: "user", content: question });
      inputEl.value = "";
      setLoading(true);

      try {
        const response = await fetch(config.apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: question,
            history,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Nao foi possivel obter resposta.");
        }

        const answer = data.reply || "Nao consegui gerar uma resposta agora.";
        appendMessage("assistant", answer);
        history.push({ role: "assistant", content: answer });
      } catch (error) {
        appendMessage(
          "assistant",
          "Falha de conexao com o tutor. Verifique o backend e tente novamente.",
        );
        console.error("[widget-chatbot]", error);
      } finally {
        setLoading(false);
        inputEl.focus();
      }
    }

    bubble.addEventListener("click", () => {
      panel.classList.toggle("open");
      if (panel.classList.contains("open")) {
        inputEl.focus();
      }
    });

    closeBtn.addEventListener("click", () => {
      panel.classList.remove("open");
    });

    sendBtn.addEventListener("click", sendMessage);

    inputEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        sendMessage();
      }
    });

    appendMessage("assistant", config.welcomeMessage);
    history.push({ role: "assistant", content: config.welcomeMessage });

    return {
      open() {
        panel.classList.add("open");
        inputEl.focus();
      },
      close() {
        panel.classList.remove("open");
      },
      destroy() {
        host.remove();
      },
    };
  }

  window.NextStepEnglishChatWidget = {
    init: mountWidget,
  };

  const script = document.currentScript;

  // Auto-init permite acoplamento rapido via uma unica tag <script>.
  if (script && script.dataset.autoinit !== "false") {
    mountWidget({
      apiUrl: script.dataset.apiUrl,
      title: script.dataset.title,
      welcomeMessage: script.dataset.welcome,
    });
  }
})();
