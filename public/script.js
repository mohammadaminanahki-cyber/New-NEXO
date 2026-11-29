const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const welcome = document.getElementById("welcome");
const historyList = document.getElementById("historyList");
const sidebar = document.getElementById("sidebar");

let chats = JSON.parse(localStorage.getItem("nexo_chats") || "[]");
let currentChatId = null;
let busy = false;

function saveChats() {
  localStorage.setItem("nexo_chats", JSON.stringify(chats));
}

function getCurrentChat() {
  return chats.find(c => c.id === currentChatId);
}

function createChat() {
  const chat = {
    id: Date.now().toString(),
    title: "گفتگوی جدید",
    messages: []
  };

  chats.unshift(chat);
  currentChatId = chat.id;

  saveChats();
  renderHistory();
  renderMessages();

  input.focus();
}

function renderHistory() {
  historyList.innerHTML = "";

  chats.forEach(chat => {
    const row = document.createElement("div");
    row.className = "history-item" +
      (chat.id === currentChatId ? " active" : "");

    const name = document.createElement("span");
    name.className = "history-name";
    name.textContent = chat.title;
    name.style.flex = "1";

    name.onclick = () => {
      currentChatId = chat.id;
      renderHistory();
      renderMessages();
      sidebar.classList.remove("open");
    };

    const del = document.createElement("button");
    del.className = "delete-history";
    del.textContent = "×";
    del.title = "حذف گفتگو";

    del.onclick = (e) => {
      e.stopPropagation();

      chats = chats.filter(c => c.id !== chat.id);

      if (currentChatId === chat.id) {
        currentChatId = null;
      }

      saveChats();
      renderHistory();
      renderMessages();
    };

    row.append(name, del);
    historyList.appendChild(row);
  });
}

function renderMessages() {
  messagesEl.innerHTML = "";

  const chat = getCurrentChat();

  if (!chat || chat.messages.length === 0) {
    welcome.classList.remove("hidden");
    return;
  }

  welcome.classList.add("hidden");

  chat.messages.forEach(msg => {
    addMessageToUI(msg.role, msg.content);
  });
}

function addMessageToUI(role, content) {
  const wrapper = document.createElement("div");
  wrapper.className = "message " + role;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "ش" : "N";

  const text = document.createElement("div");
  text.className = "message-content";
  text.textContent = content;

  wrapper.append(avatar, text);
  messagesEl.appendChild(wrapper);

  document.getElementById("chatArea").scrollTop =
    document.getElementById("chatArea").scrollHeight;
}

async function sendMessage() {
  const message = input.value.trim();

  if (!message || busy) return;

  if (!currentChatId) {
    createChat();
  }

  const chat = getCurrentChat();

  if (!chat) return;

  busy = true;
  sendBtn.disabled = true;

  input.value = "";
  input.style.height = "auto";

  chat.messages.push({
    role: "user",
    content: message
  });

  if (chat.title === "گفتگوی جدید") {
    chat.title = message.slice(0, 35);
  }

  saveChats();
  renderHistory();
  renderMessages();

  const loading = document.createElement("div");
  loading.className = "message assistant";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "N";

  const text = document.createElement("div");
  text.className = "message-content";
  text.textContent = "NEXO در حال پاسخ دادن...";

  loading.append(avatar, text);
  messagesEl.appendChild(loading);

  document.getElementById("chatArea").scrollTop =
    document.getElementById("chatArea").scrollHeight;

  try {
    const history = chat.messages.slice(0, -1);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        history
      })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "خطا در پاسخ");
    }

    chat.messages.push({
      role: "assistant",
      content: data.reply
    });

    saveChats();
    renderMessages();

  } catch (error) {
    loading.remove();

    addMessageToUI(
      "assistant",
      "خطا: " + error.message
    );
  }

  busy = false;
  sendBtn.disabled = false;
  input.focus();
}

sendBtn.addEventListener("click", sendMessage);

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 180) + "px";
});

document.getElementById("newChat").onclick = () => {
  createChat();
  sidebar.classList.remove("open");
};

document.getElementById("clearBtn").onclick = createChat;

document.getElementById("menuBtn").onclick = () => {
  sidebar.classList.toggle("open");
};

document.querySelectorAll(".suggestion").forEach(btn => {
  btn.addEventListener("click", () => {
    input.value = btn.dataset.prompt;
    sendMessage();
  });
});

renderHistory();
renderMessages();
