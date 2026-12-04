// 信眾角色：改用 Blender 產出的可動模型（tools/blender），這裡只保留原本的呼叫介面
import { makePilgrim } from './models.js';

// 回傳 { group, update(dt, moving, praying), bow(), play(name, opts), kneel(on), sit(on), hold(side, obj), look }
export function buildCharacter(look = {}) { return makePilgrim(look); }
