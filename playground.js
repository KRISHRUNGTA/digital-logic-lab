/* Verilog playground: editor, simulator (Icarus Verilog in a web worker), waveform viewer and practice checks.
   Everything runs in the visitor's browser. The code is only stored there. */
const Playground = (() => {
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
  const plain = s => s.replace(/"(?:\\.|[^"\\\n])*"/g, '""').replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');
  const s2 = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
  const topicOf = id => TOPICS.find(t => t.id === id), modOf = t => [...t.code.b.matchAll(/^module (\w+)/gm)].pop()[1];
  // plain Verilog-2005 like `iverilog` on a laptop, SystemVerilog only when the code uses it
  const SV = /\b(logic|always_comb|always_ff|always_latch|typedef|enum|struct|interface|package|import|bit|byte|int|string|foreach|unique|priority|assert)\b|\+\+/;
  const LIMIT = 100000, WAIT = 10000, STYLE = { s: 'Structural', d: 'Dataflow', b: 'Behavioral' };

  /* ---------- starting code ---------- */
  const BLANK = [`// Write your module here. Example: a 2-input AND gate.
module my_design(input a, input b, output y);

  assign y = a & b;

endmodule
`, `\`timescale 1ns/1ns
// The testbench gives inputs to your module.
module tb;
  reg  a = 0, b = 0;
  wire y;

  my_design dut (.a(a), .b(b), .y(y));

  initial begin
    $monitor("%0t  a=%b b=%b y=%b", $time, a, b, y);
    #10 a = 0; b = 1;
    #10 a = 1; b = 0;
    #10 a = 1; b = 1;
    #10 $finish;
  end
endmodule
`];
  const w = n => n > 1 ? `[${n - 1}:0] ` : '';
  function starter(t) {
    const s = t.sim, clk = s.seq && !s.level;
    const ports = [...(clk ? ['  input  clk'] : []), ...(s.rst ? ['  input  rst'] : []), ...s.in.map(([k, n]) => `  input  ${w(n)}${k}`), ...s.out.map(([k, n]) => `  output ${w(n)}${k}`)];
    return `// Practice: ${t.t}
// Keep the module name and the ports. Any Verilog style is fine.
${clk ? `// Outputs change on the ${s.edge} edge of clk.${s.rst ? ' rst = 1 clears at once (asynchronous).' : ''}\n` : ''}${s.level ? '// Level sensitive: works only while en = 1.\n' : ''}${s.ok ? `// Tests use legal inputs only: ${s.okt}.\n` : ''}// Tip: write "output reg" if you assign the output inside always.
module ${modOf(t)}(
${ports.join(',\n')}
);

  // your code here

endmodule
`;
  }
  const original = key => { const [kind, id, st] = key.split('/'), t = topicOf(id); return kind === 'code' && t ? [t.code[st], testbench(t)] : kind === 'try' && t ? [starter(t), testbench(t)] : BLANK };

  /* ---------- hidden tests for practice: worked out from the same model as the live circuits ---------- */
  function tests(t) {
    const s = t.sim, bits = s.in.reduce((a, x) => a + x[1], 0), ok = i => !s.ok || s.ok(i), R = n => Math.floor(Math.random() * n), vec = [], names = s.in.map(x => x[0]);
    const pick = () => Object.fromEntries(s.in.map(([k, n]) => [k, R(2 ** n)]));
    if (!s.seq && bits <= 9) for (let v = 0; v < 1 << bits; v++) { let x = v; const i = {}; for (const [k, n] of [...s.in].reverse()) { i[k] = x & ((1 << n) - 1); x >>= n } if (ok(i)) vec.push(i) }
    else { vec.push(...(s.warm || []), ...(s.init ? [s.init] : [])); while (vec.length < 250) { const i = pick(); if (ok(i)) vec.push(i) } }
    let st = s.s0; const want = vec.map(i => { if (s.seq) st = s.next(i, st); return s.seq ? s.f(i, st) : s.f(i) });
    const clk = s.seq && !s.level, ports = [...(clk ? ['clk'] : []), ...(s.rst ? ['rst'] : []), ...names, ...s.out.map(x => x[0])];
    let o = '`timescale 1ns/1ps\nmodule dlab_check;\n' + (clk ? 'reg clk=0;' : '') + (s.rst ? 'reg rst=0;' : '') + s.in.map(([k, n]) => `reg ${w(n)}${k};`).join('') + s.out.map(([k, n]) => `wire ${w(n)}${k};`).join('') + '\ninteger e=0;\n';
    o += `${modOf(t)} dut(${ports.map(p => `.${p}(${p})`).join(',')});\n`;
    const test = (n, vals) => `if({${s.out.map(x => x[0]).join(',')}}!=={${vals.map((v, j) => s.out[j][1] + "'d" + v).join(',')}}) begin e=e+1; if(e<4) $display("@F ${n} ${s.out.map(() => '%b').join(' ')}",${s.out.map(x => x[0]).join(',')}); end\n`;
    o += 'initial begin #1;' + names.map(k => `${k}=0;`).join('') + '#1;\n' + (s.rst ? '#3 rst=1;#7 rst=0;#5;\n' + test(-1, s.f(Object.fromEntries(names.map(k => [k, 0])), s.s0)) : '');
    vec.forEach((i, n) => { const set = names.filter(k => !(s.level && k === 'en')).map(k => `${k}=${i[k]};`).join('');
      o += s.level ? `en=0;#2;${set}#2;en=${i.en};#2;` : clk ? set + '#10 clk=1;#10 clk=0;#10;' : set + '#10;'; o += test(n, want[n]) });
    return { code: o + '$display("@E %0d",e);$finish;end\nendmodule\n', vec, want, total: vec.length + (s.rst ? 1 : 0) };
  }

  /* ---------- simulator ---------- */
  let lib = null, sim = null, stopped = false;
  const engine = () => sim ||= (lib ||= import('./sim/dist/browser.js').catch(e => { lib = null; throw e })).then(m => m.Icarus.load()).catch(e => { sim = null; throw new Error('The simulator could not be loaded. Check your internet connection and try again.') });
  function halt() { stopped = true; const s = sim; sim = null; s?.then(x => x.terminate(), () => {}) }
  async function simulate(files, opts = {}) { stopped = false;
    // delays in a design without `timescale use the testbench's time unit
    const ts = Object.values(files).map(f => f.match(/^\s*(`timescale[^\n]*)/m)).find(Boolean); if (ts && !/`timescale\b/.test(files['design.v'])) files = { 'aa_time.v': ts[1] + '\n', ...files };
    try { return await (await engine()).run({ files, timeoutMs: WAIT, flags: [SV.test(plain(Object.values(files).join('\n'))) ? '-g2012' : '-g2005', '-Wall', '-Wno-timescale'], ...opts }) }
    catch (e) { if (stopped) return { stopped: true }; sim = null; throw e } }

  /* ---------- compiler messages in simple words ---------- */
  const SAY = [
    [/syntax error/i, () => 'Verilog cannot read this line. Look for a missing ; or ) here, or on the line just above.'],
    [/Unable to bind (?:wire\/reg\/memory|parameter)?\s*`([^']+)'/, m => `"${m[1]}" is not declared. Check the spelling, or declare it as a wire or reg.`],
    [/(\S+) is not a valid l-value/, m => `"${m[1]}" is a wire, so it cannot be changed inside always or initial. Declare it as reg (for a port: output reg).`],
    [/reg (\S+?); cannot be driven by/, m => `"${m[1]}" is a reg, so assign cannot drive it. Remove the word reg, or give it a value inside always.`],
    [/Unknown module type: (\S+)/, m => `There is no module called "${m[1]}". The name here must match the name after the word module in your design.`],
    [/port ``([^']+)'' is not a port of (\S+?)\.?$/, m => `"${m[1]}" is not a port of that module. Compare the port names in both files.`],
    [/'([^']+)' has already been declared/, m => `"${m[1]}" is declared twice. Remove one of them.`],
    [/implicit definition of wire '([^']+)'/, m => `"${m[1]}" was never declared, so Verilog made a 1-bit wire for it. Is it a spelling mistake?`],
    [/Port (\d+) \(([^)]*)\) of (\S+) expects (\d+) bits, got (\d+)/, m => `Port "${m[2]}" of ${m[3]} is ${m[4]} bit${m[4] > 1 ? 's' : ''} wide, but it is connected to ${m[5]}.`],
    [/Invalid module instantiation/i, () => 'This is not a complete statement. Outside always and initial, start with assign.'],
    [/Instantiation of module (\S+) with dangling input port (?:\d+ )?\(?([^)]*)\)?/, m => `Input "${m[2]}" of ${m[1]} is not connected.`],
    [/No top level modules/i, () => 'There is no module to run yet. Write a module and a testbench.'],
    [/Include file (\S+) not found/, m => `The file "${m[1]}" does not exist here. Paste its code into the design instead.`],
    [/Constant bit select \[(-?\d+)\] is (?:after|before) vector (\S+?)\.?$/, m => `Bit ${m[1]} does not exist in ${m[2]}.`]];
  const FILES = { 'design.v': 'd', 'testbench.v': 't', 'check.v': 'c' }, LABEL = { d: 'Design', t: 'Testbench', c: 'Tests' };
  function problems(text, src) {
    let list = [];
    for (const l of text.split('\n')) {
      if (/^\s*$|: {6,}|^\s+:|I give up|error\(s\) during|^\*\*\*|These modules were missing|referenced \d+ times|Unable to elaborate|Module \S+ was already declared here/.test(l)) continue;
      const m = l.match(/^(\S+?\.v):(\d+): ?(.*)$/), raw = (m ? m[3] : l).trim(), warn = /^warning/i.test(raw), hit = SAY.map(([r, f]) => [raw.match(r), f]).find(x => x[0]);
      if (m && !FILES[m[1]]) continue;
      const p = { file: m ? FILES[m[1]] : '', line: m ? +m[2] : 0, warn, raw, say: hit ? hit[1](hit[0]) : raw.replace(/^(error|warning|sorry):\s*/i, '') };
      if (!list.some(x => x.file === p.file && x.line === p.line && x.say === p.say)) list.push(p);
    }
    const first = list.find(p => /syntax error/i.test(p.raw)); if (first) list = [first];   // the rest are only after-effects
    const lost = list.find(p => p.file === 'c' && /Unknown module type/.test(p.raw)); if (lost) list = [{ file: 'd', line: 0, raw: '', say: `The tests look for a module called "${lost.raw.split(': ').pop()}". Keep that name, as in the starting code.` }];
    if (list.some(p => !p.warn)) for (const f of ['d', 't']) { const s = plain(src[f] || ''), n = r => (s.match(r) || []).length;
      for (const [a, b, x, y] of [['module', 'endmodule', /\bmodule\b/g, /\bendmodule\b/g], ['begin', 'end', /\bbegin\b/g, /\bend\b/g], ['case', 'endcase', /\bcase[xz]?\b/g, /\bendcase\b/g], ['(', ')', /\(/g, /\)/g]])
        if (n(x) !== n(y)) list.unshift({ file: f, line: 0, raw: '', say: `The ${LABEL[f].toLowerCase()} has ${n(x)} "${a}" but ${n(y)} "${b}". They must match.` }) }
    if (list.some(p => /They must match/.test(p.say))) list = list.filter(p => p.file !== 'c');
    return list.slice(0, 12);
  }

  /* ---------- waveform file (VCD) ---------- */
  function vcd(text) {
    const sig = [], byCode = {}, scope = []; let i = 0, unit = 1e-9, t = 0, end = 0;
    const lines = text.split('\n');
    for (; i < lines.length; i++) { const l = lines[i].trim(), p = l.split(/\s+/);
      if (p[0] === '$timescale') { const m = (l + ' ' + (lines[i + 1] || '')).match(/(\d+)\s*([munpf]?s)/); if (m) unit = m[1] * { s: 1, ms: 1e-3, us: 1e-6, ns: 1e-9, ps: 1e-12, fs: 1e-15 }[m[2]] }
      else if (p[0] === '$scope') scope.push(p[2]); else if (p[0] === '$upscope') scope.pop();
      else if (p[0] === '$var') { if (scope[0] === 'dlab_helper' || p[1] === 'parameter' || p[1] === 'real') continue;
        const s = { kind: p[1], w: +p[2], name: p[4], scope: scope.join('.'), depth: scope.length }, had = byCode[p[3]]; s.ch = had ? had.ch : { t: [], v: [] }; byCode[p[3]] ||= s; sig.push(s) }
      else if (p[0] === '$enddefinitions') { i++; break } }
    let last = 0;
    for (; i < lines.length; i++) { const l = lines[i], c = l[0]; let v, k;
      if (c === '#') { t = +l.slice(1); end = t; continue }
      if (c === 'b' || c === 'B') { const n = l.indexOf(' '); v = l.slice(1, n); k = l.slice(n + 1).trim() } else if (c === '0' || c === '1' || c === 'x' || c === 'z') { v = c; k = l.slice(1).trim() } else continue;
      const s = byCode[k]; if (!s) continue; v = v.toLowerCase();
      if (v.length < s.w) v = v.padStart(s.w, v[0] === '1' ? '0' : v[0]);
      const h = s.ch, n = h.t.length; if (n && h.t[n - 1] === t) h.v[n - 1] = v; else if (!n || h.v[n - 1] !== v) { h.t.push(t); h.v.push(v); last = t } }
    return { sig, end, last, unit };
  }
  const at = (h, t) => { let a = 0, b = h.t.length; while (a < b) { const m = (a + b) >> 1; h.t[m] <= t ? a = m + 1 : b = m } return a - 1 };
  function show(v, base) {
    if (v == null) return ''; if (v.length === 1 || base === 'bin') return v;
    if (/[xz]/.test(v)) { if (base !== 'hex') return /^x+$/.test(v) ? 'x' : /^z+$/.test(v) ? 'z' : v; return v.padStart(Math.ceil(v.length / 4) * 4, '0').match(/.{4}/g).map(q => /x/.test(q) ? 'x' : /z/.test(q) ? 'z' : parseInt(q, 2).toString(16)).join('') }
    let n = BigInt('0b' + v); if (base === 'hex') return n.toString(16).toUpperCase().padStart(Math.ceil(v.length / 4), '0');
    if (base === 'signed' && v[0] === '1') n -= 1n << BigInt(v.length); return n.toString();
  }
  function clockText(t, unit) { if (!unit) return String(t); const s = t * unit; if (!s) return '0'; for (const [u, k] of [['s', 1], ['ms', 1e-3], ['us', 1e-6], ['ns', 1e-9], ['ps', 1e-12]]) if (s >= k * .9999999) return +(s / k).toPrecision(6) + ' ' + u; return +(s / 1e-15).toPrecision(6) + ' fs' }

  function waveform(box, data) {
    const top = Math.min(...data.sig.map(s => s.depth)), rank = s => /^(clk|clock|ck)$/i.test(s.name) ? 0 : /^(rst|reset|rst_n|clr|clear)$/i.test(s.name) ? 1 : s.kind === 'reg' ? 2 : 3;
    const main = data.sig.filter(s => s.depth === top && s.kind !== 'integer').sort((a, b) => rank(a) - rank(b)), more = data.sig.length > main.length, end = Math.max(1, data.end);
    let all = !main.length, base = read('dlab-view').base || 'bin', per = 0, cur = null, rows = [], raf = 0; const H = 34, AX = 28;
    box.innerHTML = `<div class="bar wbar"><h2>Waveform</h2><button data-z="in" aria-label="Zoom in">+</button><button data-z="out" aria-label="Zoom out">−</button><button data-z="fit">Fit</button>
      <label>Numbers <select>${[['bin', 'Binary'], ['dec', 'Decimal'], ['signed', 'Signed'], ['hex', 'Hex']].map(([k, l]) => `<option value="${k}" ${k === base ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${more && main.length ? '<button data-all aria-pressed="false">Signals inside</button>' : ''}</div>
      <p class="cap" id="wt" aria-live="polite">Tap the waveform to read the values at that time.</p>
      <div class="wave"><div class="wn"></div><div class="ws" tabindex="0" role="img" aria-label="Waveform"><div class="wx"><canvas></canvas></div></div></div>`;
    const ws = $('.ws', box), wx = $('.wx', box), cv = $('canvas', box), names = $('.wn', box), g = cv.getContext('2d');
    const fit = () => ws.clientWidth / end;
    function list() {
      rows = []; let sc = null; for (const s of all ? data.sig : main) { if (all && s.scope !== sc) rows.push({ head: sc = s.scope }); rows.push(s) }
      names.innerHTML = `<div class="ax">Time</div>` + rows.map(s => s.head ? `<div class="hd">${esc(s.head)}</div>` : `<div><span>${esc(s.name)}</span><b></b></div>`).join(''); size() }
    function size(keep = null) {
      const f = fit(); if (!per || per < f) per = f; per = Math.min(per, 2e6 / end, Math.max(f, 60));
      wx.style.width = Math.max(ws.clientWidth, end * per) + 'px'; wx.style.height = AX + rows.length * H + 'px'; if (keep) ws.scrollLeft = keep.t * per - keep.x; paint() }
    function paint() { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    function draw() {
      if (!box.isConnected) return; const W = ws.clientWidth, T = AX + rows.length * H, d = devicePixelRatio || 1, off = ws.scrollLeft, css = getComputedStyle(ws), col = n => css.getPropertyValue(n).trim();
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(T * d)) { cv.width = Math.round(W * d); cv.height = Math.round(T * d); cv.style.width = W + 'px'; cv.style.height = T + 'px' }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, T); g.font = '13px "JetBrains Mono",monospace'; g.textBaseline = 'middle'; g.lineWidth = 1.5;
      const X = t => t * per - off, t0 = off / per, t1 = Math.min(end, (off + W) / per);
      let step = 10 ** Math.ceil(Math.log10(90 / per)); if (step * per > 220) step /= 2; if (step * per > 220) step /= 2.5; step = Math.max(1, Math.round(step));
      g.fillStyle = col('--dim'); g.strokeStyle = col('--grid');
      for (let t = Math.floor(t0 / step) * step; t <= t1; t += step) { const x = Math.round(X(t)) + .5; g.beginPath(); g.moveTo(x, AX - 6); g.lineTo(x, T); g.stroke(); const s = clockText(t, data.unit); if (x + g.measureText(s).width + 4 < W) g.fillText(s, x + 3, 12) }
      rows.forEach((s, r) => { if (s.head) return; const y = AX + r * H, hi = y + 7, lo = y + H - 7, mid = y + H / 2, h = s.ch; let i = Math.max(0, at(h, t0)), busy = -9;
        for (; i < h.t.length && h.t[i] <= t1; i++) { const v = h.v[i], a = X(h.t[i]), b = X(i + 1 < h.t.length ? h.t[i + 1] : end), bad = /[xz]/.test(v), c = col(bad ? '--bad' : r % 1 ? '' : s.kind === 'reg' ? '--in' : '--out');
          if (b - a < 1.5 && i + 1 < h.t.length) { if (a - busy >= 1) { g.fillStyle = c; g.fillRect(a, hi, 1.5, lo - hi); busy = a } continue }
          const l = Math.max(a, -4), e = Math.min(b, W + 4); g.strokeStyle = g.fillStyle = c; g.beginPath();
          if (s.w > 1) { g.moveTo(l, mid); g.lineTo(l + 3, hi); g.lineTo(e - 3, hi); g.lineTo(e, mid); g.lineTo(e - 3, lo); g.lineTo(l + 3, lo); g.closePath(); g.stroke(); const n = show(v, base), m = g.measureText(n).width; if (m + 10 < e - l) { g.fillStyle = col('--text'); g.fillText(n, (l + e - m) / 2, mid + 1) } }
          else { const yy = v === '1' ? hi : v === '0' ? lo : mid; if (i && a >= -4) { const p = h.v[i - 1]; g.moveTo(a, p === '1' ? hi : p === '0' ? lo : mid); g.lineTo(a, yy) } else g.moveTo(l, yy); g.lineTo(e, yy); g.stroke(); if (v === '1') { g.globalAlpha = .14; g.fillRect(l, hi, e - l, lo - hi); g.globalAlpha = 1 } if (bad && e - l > 14) g.fillText(v, (l + e) / 2 - 4, mid - 7) } } });
      if (cur != null) { const x = X(cur); g.strokeStyle = col('--cur'); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, T); g.stroke() }
    }
    function values() { $$(':scope>div', names).slice(1).forEach((el, r) => { const s = rows[r]; if (!s.head) $('b', el).textContent = cur == null ? '' : show(s.ch.v[at(s.ch, cur)], base) }); if (cur != null) $('#wt', box).textContent = 'Values at ' + clockText(cur, data.unit) + '. Use the arrow keys to jump to the next change.' }
    const mark = t => { cur = Math.min(end, Math.max(0, t)); const x = cur * per; if (x < ws.scrollLeft || x > ws.scrollLeft + ws.clientWidth) ws.scrollLeft = x - ws.clientWidth / 2; values(); paint() };
    ws.onclick = e => { let t = (e.clientX - ws.getBoundingClientRect().left + ws.scrollLeft) / per, best = Math.round(t); // snaps to a nearby change
      let near = 7 / per; for (const s of rows) if (!s.head) { const i = at(s.ch, t); for (const j of [i, i + 1]) if (j >= 0 && j < s.ch.t.length && Math.abs(s.ch.t[j] - t) < near) { near = Math.abs(s.ch.t[j] - t); best = s.ch.t[j] } } mark(best) };
    ws.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); let b = d > 0 ? end : 0; const c = cur ?? 0;
      for (const s of rows) if (!s.head) { const i = at(s.ch, c), j = d > 0 ? i + 1 : s.ch.t[i] < c ? i : i - 1, t = s.ch.t[j]; if (t != null && (d > 0 ? t > c && t < b : t < c && t > b)) b = t } mark(b) };
    const zoom = (k, x = ws.clientWidth / 2) => { const t = (ws.scrollLeft + x) / per; per *= k; size({ t, x }) };
    ws.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : .8, e.clientX - ws.getBoundingClientRect().left) }, { passive: false });
    ws.onscroll = paint;
    $$('[data-z]', box).forEach(b => b.onclick = () => { if (b.dataset.z === 'fit') { per = 0; size() } else { const c = cur != null && cur * per >= ws.scrollLeft && cur * per <= ws.scrollLeft + ws.clientWidth ? cur * per - ws.scrollLeft : undefined; zoom(b.dataset.z === 'in' ? 1.7 : 1 / 1.7, c) } });
    $('select', box).onchange = e => { base = e.target.value; write('dlab-view', { base }); values(); paint() };
    if ($('[data-all]', box)) $('[data-all]', box).onclick = e => { all = !all; e.currentTarget.setAttribute('aria-pressed', all); list(); values() };
    let last = 0; new ResizeObserver(() => { const n = ws.clientWidth; if (n && n !== last) { last = n; size() } }).observe(ws); list();
    matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint); document.fonts?.ready.then(paint);
  }

  /* ---------- share link: the code itself is inside the link ---------- */
  const b64 = u => btoa(Array.from(u, c => String.fromCharCode(c)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const pipe = (u, s) => new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer().then(a => new Uint8Array(a));
  const pack = async o => b64(await pipe(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')));
  const unpack = async s => { const o = JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))); if (typeof o.d !== 'string' || typeof o.t !== 'string') throw 0; return o };

  /* ---------- page ---------- */
  let ed = {}, code = { d: '', t: '' }, key = 'mine', saver = 0, run = 0;
  function keep() { clearTimeout(saver); saver = setTimeout(save, 400) }
  function save() { clearTimeout(saver); const all = read('dlab-code'), o = original(key); if (code.d === o[0] && code.t === o[1]) delete all[key]; else all[key] = { ...code, at: Date.now() };
    Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(40).forEach(k => delete all[k]); write('dlab-code', all) }
  addEventListener('pagehide', () => { if (saver) save() });

  async function open(main, path) {
    if (saver) save(); const parts = path.split('/').slice(1); let shared = null;
    if (parts[0] === 'share') try { shared = await unpack(parts[1]) } catch (e) { shared = false }
    key = ['code', 'try'].includes(parts[0]) && topicOf(parts[1]) ? (parts[0] === 'code' ? `code/${parts[1]}/${STYLE[parts[2]] ? parts[2] : 'b'}` : `try/${parts[1]}`) : shared ? 'shared' : 'mine';
    const [kind, id, st] = key.split('/'), t = topicOf(id), old = read('dlab-code')[key], o = original(key), solved = read('dlab-solved');
    code = shared ? { d: shared.d, t: shared.t } : old ? { d: old.d, t: old.t } : { d: o[0], t: o[1] };
    document.title = 'Verilog playground · Digital Logic Lab'; halt(); const me = ++run;
    main.innerHTML = `<section class="wrap play"><h1>Verilog playground</h1><p class="lead">Write Verilog, press Run and see the output and the waveform. Nothing to install.</p>
      <div class="bar"><label for="pt">Code</label><select id="pt"><option value="">${shared ? 'Shared code' : 'My own code'}</option>${[2, 3, 4, 5].map(u => `<optgroup label="${{ 2: 'Combinational logic', 3: 'Sequential logic', 4: 'Registers and counters', 5: 'Memory, PLDs and codes' }[u]}">${TOPICS.filter(x => x.u === u || +x.u === u).map(x => `<option value="${x.id}" ${x.id === id ? 'selected' : ''}>${solved[x.id] ? '✓ ' : ''}${esc(x.t)}</option>`).join('')}</optgroup>`).join('')}</select>
        ${t ? `<div class="seg" role="group" aria-label="What to open">${[...Object.entries(STYLE), ['try', 'Practice']].map(([k, l]) => `<button data-k="${k}" aria-pressed="${kind === 'try' ? k === 'try' : k === st}">${l}</button>`).join('')}</div>` : ''}</div>
      ${kind === 'try' ? `<p class="task">Write the <b>${esc(t.t)}</b> yourself, then press Check my answer. The design below is empty on purpose. Need help? <a href="#${t.id}" data-tab="learn">Read the lesson</a> or <a href="#playground/code/${t.id}/d">see the working code</a>.</p>` : shared ? '<p class="task">Someone shared this code with you. Read it, then press Run. Your changes stay with you.</p>' : ''}${shared === false ? '<p class="task">This link is broken or incomplete, so here is your own code.</p>' : ''}
      <div class="seg etabs" role="group" aria-label="File"><button data-e="d" aria-pressed="true">Design</button><button data-e="t" aria-pressed="false">Testbench</button></div>
      <div class="eds" data-on="d"><div class="ed" data-f="d"><b>Design</b><div></div></div><div class="ed" data-f="t"><b>Testbench</b><div></div></div></div>
      <div class="bar acts2">${kind === 'try' ? '<button class="red" id="pcheck">Check my answer</button><button class="btn" id="prun">Run testbench</button>' : '<button class="red" id="prun">Run</button>'}<button class="btn" id="pstop" hidden>Stop</button><button class="btn" id="pshare">Share</button><button class="btn" id="preset">Start again</button><span id="pst" role="status"></span></div>
      <div id="pout"></div><p class="cap foot">Runs <a href="https://steveicarus.github.io/iverilog/" target="_blank" rel="noopener">Icarus Verilog</a> 12 (<a href="sim/COPYING.txt">GPL</a>, <a href="sim/NOTICE.txt">notice</a>) inside your browser. Your code is not sent to any server. Ctrl + Enter also runs it.</p></section>`;
    const say = m => $('#pst').textContent = m, go = (a, b) => location.hash = 'playground' + (a ? `/${a}/${b}` : '');
    $('#pt').onchange = e => { save(); e.target.value ? go('code', e.target.value + '/' + (STYLE[st] ? st : 'd')) : go() };
    $$('[data-k]').forEach(b => b.onclick = () => { save(); b.dataset.k === 'try' ? go('try', id) : go('code', id + '/' + b.dataset.k) });
    const tab = f => { $('.eds').dataset.on = f; $$('[data-e]').forEach(b => b.setAttribute('aria-pressed', b.dataset.e === f)) };
    $$('[data-e]').forEach(b => b.onclick = () => tab(b.dataset.e));
    $('#pshare').onclick = async () => { let link; try { link = location.origin + location.pathname + '#playground/share/' + await pack(code) } catch (e) { return say('This browser cannot make a share link.') }
      if (link.length > 16000) return say('This code is too long for a link.');
      try { await navigator.clipboard.writeText(link); say('Link copied. Anyone who opens it gets this code.') } catch (e) { $('#pout').innerHTML = `<h2>Share link</h2><input class="link" readonly aria-label="Share link" value="${esc(link)}">`; $('.link').select(); say('Copy the link below.') } };
    let sure = 0; $('#preset').onclick = e => { const b = e.currentTarget; if (Date.now() - sure > 5000) { sure = Date.now(); b.textContent = 'Yes, erase my changes'; setTimeout(() => { if (b.isConnected) b.textContent = 'Start again' }, 5000); return }
      sure = 0; b.textContent = 'Start again'; ed.d?.set(o[0]); ed.t?.set(o[1]); code = { d: o[0], t: o[1] }; save(); $('#pout').innerHTML = ''; say('') };
    const onRun = () => (kind === 'try' ? $('#pcheck') : $('#prun')).click();

    const bare = c => plain(c).replace(/\s+/g, ''), empty = () => { if (kind !== 'try' || bare(code.d) !== bare(o[0])) return false;
      say(''); put(`<p class="verdict bad">Your design is still empty.</p><p class="task">Write the logic where it says "your code here". Until then ${s2(t.sim.out.map(x => x[0]))} would only show z, which means nothing drives the output.</p><div class="bar"><a class="btn" href="#playground/code/${t.id}/d">See the working code</a><a class="btn" href="#${t.id}" data-tab="learn">Read the lesson</a></div>`, []); return true };
    /* results */
    const working = on => { $$('#prun,#pcheck').forEach(b => b.disabled = on); $('#pstop').hidden = !on; if (on) { say(sim ? 'Running…' : 'Loading the simulator (first time only)…'); $('#pout').innerHTML = ''; ed.d?.marks([]); ed.t?.marks([]) } };
    const listed = (l, title) => l.length ? `<h2>${title}</h2>` + Tables.text('prb', ['Where', 'Problem'], l.map(p => [p.line && p.file !== 'c' ? `<button data-go="${p.file}.${p.line}">${LABEL[p.file]}, line ${p.line}</button>` : p.file ? `<b>${LABEL[p.file]}</b>` : '<b>Project</b>', `<p>${esc(p.say)}</p>${p.raw && !p.raw.includes(p.say) ? `<small>Compiler: <code>${esc(p.raw)}</code></small>` : ''}`])) : '';
    function put(html, l) { $('#pout').innerHTML = html; for (const f of 'dt') ed[f]?.marks(l.filter(p => p.file === f));
      $$('[data-go]').forEach(b => b.onclick = () => { const [f, n] = b.dataset.go.split('.'); tab(f); ed[f].go(+n) }) }
    async function job(fn) { const mine = me; save(); working(true); try { await fn(() => mine === run) } catch (e) { if (mine === run) { say(''); put(`<p class="verdict bad">${esc(e.message)}</p>`, []) } } if (mine === run) working(false) }
    const failed = r => { if (r.stopped) { say('Stopped.'); return true }
      if (r.compile.exitCode === 124 || r.sim?.timedOut) { say(''); put(`<p class="verdict bad">Stopped after ${WAIT / 1000} seconds. The simulation never ended. Check for a loop without any delay, and for a missing $finish.</p>`, []); return true }
      const l = problems(r.compile.stderr, code); if (!r.sim) { const n = l.filter(p => !p.warn).length; say(''); put(`<p class="verdict bad">Not running yet. ${n > 1 ? `Fix these ${n} problems` : 'Fix this problem'}.</p>${listed(l, 'What to fix')}`, l); return true } return false };
    $('#prun').onclick = () => empty() || job(async now => {
      const both = plain(code.d) + '\n' + plain(code.t), files = { 'design.v': code.d }; if (code.t.trim()) files['testbench.v'] = code.t;
      const endless = /\bforever\b|\balways\s*(begin\s*)?#/.test(both) && !/\$(finish|stop)\b/.test(both), dump = !/\$dumpvars\b/.test(both);
      if (endless || dump) files['zz_helper.v'] = `module dlab_helper;\ninitial begin ${/\$dumpfile\b/.test(both) ? '' : '$dumpfile("wave.vcd");'} ${dump ? '$dumpvars;' : ''} ${endless ? `#${LIMIT} $finish;` : ''} end\nendmodule\n`;
      const noModule = !/\bmodule\b/.test(both); const r = await simulate(files); if (!now()) return;
      if (noModule) { say(''); return put('<p class="verdict bad">There is no module to run yet. Write a module and a testbench.</p>', []) }
      if (failed(r)) return;
      const l = problems(r.compile.stderr, code), wave = Object.entries(r.files).find(([n]) => /\.vcd$/i.test(n)) || Object.entries(r.files).find(([, b]) => new TextDecoder().decode(b.slice(0, 5)) === '$date');
      let data = null, big = false; if (wave) { big = wave[1].length > 3e7; if (!big) data = vcd(new TextDecoder().decode(wave[1])); if (data && !/`timescale\b/.test(both)) data.unit = 0 }
      let out = (r.sim.stdout + (r.sim.stderr ? '\n' + r.sim.stderr : '')).split('\n').filter(x => !/^VCD (info|warning)|zz_helper\.v:\d+: \$finish|^\S+\.v:\d+: \$(finish|stop) called/.test(x)).join('\n').trimEnd(); const cut = out.length > 60000; if (cut) out = out.slice(0, 60000);
      const top = data?.sig.length ? Math.min(...data.sig.map(q => q.depth)) : 0, dead = (data?.sig || []).filter(q => q.depth === top && q.kind === 'wire' && q.ch.v.length && q.ch.v.every(v => /^z+$/.test(v))).map(q => q.name);
      const zNote = dead.length && code.t.trim() ? `<p class="verdict bad">${esc(s2(dead))} ${dead.length > 1 ? 'have' : 'has'} no value (z).</p><p class="task">z means nothing drives the signal. Give ${dead.length > 1 ? 'these outputs' : 'this output'} a value in the design, for example with assign, and check that the port is connected in the testbench.</p>` : '';
      const xNote = /=[01z]*x/.test(out) ? '<p class="cap">x means unknown: the signal has no value yet. This is normal before the first clock edge, write or reset.</p>' : '';
      const tbs = (data?.sig || []).filter(q => q.depth === top), ts = both.match(/`timescale\s+(\d+\s*\w+)\s*\/\s*(\d+\s*\w+)/), same = ts && ts[1].replace(/\s/g, '') === ts[2].replace(/\s/g, '') && ts[1].match(/^1\s*(\w+)/);
      const asTable = Tables.parse(out).some(b => b.rows) ? Tables.output(out, { inputs: tbs.filter(q => q.kind === 'reg').map(q => q.name), outputs: tbs.filter(q => q.kind === 'wire').map(q => q.name), unit: same ? same[1] : '' }) : '';
      say('Done.'); const moved = data && data.sig.some(s => s.ch.t.length > 1);
      put(`${zNote}${endless ? `<p class="task">Your testbench has no $finish, so the run was stopped at time ${LIMIT}. Add <code>$finish;</code> where it should end.</p>` : ''}${listed(l, 'Warnings')}<div id="wv"></div>${big ? '<p class="task">The waveform is too large to show. Make the simulation shorter.</p>' : !moved ? `<p class="task">${code.t.trim() ? 'No signal changed during this run, so there is no waveform. Give your inputs some values with delays, like #10 a = 1;' : 'There is no testbench, so nothing drives your inputs. Write one in the Testbench box.'}</p>` : ''}
        <div class="bar obar"><h2>Output</h2>${asTable ? '<div class="seg" role="group" aria-label="Show output as"><button data-o="t" aria-pressed="true">Table</button><button data-o="p" aria-pressed="false">Plain text</button></div>' : ''}</div>${out ? `${xNote}<div id="ot">${asTable || `<pre class="con" tabindex="0">${esc(out)}</pre>`}</div>${asTable ? `<pre class="con" id="op" tabindex="0" hidden>${esc(out)}</pre>` : ''}` : '<p class="empty">Nothing was printed. Use $display or $monitor in the testbench to print values.</p>'}${cut ? '<p class="cap">Only the first part is shown.</p>' : ''}`, l);
      $$('[data-o]').forEach(b => b.onclick = () => { const t = b.dataset.o === 't'; $('#ot').hidden = !t; $('#op').hidden = t; $$('[data-o]').forEach(z => z.setAttribute('aria-pressed', z === b)) });
      if (moved) waveform($('#wv'), data);
      $('#pout').scrollIntoView({ block: 'nearest' });
    });
    if ($('#pcheck')) $('#pcheck').onclick = () => empty() || job(async now => {
      const T = tests(t), s = t.sim, r = await simulate({ 'design.v': code.d, 'check.v': T.code }, { top: 'dlab_check' }); if (!now()) return; if (failed(r)) return;
      const l = problems(r.compile.stderr, code).filter(p => p.file !== 'c'), e = r.sim.stdout.match(/^@E (\d+)/m); say('');
      if (!e) return put('<p class="verdict bad">The tests did not finish. Remove $finish or $stop from your design.</p>' + listed(l, 'Warnings'), l);
      if (e[1] === '0') { const d = read('dlab-solved'); d[t.id] = 1; write('dlab-solved', d); return put(`<p class="verdict good">Correct! All ${T.total} tests passed.</p>${listed(l, 'Warnings')}<div class="bar"><a class="btn" href="#playground/code/${t.id}/b">Compare with our code</a>${(n => n ? `<a class="btn" href="#playground/try/${n.id}">Next: ${esc(n.t)}</a>` : '')(TOPICS[TOPICS.indexOf(t) + 1])}</div>`, l) }
      const bin = (v, n) => Number(v).toString(2).padStart(n, 0), bad = [...r.sim.stdout.matchAll(/^@F (-?\d+) (.*)$/gm)].map(m => [+m[1], m[2].trim().split(' ')]);
      put(`<p class="verdict bad">Not correct yet. ${e[1]} of ${T.total} tests failed.</p>${listed(l, 'Warnings')}<h2>First wrong result${bad.length > 1 ? 's' : ''}</h2>${Tables.values({ label: 'Wrong results', groups: [...(s.seq ? [['', 1]] : []), [s.in.length > 1 ? 'Inputs' : 'Input', s.in.length], ...s.out.map(x => [x[0], 2])], cut: s.in.length + (s.seq ? 1 : 0),
          head: [...(s.seq ? ['Step'] : []), ...s.in.map(x => x[0]), ...s.out.flatMap(() => ['Expected', 'Yours'])],
          rows: bad.map(([n, got]) => { const want = n < 0 ? s.f(Object.fromEntries(s.in.map(x => [x[0], 0])), s.s0) : T.want[n]; return [...(s.seq ? [n < 0 ? 'After reset' : ' ' + (n + 1)] : []), ...s.in.map(([k, b]) => n < 0 ? bin(0, b) : bin(T.vec[n][k], b)), ...s.out.flatMap(([, b], j) => { const y = bin(want[j], b); return [y, got[j] === y ? y : got[j] + ' ✕'] })] }) })}
        <p class="cap">${/[xz]/.test(bad.map(b => b[1]).join('')) ? 'x or z means the output was never given a value.' : s.seq && !s.level ? 'Each step is one clock pulse. The outputs are read after it.' : ''}</p>`, l);
    });
    $('#pstop').onclick = halt;

    try { const { editor } = await import('./sim/editor.js'); if (me !== run) return;
      for (const [f, l] of [['d', 'Design code'], ['t', 'Testbench code']]) ed[f] = editor($(`[data-f=${f}]>div`), code[f], l, v => { code[f] = v; keep() }, onRun) }
    catch (e) { if (me !== run) return; ed = {}; for (const f of 'dt') { const a = document.createElement('textarea'); a.value = code[f]; a.spellcheck = false; a.setAttribute('aria-label', LABEL[f] + ' code'); a.oninput = () => { code[f] = a.value; keep() }; $(`[data-f=${f}]>div`).append(a); ed[f] = { set: v => a.value = v, marks() {}, go() { a.focus() } } } }
    engine().catch(() => {});   // ready before the first Run
  }
  return { open, close() { if (saver) save(); run++; if (sim) halt() } };
})();
