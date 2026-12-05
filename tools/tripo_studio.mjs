// 用 ego-browser 操作 Tripo Studio 網頁版，批次「送出生成」與「匯出 GLB」。
// 這支檔案是腳本本體，執行方式（ego-browser 的 nodejs 不繼承環境變數，所以參數寫在 job 檔）：
//   1. 寫 /private/tmp/.../tripo_job.json：{ "root": "<專案>/art/i23d 的絕對路徑", "space": <taskSpaceId>, "mode": "submit"|"collect", "keys": ["mazu", ...] }
//   2. ego-browser nodejs -e "$(cat tools/tripo_studio.mjs | sed "s#__JOB__#<job 檔絕對路徑>#")"
// 需要使用者已在 ego lite 登入 Tripo，且帳號是付費方案（私有模型、可匯出）。
// 輸入圖：art/i23d/input/<key>_front.png（必要）、<key>_back.png（有就用多視角）。
// 任務紀錄：art/i23d/tripo_tasks.json（key → 模型頁網址）；GLB 存到 art/i23d/glb/<key>.glb。
const fs = await import("node:fs/promises");
const job = JSON.parse(await fs.readFile("__JOB__", "utf8"));
const ROOT = job.root.replace(/\/?$/, "/");   // art/i23d 的絕對路徑
const TASKS = ROOT + "tripo_tasks.json";
const tasks = JSON.parse(await fs.readFile(TASKS, "utf8").catch(() => "{}"));
const save = () => fs.writeFile(TASKS, JSON.stringify(tasks, null, 1));
const exists = (p) => fs.access(p).then(() => true, () => false);

const task = await taskSpace(job.space);
const page = task.page("p1");
const dismiss = async () => {
  for (const sel of ['text="稍后再说"', 'loc=role:button[name="关闭"]', 'text="确定"']) { await page.click(sel, { label: "dismiss popup" }).catch(() => {}); await page.waitForTimeout(300); }
};
const COST = job.cost ?? 70;

