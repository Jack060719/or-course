/* 各節講義共用：章節列、固定題目欄、填空對答案、自評、圖。頁面只要寫 HTML 屬性，不必寫程式。 */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PAGE = document.body.dataset.page;

if (window.renderMathInElement) renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }] });
// 公式太寬時先縮小（最小 78%），仍太寬才左右捲
function fit() {
  $$('.katex-display').forEach(d => {
    d.style.fontSize = ''; if (!d.clientWidth) return;
    const r = d.clientWidth / d.scrollWidth; if (r < 1) d.style.fontSize = Math.max(.78, r * .98) + 'em';
    d.classList.toggle('over', d.scrollWidth > d.clientWidth + 1);
  });
}
addEventListener('resize', fit); document.fonts?.ready.then(fit); document.addEventListener('toggle', fit, true);

/* ---------- 紀錄（只存在這台裝置） ---------- */
const KEY = 'or-lesson-' + PAGE; let S = { t: {}, m: {}, v: {}, at: '', all: false };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY))); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} paint(); };

/* ---------- 填空與選擇 ---------- */
const num = x => {
  x = x.trim().replace(/[０-９．／－]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[,，\s]/g, '').replace('−', '-');
  if (!/^-?[\d.]+(\/[\d.]+)?$/.test(x)) return NaN;
  const [a, b] = x.split('/'); return b === undefined ? +a : a / b;
};
const same = (x, a) => Math.abs(num(x) - num(a)) < .006;
const tasks = $$('.task').map((t, i) => {
  const id = (t.closest('[id]')?.id || 't') + '-' + i, ins = $$('.in', t), ops = $$('.op', t), con = t.nextElementSibling?.matches('.concept') ? t.nextElementSibling : null;
  // data-a 可寫 "2|3"：同一組（data-g）的格子順序可以對調，但不能重複
  const right = el => {
    if (el.tagName === 'SELECT') return el.value === el.dataset.a;
    if (!el.dataset.a.split('|').some(a => same(el.value, a))) return false;
    return !el.dataset.g || !ins.some(o => o !== el && o.dataset.g === el.dataset.g && num(o.value) === num(el.value));
  };
  const fb = (ok, s) => { const f = $('.fb', t); f.className = 'fb ' + (ok ? 'good' : 'bad'); f.textContent = s; };
  const fill = () => {
    const used = {};
    ins.forEach(el => { const A = el.dataset.a.split('|'), k = el.dataset.g; el.value = k ? A[used[k] = (used[k] ?? -1) + 1] : A[0]; el.classList.remove('bad'); el.classList.add('good'); });
    ops.forEach(o => { o.classList.remove('bad'); if (o.dataset.ok === '1') o.classList.add('good'); });
  };
  const open = () => { if (con) { con.hidden = false; fit(); } };
  const finish = how => { S.t[id] = how; open(); save(); };
  const check = () => {
    ins.forEach(el => { el.classList.toggle('good', right(el)); el.classList.toggle('bad', !right(el)); });
    const bad = ins.filter(el => !right(el));
    if (!bad.length) { fb(1, '全對。' + (con ? '往下看完整寫法和原因。' : '')); finish('ok'); }
    else fb(0, `還有 ${bad.length} 格要改。第一個：${bad[0].dataset.h}`);
  };
  const chk = $('.chk', t); if (chk) { chk.onclick = check; ins.forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') check(); })); }
  ops.forEach(o => o.onclick = () => { const ok = o.dataset.ok === '1'; o.classList.add(ok ? 'good' : 'bad'); fb(ok, o.dataset.h); if (ok) finish('ok'); });
  $('.show', t).onclick = () => { fill(); fb(1, '答案已填上。' + (con ? '往下看完整寫法和原因。' : '')); finish('seen'); };
  if (S.t[id]) { fill(); open(); }
  return { id, el: t };
});

/* ---------- 紙筆題自評 ---------- */
const marks = $$('.q[id]').map(q => {
  const d = [...q.children].filter(e => e.tagName === 'DETAILS').pop(), id = q.id; if (!d) return null;
  const bar = document.createElement('div'); bar.className = 'mark';
  bar.innerHTML = '<span>對完答案：</span><button class="y" aria-pressed="false">我會了</button><button class="n" aria-pressed="false">要再練</button>'; d.append(bar);
  const show = () => { const v = S.m[id]; q.classList.toggle('ok', v === 1); q.classList.toggle('redo', v === 0); [['.y', 1], ['.n', 0]].forEach(([s, k]) => { $(s, bar).classList.toggle('on', v === k); $(s, bar).setAttribute('aria-pressed', v === k); }); };
  const set = v => { if (S.m[id] === v) delete S.m[id]; else S.m[id] = v; show(); save(); };
  $('.y', bar).onclick = () => set(1); $('.n', bar).onclick = () => set(0); show();
  return { id, el: q };
}).filter(Boolean);

/* ---------- 位置與進度 ---------- */
const chips = $$('.chips a'), secs = chips.map(a => $(a.getAttribute('href'))); let cur = 0;
const index = (els, y) => { let i = 0; els.forEach((e, j) => { if (e.getBoundingClientRect().top <= y) i = j; }); return i; };
function paint() {
  chips.forEach((a, i) => {
    const t = tasks.filter(x => secs[i].contains(x.el)), m = marks.filter(x => secs[i].contains(x.el));
    const all = t.length + m.length ? t.every(x => S.t[x.id]) && m.every(x => S.m[x.id] === 1) : !!S.v[secs[i].id] && i !== cur;
    a.classList.toggle('cur', i === cur); a.classList.toggle('done', all); a.classList.toggle('redo', m.some(x => S.m[x.id] === 0));
    i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  });
  const L = $('.todo-list'); if (L) { const r = marks.filter(x => S.m[x.id] === 0); L.innerHTML = r.length ? '<strong>你標記要再練的：</strong>' + r.map(x => `<a href="#${x.id}">${$('.qh', x.el).firstChild.textContent.trim()}</a>`).join('、') : ''; }
  splits.forEach(s => s.paint());
}
const splits = $$('.split').map(sp => {
  const pin = $('.pin', sp), st = $$('.st', sp), links = $$('.steps a', sp), rows = $$('.mr[data-s]', pin), ids = st.map(s => s.dataset.s); let k = -1; const subs = [];
  // 固定欄不先洩漏答案：那一步的填空做完，才顯示結果
  const did = i => tasks.filter(x => st[i].contains(x.el)).every(x => S.t[x.id]);
  const o = {
    subs, ids, did,
    open: i => i >= 0 && (i < k || (i === k && did(i))),
    paint() { rows.forEach(r => { const j = ids.indexOf(r.dataset.s); r.classList.toggle('todo', !('keep' in r.dataset) && j >= 0 && !did(j)); }); subs.forEach(f => f(k)); links.forEach((a, i) => { const t = tasks.filter(x => st[i].contains(x.el)); a.classList.toggle('cur', i === k); a.classList.toggle('done', t.length ? t.every(x => S.t[x.id]) : i < k); i === k ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); }); },
    go(i) {
      if (i === k) return; k = i;
      pin.className = 'pin ' + (st[i].dataset.hot || '').split(' ').filter(Boolean).map(h => 'hot-' + h).join(' ');
      rows.forEach(r => { const j = ids.indexOf(r.dataset.s); r.classList.toggle('wait', j > i && !('keep' in r.dataset)); r.classList.toggle('new', j === i); });
      $$('.mdl', pin).forEach(m => m.classList.toggle('none', !$('.mr:not(.wait)', m))); const e = $('.empty', pin); if (e) e.hidden = !!$('.mr:not(.wait)', pin);
      $$('.shift [data-t]', pin).forEach(c => c.classList.toggle('col', (st[i].dataset.t || '').split(' ').includes(c.dataset.t)));
      o.paint();
    },
    spy() { if (sp.offsetParent) o.go(index(st, innerHeight * .4)); }
  };
  return o;
});
function spy() {
  splits.forEach(s => s.spy()); if (!S.all) return;
  let i = index(secs, innerHeight * .35); if (scrollY > 50 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2) i = secs.length - 1;
  if (i !== cur) { cur = i; S.v[secs[i].id] = 1; save(); }
}
// 一次顯示一段；「整頁顯示」時全部展開
function show(i, target) {
  cur = i; S.at = secs[i].id; S.v[S.at] = 1; document.body.classList.toggle('paged', !S.all);
  secs.forEach((s, j) => s.classList.toggle('on', j === i)); fit(); save();
  const t = target && target !== secs[i] ? target : S.all ? secs[i] : null;
  if (t) t.scrollIntoView({ behavior: 'instant' }); else if (target) scrollTo({ top: $('main').offsetTop - $('.chips').offsetHeight, behavior: 'instant' });
  spy();
}
function goHash() {
  const e = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))), i = e ? secs.findIndex(s => s.contains(e)) : -1;
  if (i >= 0) show(i, e); return i >= 0;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault();
  if (a.getAttribute('href') !== location.hash) history.pushState(0, '', a.getAttribute('href')); goHash();
});
addEventListener('popstate', () => goHash() || show(0));
secs.forEach((s, i) => { if (i < secs.length - 1) { const p = document.createElement('p'); p.className = 'nextsec'; p.innerHTML = `<a href="#${secs[i + 1].id}">下一段：${chips[i + 1].textContent} →</a>`; s.append(p); } });
const allBtn = $('#all'), label = () => { allBtn.textContent = S.all ? '一次一段' : '整頁顯示'; };
allBtn.onclick = () => { S.all = !S.all; label(); show(cur, secs[cur]); }; label();

