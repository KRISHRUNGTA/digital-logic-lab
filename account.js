/* Login and saving. The rest of the app only uses labStore(). */
const Account = (() => {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  let me = get('dlab-user'), queue = get('dlab-queue') || {}, timer = 0, due = Infinity, sending = null, data = null;

  async function call(action, body) {
    let r;
    // text/plain keeps this a simple request, which is what Apps Script accepts
    try { r = await (await fetch(LAB.API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action, ...body }) })).json() }
    catch (e) { throw new Error('Could not reach the server. Check your connection.') }
    if (r.error === 'LOGIN') { put('dlab-user', null); me = null; draw(); throw new Error('Please log in again.') }
    if (r.error) throw new Error(r.error);
    return r;
  }
  const changes = q => Object.entries(q).map(([k, data]) => { const [c, id] = k.split('/'); return { c, id, data } });
  function plan(ms) { const t = Date.now() + ms; if (t < due) { due = t; clearTimeout(timer); timer = setTimeout(flush, ms) } }
  async function flush() {
    clearTimeout(timer); due = Infinity;
    if (sending) { await sending; }
    if (!me || !Object.keys(queue).length) return;
    const batch = queue; queue = {};
    sending = call('save', { token: me.token, changes: changes(batch) }).then(() => { put('dlab-queue', Object.keys(queue).length ? queue : null); state('') })
      .catch(e => { queue = { ...batch, ...queue }; put('dlab-queue', queue); state('Not saved yet. ' + e.message); if (me) plan(30000) }).finally(() => sending = null);
    return sending;
  }
  const state = m => { const n = document.getElementById('note'); n.textContent = m; n.hidden = !m };
  addEventListener('online', () => plan(500));
  addEventListener('visibilitychange', () => { if (document.hidden) flush() });
  addEventListener('pagehide', () => { if (me && Object.keys(queue).length) navigator.sendBeacon(LAB.API, JSON.stringify({ action: 'save', token: me.token, changes: changes(queue) })) });

  function onSnapshot(c, ok, bad) {
      const again = () => onSnapshot(c, ok, bad);
      data ||= call('load', { token: me.token });
      data.then(d => { state(''); const all = { ...d[c] };
        changes(queue).forEach(x => { if (x.c !== c) return; const s = all[x.id] || {};   // unsent changes go on top
          all[x.id] = c === 'days' ? { sec: Math.max(x.data.sec || 0, s.sec || 0), site: Math.max(x.data.site || 0, s.site || 0) } : x.data });
        ok({ metadata: {}, docs: Object.entries(all).map(([id, v]) => ({ id, data: () => v })) }); if (Object.keys(queue).length) plan(1000) })
        .catch(e => { data = null; bad(e); if (me) { let t = 0; const go = () => { clearTimeout(t); removeEventListener('online', go); again() }; t = setTimeout(go, 30000); addEventListener('online', go) } });
  }

  /* same small interface as a document database: collection().onSnapshot() and doc().set() */
  const db = {
    collection: c => ({ onSnapshot: (ok, bad) => onSnapshot(c, ok, bad) }),
    doc: k => ({ async set(v) { queue[k] = v; put('dlab-queue', queue); plan(k.startsWith('days/') ? 120000 : 1500) } })
  };

  /* what a guest did before logging in is added to the account */
  function merge(mine, server) {
    const q = {};
    for (const [id, v] of Object.entries(mine?.topics || {})) { const s = server.topics[id] || {};
      const n = { done: !!(v.done || s.done), on: s.on || v.on || '', cards: { ...v.cards, ...s.cards }, seen: [s.seen, v.seen].filter(Boolean).sort().pop() || '' };
      if (JSON.stringify(n) !== JSON.stringify({ done: !!s.done, on: s.on || '', cards: s.cards || {}, seen: s.seen || '' })) q['topics/' + id] = n }
    for (const [id, v] of Object.entries(mine?.days || {})) { const s = server.days[id] || {}; if ((v.sec || 0) > (s.sec || 0) || (v.site || 0) > (s.site || 0)) q['days/' + id] = { sec: Math.max(v.sec || 0, s.sec || 0), site: Math.max(v.site || 0, s.site || 0) } }
    return q;
  }

  /* ---------- header button and dialog ---------- */
  const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e };
  function draw() { const b = document.getElementById('acct'); b.hidden = !LAB.API; b.textContent = me ? me.name.split(' ')[0] : 'Log in' }
  function open() {
    const d = document.getElementById('login'); d.replaceChildren(); const msg = el('p', { className: 'msg', role: 'status' });
    const close = el('button', { type: 'button', textContent: 'Close', onclick: () => d.close() });
    const busy = async (btn, fn) => { btn.disabled = true; msg.textContent = 'Please wait…'; try { await fn(); } catch (e) { msg.textContent = e.message } btn.disabled = false };
    if (me) {
      const out = el('button', { type: 'button', className: 'red', textContent: 'Log out', onclick: () => busy(out, async () => {
        await flush(); if (Object.keys(queue).length) throw new Error('Your last changes are not saved yet. Try again when you are online.');
        await call('logout', { token: me.token }).catch(() => {}); leave() }) });
      let sure = false; const del = el('button', { type: 'button', textContent: 'Delete my account', onclick: () => {
        if (!sure) { sure = true; del.textContent = 'Yes, delete everything'; msg.textContent = 'This removes your name, email and all progress. It cannot be undone.'; return }
        busy(del, async () => { queue = {}; await call('remove', { token: me.token }); leave() }) } });
      d.append(el('h2', { textContent: me.name }), el('p', { textContent: me.email }), el('p', { textContent: 'Your progress is saved to your account.' }), el('div', { className: 'row' }, out, del, close), msg);
    } else {
      const name = el('input', { id: 'ln', autocomplete: 'name', maxLength: 60 }), mail = el('input', { id: 'le', type: 'email', autocomplete: 'email', required: true }), code = el('input', { id: 'lc', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6 });
      const go = el('button', { className: 'red', textContent: 'Send login code' }), second = el('div', { hidden: true }, el('label', { htmlFor: 'lc', textContent: '6-digit code from your email' }), code);
      const first = el('div', {}, el('label', { htmlFor: 'ln', textContent: 'Your name' }), name, el('label', { htmlFor: 'le', textContent: 'Email' }), mail);
      const back = el('button', { type: 'button', textContent: 'Change email', hidden: true, onclick: () => { second.hidden = back.hidden = true; first.hidden = false; go.textContent = 'Send login code'; msg.textContent = '' } });
      const form = el('form', { onsubmit: e => { e.preventDefault(); busy(go, async () => {
        if (second.hidden) { await call('start', { email: mail.value }); first.hidden = true; second.hidden = back.hidden = false; go.textContent = 'Log in'; msg.textContent = 'Code sent to ' + mail.value + '. Check spam too.'; code.focus() }
        else { const r = await call('verify', { email: mail.value, code: code.value, name: name.value });
          me = { token: r.token, ...r.user }; const s = await call('load', { token: me.token }); queue = merge(get('dlab'), s);
          if (Object.keys(queue).length) await call('save', { token: me.token, changes: changes(queue) });
          queue = {}; put('dlab-queue', null); put('dlab', null); put('dlab-user', me); location.reload() } }) } },
        first, second, el('div', { className: 'row' }, go, back, close));
      d.append(el('h2', { textContent: 'Log in or sign up' }), el('p', { textContent: 'No password. We email you a code. Your progress then follows you to every device.' }), form, msg,
        el('p', { className: 'cap', textContent: 'We store your name, email, topics opened and done, question marks and time spent, only to show your progress. The site owner can see this. You can delete it at any time.' }));
    }
    d.showModal();
  }
  function leave() { ['dlab-user', 'dlab', 'dlab-queue'].forEach(k => put(k, null)); me = null; queue = {}; location.reload() }
  document.getElementById('acct').onclick = open; draw();
  const keep = (k, v) => { queue[k] = v; put('dlab-queue', queue); plan(k.startsWith('days/') ? 120000 : 1500) };
  return { open, keep, soon: () => plan(500), get name() { return me?.name }, get canLogin() { return !!LAB.API && !me }, store: async () => LAB.API && me ? db : null, guestNote: () => LAB.API ? 'Log in to save your progress on every device.' : 'Progress is saved in this browser only.' };
})();
const labStore = Account.store;

/* People online now: each open page checks in once a minute with a random number, no name or email. */
(() => {
  const box = document.getElementById('live'); if (!LAB.API) return;
  let id = ''; try { id = localStorage.getItem('dlab-live') || '' } catch (e) {}
  if (!/^[a-z0-9]{8,20}$/.test(id)) { id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join(''); try { localStorage.setItem('dlab-live', id) } catch (e) {} }
  let last = 0, shown = 0;
  const send = async () => {
    if (document.hidden || Date.now() - last < 55000) return; last = Date.now();
    try { const r = await (await fetch(LAB.API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ action: 'live', id }) })).json();
      if (r.online > 0) { shown = Date.now(); box.textContent = r.online + ' online now'; box.title = r.online === 1 ? 'Only you are here right now' : r.online + ' people have this website open right now'; box.hidden = false } }
    catch (e) {}
    if (Date.now() - shown > 180000) box.hidden = true;   // never show an old number
  };
  send(); setInterval(send, 60000);
  addEventListener('visibilitychange', send);
  addEventListener('pageshow', e => { if (e.persisted) { last = 0; send() } });
  addEventListener('pagehide', () => navigator.sendBeacon(LAB.API, JSON.stringify({ action: 'live', id, bye: 1 })));
})();
