/** @OnlyCurrentDoc */
/**
 * Digital Logic Lab: login and progress, stored in this Google Sheet.
 * Setup: paste into Extensions > Apps Script of an empty Google Sheet, run setup() once,
 * then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 *
 * Login is by a 6-digit code sent to the user's email, so no passwords are stored anywhere.
 */
var APP = 'Digital Logic Lab';
var TABS = {
  Users:    ['User ID', 'Name', 'Email', 'Joined', 'Last active', 'Topics done', 'Session minutes', 'Minutes on site'],
  Progress: ['User ID', 'Email', 'Topic', 'Status', 'Done on', 'Question 1', 'Question 2', 'Question 3', 'Last opened', 'Updated'],
  Study:    ['User ID', 'Email', 'Date', 'Session minutes', 'Session seconds', 'Minutes on site', 'Seconds on site', 'Updated'],
  Sessions: ['Token hash', 'User ID', 'Expires']
};
var SESSION_DAYS = 60;

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    var head = TABS[name];
    // plain text everywhere, so dates and names are kept exactly as they were sent
    sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  ss.getSheetByName('Sessions').hideSheet();
}

function doGet() { return reply({ ok: true, app: APP }); }

function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents);
    var run = { start: start, verify: verify, load: load, save: save, logout: logout, remove: removeAccount, live: live }[q.action];
    if (!run) throw new Error('Unknown request.');
    return reply(run(q));
  } catch (err) {
    return reply({ error: String(err.message || err) });
  }
}
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- login ---------- */
function start(q) {
  var email = cleanEmail(q.email), cache = CacheService.getScriptCache(), key = hash('mail' + email);
  if (cache.get('wait' + key)) throw new Error('A code was just sent. Please wait a minute before asking again.');
  var sent = Number(cache.get('count' + key) || 0);
  if (sent >= 5) throw new Error('Too many codes for this email. Try again in an hour.');
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Today\'s limit for login emails is reached. Please try again tomorrow.');
  var code = String(parseInt(hash(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000);
  while (code.length < 6) code = '0' + code;
  cache.put('code' + key, JSON.stringify({ code: code, tries: 0 }), 600);
  cache.put('wait' + key, '1', 60);
  cache.put('count' + key, String(sent + 1), 3600);
  MailApp.sendEmail({ to: email, name: APP, subject: code + ' is your ' + APP + ' login code',
    body: 'Your login code is ' + code + '\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.' });
  return { ok: true };
}

function verify(q) {
  var email = cleanEmail(q.email), key = hash('mail' + email);
  return locked(function () {
    var cache = CacheService.getScriptCache(), saved = cache.get('code' + key);
    if (!saved) throw new Error('This code has expired. Ask for a new one.');
    saved = JSON.parse(saved);
    if (saved.tries >= 5) { cache.remove('code' + key); throw new Error('Too many wrong tries. Ask for a new code.'); }
    if (String(q.code || '').trim() !== saved.code) {
      saved.tries++; cache.put('code' + key, JSON.stringify(saved), 600);
      throw new Error('That code is not correct.');
    }
    cache.remove('code' + key);
    var users = tab('Users'), row = find(users, function (r) { return unsafe(r[2]) === email; }), user;
    if (row) {
      user = { id: row.values[0], name: unsafe(row.values[1]), email: email };
    } else {
      user = { id: 'U' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), name: cleanName(q.name) || email.split('@')[0], email: email };
      add(users, [user.id, safe(user.name), safe(email), now(), now(), '0', '0', '0']);
    }
    var token = Utilities.getUuid() + Utilities.getUuid(), sessions = tab('Sessions');
    dropRows(sessions, function (r) { return Number(r[2]) < Date.now(); });
    add(sessions, [hash(token), user.id, String(Date.now() + SESSION_DAYS * 864e5)]);
    return { token: token, user: { name: user.name, email: email } };
  });
}

function who(q) {
  var h = hash(String(q.token || '')), s = find(tab('Sessions'), function (r) { return r[0] === h; });
  if (!s || Number(s.values[2]) < Date.now()) throw new Error('LOGIN');
  var u = find(tab('Users'), function (r) { return r[0] === s.values[1]; });
  if (!u) throw new Error('LOGIN');
  return { id: u.values[0], name: unsafe(u.values[1]), email: unsafe(u.values[2]), row: u.row };
}

/* ---------- progress ---------- */
function load(q) {
  var u = who(q), topics = {}, days = {};
  rows(tab('Progress')).forEach(function (r) {
    if (r[0] !== u.id) return;
    var cards = {};
    [r[5], r[6], r[7]].forEach(function (v, i) { if (v) cards[i] = v === 'Got it' ? 'ok' : 'again'; });
    topics[r[2]] = { done: r[3] === 'Done', on: r[4], cards: cards, seen: r[8] };
  });
  rows(tab('Study')).forEach(function (r) { if (r[0] === u.id) days[r[2]] = { sec: Number(r[4]) || 0, site: Number(r[6]) || 0 }; });
  return { user: { name: u.name, email: u.email }, topics: topics, days: days };
}