/* ---------- 二變數 LP 的圖 ----------
   data-graph：x、y 範圍；cons [a1, a2, b, 方向, 出現的步驟]；c 目標；corner、iso 出現的步驟；z [最小, 最大, 起始, 間隔] */
const NS = 'http://www.w3.org/2000/svg', sub = n => n % 1 ? (Math.abs(n * 3 - Math.round(n * 3)) < 1e-6 ? Math.round(n * 3) + '/3' : +n.toFixed(2)) : n;
$$('.graph').forEach(box => {
  const G = JSON.parse(box.dataset.graph), sp = splits[$$('.split').indexOf(box.closest('.split'))], at = s => sp.ids.indexOf(s);
  const P = 26, W = 330, u = (W - P - 12) / (G.x[1] - G.x[0]), H = u * (G.y[1] - G.y[0]) + P + 12, X = x => P + x * u, Y = y => H - P - y * u;
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', box.dataset.alt); box.prepend(svg);
  const val = (c, p) => c[0] * p[0] + c[1] * p[1], ok = (c, p) => c[3] === '<=' ? val(c, p) <= c[2] + 1e-9 : val(c, p) >= c[2] - 1e-9;
  const clip = (poly, c) => { const s = c[3] === '<=' ? 1 : -1, f = p => s * (val(c, p) - c[2]), out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a <= 1e-9) out.push(p); if (a * b < -1e-12) { const t = a / (a - b); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } }); return out; };
  const seg = (a, b, k) => { const r = []; const add = (x, y) => { if (x >= -1e-9 && y >= -1e-9 && x <= G.x[1] + 1e-9 && y <= G.y[1] + 1e-9 && !r.some(p => Math.hypot(p[0] - x, p[1] - y) < 1e-6)) r.push([x, y]); }; if (b) { add(0, k / b); add(G.x[1], (k - a * G.x[1]) / b); } if (a) { add(k / a, 0); add((k - b * G.y[1]) / a, G.y[1]); } return r; };
  const full = [[0, 0], [G.x[1], 0], [G.x[1], G.y[1]], [0, G.y[1]]], corners = G.corners, cv = corners.map(p => val(G.c, p)), best = G.dir === 'max' ? Math.max(...cv) : Math.min(...cv);
  let step = 0, z = G.z?.[2], pt = null; const tried = [];
  const line = (r, cls, st = '') => r.length > 1 ? `<line class="${cls}" style="${st}" x1="${X(r[0][0])}" y1="${Y(r[0][1])}" x2="${X(r[1][0])}" y2="${Y(r[1][1])}"/>` : '';
  const draw = () => {
    let h = ''; const on = G.cons.filter(c => sp.open(at(c[4])) || at(c[4]) < step);
    if (on.length) h += `<polygon class="feas" points="${on.reduce(clip, full).map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`;
    for (let i = 0; i <= G.x[1]; i++) h += line([[i, 0], [i, G.y[1]]], 'gl') + (i && i % 2 === 0 ? `<text x="${X(i)}" y="${H - 9}" text-anchor="middle">${i}</text>` : '');
    for (let i = 0; i <= G.y[1]; i++) h += line([[0, i], [G.x[1], i]], 'gl') + (i && i % 2 === 0 ? `<text x="${P - 7}" y="${Y(i) + 5}" text-anchor="end">${i}</text>` : '');
    h += line([[0, 0], [G.x[1], 0]], 'ax') + line([[0, 0], [0, G.y[1]]], 'ax') + `<text x="${W - 14}" y="${H - 9}" text-anchor="end">${(G.lab || ['x₁'])[0]}</text><text x="6" y="13">${(G.lab || [0, 'x₂'])[1]}</text>`;
    G.cons.forEach((c, i) => { if (on.includes(c)) h += line(seg(c[0], c[1], c[2]), 'ln', `stroke:var(--l${i + 1})`); });
    tried.forEach(p => h += `<circle class="try ${p[2] ? 'y' : 'n'}" cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5"/>`);
    if (G.iso && at(G.iso) <= step) {
      const r = seg(G.c[0], G.c[1], z); h += line(r, 'iso');
      if (r.length > 1 && (step > at(G.iso) || sp.did(at(G.iso)))) { const s = G.dir === 'max' ? 1 : -1, m = [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2], n = Math.hypot(...G.c), d = [s * G.c[0] / n * 34, s * G.c[1] / n * 34], x = X(m[0]), y = Y(m[1]), a = Math.atan2(-d[1], d[0]), t = q => `${x + d[0] - 9 * Math.cos(a + q)} ${y - d[1] - 9 * Math.sin(a + q)}`; h += `<path class="arr" d="M${x} ${y} L${x + d[0]} ${y - d[1]} M${t(.5)} L${x + d[0]} ${y - d[1]} L${t(-.5)}"/>`; }
    }
    if (at(G.corner) <= step) corners.forEach(p => { h += `<circle class="cp" cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5"/><text x="${X(p[0]) + 8}" y="${Y(p[1]) - 7}">(${sub(p[0])}, ${sub(p[1])})</text>`; });
    // 單形法走過的點 [x, y, 走到這裡的步驟]
    if (G.path) {
      const w = G.path.filter(p => !p[2] || sp.open(at(p[2])) || at(p[2]) < step), e = w[w.length - 1];
      h += `<polyline class="walk" points="${w.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/><circle class="now" cx="${X(e[0])}" cy="${Y(e[1])}" r="8"/>`;
    }
    if (pt) h += `<circle class="sel" cx="${X(pt[0])}" cy="${Y(pt[1])}" r="8"/>`;
    svg.innerHTML = h;
  };
  // 推等值線
  const iso = $('.isoc', box.parentNode);
  if (iso) {
    const r = $('input', iso), say = () => {
      z = +r.value; $('output', iso).textContent = z; const d = (best - z) * (G.dir === 'max' ? 1 : -1), far = G.dir === 'max' ? '大' : '小';
      const bp = corners.filter((_, i) => Math.abs(cv[i] - best) < 1e-9).map(p => `(${sub(p[0])}, ${sub(p[1])})`).join('、');
      $('p', iso).textContent = Math.abs(d) < 1e-9 ? `只碰到 ${bp}。這是最後一刻，最佳值就是 ${best}。` : d > 0 ? `還碰得到可行域，z 可以再${far}一點。` : '已經完全離開可行域，這個 z 做不到。'; draw();
    };
    [r.min, r.max, r.value, r.step] = [G.z[0], G.z[1], G.z[2], G.z[3] || 1]; r.oninput = say; r.value = G.z[2]; say();
  }
  // 試點
  const T = $('.tryp', box.closest('.split'));
  if (T) {
    const a = $('.t1', T), b = $('.t2', T), upd = keep => {
      const p = [+a.value, +b.value], good = G.cons.every(c => ok(c, p)); pt = p;
      if (keep && !tried.some(q => q[0] === p[0] && q[1] === p[1])) tried.push([...p, good]);
      $('.o1', T).textContent = p[0]; $('.o2', T).textContent = p[1];
      $('.res', T).innerHTML = G.cons.map((c, i) => `<li>${G.names[i]}：${val(c, p)}（要 ${c[3] === '<=' ? '≤' : '≥'} ${c[2]}）<b class="${ok(c, p) ? 'y' : 'n'}">${ok(c, p) ? '✓' : '✗'}</b></li>`).join('');
      $('.verdict', T).textContent = good ? `可行，利潤 z = ${val(G.c, p)}。還能更高嗎？` : '不可行：有限制沒達到。'; draw();
    };
    a.oninput = b.oninput = () => upd(false); a.onchange = b.onchange = () => upd(true);
    $('.clr', T).onclick = () => { tried.length = 0; draw(); };
    svg.addEventListener('click', e => {
      if (step > 0) return; const m = svg.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m), s = v => Math.round(v * 2) / 2;
      a.value = Math.max(0, Math.min(G.x[1], s((q.x - P) / u))); b.value = Math.max(0, Math.min(G.y[1], s((H - P - q.y) / u))); upd(true);
    });
    upd(false);
  }
  sp.subs.push(i => { step = i; if (iso) iso.hidden = at(G.iso) > i; if (i > 0) pt = null; draw(); }); draw();
});

