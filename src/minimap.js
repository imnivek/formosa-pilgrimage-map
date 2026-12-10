// 廟宇小地圖 HUD、全廟互動導覽大地圖與避障 A* 自動尋路系統
import { h } from './ui.js';
import { tr } from './i18n.js';

const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫'];

// ───────── 避障 A* 尋路（含直線拉直平滑，能自然繞開牆壁、水池、香爐與門柱） ─────────
export function findPath(sc, sx, sz, tx, tz, lv = sc.level) {
  const b = sc.def.bounds;
  if (!b) return [{ x: tx, z: tz }];
  const w = b[1] - b[0], d = b[3] - b[2];
  // 依場景大小自動調整網格解析度：龍山寺 ~1.1m、禪修房 ~0.65m，確保精準又秒算
  const step = Math.max(0.65, Math.min(1.1, Math.max(w, d) / 72));
  const cols = Math.ceil(w / step) + 1, rows = Math.ceil(d / step) + 1;
  const toGX = (x) => Math.max(0, Math.min(cols - 1, Math.round((x - b[0]) / step)));
  const toGZ = (z) => Math.max(0, Math.min(rows - 1, Math.round((z - b[2]) / step)));
  const toWX = (gx) => b[0] + gx * step;
  const toWZ = (gz) => b[2] + gz * step;

  // 若起點與終點之間無障礙，直接走直線
  if (lineClear(sc, sx, sz, tx, tz, lv)) return [{ x: tx, z: tz }];

  const grid = new Uint8Array(cols * rows); // 0 = 可走, 1 = 阻擋
  for (let gz = 0; gz < rows; gz++) {
    const wz = toWZ(gz);
    for (let gx = 0; gx < cols; gx++) {
      if (sc.blocked(toWX(gx), wz, lv)) grid[gz * cols + gx] = 1;
    }
  }

  const snapFree = (gx, gz) => {
    if (!grid[gz * cols + gx]) return [gx, gz];
    for (let rad = 1; rad <= 4; rad++) {
      for (let dz = -rad; dz <= rad; dz++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = gx + dx, nz = gz + dz;
          if (nx >= 0 && nx < cols && nz >= 0 && nz < rows && !grid[nz * cols + nx]) return [nx, nz];
        }
      }
    }
    return [gx, gz];
  };

  const [sgx, sgz] = snapFree(toGX(sx), toGZ(sz));
  const [tgx, tgz] = snapFree(toGX(tx), toGZ(tz));
  const startKey = sgz * cols + sgx, goalKey = tgz * cols + tgx;
  if (startKey === goalKey) return [{ x: tx, z: tz }];

  const total = cols * rows;
  const gScore = new Float32Array(total).fill(1e9);
  const came = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  gScore[startKey] = 0;

  // 輕量二元最小堆
  const heapK = [startKey], heapF = [Math.hypot(tgx - sgx, tgz - sgz)];
  const push = (k, f) => {
    let i = heapK.length;
    heapK.push(k); heapF.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heapF[p] <= heapF[i]) break;
      [heapK[p], heapK[i]] = [heapK[i], heapK[p]];
      [heapF[p], heapF[i]] = [heapF[i], heapF[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heapK[0], lastK = heapK.pop(), lastF = heapF.pop();
    if (heapK.length) {
      heapK[0] = lastK; heapF[0] = lastF;
      let i = 0;
      const n = heapK.length;
      while (true) {
        let m = i, l = i * 2 + 1, r = l + 1;
        if (l < n && heapF[l] < heapF[m]) m = l;
        if (r < n && heapF[r] < heapF[m]) m = r;
        if (m === i) break;
        [heapK[m], heapK[i]] = [heapK[i], heapK[m]];
        [heapF[m], heapF[i]] = [heapF[i], heapF[m]];
        i = m;
      }
    }
    return top;
  };

  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  let found = false, iter = 0;
  while (heapK.length && iter++ < 6000) {
    const cur = pop();
    if (cur === goalKey) { found = true; break; }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % cols, cz = (cur / cols) | 0, cg = gScore[cur];
    for (const [dx, dz, cost] of DIRS) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
      const nk = nz * cols + nx;
      if (closed[nk] || grid[nk]) continue;
      // 防止斜向切過牆角
      if (dx && dz && (grid[cz * cols + nx] || grid[nz * cols + cx])) continue;
      const ng = cg + cost;
      if (ng < gScore[nk]) {
        gScore[nk] = ng;
        came[nk] = cur;
        push(nk, ng + Math.hypot(tgx - nx, tgz - nz));
      }
    }
  }
  if (!found) return null;

  // 回溯路徑
  const raw = [];
  let k = goalKey;
  while (k !== -1 && k !== startKey) {
    raw.push({ x: toWX(k % cols), z: toWZ((k / cols) | 0) });
    k = came[k];
  }
  raw.reverse();
  if (raw.length) raw[raw.length - 1] = { x: tx, z: tz };
  else raw.push({ x: tx, z: tz });

  // 直線拉直平滑（String-Pulling），把階梯狀格子路線變成自然直線
  return smoothPath(sc, { x: sx, z: sz }, raw, lv);
}

