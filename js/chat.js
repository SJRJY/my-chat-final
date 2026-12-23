var chatForm = document.getElementById("chatForm");
var chatInput = document.getElementById("chatInput");
var messageList = document.getElementById("messageList");
var plusBtn = document.getElementById("plusBtn");
var stickerBtn = document.getElementById("stickerBtn");
var plusPanel = document.getElementById("plusPanel");
var stickerPanel = document.getElementById("stickerPanel");
var stickerGrid = document.getElementById("stickerGrid");
var stickerUpload = document.getElementById("stickerUpload");
var sendBtn = document.getElementById("sendBtn");

var CHAT_KEY = "chat_history_v1";
var STICKER_KEY = "sticker_library_v1";

var DEFAULT_STICKERS = [
  { id: "e1", type: "emoji", value: "\uD83D\uDE00" },
  { id: "e2", type: "emoji", value: "\uD83D\uDE02" },
  { id: "e3", type: "emoji", value: "\uD83E\uDD7A" },
  { id: "e4", type: "emoji", value: "\uD83D\uDE24" },
  { id: "e5", type: "emoji", value: "\u2764\uFE0F" },
  { id: "e6", type: "emoji", value: "\uD83D\uDC4D" }
];

var chatHistory = [];
var stickerLibrary = [];
var isAiReplying = false;

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch (err) {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {}
}

function findSticker(id) {
  for (var i = 0; i < stickerLibrary.length; i++) {
    if (stickerLibrary[i].id === id) {
      return stickerLibrary[i];
    }
  }
  return null;
}

/* ---------- 长按删除 ---------- */
var actionOverlayEl = null;
var lastTouchTime = 0;

function closeActionMenu() {
  if (actionOverlayEl && actionOverlayEl.parentNode) {
    actionOverlayEl.parentNode.removeChild(actionOverlayEl);
  }
  actionOverlayEl = null;
}

function deleteMessageById(msgId) {
  var idStr = String(msgId);
  var newList = [];

  for (var i = 0; i < chatHistory.length; i++) {
    if (String(chatHistory[i].id) !== idStr) {
      newList.push(chatHistory[i]);
    }
  }

  chatHistory = newList;
  saveJSON(CHAT_KEY, chatHistory);

  var nodes = messageList.querySelectorAll(".msg");
  for (var j = 0; j < nodes.length; j++) {
    var node = nodes[j];
    if (node.getAttribute("data-msg-id") === idStr && node.parentNode) {
      node.parentNode.removeChild(node);
    }
  }

  if (typeof sb !== "undefined" && sb) {
    sb.from("messages").delete().eq("id", idStr);
  }
}

function openDeleteMenu(msgId) {
  closeActionMenu();

  actionOverlayEl = document.createElement("div");
  actionOverlayEl.style.position = "fixed";
  actionOverlayEl.style.left = "0";
  actionOverlayEl.style.top = "0";
  actionOverlayEl.style.right = "0";
  actionOverlayEl.style.bottom = "0";
  actionOverlayEl.style.background = "rgba(0,0,0,0.35)";
  actionOverlayEl.style.zIndex = "999";
  actionOverlayEl.style.display = "flex";
  actionOverlayEl.style.alignItems = "center";
  actionOverlayEl.style.justifyContent = "center";

  var box = document.createElement("div");
  box.style.background = "#fff";
  box.style.borderRadius = "14px";
  box.style.overflow = "hidden";
  box.style.width = "220px";
  box.style.boxShadow = "0 8px 24px rgba(0,0,0,0.18)";
  box.style.textAlign = "center";

  var delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.textContent = "删除这条消息";
  delBtn.style.display = "block";
  delBtn.style.width = "100%";
  delBtn.style.height = "50px";
  delBtn.style.border = "none";
  delBtn.style.borderBottom = "1px solid #eee";
  delBtn.style.background = "#fff";
  delBtn.style.color = "#e53935";
  delBtn.style.fontSize = "16px";

  delBtn.onclick = function () {
    deleteMessageById(msgId);
    closeActionMenu();
  };

  var cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "取消";
  cancelBtn.style.display = "block";
  cancelBtn.style.width = "100%";
  cancelBtn.style.height = "50px";
  cancelBtn.style.border = "none";
  cancelBtn.style.background = "#fff";
  cancelBtn.style.color = "#333";
  cancelBtn.style.fontSize = "16px";

  cancelBtn.onclick = function () {
    closeActionMenu();
  };

  box.appendChild(delBtn);
  box.appendChild(cancelBtn);
  actionOverlayEl.appendChild(box);

  actionOverlayEl.onclick = function (e) {
    if (e.target === actionOverlayEl) closeActionMenu();
  };

  document.body.appendChild(actionOverlayEl);
}

