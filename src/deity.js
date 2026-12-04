// 神像：改用 Blender 依「神民畫風規則」產出的可動模型。
// 造型規格（冠帽、鬚、持物、配色）定義在 tools/blender/specs.py；這裡只負責放進場景。
import { makeDeity, staticModel } from './models.js';

// 回傳以座台底部為原點的神像群組（非同步載入，載入前是空群組）；group.userData.deity.bless() 可播放賜福動作
export function buildDeity(kind, scale = 1) { return makeDeity(kind, scale).group; }

// 小型配祀像（十八羅漢）
export function buildMini(_color, scale = 1) { return staticModel('luohan', 0.6 * scale); }