function lineClear(sc, x0, z0, x1, z1, lv) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(2, Math.ceil(dist / 0.42));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (sc.blocked(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, lv)) return false;
  }
  return true;
}

function smoothPath(sc, start, pts, lv) {
  if (pts.length <= 1) return pts;
  const out = [];
  let anchor = start, i = 0;
  while (i < pts.length) {
    let far = i;
    for (let j = pts.length - 1; j > i; j--) {
      if (lineClear(sc, anchor.x, anchor.z, pts[j].x, pts[j].z, lv)) { far = j; break; }
    }
    out.push(pts[far]);
    anchor = pts[far];
    i = far + 1;
  }
  return out;
}

// ───────── 站點分類與視覺色碼 ─────────
function stationMeta(s, sc) {
  const done = sc.done.has(s.id);
  const next = sc.nextStation() === s;
  const active = sc.autoWalk?.target === s || sc.seek === s;
  if (s.kind === 'deity') return { cat: 'deity', icon: '🙏', color: active ? '#ffb300' : done ? '#3f9b63' : next ? '#f5a623' : '#c9302a', shape: 'circle', label: s.title };
  if (s.kind === 'lot') return { cat: 'facility', icon: '🎋', color: active ? '#ffb300' : '#d98a18', shape: 'circle', label: s.title };
  if (s.kind === 'heritage') return { cat: 'heritage', icon: s.icon || '🏛️', color: sc.game.profile.heritage?.[s.id] ? '#2e9e86' : '#1b8ea6', shape: 'diamond', label: s.title };
  if (s.kind === 'exit') return { cat: 'facility', icon: '⛩️', color: '#8a5a2b', shape: 'square', label: s.title };
  if (s.kind === 'npc') return { cat: 'facility', icon: '💬', color: '#7a6354', shape: 'circle', label: s.title };
  return { cat: 'facility', icon: s.kind === 'lamp' ? '🪔' : s.kind === 'wash' ? '💧' : s.kind === 'chant' ? '📿' : s.kind === 'board' ? '📌' : '✨', color: done ? '#3f9b63' : '#4a7fb5', shape: 'circle', label: s.title };
}