function bindLongPress(el, msgId) {
  var timer = null;
  var moved = false;

  function start() {
    moved = false;
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!moved) openDeleteMenu(msgId);
    }, 550);
  }

  function cancel() {
    clearTimeout(timer);
    timer = null;
  }

  el.addEventListener("touchstart", function () {
    lastTouchTime = Date.now();
    start();
  }, { passive: true });

  el.addEventListener("touchmove", function () {
    moved = true;
    cancel();
  }, { passive: true });

  el.addEventListener("touchend", cancel);
  el.addEventListener("touchcancel", cancel);

  el.addEventListener("mousedown", function (e) {
    if (e.button !== 0) return;
    if (Date.now() - lastTouchTime < 1000) return;
    start();
  });

  el.addEventListener("mouseup", cancel);
  el.addEventListener("mouseleave", cancel);

  el.addEventListener("contextmenu", function (e) {
    e.preventDefault();
    cancel();
    openDeleteMenu(msgId);
  });
}

/* ---------- 消息渲染 ---------- */
function renderMessage(msg) {
  var div = document.createElement("div");
  div.className = "msg " + (msg.role === "me" ? "me" : "ai");
  div.setAttribute("data-msg-id", String(msg.id));

  if (msg.type === "emoji") {
    div.classList.add("emoji-only");
    div.textContent = msg.content;
  } else if (msg.type === "sticker") {
    var sticker = findSticker(msg.content);
    if (sticker) {
      if (sticker.type === "emoji") {
        div.classList.add("emoji-only");
        div.textContent = sticker.value;
      } else {
        var img = document.createElement("img");
        img.className = "chat-sticker";
        img.src = sticker.value;
        div.appendChild(img);
      }
    } else {
      div.textContent = "[表情]";
    }
  } else {
    div.textContent = msg.content;
  }

  bindLongPress(div, msg.id);
  messageList.appendChild(div);
  return div;
}

function renderAllMessages() {
  messageList.innerHTML = "";
  for (var i = 0; i < chatHistory.length; i++) {
    renderMessage(chatHistory[i]);
  }
  messageList.scrollTop = messageList.scrollHeight;
}

function addMessage(role, type, content) {
  var msg = {
    id: String(Date.now()) + "_" + Math.floor(Math.random() * 9999),
    role: role,
    type: type,
    content: content,
    time: Date.now()
  };

  chatHistory.push(msg);
  saveJSON(CHAT_KEY, chatHistory);
  renderMessage(msg);
  messageList.scrollTop = messageList.scrollHeight;

  if (typeof sb !== "undefined" && sb) {
    sb.from("messages").insert([msg]);
  }
  return msg;
}

function renderStickerLibrary() {
  if (!stickerGrid) return;
  stickerGrid.innerHTML = "";

  for (var i = 0; i < stickerLibrary.length; i++) {
    (function (s) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sticker-item";

      if (s.type === "emoji") {
        btn.textContent = s.value;
      } else {
        var img = document.createElement("img");
        img.src = s.value;
        btn.appendChild(img);
      }

      btn.onclick = function () {
        var type = s.type === "emoji" ? "emoji" : "sticker";
        var content = s.type === "emoji" ? s.value : s.id;
        addMessage("me", type, content);
        if (stickerPanel) stickerPanel.classList.remove("open");

        var aiText =
          s.type === "emoji"
            ? "[我发了一个表情：" + s.value + "]"
            : "[我发了一个表情包]";
        sendToAi(aiText);
      };

      stickerGrid.appendChild(btn);
    })(stickerLibrary[i]);
  }
}

function initLocalData() {
  chatHistory = loadJSON(CHAT_KEY, []);
  stickerLibrary = loadJSON(STICKER_KEY, DEFAULT_STICKERS);

  if (!Array.isArray(stickerLibrary) || stickerLibrary.length === 0) {
    stickerLibrary = DEFAULT_STICKERS.slice();
    saveJSON(STICKER_KEY, stickerLibrary);
  }

  if (chatHistory.length === 0) {
    chatHistory.push({
      id: "init_" + Date.now(),
      role: "ai",
      type: "text",
      content: "哥哥在",
      time: Date.now()
    });
    saveJSON(CHAT_KEY, chatHistory);
  }

  renderAllMessages();
  renderStickerLibrary();
}