/* ---------- 固定欄的單形表：只顯示目前最新的一張 ---------- */
splits.forEach((o, i) => {
  const T = $$('.pin .tb', $$('.split')[i]); if (!T.length) return;
  const f = k => { let last = null; T.forEach(t => { const j = o.ids.indexOf(t.dataset.s); if (j < 0 || j < k || o.open(j)) last = t; }); T.forEach(t => t.hidden = t !== last); };
  o.subs.push(f); f(0);
});

/* ---------- 樞軸練習器：點一欄（進入）再點一列（離開） ---------- */
$$('.pivoter').forEach(box => {
  const D = JSON.parse(box.dataset.lps), gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const fr = s => { const [a, b = 1] = String(s).split('/').map(Number); return [a, b]; }, nz = (a, b) => { const g = gcd(a, b) || 1, s = b < 0 ? -1 : 1; return [s * a / g, s * b / g]; };
  const mul = (a, b) => nz(a[0] * b[0], a[1] * b[1]), sub2 = (a, b) => nz(a[0] * b[1] - b[0] * a[1], a[1] * b[1]), div = (a, b) => nz(a[0] * b[1], a[1] * b[0]), v = a => a[0] / a[1];
  const show1 = a => (a[0] < 0 ? '−' : '') + Math.abs(a[0]) + (a[1] > 1 ? '/' + a[1] : '');
  const neg = ([k, m]) => m[0] ? m[0] < 0 : k[0] < 0, name = n => n.length > 1 ? `<i>${n[0]}</i><sub>${n.slice(1)}</sub>` : `<i>${n}</i>`;
  const U = n => n[0] + '₀₁₂₃₄₅₆₇₈₉'[+n.slice(1)];
  let cur, hist, col;
  const load = i => { const d = D[i]; cur = { zl: d.zl, names: d.names, basis: [...d.basis], z: d.z.map(p => p.map(fr)), A: d.A.map(r => r.map(fr)) }; hist = []; col = null; draw(state()); };
  const state = () => {
    const R = cur.A.map(r => r[r.length - 1]);
    if (R.some(x => x[0] < 0)) return 'RHS 出現負數：現在的點不可行。退回上一步，檢查比值。';
    if (!cur.z.slice(0, -1).some(neg)) {
      const bad = cur.basis.some((b, i) => b[0] === 'a' && R[i][0] > 0);
      return bad ? '目標列沒有負的了，但人工變數還大於 0：無可行解。' : `目標列沒有負的了，停。${cur.zl} = ${show1(cur.z[cur.z.length - 1][0])}。`;
    }
    return '選進入變數：點一個欄名。';
  };
  box.innerHTML = `<p class="mixh">樞軸練習器</p><label>題目 <select class="in">${D.map((d, i) => `<option value="${i}">${d.name}</option>`).join('')}</select></label><div class="tw sxw"></div><p class="msg" aria-live="polite"></p><div class="acts"><button class="back">退回一步</button><button class="again">重來</button></div>`;
  const draw = msg => {
    const n = cur.names.length, rt = col === null ? null : cur.A.map(r => r[col][0] > 0 ? div(r[n], r[col]) : null);
    $('.sxw', box).innerHTML = `<table class="sx"><thead><tr><th>基變數</th>${cur.names.map((c, j) => `<th${j === col ? ' class="pc"' : ''}><button class="cb" data-j="${j}" aria-label="選 ${c} 進入">${name(c)}</button></th>`).join('')}<th>RHS</th><th>比值</th></tr></thead><tbody>${(cur.names.some(x => x[0] === 'a') ? [['：M', 1], ['：常數', 0]] : [['', 0]]).map(([lab, s]) => `<tr class="zr${lab && s ? ' M' : ''}"><th>${name(cur.zl)}${lab}</th>${cur.z.map((x, j) => `<td${j === col ? ' class="pc"' : ''}>${show1(x[s])}</td>`).join('')}<td></td></tr>`).join('')}${cur.A.map((r, i) => `<tr><th>${col === null ? name(cur.basis[i]) : `<button class="rb" data-i="${i}" aria-label="選 ${cur.basis[i]} 離開">${name(cur.basis[i])}</button>`}</th>${r.map((x, j) => `<td${j === col ? ' class="pc"' : ''}>${show1(x)}</td>`).join('')}<td class="rt">${rt ? (rt[i] ? show1(rt[i]) : '—') : ''}</td></tr>`).join('')}</tbody></table>`;
    $('.msg', box).textContent = msg; $('.back', box).disabled = !hist.length;
  };
  box.addEventListener('click', e => {
    const c = e.target.closest('.cb'), r = e.target.closest('.rb'), n = cur.names.length;
    if (c) {
      const j = +c.dataset.j; if (cur.basis.includes(cur.names[j])) { col = null; return draw(`${U(cur.names[j])} 已經是基變數，選別的。`); }
      col = j; const ok = cur.A.some(r => r[j][0] > 0);
      draw(!ok ? `${U(cur.names[j])} 這一欄沒有正數，沒有人會擋住它。${neg(cur.z[j]) ? '目標可以無限改善：無界。' : ''}` : (neg(cur.z[j]) ? '' : '注意：這一欄的目標列不是負的，換進來目標不會變好。') + `${U(cur.names[j])} 進入。看比值，再點離開變數（最左邊那一欄）。`);
    } else if (r) {
      const i = +r.dataset.i, j = col, p = cur.A[i][j]; if (!p[0]) return draw('這一格是 0，不能當樞軸。');
      const rt = cur.A.map(q => q[j][0] > 0 ? v(q[n]) / v(q[j]) : Infinity), a = U(cur.names[j]), b = U(cur.basis[i]), best = rt[i] <= Math.min(...rt) + 1e-9 && rt[i] < Infinity;
      hist.push(JSON.stringify(cur)); const P = cur.A[i].map(x => div(x, p)), zj = cur.z[j];
      cur.z = cur.z.map((x, q) => x.map((y, s) => sub2(y, mul(zj[s], P[q])))); cur.A = cur.A.map((row, q) => q === i ? P : row.map((x, s) => sub2(x, mul(row[j], P[s])))); cur.basis[i] = cur.names[j]; col = null;
      draw(`${a} 進入、${b} 離開。${best ? '' : '（比值不是最小的正比值）'}` + state());
    } else if (e.target.closest('.back')) { cur = JSON.parse(hist.pop()); col = null; draw(state()); } else if (e.target.closest('.again')) load($('select', box).value);
  });
  $('select', box).onchange = e => load(e.target.value); load(0);
});

