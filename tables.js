/* One table design for the whole site, like the function tables in a chip datasheet. */
const Tables = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // 0 is quiet, 1 stands out, x and z are red
  const val = v => { const s = String(v ?? ''); return /^[01]$/.test(s) ? `<b class="v${s}">${s}</b>` : /^[01xz]*[xz][01xz]*$| ✕$/.test(s) ? `<b class="vx">${s}</b>` : esc(s) };
  /* groups: [[label, number of columns], ...]; cut: first output column */
  function values({ groups, head, rows, cut = head.length, attr = () => '', label = '', tall }) {
    let edge = 0; const starts = new Set((groups || []).map(([, n]) => { const s = edge; edge += n; return s }).filter(Boolean)); if (!groups && cut < head.length) starts.add(cut);
    const c = i => [i >= cut ? 'out' : '', starts.has(i) ? 'edge' : ''].filter(Boolean).join(' ');
    return `<div class="ds-wrap ${tall ? 'tall' : ''} ${head.length > 8 ? 'slim' : ''}" tabindex="0" role="region" aria-label="${esc(label || 'Table')}"><table class="ds">${label ? `<caption class="sr">${esc(label)}</caption>` : ''}<thead>${groups ? `<tr class="grp">${groups.map(([l, n], i) => `<th colspan="${n}" scope="colgroup" class="${i ? 'edge' : ''}">${esc(l)}</th>`).join('')}</tr>` : ''}<tr>${head.map((h, i) => `<th scope="col" class="${c(i)}">${esc(h).replace(', ', ',<br>')}</th>`).join('')}</tr></thead><tbody>${rows.map((r, n) => `<tr ${attr(r, n)}>${r.map((v, i) => `<td class="${c(i)}">${val(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  /* equations, lined up on the = sign */
  function equations(list) {
    const rows = list.flatMap(e => e.split(/ {3,}(?=\d\d: )/)).map(e => {
      const p = e.match(/^([^=:]{1,30}):\s+(.+)$/), m = !p && e.match(/^(.{1,42}?)\s+(=|≈|≥|→)\s+(.+)$/);
      if (p) return `<tr><th scope="row">${esc(p[1])}</th><td class="rel"></td><td>${esc(p[2])}</td></tr>`;
      if (m && !(m[2] === '→' && /→/.test(m[3]))) return `<tr><th scope="row">${esc(m[1])}</th><td class="rel">${m[2]}</td><td>${esc(m[3])}</td></tr>`;
      return `<tr><td colspan="3">${esc(e)}</td></tr>` });
    return `<div class="ds-wrap"><table class="ds eqt"><tbody>${rows.join('')}</tbody></table></div>`;
  }
  /* solved example: question on top, one row per step */
  function example([q, ...steps]) {
    const lead = s => s.split(/[:=]/)[0].replace(/[\d₀-₉⁰-⁹]+/g, '').trim(), n = steps.length, end = n > 1 && lead(steps[n - 1]) !== lead(steps[n - 2]);
    return `<div class="ds-wrap"><table class="ds ext"><thead><tr><th colspan="2" scope="colgroup">${esc(q)}</th></tr></thead><tbody>${steps.map((s, i) => `<tr class="${end && i === n - 1 ? 'fin' : ''}"><th scope="row">${i + 1}</th><td>${esc(s)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  /* text tables: cells are ready-made HTML */
  const text = (cls, head, rows) => `<div class="ds-wrap"><table class="ds txt ${cls}"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-h="${head[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* simulator output: lines like "10  a=0 b=1 sum=1" become table rows, other lines stay text */
  function parse(out) {
    const blocks = []; let cur = null;
    for (const line of out.split('\n')) {
      const names = [], vals = []; const rest = line.replace(/([A-Za-z_][\w.$]*(?:\[[\d:]+\])?)\s*[=:]\s*(-?[0-9a-fA-FxXzZ]+(?:\.\d+)?)(?![\w])/g, (m, k, v) => { names.push(k); vals.push(v); return ' ' }).replace(/[|,;\t ]+/g, ' ').trim();
      const tm = rest.match(/^(?:at |time |t |@ ?)*(\d+)(?: ?[munpf]?s)?:?$/i); let row = null;
      if (names.length && (!rest || tm)) { let time = tm ? tm[1] : null; if (time === null && /^(t|time)$/i.test(names[0]) && names.length > 1) { names.shift(); time = vals.shift() } row = { key: names.join() + (time !== null), names, vals, time } }
      if (row) { if (cur?.key !== row.key) blocks.push(cur = { key: row.key, names, time: row.time !== null, rows: [] }); cur.rows.push(row) }
      else { if (!cur || cur.key) blocks.push(cur = { text: [] }); cur.text.push(line) }
    }
    return blocks.filter(b => b.rows || b.text.some(l => l.trim()));
  }
  function output(out, { inputs = [], outputs = [], unit = '' } = {}) {
    return parse(out).map(b => {
      if (b.text) return `<pre class="con" tabindex="0">${esc(b.text.join('\n').replace(/^\n+|\n+$/g, ''))}</pre>`;
      const known = b.names.every(n => inputs.includes(n) || outputs.includes(n)), order = known ? [...b.names.keys()].sort((x, y) => outputs.includes(b.names[x]) - outputs.includes(b.names[y]) || x - y) : [...b.names.keys()];
      const nin = known ? b.names.filter(n => inputs.includes(n)).length : 0, nout = b.names.length - nin, t = b.time ? 1 : 0;
      const groups = known ? [...(t ? [['', 1]] : []), ...(nin ? [[nin > 1 ? 'Inputs' : 'Input', nin]] : []), ...(nout ? [[nout > 1 ? 'Outputs' : 'Output', nout]] : [])] : null;
      return values({ groups, head: [...(t ? [unit ? `Time (${unit})` : 'Time'] : []), ...order.map(i => b.names[i])], cut: known ? t + nin : undefined, tall: b.rows.length > 14, label: 'Simulation output',
        rows: b.rows.map(r => [...(t ? [' ' + r.time] : []), ...order.map(i => r.vals[i])]) }) }).join('');
  }
  return { values, equations, example, text, output, parse };
})();