// ───────── 繪製廟宇平面圖（小地圖 HUD 與互動大地圖共用） ─────────
export function drawTempleMap(canvas, sc, opts = {}) {
  const { full = false, filter = 'all', hoverId = null } = opts;
  const ctx = canvas.getContext('2d');
  if (!ctx || !sc?.def?.bounds) return { markers: [], toWorld: () => ({ x: 0, z: 0 }) };

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth || (full ? 520 : 112);
  const ch = canvas.clientHeight || (full ? 380 : 112);
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  ctx.save();
  ctx.scale(dpr, dpr);

  const [bx0, bx1, bz0, bz1] = sc.def.bounds;
  const pad = full ? 20 : 8;
  const bw = Math.max(1, bx1 - bx0), bd = Math.max(1, bz1 - bz0);
  const scale = Math.min((cw - pad * 2) / bw, (ch - pad * 2) / bd);
  const ox = (cw - bw * scale) * 0.5 - bx0 * scale;
  const oz = (ch - bd * scale) * 0.5 - bz0 * scale;
  const mx = (x) => ox + x * scale;
  const mz = (z) => oz + z * scale;
  const toWorld = (px, py) => ({ x: (px - ox) / scale, z: (py - oz) / scale });

  // 背景宣紙庭院漸層＋石板格紋
  const bg = ctx.createLinearGradient(0, 0, cw, ch);
  bg.addColorStop(0, full ? '#fbf2df' : '#f7ebd1');
  bg.addColorStop(1, full ? '#efe0bf' : '#ecdaae');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // 廟宇外框石板庭院
  const gx0 = mx(bx0), gz0 = mz(bz0), gw = bw * scale, gh = bd * scale;
  ctx.fillStyle = '#f3e5c6';
  ctx.fillRect(gx0, gz0, gw, gh);
  if (full) {
    ctx.strokeStyle = 'rgba(155, 118, 72, 0.14)';
    ctx.lineWidth = 0.8;
    const stepG = Math.max(18, 6 * scale);
    ctx.beginPath();
    for (let x = gx0 + stepG; x < gx0 + gw; x += stepG) { ctx.moveTo(x, gz0); ctx.lineTo(x, gz0 + gh); }
    for (let y = gz0 + stepG; y < gz0 + gh; y += stepG) { ctx.moveTo(gx0, y); ctx.lineTo(gx0 + gw, y); }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(138, 90, 54, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(gx0, gz0, gw, gh);

  // 手繪感殿堂屋頂與水域裝飾（龍山寺專屬繪製朱金屋瓦、月台、淨心瀑布、水池與護龍）
  const drawRoof = (x0, x1, z0, z1, label = '', gold = false) => {
    const rx = mx(x0), rz = mz(z0), rw = (x1 - x0) * scale, rh = (z1 - z0) * scale;
    ctx.save();
    ctx.shadowColor = 'rgba(74, 44, 26, 0.22)'; ctx.shadowBlur = full ? 6 : 3; ctx.shadowOffsetY = full ? 3 : 1.5;
    const rg = ctx.createLinearGradient(rx, rz, rx, rz + rh);
    rg.addColorStop(0, gold ? '#cf4b2a' : '#b83c26');
    rg.addColorStop(0.5, gold ? '#e06b34' : '#c94c2e');
    rg.addColorStop(1, gold ? '#a82d1c' : '#96271a');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.roundRect(rx, rz, rw, rh, full ? 5 : 2.5); ctx.fill();
    ctx.restore();
    // 燕尾金色屋脊線
    ctx.strokeStyle = '#f3c652'; ctx.lineWidth = full ? 1.8 : 1;
    ctx.beginPath(); ctx.moveTo(rx + 3, rz + rh * 0.5); ctx.lineTo(rx + rw - 3, rz + rh * 0.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 232, 168, 0.55)'; ctx.lineWidth = 0.8;
    ctx.strokeRect(rx + 0.5, rz + 0.5, rw - 1, rh - 1);
    if (full && label) {
      ctx.font = '700 10.5px "PingFang TC","Noto Sans TC",sans-serif';
      ctx.fillStyle = 'rgba(255, 248, 234, 0.88)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tr(label), rx + rw * 0.5, rz + rh * 0.5);
    }
  };
  const drawPool = (x0, x1, z0, z1, label = '') => {
    const rx = mx(x0), rz = mz(z0), rw = (x1 - x0) * scale, rh = (z1 - z0) * scale;
    const pg = ctx.createLinearGradient(rx, rz, rx + rw, rz + rh);
    pg.addColorStop(0, '#5fb8c9'); pg.addColorStop(1, '#3e92a8');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.roundRect(rx, rz, rw, rh, full ? 8 : 4); ctx.fill();
    ctx.strokeStyle = '#d9c69e'; ctx.lineWidth = full ? 2 : 1; ctx.stroke();
    // 細緻水波紋
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(rx + rw * (0.3 + i * 0.2), rz + rh * (0.35 + (i % 2) * 0.3), Math.max(2, Math.min(rw, rh) * 0.14), 0.2, 2.2);
      ctx.stroke();
    }
    if (full && label) {
      ctx.font = '700 10px "PingFang TC",sans-serif'; ctx.fillStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tr(label), rx + rw * 0.5, rz + rh * 0.5);
    }
  };

  if (sc.def.id === 'longshan' && sc.level === 0) {
    // 兩座景觀水池
    drawPool(18.7, 24.1, 39.4, 53.4, '淨心瀑布');
    drawPool(-38.0, -24.4, 40.2, 52.8, '西側水池');
    // 正殿台基與月台
    ctx.fillStyle = '#e5d4b0'; ctx.strokeStyle = '#bfa67a'; ctx.lineWidth = 1;
    ctx.fillRect(mx(-10.6), mz(-9.1), 21.2 * scale, 18.2 * scale);
    ctx.fillRect(mx(-5.6), mz(9.0), 11.2 * scale, 6.2 * scale);
    // 各殿堂屋頂（回字形三進四合院）
    drawRoof(-6.8, 6.8, 53.6, 55.6, '山門', false);
    drawRoof(-20.0, -8.4, 25.8, 36.4, '虎門廳', false);
    drawRoof(8.4, 20.0, 25.8, 36.4, '龍門廳', false);
    drawRoof(-8.2, 8.2, 25.4, 36.8, '三川殿', true);
    drawRoof(-9.4, 9.4, -7.8, 7.8, '圓通寶殿', true);
    drawRoof(-20.2, -15.6, -15.5, 22.8, '西護龍', false);
    drawRoof(15.6, 20.2, -15.5, 22.8, '東護龍', false);
    drawRoof(-19.8, -9.2, -28.6, -16.8, '關帝殿', false);
    drawRoof(9.2, 19.8, -28.6, -16.8, '文昌殿', false);
    drawRoof(-8.8, 8.8, -28.8, -16.6, '聖母殿', true);
    // 庭院綠樹點綴
    ctx.fillStyle = 'rgba(72, 148, 86, 0.72)';
    for (const [tx, tz] of [[23.0, 54.0], [23.0, 38.8], [-36.6, 52.1], [-25.6, 52.3]]) {
      ctx.beginPath(); ctx.arc(mx(tx), mz(tz), Math.max(2.5, 1.8 * scale), 0, Math.PI * 2); ctx.fill();
    }
    if (full) {
      ctx.font = '700 11px "PingFang TC",sans-serif'; ctx.fillStyle = 'rgba(122, 82, 46, 0.55)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tr('— 中 庭 —'), mx(0), mz(19.0));
      ctx.fillText(tr('— 廟 埕 —'), mx(0), mz(45.5));
    }
  } else {
    // 通用行宮與禪修空間：以暖色建築牆體與屋簷繪製
    for (const b of sc.def.boxes || []) {
      const lv = b[4] ?? 0;
      if (lv !== '*' && lv !== sc.level) continue;
      const x0 = mx(b[0]), z0 = mz(b[2]), rw = Math.max(2, (b[1] - b[0]) * scale), rh = Math.max(2, (b[3] - b[2]) * scale);
      ctx.fillStyle = 'rgba(156, 62, 40, 0.34)';
      ctx.beginPath(); ctx.roundRect(x0, z0, rw, rh, 3); ctx.fill();
      if (full && rw > 5 && rh > 5) {
        ctx.strokeStyle = 'rgba(138, 46, 28, 0.42)'; ctx.lineWidth = 0.9; ctx.stroke();
      }
    }
  }
  for (const [cx, cz, r, lv = 0] of sc.def.circles || []) {
    if (lv !== '*' && lv !== sc.level) continue;
    ctx.beginPath();
    ctx.arc(mx(cx), mz(cz), Math.max(1.8, r * scale), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(196, 134, 48, 0.55)';
    ctx.fill();
  }

  // 自動尋路金色虛線軌跡
  if (sc.autoWalk?.path?.length) {
    ctx.save();
    ctx.strokeStyle = '#d98a18';
    ctx.lineWidth = full ? 3 : 2;
    ctx.setLineDash([full ? 6 : 4, full ? 4 : 3]);
    ctx.lineDashOffset = -(sc.t || 0) * 18;
    ctx.beginPath();
    ctx.moveTo(mx(sc.pos.x), mz(sc.pos.z));
    for (let i = sc.autoWalk.idx || 0; i < sc.autoWalk.path.length; i++) {
      ctx.lineTo(mx(sc.autoWalk.path[i].x), mz(sc.autoWalk.path[i].z));
    }
    ctx.stroke();
    ctx.restore();
  }

  // 繪製站點標記
  const markers = [];
  const next = sc.nextStation();
  for (const s of sc.stations) {
    if (s.kind === 'auto') continue;
    const meta = stationMeta(s, sc);
    if (full && filter !== 'all' && meta.cat !== filter) continue;
    const sx = mx(s.x), sy = mz(s.z);
    const isNext = s === next, isTarget = sc.autoWalk?.target === s || sc.seek === s;
    const isHover = hoverId === s.id;
    const rad = full ? (isHover || isTarget ? 8 : isNext ? 7 : 5.5) : (isNext || isTarget ? 4.2 : 3.0);

    // 脈衝外圈（下一站或自動尋路目標）
    if (isNext || isTarget || isHover) {
      const pulse = 0.5 + 0.5 * Math.sin((sc.t || 0) * 5);
      ctx.beginPath();
      ctx.arc(sx, sy, rad + (full ? 5 : 3) * pulse + 2, 0, Math.PI * 2);
      ctx.fillStyle = isTarget ? 'rgba(245, 166, 35, 0.36)' : 'rgba(217, 164, 65, 0.30)';
      ctx.fill();
    }

    ctx.save();
    ctx.fillStyle = meta.color;
    ctx.strokeStyle = '#fffdf7';
    ctx.lineWidth = full ? 1.8 : 1.1;
    if (meta.shape === 'diamond') {
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-rad * 0.85, -rad * 0.85, rad * 1.7, rad * 1.7);
      ctx.strokeRect(-rad * 0.85, -rad * 0.85, rad * 1.7, rad * 1.7);
    } else if (meta.shape === 'square') {
      ctx.fillRect(sx - rad * 0.85, sy - rad * 0.85, rad * 1.7, rad * 1.7);
      ctx.strokeRect(sx - rad * 0.85, sy - rad * 0.85, rad * 1.7, rad * 1.7);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (full) {
      // 大地圖上顯示簡潔地名標籤
      const showLbl = isHover || isTarget || isNext || s.kind === 'deity' || s.kind === 'lot' || s.kind === 'exit' || s.kind === 'heritage';
      if (showLbl) {
        ctx.font = `${isHover || isTarget ? '700 12px' : '600 10.5px'} "PingFang TC","Noto Sans TC",sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        let txt = tr(s.title).replace(/\s*[（(].*?[）)]/g, '');
        // 外語標題比較長：沒被點選時只留前半段，太長再截短，免得地圖上的字疊在一起
        if (!(isHover || isTarget) && txt.length > 20) txt = txt.split(' · ')[0];
        if (!(isHover || isTarget) && txt.length > 20) txt = txt.slice(0, 19).trimEnd() + '…';
        const tw = ctx.measureText(txt).width + 8;
        ctx.fillStyle = isHover || isTarget ? 'rgba(138, 28, 22, 0.92)' : 'rgba(255, 248, 234, 0.88)';
        ctx.beginPath();
        ctx.roundRect(sx - tw / 2, sy + rad + 2, tw, 15, 5);
        ctx.fill();
        ctx.fillStyle = isHover || isTarget ? '#fff' : '#4a2c1a';
        ctx.fillText(txt, sx, sy + rad + 4);
      }
      markers.push({ s, x: sx, y: sy, r: Math.max(15, rad + 8) });
    }
  }

  // 其他線上信眾（淡金色小點）
  for (const o of sc.remotes.values()) {
    if ((o.lv || 0) !== sc.level) continue;
    ctx.beginPath();
    ctx.arc(mx(o.x), mz(o.z), full ? 3.5 : 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#3f9b63';
    ctx.fill();
  }

  // 玩家位置與鏡頭視錐＋面向箭頭
  const px = mx(sc.pos.x), pz = mz(sc.pos.z);
  const viewYaw = (sc.orbA?.yaw || 0);
  // 鏡頭視角扇形
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(-viewYaw);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, full ? 26 : 16, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fillStyle = 'rgba(179, 38, 30, 0.16)';
  ctx.fill();
  ctx.restore();

  // 玩家三角箭頭（依角色實際面向 sc.rot）
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(-sc.rot + Math.PI);
  const ar = full ? 8.5 : 5.8;
  ctx.beginPath();
  ctx.moveTo(0, -ar);
  ctx.lineTo(ar * 0.72, ar * 0.78);
  ctx.lineTo(0, ar * 0.36);
  ctx.lineTo(-ar * 0.72, ar * 0.78);
  ctx.closePath();
  ctx.fillStyle = '#b3261e';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 指北針標記
  if (full) {
    ctx.font = '700 11px "PingFang TC",sans-serif';
    ctx.fillStyle = 'rgba(74, 44, 26, 0.55)';
    ctx.textAlign = 'right';
    ctx.fillText(tr('▲ 內殿方向'), cw - 10, 16);
  }

  ctx.restore();
  return { markers, toWorld };
}

// ───────── 全廟互動導覽大地圖彈窗（點圖上任意點或列表立即自動尋路） ─────────
export function openTempleMap(sc) {
  const g = sc.game;
  g.sound.tick();
  let filter = 'all', hoverId = null, layout = { markers: [], toWorld: () => ({ x: 0, z: 0 }) };

  const canvas = h('canvas', { class: 'tmap-canvas' });
  const listEl = h('div', { class: 'tmap-list' });
  const tabs = [
    ['all', '全部地點'],
    ['deity', '🙏 神明殿堂'],
    ['heritage', '🔍 古蹟賞析'],
    ['facility', '🏮 設施服務'],
  ];

  const repaint = () => {
    layout = drawTempleMap(canvas, sc, { full: true, filter, hoverId });
  };

  const renderList = () => {
    listEl.replaceChildren();
    const items = sc.stations
      .filter((s) => s.kind !== 'auto')
      .map((s) => ({ s, meta: stationMeta(s, sc), dist: Math.hypot(s.x - sc.pos.x, s.z - sc.pos.z) }))
      .filter((it) => filter === 'all' || it.meta.cat === filter)
      .sort((a, b) => {
        // 參拜動線優先，再按距離
        const ao = a.s.order >= 0 ? a.s.order : 99, bo = b.s.order >= 0 ? b.s.order : 99;
        if (ao !== bo) return ao - bo;
        return a.dist - b.dist;
      });

    for (const { s, meta, dist } of items) {
      const done = sc.done.has(s.id) || (s.kind === 'heritage' && !!g.profile.heritage?.[s.id]);
      const diffLv = (s.level || 0) !== sc.level;
      listEl.append(h('button', {
        class: 'tmap-item' + (sc.autoWalk?.target === s ? ' on' : ''),
        on: {
          mouseenter: () => { hoverId = s.id; repaint(); },
          mouseleave: () => { hoverId = null; repaint(); },
          click: () => {
            g.sound.tick();
            m.close();
            sc.autoWalkTo(s);
          },
        },
      },
        h('span', { class: 'tm-ic', style: `background:${meta.color}` }, meta.icon),
        h('span', { class: 'col' },
          h('b', {}, (s.order >= 0 ? NUM[s.order] + ' ' : '') + s.title, done ? h('i', { class: 'tm-ok' }, ' ✓') : null),
          h('small', {}, s.sub || (diffLv ? '不同樓層（點擊自動前往）' : '點擊自動尋路')),
        ),
        h('span', { class: 'tm-go' }, diffLv ? '樓層 ▸' : `${Math.round(dist)}m ▸`),
      ));
    }
  };

  const seg = h('div', { class: 'seg tmap-seg' }, tabs.map(([id, lab]) => h('button', {
    class: id === filter ? 'on' : '',
    on: {
      click: (e) => {
        g.sound.tick();
        filter = id;
        seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.currentTarget));
        repaint();
        renderList();
      },
    },
  }, lab)));

  // 點擊地圖畫布：命中站點就自動走到該站，點空白可走處也能自動走到該座標！
  const hitAt = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = 1e9;
    for (const mk of layout.markers) {
      const d = Math.hypot(x - mk.x, y - mk.y);
      if (d <= mk.r && d < bd) { best = mk.s; bd = d; }
    }
    return { station: best, x, y };
  };
  canvas.addEventListener('pointermove', (e) => {
    const { station } = hitAt(e);
    const nid = station?.id || null;
    if (nid !== hoverId) { hoverId = nid; canvas.style.cursor = nid ? 'pointer' : 'crosshair'; repaint(); }
  });
  canvas.addEventListener('click', (e) => {
    const { station, x, y } = hitAt(e);
    g.sound.tick();
    if (station) {
      m.close();
      sc.autoWalkTo(station);
    } else {
      const w = layout.toWorld(x, y);
      if (!sc.blocked(w.x, w.z, sc.level)) {
        m.close();
        sc.autoWalkToPoint(w.x, w.z);
      } else {
        g.ui.toast('那裡是建築或水池喔，請點選空地或標記點');
      }
    }
  });

  const legend = h('div', { class: 'tmap-legend' },
    h('span', {}, h('i', { style: 'background:#c9302a' }), '神明殿堂'),
    h('span', {}, h('i', { style: 'background:#1b8ea6;transform:rotate(45deg);border-radius:2px' }), '古蹟賞析'),
    h('span', {}, h('i', { style: 'background:#4a7fb5' }), '祈福設施'),
    h('span', {}, h('i', { style: 'background:#3f9b63' }), '已完成'),
  );

  const m = g.ui.modal({
    title: `🗺️ ${sc.temple.name}・廟內導覽地圖`,
    lead: '點擊地圖上的任意殿堂、古蹟或空地，角色就會自動走過去！',
    wide: true,
    body: h('div', { class: 'tmap-wrap' },
      h('div', { class: 'tmap-box' }, canvas),
      legend,
      seg,
      listEl,
    ),
    actions: sc.autoWalk
      ? [{ label: '⏹ 停止自動尋路', fn: () => sc.cancelAutoWalk(true) }, { label: '關閉', primary: true }]
      : [{ label: '關閉', primary: true }],
  });

  renderList();
  requestAnimationFrame(repaint);
}
