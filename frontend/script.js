/* ============================================================
   RAILWAY RESERVATION SYSTEM — MASTER SCRIPT  (v3 — Fixed)
   Shared across all frontend pages
   ============================================================ */

const API_BASE = '';
window._trainCache = {};

/* ── AUTH ──────────────────────────────────────────────────── */
function getToken()  { return localStorage.getItem('rrs_token'); }
function requireLogin() { if (!getToken()) window.location.href = 'login.html'; }
function logout() {
  ['rrs_token','rrs_username','rrs_fullname','rrs_role'].forEach(k=>localStorage.removeItem(k));
  window.location.href = 'index.html';
}

/* ── API WRAPPER ────────────────────────────────────────────── */
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(API_BASE + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || ('HTTP ' + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ── UI HELPERS ─────────────────────────────────────────────── */
function showAlert(message, type, containerId) {
  type        = type        || 'info';
  containerId = containerId || 'alertBox';
  const container = document.getElementById(containerId);
  if (!container) return;
  const icons = { success:'✅', danger:'❌', info:'ℹ️', warning:'⚠️' };
  container.innerHTML = '<div class="alert alert-' + type + '"><span>' +
    (icons[type]||'') + '</span><span>' + message + '</span></div>';
  setTimeout(function(){ if(container.querySelector('.alert')) container.innerHTML=''; }, 5000);
}
function showLoader(visible) {
  var el = document.getElementById('loader');
  if (el) el.classList.toggle('active', visible);
}
function toggleNav() {
  document.getElementById('navLinks') && document.getElementById('navLinks').classList.toggle('open');
}

/* ── NAVBAR ─────────────────────────────────────────────────── */
function updateNav() {
  var token = getToken(), role = localStorage.getItem('rrs_role');
  function tog(id, show) {
    var el = document.getElementById(id);
    if (el) { el.classList.toggle('hidden', !show); }
  }
  if (token) {
    tog('loginLink',    false);
    tog('logoutLink',   true);
    tog('dashboardLink',true);
    tog('adminLink',    role === 'admin');
  } else {
    tog('loginLink',    true);
    tog('logoutLink',   false);
    tog('dashboardLink',false);
    tog('adminLink',    false);
  }
}

/* ── SCROLL TOP ─────────────────────────────────────────────── */
window.addEventListener('scroll', function(){
  var btn = document.getElementById('scrollTop');
  if (btn) btn.classList.toggle('visible', window.scrollY > 400);
});

/* ── HTML ESCAPE ────────────────────────────────────────────── */
function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/* ── SAFE DATE ───────────────────────────────────────────────── */
function safeDate(raw) {
  if (!raw) return '';
  return String(raw).slice(0, 10);
}

/* ── TRAIN CARD RENDERER ─────────────────────────────────────── */
function renderTrainCard(train, showBookBtn, showSelectBtn) {
  if (showBookBtn  === undefined) showBookBtn  = true;
  if (showSelectBtn=== undefined) showSelectBtn= false;

  // Cache by Train_no — avoids unsafe inline JSON in onclick
  var cacheKey = 'train_' + train.Train_no;
  window._trainCache[cacheKey] = train;

  // ── Parse classes — handles BOTH formats ──
  //   Format A (getAllTrains):   string  "SL:550,3A:1450,2A:2100"
  //   Format B (getTrainById):  array   [{Class_type:"SL",Fare:550},…]
  var classPairs = [];
  var minFare    = null;

  if (train.classes) {
    if (Array.isArray(train.classes)) {
      // Format B
      train.classes.forEach(function(c) {
        var f = parseFloat(c.Fare);
        classPairs.push({ cls: c.Class_type, fare: f });
        if (minFare === null || f < minFare) minFare = f;
      });
    } else if (typeof train.classes === 'string' && train.classes.length > 0) {
      // Format A
      train.classes.split(',').forEach(function(p) {
        var parts = p.split(':');
        if (parts.length < 2 || !parts[0]) return;
        var f = parseFloat(parts[1]);
        classPairs.push({ cls: parts[0], fare: f });
        if (minFare === null || f < minFare) minFare = f;
      });
    }
  }

  var classesHtml = classPairs.map(function(p){
    return '<span class="class-tag">' + escHtml(p.cls) + ' \u20b9' + Math.round(p.fare) + '</span>';
  }).join('');

  var seats          = parseInt(train.Seat_available) || 0;
  var seatBadgeClass = seats === 0 ? 'zero' : seats < 50 ? 'low' : '';
  var seatLabel      = seats === 0 ? 'Sold Out' : seats + ' Seats Available';
  var depTime        = (train.Dep_time || '--:--').slice(0,5);
  var arrTime        = (train.Arr_time || '--:--').slice(0,5);

  // Action button — safe, no inline JSON
  var bookAction = '';
  if (showSelectBtn) {
    bookAction = '<button class="btn btn-gold btn-sm" onclick="handleSelectTrain(\'' +
      escHtml(cacheKey) + '\')">&#x2705; Select This Train</button>';
  } else if (showBookBtn) {
    bookAction = '<a href="booking.html?train_no=' + train.Train_no +
      '" class="btn btn-primary btn-sm">&#x1F3AB; Book Now</a>';
  }

  return '<div class="train-card" id="traincard-' + train.Train_no + '">' +
    '<div class="train-header">' +
      '<div>' +
        '<div class="train-name">' + escHtml(train.Train_name) + '</div>' +
        '<div class="train-no">#' + train.Train_no + '</div>' +
      '</div>' +
      '<div style="text-align:right;">' +
        (minFare !== null
          ? '<div style="font-family:\'Cinzel\',serif;font-size:1.1rem;font-weight:700;color:var(--saffron);">\u20b9' +
            Math.round(minFare) + '<span style="font-size:0.7rem;color:var(--text-mid);"> onwards</span></div>'
          : '') +
        '<span class="seats-badge ' + seatBadgeClass + '">' + seatLabel + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="train-route">' +
      '<span>' + escHtml(train.Source) + '</span>' +
      '<div class="route-line"></div>' +
      '<span>' + escHtml(train.Destination) + '</span>' +
    '</div>' +
    '<div class="train-meta">' +
      '<div class="meta-item"><span class="meta-icon">\uD83D\uDE80</span> Dep: <strong>' + depTime + '</strong></div>' +
      '<div class="meta-item"><span class="meta-icon">\uD83C\uDFC1</span> Arr: <strong>' + arrTime + '</strong></div>' +
      '<div class="meta-item"><span class="meta-icon">\uD83D\uDCCF</span> ' + train.Distance + ' km</div>' +
      (train.Stop_name ? '<div class="meta-item"><span class="meta-icon">\uD83D\uDCCD</span> Via ' + escHtml(train.Stop_name) + '</div>' : '') +
    '</div>' +
    (classesHtml ? '<div class="class-tags">' + classesHtml + '</div>' : '') +
    (bookAction  ? '<div style="margin-top:0.5rem;">' + bookAction + '</div>' : '') +
  '</div>';
}

/* ── Select train from card button ──────────────────────────── */
function handleSelectTrain(cacheKey) {
  var train = window._trainCache[cacheKey];
  if (!train) { showAlert('Train data not found. Please refresh.', 'danger'); return; }
  // Visual highlight
  document.querySelectorAll('.train-card').forEach(function(el){
    el.style.borderLeftColor = ''; el.style.background = '';
  });
  var card = document.getElementById('traincard-' + train.Train_no);
  if (card) { card.style.borderLeftColor='var(--gold)'; card.style.background='rgba(212,160,23,0.06)'; }
  // Hand off to page-level handler
  if (typeof selectTrain === 'function') selectTrain(train);
}

/* ── Close modals on overlay click ──────────────────────────── */
document.addEventListener('click', function(e){
  if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('active');
});