function loadFromSupabase() {
  if (typeof sb === "undefined" || !sb) return;

  sb.from("stickers").select("*").order("time", { ascending: true }).then(function (res) {
    var rows = res && res.data ? res.data : [];
    if (rows.length > 0) {
      stickerLibrary = rows;
      saveJSON(STICKER_KEY, stickerLibrary);
      renderStickerLibrary();
    } else {
      var inserts = [];
      for (var i = 0; i < DEFAULT_STICKERS.length; i++) {
        inserts.push({
          id: DEFAULT_STICKERS[i].id,
          type: DEFAULT_STICKERS[i].type,
          value: DEFAULT_STICKERS[i].value,
          time: Date.now() + i
        });
      }
      sb.from("stickers").insert(inserts);
    }

    return sb.from("messages").select("*").order("time", { ascending: true });
  }).then(function (res) {
    if (!res) return;
    var rows = res && res.data ? res.data : [];
    if (rows.length > 0) {
      chatHistory = rows;
      saveJSON(CHAT_KEY, chatHistory);
      renderAllMessages();
    } else if (chatHistory.length > 0) {
      sb.from("messages").insert(chatHistory);
    }
  }).catch(function () {});
}

/* ---------- 这里就是调用后端 chat 函数 ---------- */
function sendToAi(userText) {
  if (isAiReplying) return;

  if (typeof sb === "undefined" || !sb || !sb.functions) {
    addMessage("ai", "text", "（Supabase 未连接）");
    return;
  }

  isAiReplying = true;
  if (chatInput) chatInput.disabled = true;

  var thinkingMsg = {
    id: "thinking_" + Date.now(),
    role: "ai",
    type: "text",
    content: "对方正在输入..."
  };
  var thinkingNode = renderMessage(thinkingMsg);
  thinkingNode.setAttribute("data-thinking", "1");
  messageList.scrollTop = messageList.scrollHeight;

  // 就是这一句：调用 Supabase 的 chat 函数
  sb.functions.invoke("chat", {
    body: { message: userText }
  }).then(function (res) {
    var nodes = messageList.querySelectorAll('[data-thinking="1"]');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }

    if (res && res.error) {
      addMessage("ai", "text", "（AI接口报错：" + res.error.message + "）");
    } else if (res && res.data && res.data.error) {
      addMessage("ai", "text", "（AI接口报错：" + res.data.error + "）");
    } else {
      var reply = (res && res.data && res.data.reply) || "嗯，我在听。";
      addMessage("ai", "text", reply);
    }
  }).catch(function (err) {
    var nodes = messageList.querySelectorAll('[data-thinking="1"]');
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
    }
    addMessage(
      "ai",
      "text",
      "（连接失败：" + (err && err.message ? err.message : "请检查chat函数") + "）"
    );
  }).then(function () {
    isAiReplying = false;
    if (chatInput) chatInput.disabled = false;
  });
}

/* ---------- 表情上传 ---------- */
function compressSticker(file, maxSize) {
  maxSize = maxSize || 128;
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

if (stickerUpload) {
  stickerUpload.addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files);
    var index = 0;

    function next() {
      if (index >= files.length) {
        saveJSON(STICKER_KEY, stickerLibrary);
        renderStickerLibrary();
        e.target.value = "";
        return;
      }

      compressSticker(files[index]).then(function (dataUrl) {
        var item = {
          id: "img_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          type: "image",
          value: dataUrl,
          time: Date.now()
        };
        stickerLibrary.push(item);
        saveJSON(STICKER_KEY, stickerLibrary);
        if (typeof sb !== "undefined" && sb) sb.from("stickers").insert([item]);
        index++;
        next();
      }).catch(function () {
        index++;
        next();
      });
    }

    next();
  });
}

if (plusBtn) {
  plusBtn.addEventListener("click", function () {
    if (stickerPanel) stickerPanel.classList.remove("open");
    if (plusPanel) plusPanel.classList.toggle("open");
    messageList.scrollTop = messageList.scrollHeight;
  });
}

if (stickerBtn) {
  stickerBtn.addEventListener("click", function () {
    if (plusPanel) plusPanel.classList.remove("open");
    if (stickerPanel) stickerPanel.classList.toggle("open");
    messageList.scrollTop = messageList.scrollHeight;
  });
}

if (chatInput) {
  chatInput.addEventListener("input", function () {
    if (sendBtn) sendBtn.hidden = chatInput.value.trim() === "";
  });
}

if (chatForm) {
  chatForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = chatInput.value.trim();
    if (!text) return;

    addMessage("me", "text", text);
    chatInput.value = "";
    if (sendBtn) sendBtn.hidden = true;
    if (plusPanel) plusPanel.classList.remove("open");
    if (stickerPanel) stickerPanel.classList.remove("open");

    sendToAi(text);
  });
}

initLocalData();

if (typeof onAuthReady === "function") {
  onAuthReady(function () {
    loadFromSupabase();
  });
} else {
  loadFromSupabase();
}