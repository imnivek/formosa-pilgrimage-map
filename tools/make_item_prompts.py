#!/usr/bin/env python3
"""產生「製作用單品圖」的 Codex 提示詞：每張圖一排三件，正面、放大，之後切成單張丟給圖轉 3D。

設計以 art/concept/ 的概念圖為準（出圖時附上當參考），這裡只是把每一件單獨畫大、畫正。
輸出 art/prompts/item_<組名>.txt；ITEMS 同時是切圖時的檔名對照（tools/split_views.swift 的標籤）。
用法：python3 tools/make_item_prompts.py            列出每一組要附的參考圖與切圖標籤
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from make_world_prompts import OBJECT, PEOPLE, OUT

REF = ("REFERENCE IMAGES: image 1 is the original STYLE reference only (do NOT copy its character, pose, TV, game controller, text or layout). "
       "The other attached images are approved concept sheets from THIS SAME series. Redraw the items listed below with EXACTLY the same design, colours, "
       "material and rendering as they appear in those sheets, only larger and one by one.")
LAYOUT = ("Layout: THREE separate items side by side in ONE row on one plain background, in the order listed. Each item is drawn LARGE (as big as fits its third of the image), "
          "with a wide empty gap between items; nothing overlaps, nothing touches, nothing is cropped. "
          "Each item is seen from the FRONT with the camera raised slightly (about 15 degrees), standing square-on to the camera, not rotated. "
          "This sheet will be used for image-to-3D conversion: solid shapes only, no glow halos, no light rays, no smoke, no sparkles, no floating parts; "
          "flames are solid glossy teardrop shapes; only a very faint soft contact shadow under each item.")

# 組名: (參考圖, [(檔名, 描述), ...])
ITEMS = {
 'worship1': ('props_worship', [
    ('bwei', "ONE single red crescent-shaped moon block (jiaobei divination block) lying on its flat side, gold bevel along the flat edge"),
    ('lot_tube', "the bamboo-coloured cylindrical fortune-stick tube with a red band and a gold cloud-swirl, holding a bundle of flat ivory fortune sticks with red tips"),
    ('cushion', "the red rectangular kneeling cushion with gold edging and one gold cloud-swirl on top")]),
 'worship2': ('props_worship', [
    ('zafu', "the round purple pumpkin-shaped meditation cushion with a gold rim line and a gold button on top"),
    ('muyu', "the warm-brown wooden fish (muyu) with a gold cloud-swirl, resting on its small red cushion (WITHOUT the mallet)"),
    ('qing', "the bronze singing bowl resting on its small red cushion (WITHOUT the striker)")]),
 'worship3': ('props_worship', [
    ('mallet', "ONE short wooden-fish mallet lying horizontally: a brown wooden handle, a gold collar and a rounded ivory padded head, thick and chunky"),
    ('beads', "the loop of dark-brown wooden prayer beads with one gold bead and a red tassel, standing upright as a ring facing the camera"),
    ('lotus_lamp', "the lotus lamp: gold base, two rings of soft pink lotus petals with gold edges, a solid amber teardrop flame in the centre")]),
 'worship4': ('props_worship,player_accessories', [
    ('lamp', "the small blessing lamp: a gold stand with a round warm-amber glass shade and a gold cap"),
    ('douli', "the conical bamboo straw hat (douli), straw-yellow with a gold rim line and a small top knob, no cord, seen slightly from above so the cone shape is clear"),
    ('cap', "the yellow pilgrimage baseball cap with a small red round badge on the front and a gold top button, front brim towards the camera")]),
 'temple1': ('props_temple', [
    ('burner', "the large three-legged bronze incense burner with a round belly, gold rim, and a small hexagonal pavilion roof standing on four posts"),
    ('offering_table', "the red offering table with gold edging carrying two blue-and-white flower vases with flowers, a plate of oranges and two red candles with solid flames"),
    ('lantern', "ONE round red lantern with gold top and bottom caps and a short thick gold tassel")]),
 'temple2': ('props_temple', [
    ('bell', "the bronze temple bell hanging in its short red wooden frame"),
    ('drum', "the red temple drum with gold studs on its short red stand"),
    ('flower_pot', "the round ceramic pot of bright flowers")]),
 'temple3': ('props_temple,temple_parts', [
    ('cabinet', "the fortune-slip cabinet: a red-brown chest of many small square drawers, each with a tiny gold knob, gold edging"),
    ('stone_lion', "ONE cute ivory stone guardian lion sitting on its square pedestal with a gold ball under its front paw, big round glossy eyes, pink blush, cloud-swirl on the pedestal"),
    ('dragon_column', "ONE grey stone dragon column with an ivory dragon coiling around it, round ivory base and gold capital; tall and narrow")]),
 'temple4': ('temple_parts,temple_hall', [
    ('ridge_dragons', "the roof-ridge ornament: two small green ceramic dragons facing a little gold-and-red pagoda, all on one long ivory base strip with cloud-swirls"),
    ('balustrade', "one short section of ivory stone balustrade: two rounded posts topped with gold balls and a panel between them with one gold cloud-swirl"),
    ('tree', "ONE round garden tree: a short brown trunk and a canopy made of three or four glossy rounded green lobes with thin gold edge lines")]),
 'map1': ('map_elements,map_taiwan', [
    ('map_temple', "the tiny temple map marker: red walls with an arched door, orange upturned roof with gold edges, gold ball on top, on a low ivory round base (NO glowing ring)"),
    ('mountain', "ONE chunky rounded green mountain with a thin gold ridge line"),
    ('snow_mountain', "ONE taller rounded green mountain with an ivory snow cap and a gold cloud-swirl on the snow")]),
 'map2': ('map_elements,map_taiwan', [
    ('tree_cluster', "a cluster of three tiny round green trees with short trunks on a small green mound"),
    ('cloud', "ONE puffy ivory cloud with a gold cloud-swirl line, a solid chunky shape with a flat bottom"),
    ('station', "the small white round railway station disc building with an orange roof and gold trim")]),
 'map3': ('map_elements', [
    ('bus', "the cute green city bus, seen from the side, no face"),
    ('train', "the cute orange-and-blue local train engine with one carriage attached, seen from the side, no face"),
    ('hsr', "the cute white high-speed train with one orange stripe and a rounded nose, seen from the side, no face")]),
 'map4': ('map_elements,home_room', [
    ('plane', "the cute small white passenger plane with a red tail and blue wing tips, seen from the side, on the ground, no face"),
    ('islet', "the tiny sandy islet with one palm tree"),
    ('pine', "ONE small garden pine tree: a curved brown trunk and three flat rounded green cloud-shaped foliage pads with thin gold edge lines")]),
 'home1': ('home_furniture,home_room', [
    ('altar_table', "the wooden home altar table with gold edging and cloud-swirls, top surface EMPTY (nothing on it)"),
    ('shelf', "the small wooden three-tier display shelf with gold edging, EMPTY"),
    ('desk', "the low wooden writing desk with a red notebook and a blue pen pot holding three pens on top")]),
 'home2': ('home_furniture,home_room', [
    ('bed', "the futon bed with a soft blue quilt and a white pillow, seen from the long side"),
    ('tea_table', "the low wooden tea table with a round brown teapot and two white cups on top"),
    ('stone_lantern', "the grey stone garden lantern with a small roof and a square window opening")]),
 'home3': ('home_furniture,home_room', [
    ('bamboo', "the clump of three green bamboo stalks with gold node rings and a few chunky leaves, in a low stone ring"),
    ('gate', "the little wooden garden gate with a dark teal tiled roof, two ivory posts and a closed wooden door with a gold cloud-swirl"),
    ('stepping_stone', "ONE round flat grey stepping stone, thick like a cookie")]),
}

PLAYER = {
 'player_apose': ('player_base', ['front', 'back'],
    "Layout: the SAME single figure TWO times side by side on one plain background: LEFT a straight FRONT view, RIGHT a straight BACK view. Full figure, feet included, nothing cropped, wide gap between the two.",
    "the default player character exactly as designed in the attached player sheet (short dark-brown hair, vermilion hoodie with gold drawstrings and a small red-and-gold omamori charm on the chest, "
    "slate-grey trousers with a thin gold side stripe, ivory sneakers with red soles), redrawn in a neutral A-POSE for 3D rigging: standing straight, both arms held straight out to the sides and "
    "angled about 45 degrees downward, clearly AWAY from the body with a visible empty gap between each arm and the torso; legs straight and slightly apart with a visible gap between them; "
    "mitten hands open; head facing straight ahead; neutral gentle expression. This sheet will be used for image-to-3D conversion: only a very faint soft contact shadow."),
}



# 其他髮型與服裝：以預設玩家的 A 字站姿圖為準，只換髮型或只換服裝（之後在 Blender 把頭與身體分開，自由搭配）
_SAME = ("Redraw EXACTLY the same character, the same A-pose (arms straight out and about 45 degrees down, clearly away from the body; legs slightly apart), the same proportions, "
         "the same camera and the same two-view layout as the attached A-pose sheet. Change ONLY what is described; everything else stays identical. "
         "This sheet will be used for image-to-3D conversion: only a very faint soft contact shadow.")
_LAYOUT2 = ("Layout: the SAME single figure TWO times side by side on one plain background: LEFT a straight FRONT view, RIGHT a straight BACK view. "
            "Full figure, feet included, nothing cropped, wide gap between the two.")
_HAIR = {
 'hair1': "the hairstyle becomes two round hair buns on top of the head, each tied with a small red band, with a neat fringe (hairstyle 2 in the attached hairstyle chart)",
 'hair2': "the hairstyle becomes long straight hair falling just past the shoulders at the back, with two side locks in front of the ears (hairstyle 3 in the attached hairstyle chart); "
          "the long hair hangs straight down behind the shoulders and does NOT cover the arms",
 'hair3': "the hairstyle becomes a very short smooth buzz cut with a high rounded hairline, like a thin dark-brown cap of hair (hairstyle 4 in the attached hairstyle chart)",
 'hair4': "the hairstyle becomes a high ponytail tied with a small red band, with a neat fringe (hairstyle 5 in the attached hairstyle chart)",
}
_OUTFIT = {
 'outfit1': "the outfit becomes the pilgrimage-group outfit (outfit 2 in the attached outfit lineup): bright yellow sleeveless pilgrimage vest over an ivory long-sleeve shirt, navy trousers, "
            "a small ivory towel around the neck, ivory sneakers; the small red-and-gold omamori charm stays on the chest",
 'outfit2': "the outfit becomes the lay Buddhist robe (outfit 3 in the attached outfit lineup): a simple grey-brown lay devotee robe with an ivory inner collar and gold hems, "
            "with fitted sleeves (not wide hanging sleeves) and the robe ending at the knees over grey-brown trousers so both legs are clearly separate, ivory cloth shoes; the omamori charm stays on the chest",
 'outfit3': "the outfit becomes the palanquin-bearer outfit (outfit 4 in the attached outfit lineup): ivory mandarin-collar jacket with gold knot buttons, a vermilion sash tied at the waist "
            "with short ends, a vermilion headband tied at the back, navy trousers, straw sandals; the omamori charm stays on the chest",
 'outfit4': "the outfit becomes the festival outfit (outfit 5 in the attached outfit lineup): jade-teal mandarin-collar tang jacket with gold knot buttons and one gold cloud-swirl, "
            "ivory trousers, ivory sneakers; the omamori charm stays on the chest",
}
for _k, _d in _HAIR.items():
    PLAYER[f'player_{_k}'] = ('item_player_apose,player_hair', ['front', 'back'], _LAYOUT2, _SAME + " Change: " + _d + ". Hair is sculpted as smooth glossy rounded chunks.")
for _k, _d in _OUTFIT.items():
    PLAYER[f'player_{_k}'] = ('item_player_apose,player_outfits', ['front', 'back'], _LAYOUT2, _SAME + " Change: " + _d + ". Same face and same short dark-brown hair.")


def build(key):
    if key in PLAYER:
        refs, labels, layout, subject = PLAYER[key]
        body = [layout, f"Subject: {subject}", PEOPLE]
    else:
        refs, items = ITEMS[key]
        listing = "; ".join(f"({i + 1}) {d}" for i, (_, d) in enumerate(items))
        body = [LAYOUT, f"Subject, left to right: {listing}.", OBJECT.replace(
            "Each item sits on the ground with a soft contact shadow, evenly spaced in a neat grid, generous margin, nothing overlapping, nothing cropped.", "")]
    return "\n".join([f"Generate one image with your image generation tool and save it as ./art/concept/item_{key}.png (aspect 3:2 landscape).", REF, *body,
                      "After saving, print the path and pixel size."]) + "\n"


if __name__ == '__main__':
    for k in list(ITEMS) + list(PLAYER):
        (OUT / f'item_{k}.txt').write_text(build(k))
        refs = (ITEMS.get(k) or PLAYER.get(k))[0]
        labels = ",".join(n for n, _ in ITEMS[k][1]) if k in ITEMS else ",".join(PLAYER[k][1])
        print(f'item_{k}:{refs}\t{labels}')
