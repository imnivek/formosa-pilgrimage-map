// 抽出 public/src 與 index.html 裡所有會顯示的中文字串，供翻譯字典使用
// 用法：node extract.mjs <專案根目錄> <輸出.json>
import fs from 'fs'; import path from 'path';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';

const root = process.argv[2], out = process.argv[3];
const HAN = /[㐀-鿿]/;
const files = [];
(function w(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== 'i18n') w(p); } else if (p.endsWith('.js')) files.push(p); } })(path.join(root, 'public/src'));

const items = new Map(); // src -> { src, where: [..], key }
const add = (src, file, line, key) => {
  if (!HAN.test(src.replace(/\{\d+\}/g, ''))) return;
  const s = src.trim(); if (!s) return;
  const it = items.get(s) || { src: s, where: [], key: key || '' };
  if (it.where.length < 3) it.where.push(`${file}:${line}`);
  if (!it.key && key) it.key = key;
  items.set(s, it);
};

for (const f of files) {
  const rel = path.relative(path.join(root, 'public/src'), f);
  if (rel === 'i18n.js') continue;
  const code = fs.readFileSync(f, 'utf8');
  const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true });
  const done = new WeakSet();

  // 把 a + b + `c${d}` 攤平成「文字與 {n} 佔位」的樣板
  const flat = (node, parts) => {
    if (node.type === 'BinaryExpression' && node.operator === '+') { flat(node.left, parts); flat(node.right, parts); }
    else if (node.type === 'Literal' && (typeof node.value === 'string' || typeof node.value === 'number')) { parts.push({ t: String(node.value) }); done.add(node); }
    else if (node.type === 'TemplateLiteral') { node.quasis.forEach((q, i) => { parts.push({ t: q.value.cooked }); if (i < node.expressions.length) parts.push({ e: node.expressions[i] }); }); done.add(node); }
    else parts.push({ e: node });
  };
  const emit = (node, key) => {
    const parts = []; flat(node, parts);
    let n = 0, s = '';
    for (const p of parts) s += p.t != null ? p.t : `{${n++}}`;
    add(s, rel, node.loc.start.line, key);
  };

  walk.ancestor(ast, {
    BinaryExpression(node, anc) {
      if (node.operator !== '+') return;
      const par = anc[anc.length - 2];
      if (par && par.type === 'BinaryExpression' && par.operator === '+') return; // 只處理最外層
      const parts = []; flat(node, parts);
      if (!parts.some((p) => p.t != null && HAN.test(p.t))) { for (const p of parts) if (p.t != null) {/* 無中文 */} return; }
      emit(node, keyOf(anc));
    },
    TemplateLiteral(node, anc) {
      if (done.has(node)) return;
      const par = anc[anc.length - 2];
      if (par && par.type === 'BinaryExpression' && par.operator === '+') return;
      if (par && par.type === 'TaggedTemplateExpression') return;
      emit(node, keyOf(anc));
    },
    Literal(node, anc) {
      if (typeof node.value !== 'string' || done.has(node)) return;
      const par = anc[anc.length - 2];
      if (par && par.type === 'BinaryExpression' && par.operator === '+') return;
      // 已經有四語的 L(zh, en, ja, ko) 不用再抽
      for (let i = anc.length - 2; i >= 0 && i >= anc.length - 5; i--) { const a = anc[i]; if (a.type === 'CallExpression' && a.callee.name === 'L') return; }
      if (par && par.type === 'Property' && par.key === node && !par.computed) return; // 物件的鍵
      add(node.value, rel, node.loc.start.line, keyOf(anc));
    },
  });
}
function keyOf(anc) {
  for (let i = anc.length - 2; i >= 0 && i >= anc.length - 4; i--) {
    const a = anc[i];
    if (a.type === 'Property' && a.key) return a.key.name || a.key.value || '';
    if (a.type === 'CallExpression') return (a.callee.property?.name || a.callee.name || '') + '()';
  }
  return '';
}

// index.html：文字節點與 aria-label／placeholder
const html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
const body = html.slice(html.indexOf('<body'));
for (const m of body.matchAll(/>([^<]+)</g)) add(m[1], 'index.html', 0, 'text');
for (const m of body.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g)) add(m[1], 'index.html', 0, 'attr');

const list = [...items.values()];
fs.writeFileSync(out, JSON.stringify(list, null, 1));
const byFile = {};
for (const it of list) { const f = it.where[0].split(':')[0]; (byFile[f] ||= { n: 0, c: 0 }); byFile[f].n++; byFile[f].c += it.src.length; }
console.log(list.length, '句；', list.reduce((a, b) => a + b.src.length, 0), '字');
console.table(byFile);
