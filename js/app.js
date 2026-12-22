var backBtn = document.getElementById("backBtn");
var chatHeader = document.getElementById("chatHeader");
var viewTitle = document.getElementById("viewTitle");
var headerName = document.getElementById("headerName");
var headerAvatarImg = document.getElementById("headerAvatarImg");
var headerAvatarDefault = document.getElementById("headerAvatarDefault");
var stickerPanel = document.getElementById("stickerPanel");
var plusPanel = document.getElementById("plusPanel");

var titles = {
  chat: "聊天",
  moments: "朋友圈",
  music: "一起听歌",
  profile: "个人资料"
};

function closeBottomPanels() {
  if (stickerPanel) stickerPanel.classList.remove("open");
  if (plusPanel) plusPanel.classList.remove("open");
}

function refreshChatHeader() {
  var name = localStorage.getItem("ai_name") || "夏以昼";
  var avatar = localStorage.getItem("ai_avatar") || "";

  if (headerName) headerName.textContent = name + " >";

  if (avatar) {
    headerAvatarImg.src = avatar;
    headerAvatarImg.hidden = false;
    headerAvatarDefault.hidden = true;
  } else {
    headerAvatarImg.hidden = true;
    headerAvatarDefault.hidden = false;
  }
}

window.refreshChatHeader = refreshChatHeader;

function showView(name) {
  if (!titles[name]) name = "chat";

  var views = document.querySelectorAll(".view");
  for (var i = 0; i < views.length; i++) {
    views[i].classList.remove("active");
  }

  var targetView = document.getElementById("view-" + name);
  if (targetView) targetView.classList.add("active");

  closeBottomPanels();

  if (name === "chat") {
    chatHeader.hidden = false;
    viewTitle.hidden = true;
    backBtn.hidden = true;
    refreshChatHeader();
  } else {
    chatHeader.hidden = true;
    viewTitle.hidden = false;
    viewTitle.textContent = titles[name];
    backBtn.hidden = false;
  }
}

function handleHash() {
  var name = location.hash.replace("#", "") || "chat";
  showView(name);
}

window.addEventListener("hashchange", handleHash);

if (backBtn) {
  backBtn.addEventListener("click", function () {
    location.hash = "#chat";
  });
}

var plusItems = document.querySelectorAll(".plus-item");
for (var k = 0; k < plusItems.length; k++) {
  plusItems[k].addEventListener("click", function () {
    closeBottomPanels();
    location.hash = "#" + this.getAttribute("data-go");
  });
}

if (chatHeader) {
  chatHeader.addEventListener("click", function () {
    location.hash = "#profile";
  });
}

refreshChatHeader();
handleHash();