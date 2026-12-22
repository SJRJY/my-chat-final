var SUPABASE_URL = "https://uevlqqtxqmkzgcgadkio.supabase.co/rest/v1/";
var SUPABASE_ANON_KEY = "sb_publishable_ENtFSMUT7ou8XyD8N2Mdbg_jCU5Lw5i";

var sb = null;
if (window.supabase && SUPABASE_URL.indexOf("http") === 0) {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

var appAuthed = false;
var authReadyCallbacks = [];

function onAuthReady(cb) {
  if (appAuthed) {
    cb();
  } else {
    authReadyCallbacks.push(cb);
  }
}

function fireAuthReady() {
  if (appAuthed) return;
  appAuthed = true;

  var list = authReadyCallbacks.slice();
  authReadyCallbacks = [];
  for (var i = 0; i < list.length; i++) {
    list[i]();
  }
}

// 不做登录，直接进入可用状态
fireAuthReady();