/* ---------- W0-1 的果汁拉桿 ---------- */
$$('.mix').forEach(m => {
  const ro = $('.ro', m), rg = $('.rg', m), bar = $$('.bar', m); [ro.value, rg.value] = m.dataset.start.split(',');
  const draw = e => {
    let o = +ro.value, g = +rg.value;
    if (o + g > 100) { if (e?.target === rg) ro.value = o = 100 - g; else rg.value = g = 100 - o; }
    const a = 100 - o - g, z = 45 * o + 28 * a + 36 * g; let all = true;
    [[500 * o + 50 * a + 900 * g, 44000, 90000, '≥'], [85 * o + 105 * a + 60 * g, 9000, 10500, '≤'], [g, 30, 100, '≤']].forEach(([x, L, mx, op], i) => {
      const ok = op === '≥' ? x >= L : x <= L; all &&= ok; bar[i].className = 'bar ' + (ok ? 'ok' : 'no'); $('i', bar[i]).style.width = x / mx * 100 + '%';
      $('.bv', bar[i]).innerHTML = `${x}<small>（要 ${op} ${L}）</small><b>${ok ? '✓ ' + (x === L ? '剛好' : '成立') : '✗ 不成立'}</b>`;
    });
    $('.o', m).textContent = o + ' 公升'; $('.g', m).textContent = g + ' 公升'; $('.a', m).textContent = a + ' 公升'; $('.z', m).textContent = z;
    $('.so', m).style.width = o + '%'; $('.sa', m).style.width = a + '%'; $('.sg', m).style.width = g + '%';
    $('.verdict', m).textContent = all ? `可行，成本 ${z} 元。還能更低嗎？` : '還不可行：有要求沒達到。';
  };
  ro.oninput = rg.oninput = draw; draw();
});

$('#reset')?.addEventListener('click', () => { if (confirm('清除這一節所有作答和標記？')) { history.replaceState(0, '', location.pathname); localStorage.removeItem(KEY); location.reload(); } });
addEventListener('scroll', spy, { passive: true }); addEventListener('resize', spy);
goHash() || show(Math.max(0, secs.findIndex(s => s.id === S.at)));
