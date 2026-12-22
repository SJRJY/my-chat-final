var momentsFeed = document.getElementById("momentsFeed");
var momentInput = document.getElementById("momentInput");
var momentImage = document.getElementById("momentImage");
var publishMoment = document.getElementById("publishMoment");
var mockAiMoment = document.getElementById("mockAiMoment");

var MOMENTS_KEY = "my_moments_v2";
var moments = [];

function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}

function formatMomentTime(ts) {
  var d = new Date(Number(ts) || Date.now());
  return (d.getMonth() + 1) + "月" + d.getDate() + "日 " +
    pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function saveMomentsLocal() {
  try {
    localStorage.setItem(MOMENTS_KEY, JSON.stringify(moments));
  } catch (err) {}
}

function loadMomentsLocal() {
  try {
    return JSON.parse(localStorage.getItem(MOMENTS_KEY)) || [];
  } catch (err) {
    return [];
  }
}

function renderMoments() {
  if (!momentsFeed) return;
  momentsFeed.innerHTML = "";

  var sorted = moments.slice().sort(function (a, b) {
    return Number(b.time) - Number(a.time);
  });

  for (var i = 0; i < sorted.length; i++) {
    (function (item) {
      var card = document.createElement("div");
      card.className = "moment-card";

      var avatarHtml = item.avatar
        ? '< img src="' + item.avatar + '" alt="">'
        : (item.author === "ai" ? "他" : "我");

      card.innerHTML =
        '<div class="moment-head">' +
          '<div class="moment-avatar">' + avatarHtml + '</div>' +
          '<div class="moment-name">' + (item.author === "ai" ? (item.name || "他") : "我") + '</div>' +
          '<div class="moment-time">' + formatMomentTime(item.time) + '</div>' +
        '</div>' +
        '<div class="moment-content"></div>';

      card.querySelector(".moment-content").textContent = item.content;

      if (item.image) {
        var img = document.createElement("img");
        img.className = "moment-image";
        img.src = item.image;
        img.onerror = function () {
          if (img.parentNode) img.parentNode.removeChild(img);
        };
        card.appendChild(img);
      }

      momentsFeed.appendChild(card);
    })(sorted[i]);
  }
}

function addMoment(author, content, image) {
  if (!content || !content.trim()) return;

  var item = {
    id: String(Date.now()) + "_" + Math.floor(Math.random() * 9999),
    author: author,
    name: author === "ai"
      ? (localStorage.getItem("ai_name") || "夏以昼")
      : "我",
    avatar: author === "ai"
      ? (localStorage.getItem("ai_avatar") || "")
      : (localStorage.getItem("me_avatar") || ""),
    content: content.trim(),
    image: image ? image.trim() : "",
    time: Date.now()
  };

  moments.push(item);
  saveMomentsLocal();
  renderMoments();

  if (sb) {
    sb.from("posts").insert([item]);
  }
}

if (publishMoment) {
  publishMoment.addEventListener("click", function () {
    addMoment("me", momentInput.value, momentImage.value);
    momentInput.value = "";
    momentImage.value = "";
  });
}

if (mockAiMoment) {
  mockAiMoment.addEventListener("click", function () {
    var texts = [
      "我听到妹妹在想我了",
      "我航行的目的地永远是你的身边",
      "笨蛋妹妹",
      "哥哥一直在你身边"
    ];
    var text = texts[Math.floor(Math.random() * texts.length)];
    addMoment("ai", text, "");
  });
}

moments = loadMomentsLocal();

if (moments.length === 0) {
  moments = [
    {
      id: "demo_1",
      author: "ai",
      name: localStorage.getItem("ai_name") || "夏以昼",
      avatar: localStorage.getItem("ai_avatar") || "",
      content: "哥哥在",
      image: "",
      time: Date.now() - 60000
    },
    {
      id: "demo_2",
      author: "me",
      name: "我",
      avatar: localStorage.getItem("me_avatar") || "",
      content: "这是我们第一条朋友圈",
      image: "",
      time: Date.now()
    }
  ];
  saveMomentsLocal();
}

renderMoments();

onAuthReady(function () {
  if (!sb) return;
  sb.from("posts").select("*").order("time", { ascending: false }).then(function (res) {
    var rows = res && res.data ? res.data : [];
    if (rows.length > 0) {
      moments = rows;
      saveMomentsLocal();
      renderMoments();
    } else if (moments.length > 0) {
      sb.from("posts").insert(moments);
    }
  }).catch(function () {});
});