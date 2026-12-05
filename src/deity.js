// 神像：預設用概念圖經 Tripo 圖轉 3D 的模型（public/models/<種類>_tripo.glb，一體成形、沒有骨架）。
// 清單裡沒有 Tripo 版的種類（例如王爺、哪吒、王母），或網址加上 ?classic 時，
// 改用 Blender 依 tools/blender/specs.py 產出的可動模型。這裡只負責放進場景。
import { makeDeity, staticModel, manifest } from './models.js';

// 回傳以座台底部為原點的神像群組（非同步載入，載入前是空群組）；group.userData.deity.bless() 可播放賜福動作
const CLASSIC = new URLSearchParams(location.search).has('classic');
const pick = (kind) => (!CLASSIC && manifest[`${kind}_tripo`] ? `${kind}_tripo` : kind);
export function buildDeity(kind, scale = 1) { return makeDeity(pick(kind), scale).group; }

// 小型配祀像（十八羅漢）
export function buildMini(_color, scale = 1) { return staticModel(pick('luohan'), 0.6 * scale); }