if (job.mode === "submit") {
  for (const key of job.keys) {
    if (tasks[key]?.url) { console.log(key, "already submitted"); continue; }
    const front = ROOT + `input/${key}_front.png`, back = ROOT + `input/${key}_back.png`;
    const multi = await exists(back);
    await page.goto("https://studio.tripo3d.ai/zh/workspace/generate", { timeout: 40000 }).catch(() => {});
    await page.waitForFunction(() => document.querySelectorAll('input[type=file][accept*="image"]').length > 0, undefined, { timeout: 40000 });
    await page.waitForTimeout(2500); await dismiss();
    // 輸入模式分頁：第 1 個＝單張、第 2 個＝多視角（前／左／右／後）
    await page.mouse.click(multi ? 167 : 119, 189, { label: multi ? "multiview input" : "single image input" });
    await page.waitForTimeout(1200);
    const n0 = await page.evaluate(() => document.querySelectorAll('input[type=file][accept*="image"]').length);
    if (multi && n0 !== 4) { console.log(key, "ABORT: multiview slots not found", n0); continue; }
    await page.setInputFiles('css=input[type=file][accept*="image"] >> nth=0', [front]);
    await page.waitForTimeout(3500);
    if (multi) {
      const n = await page.evaluate(() => document.querySelectorAll('input[type=file][accept*="image"]').length);
      await page.setInputFiles(`css=input[type=file][accept*="image"] >> nth=${n - 1}`, [back]);
      await page.waitForTimeout(3500);
    }
    // 私密性必須是「私有」
    await page.mouse.move(190, 500); await page.mouse.wheel(0, 300, { label: "scroll settings" }); await page.waitForTimeout(700);
    const priv = async () => page.evaluate(() => { const p = [...document.querySelectorAll("p")].find((x) => x.innerText.trim() === "模型私密性"); const cb = p.closest("div").parentElement.querySelector("[role=combobox]"); const r = cb.getBoundingClientRect(); return { text: cb.innerText.trim(), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
    let pv = await priv();
    if (pv.text !== "私有") { await page.mouse.click(pv.x, pv.y, { label: "open privacy options" }); await page.waitForTimeout(900); await page.click('loc=role:option[name*="私有"]', { label: "set model private" }); await page.waitForTimeout(800); pv = await priv(); }
    const btn = await page.evaluate(() => [...document.querySelectorAll("button")].map((b) => b.innerText.replace(/\s+/g, " ").trim()).find((t) => t.startsWith("生成 ")));
    const model = await page.evaluate(() => (document.body.innerText.match(/H\d\.\d[^\n]*/g) || []).slice(-1)[0]);
    if (pv.text !== "私有" || !btn || !btn.startsWith(`生成 ${COST}`)) { console.log(key, "ABORT: unexpected state", { pv: pv.text, btn, model }); continue; }
    // 圖片還在上傳時按鈕是停用的，等它可按
    const ready = await page.waitForFunction(() => { const b = [...document.querySelectorAll("button")].find((x) => x.innerText.replace(/\s+/g, " ").trim().startsWith("生成 ")); return b && !b.disabled; }, undefined, { timeout: 60000 }).then(() => true, () => false);
    if (!ready) { console.log(key, "ABORT: generate button stayed disabled"); continue; }
    await page.click(`loc=role:button[name*="生成 ${COST}"]`, { label: "generate " + key });
    await page.waitForURL(/workspace\/generate\/[0-9a-f-]{20,}/, { timeout: 90000 });
    tasks[key] = { url: await page.url(), views: multi ? "front+back" : "front", model, submitted: new Date().toISOString() };
    await save();
    console.log(key, "submitted", tasks[key].url.split("/").pop(), model);
    await page.waitForTimeout(1500);
  }
} else if (job.mode === "collect") {
  for (const key of job.keys) {
    const t = tasks[key]; const out = ROOT + `glb/${key}.glb`;
    if (!t?.url) { console.log(key, "no task"); continue; }
    if (await exists(out)) { console.log(key, "already downloaded"); continue; }
    await page.goto(t.url, { timeout: 40000 }).catch(() => {});
    const ok = await page.waitForFunction(() => /顶点\s*\d+/.test(document.body.innerText.replace(/\n/g, " ")), undefined, { timeout: job.wait ?? 240000 }).then(() => true, () => false);
    if (!ok) { console.log(key, "not ready yet"); continue; }
    await page.waitForTimeout(1500); await dismiss();
    t.stats = await page.evaluate(() => (document.body.innerText.replace(/\n/g, " ").match(/面\s*[\d /]+顶点\s*[\d /]+/) || [""])[0].replace(/\s+/g, " ").trim());
    const centers = async () => page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.innerText.trim() === "导出").map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2), Math.round(r.width)]; }));
    let c = await centers();
    if (c.length === 1) { await page.mouse.click(c[0][0], c[0][1], { label: "open export panel" }); await page.waitForTimeout(1800); c = await centers(); }
    const wide = c.sort((a, b) => b[2] - a[2])[0];
    if (!wide || wide[2] < 120) { console.log(key, "export panel not found", c); continue; }
    const fmt = await page.evaluate(() => /格式\s*GLB/.test(document.body.innerText.replace(/\n/g, " ")));
    if (!fmt) { console.log(key, "export format is not GLB, skipped"); continue; }
    const dl = page.waitForEvent("download", { timeout: 120000 });
    await page.mouse.click(wide[0], wide[1], { label: "export GLB " + key });
    const d = await dl.catch((e) => null);
    if (!d) { console.log(key, "download did not start"); continue; }
    await d.saveAs(out);
    t.glb = `art/i23d/glb/${key}.glb`; await save();
    console.log(key, "downloaded", (await fs.stat(out)).size, t.stats);
  }
}
console.log("JOB_DONE", job.mode);
