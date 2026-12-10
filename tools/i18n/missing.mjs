// 掃 public/src 與 index.html 裡的中文字串，列出三份字典（public/src/i18n/*.js）還沒收的句子
// 用法：npm i --no-save acorn acorn-walk && node tools/i18n/missing.mjs [--json 輸出檔]
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
import { execFileSync } from 'child_process';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const tmp = path.join(os.tmpdir(), `i18n-all-${process.pid}.json`);
execFileSync(process.execPath, [path.join(here, 'extract.mjs'), root, tmp], { stdio: 'ignore' });
const all = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp);
const skip = (it) => /gl_|uniform |void main|vec[234]\(/.test(it.src)                       // 著色器
  || it.where.every((w) => /^(data\.js:1(2[6-9]|3[0-7])|soundscape\.js:(2[2-9]|3[0-4]))$/.test(w))   // 心經經文保留原文
  || (it.where[0].startsWith('deities.js') && it.key === 'src')                               // 來源網址
  || it.where.every((w) => /^world\.js:(29|30|31|44|45|46)$/.test(w));                              // 農曆數字由引擎規則換算
const list = all.filter((it) => !skip(it));
const out = {};
for (const lang of ['en', 'ja', 'ko']) {
  const dict = (await import(pathToFileURL(path.join(root, 'public/src/i18n', lang + '.js')).href)).default;
  out[lang] = list.filter((it) => !(it.src in dict)).map((it) => ({ src: it.src, at: it.where[0] }));
  console.log(`${lang}：字典 ${Object.keys(dict).length} 句，程式裡還有 ${out[lang].length} 句沒收`);
  for (const m of out[lang].slice(0, 30)) console.log('   ', m.at.padEnd(26), JSON.stringify(m.src.slice(0, 60)));
  if (out[lang].length > 30) console.log(`    …其餘 ${out[lang].length - 30} 句`);
}
const j = process.argv.indexOf('--json'); if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(out, null, 1));
console.log('（ja 與中文同字的詞、L(...) 已含四語的資料不會列在這裡；程式組字的句子請到瀏覽器看 window.__i18nMiss）');