function save(q) {
  var list = (q.changes || []).slice(0, 200);
  return locked(function () {
    var u = who(q), P = tab('Progress'), D = tab('Study');
    list.forEach(function (c) {
      var id = String(c.id), d = c.data || {};
      if (c.c === 'topics' && /^[a-z0-9-]{1,40}$/.test(id)) {
        var k = d.cards || {}, mark = function (i) { return k[i] === 'ok' ? 'Got it' : k[i] === 'again' ? 'Revise again' : ''; };
        upsert(P, u.id, id, [u.id, safe(u.email), id, d.done ? 'Done' : 'Not done', isDay(d.on) ? d.on : '', mark(0), mark(1), mark(2), isDay(d.seen) ? d.seen : '', now()]);
      } else if (c.c === 'days' && isDay(id)) {
        var old = find(D, function (r) { return r[0] === u.id && r[2] === id; });
        // two devices: keep the larger value
        var sec = seconds(d.sec, old && old.values[4]), site = seconds(d.site, old && old.values[6]);
        upsert(D, u.id, id, [u.id, safe(u.email), id, String(Math.round(sec / 60)), String(sec), String(Math.round(site / 60)), String(site), now()]);
      }
    });
    var done = rows(P).filter(function (r) { return r[0] === u.id && r[3] === 'Done'; }).length;
    var total = function (col) { return String(Math.round(rows(D).reduce(function (a, r) { return r[0] === u.id ? a + (Number(r[col]) || 0) : a; }, 0) / 60)); };
    tab('Users').getRange(u.row, 5, 1, 4).setValues([[now(), String(done), total(4), total(6)]]);
    return { ok: true };
  });
}

function logout(q) {
  var h = hash(String(q.token || ''));
  return locked(function () { dropRows(tab('Sessions'), function (r) { return r[0] === h; }); return { ok: true }; });
}

function removeAccount(q) {
  return locked(function () {
    var u = who(q);
    ['Users', 'Progress', 'Study'].forEach(function (n) { dropRows(tab(n), function (r) { return r[0] === u.id; }); });
    dropRows(tab('Sessions'), function (r) { return r[1] === u.id; });
    return { ok: true };
  });
}

/* ---------- people online now ---------- */
// Each open page checks in once a minute with a random number. Nothing about this goes into the sheet.
var LIVE_SECONDS = 150;
function live(q) {
  var cache = CacheService.getScriptCache(), lock = LockService.getScriptLock(), id = String(q.id || '');
  if (!/^[a-z0-9]{8,20}$/.test(id)) throw new Error('Unknown request.');
  var mine = lock.tryLock(4000);      // when busy, only read the count and try again next minute
  try {
    var all = JSON.parse(cache.get('live') || '{}'), t = Math.floor(Date.now() / 1000), list = {};
    Object.keys(all).forEach(function (k) { if (t - all[k] < LIVE_SECONDS) list[k] = all[k]; });
    if (q.bye) delete list[id]; else if (list[id] || Object.keys(list).length < 2000) list[id] = t;
    if (mine) cache.put('live', JSON.stringify(list), LIVE_SECONDS);
    return { online: Object.keys(list).length };
  } finally { if (mine) lock.releaseLock(); }
}

/* ---------- helpers ---------- */
function tab(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('The sheet is not ready. The owner must run setup() once.');
  return sh;
}
function rows(sh) {
  var n = sh.getLastRow() - 1;
  return n < 1 ? [] : sh.getRange(2, 1, n, sh.getLastColumn()).getValues().map(function (r) { return r.map(String); });
}
function find(sh, test) {
  var all = rows(sh);
  for (var i = 0; i < all.length; i++) if (test(all[i])) return { row: i + 2, values: all[i] };
  return null;
}
function add(sh, values) { write(sh, sh.getLastRow() + 1, values); }
function write(sh, row, values) {
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(row, 1, 1, values.length).setNumberFormat('@').setValues([values]);
}
function upsert(sh, uid, id, values) {
  var old = find(sh, function (r) { return r[0] === uid && r[2] === id; });
  write(sh, old ? old.row : sh.getLastRow() + 1, values);
}
function dropRows(sh, test) {
  var all = rows(sh);
  for (var i = all.length - 1; i >= 0; i--) if (test(all[i])) sh.deleteRow(i + 2);
}
function locked(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('The server is busy. Please try again.');
  try { var out = fn(); SpreadsheetApp.flush(); return out; } finally { lock.releaseLock(); }
}
function hash(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function cleanEmail(s) {
  s = String(s || '').trim().toLowerCase();
  if (s.length > 100 || !/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s)) throw new Error('Please enter a valid email address.');
  return s;
}
function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 60); }
function safe(s) { return /^[=+\-@]/.test(s) ? ' ' + s : s; }      // text that looks like a formula stays text, also in Excel
function unsafe(s) { return s.trim(); }
function seconds(a, b) { return Math.round(Math.min(86400, Math.max(0, Number(a) || 0, Number(b) || 0))); }
function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function now() { return Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm'); }
