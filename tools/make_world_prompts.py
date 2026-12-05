#!/usr/bin/env python3
"""產生「神像以外」各類元素的 Codex 概念圖提示詞（寫進 art/prompts/）。

類別：玩家與服裝配件（player_*、npc_*）、道具（props_*）、公廟（temple_*）、地圖（map_*）、玩家的家（home_*）、介面圖示（ui_*）。
畫風沿用 art/prompts/_style.txt 的神民公仔風，另外寫了三段變體：
  PEOPLE  一般人（沒有背光）
  OBJECT  物件、配件、建築構件（同一套公仔的周邊）
  SCENE   場景（同一套公仔的情境底座／玩具模型）
用法：python3 tools/make_world_prompts.py   之後用 tools/gen_concepts.sh 出圖。
"""
import pathlib

PROJ = pathlib.Path(__file__).resolve().parent.parent
OUT = PROJ / 'art/prompts'

COMMON = ("Collectible designer vinyl art-toy / blind-box line, rendered in 3D (Cinema4D + Octane look), soft studio lighting, "
          "clean pale grey-white seamless background.")
NOTEXT = "Absolutely no text, no letters, no Chinese characters, no numbers, no logos, no watermark, no frame, no labels, no captions."

PEOPLE = "\n".join([
    "STYLE (keep identical for the whole series):",
    COMMON,
    "Proportions: about 2 heads tall. Oversized wide oval head (wider than tall), tiny bean-shaped body, short chunky limbs, mitten-like hands.",
    "Face: features placed low on the face; very large round glossy dark-brown eyes with one big white highlight, set wide apart; tiny dot nose; tiny smile or no mouth; "
    "round pink blush discs under the outer corner of each eye; short thick wedge-shaped eyebrows; big round ears set low.",
    "Costume: everyday or traditional clothing simplified into big rounded colour blocks; main hems and cuffs edged with a thin polished gold bevel; "
    "at most one small cloud-swirl (ruyi) ornament; glossy glazed-ceramic / vinyl surfaces; polished gold metal parts.",
    "Palette rule: about 60% ivory white, 20% one main accent colour, 10% one dark colour, 10% polished gold; peach skin.",
    "These are ORDINARY PEOPLE, not deities: NO halo, no throne, no lotus base, no cloud base. They stand directly on the ground with a soft contact shadow.",
    NOTEXT,
])

OBJECT = "\n".join([
    "STYLE (keep identical for the whole series):",
    COMMON,
    "These are the accessories, props and building pieces that belong to the SAME toy line as the reference figures, at the same toy scale.",
    "Form: chunky, rounded, slightly inflated toy proportions; softened corners; simplified detail; no thin fragile parts; no realistic wear, dirt or wood grain.",
    "Material: glossy glazed-ceramic / vinyl surfaces; polished gold metal parts; every colour block edged with a thin polished gold bevel; "
    "the cloud-swirl (ruyi) is the ONLY ornament motif, used sparingly.",
    "Palette: ivory white as the base, vermilion red, warm orange, jade teal green, deep navy as the dark colour, polished gold. Flat clean colours, no gradients, no patterns.",
    "Objects have NO faces (animals and creatures may have the same big round glossy eyes and pink blush as the figures).",
    "Each item sits on the ground with a soft contact shadow, evenly spaced in a neat grid, generous margin, nothing overlapping, nothing cropped.",
    NOTEXT,
])

SCENE = "\n".join([
    "STYLE (keep identical for the whole series):",
    COMMON,
    "This is a toy diorama / playset from the SAME toy line as the reference figures: a miniature world built at the figures' scale.",
    "Camera: isometric-style three-quarter view from above (about 35 degrees), the whole playset visible with generous margin, nothing cropped. "
    "The playset sits on one thick base slab with rounded corners.",
    "Form: every building and object is chunky, rounded and slightly inflated, with softened corners and simplified detail; no thin fragile parts; no realistic wear or texture.",
    "Material: glossy glazed-ceramic / vinyl surfaces; polished gold metal parts; roof ridges, eaves, platforms and colour blocks edged with a thin polished gold bevel; "
    "the cloud-swirl (ruyi) is the ONLY ornament motif.",
    "Palette: ivory white and warm pale stone as the base (about half), vermilion red columns and doors, warm orange glazed roof tiles, jade teal green accents, polished gold. "
    "Flat clean colours, no gradients.",
    "No people and no figures in the scene unless stated.",
    NOTEXT,
])

REF_FIG = ("REFERENCE IMAGES: image 1 is the original STYLE reference only (do NOT copy its character, pose, TV, game controller, text or layout). "
           "The other attached images are finished sheets from THIS SAME series: match their rendering, glazed material, gold bevel edging, colour palette, "
           "lighting and background exactly, so the new image looks like it belongs to the same blind-box set. Do not copy their characters or costumes.")

# key: (aspect, layout, subject, style)
S = {}

# ───────── 玩家 ─────────
S['player_base'] = ('3:2 landscape',
    "Layout: a character design sheet showing the SAME single figure three times side by side on one plain background: front view, three-quarter view, back view. "
    "Full figure visible, feet included, nothing cropped, generous margin around each figure, figures must not overlap.",
    "the default PLAYER character of the game, an ordinary modern Taiwanese temple pilgrim as a cute friendly art-toy, standing relaxed with arms at the sides: "
    "short dark-brown hair with a few rounded fringe tufts; vermilion-red hoodie with the hood down at the back, two short gold drawstrings, "
    "a small red-and-gold omamori blessing charm hanging on the chest; slate-grey trousers with one thin gold side stripe; ivory sneakers with red soles. "
    "Gender-neutral child-like look. Accent colour: vermilion red; dark colour: slate grey.", PEOPLE)

S['player_hair'] = ('3:2 landscape',
    "Layout: a hairstyle chart. TOP ROW: the same character's head and shoulders seen from the FRONT, five times side by side, each with a different hairstyle. "
    "BOTTOM ROW: the same five hairstyles seen from the BACK, in the same order. Ten busts in total in a neat 5 x 2 grid, equal size, generous margin, nothing overlapping.",
    "the player character's five selectable hairstyles, all dark brown, all on the same face and the same red hoodie collar: "
    "(1) short hair with rounded fringe tufts; (2) two round hair buns on top, each tied with a small red band; (3) long straight hair falling past the shoulders with two side locks; "
    "(4) very short buzz cut with a high hairline; (5) a high ponytail tied with a small red band. Hair is sculpted as smooth glossy rounded chunks, not strands. "
    "Accent colour: vermilion red; dark colour: dark brown.", PEOPLE)

S['player_outfits'] = ('3:2 landscape',
    "Layout: an outfit lineup. The SAME character (same face, same short dark hair) standing in the same relaxed front-facing pose SIX times in one row, "
    "each wearing a different outfit. Full figures, feet included, equal size, evenly spaced, nothing overlapping, nothing cropped.",
    "six selectable outfits for the player character, from left to right: "
    "(1) everyday: vermilion-red hoodie, slate-grey trousers, ivory sneakers; "
    "(2) pilgrimage group: bright yellow sleeveless pilgrimage vest over an ivory long-sleeve shirt, navy trousers, a small ivory towel around the neck; "
    "(3) lay Buddhist: a simple long grey-brown lay devotee robe (haiqing) with wide sleeves and an ivory inner collar, cloth shoes; "
    "(4) palanquin bearer: ivory mandarin-collar jacket with a vermilion sash tied at the waist, vermilion headband, navy trousers, straw sandals; "
    "(5) festival best: jade-teal mandarin-collar tang jacket with gold knot buttons and one cloud-swirl on the chest, ivory trousers; "
    "(6) rainy day: translucent-looking pale yellow rain poncho with the hood up over the hoodie, red rain boots. "
    "Each outfit keeps the small red-and-gold omamori charm on the chest. Accent colours vary per outfit as described; dark colour: slate grey or navy.", PEOPLE)

S['player_accessories'] = ('3:2 landscape',
    "Layout: an accessory chart, nine separate items in a neat 3 x 3 grid, no character, each item shown alone at a three-quarter angle.",
    "wearable and carried accessories for the pilgrim player character: "
    "(1) a conical bamboo straw hat (douli) with a red chin cord; (2) a yellow pilgrimage baseball cap with a small red round badge on the front and a gold top button; "
    "(3) a red-and-gold omamori blessing pouch on a red neck cord; (4) a small triangular pilgrimage flag on a short pole, vermilion with gold edging and one cloud-swirl, small brass bell at the tip; "
    "(5) a small ivory canvas cross-body pilgrim bag with a red flap and gold clasp; (6) a wrist mala of dark wooden prayer beads with one gold bead and a short red tassel; "
    "(7) an ivory towel with one red stripe, rolled; (8) a round jade-teal water flask with a gold cap and red strap; "
    "(9) a folded yellow incense-offering shoulder sash with gold edging.", OBJECT)

S['npc_sheet'] = ('3:2 landscape',
    "Layout: a character lineup. FIVE different characters standing side by side in one row, front view, full figures, feet included, equal height except where noted, "
    "evenly spaced, nothing overlapping, nothing cropped.",
    "five ordinary people you meet at a Taiwanese temple, from left to right: "
    "(1) a temple volunteer auntie: black hair in two neat buns, warm orange volunteer vest over an ivory shirt, a small ivory fan in one hand, kind smile; "
    "(2) an old temple keeper uncle: grey buzz-cut hair, deep navy mandarin-collar jacket, holding a small bamboo broom; "
    "(3) a pilgrim on a walking pilgrimage: long brown hair, sky-blue jacket, yellow pilgrimage cap, small pilgrim flag in one hand; "
    "(4) a grandmother: grey hair in a low bun, soft pink quilted vest over an ivory blouse, slightly shorter, holding a small bag of fruit offerings; "
    "(5) a young backpacker traveller: black ponytail, green jacket, conical straw hat, small ivory backpack. "
    "Each has a different single accent colour as described; dark colour: slate grey or navy.", PEOPLE)

# ───────── 道具 ─────────
S['props_worship'] = ('3:2 landscape',
    "Layout: a prop chart, nine separate items in a neat 3 x 3 grid, each shown alone at a three-quarter angle.",
    "the worship props of a Taiwanese temple game: "
    "(1) a pair of red crescent-shaped moon blocks (jiaobei / poe divination blocks), one flat side up and one round side up; "
    "(2) a bamboo-coloured cylindrical fortune-stick tube with a red band, holding a bundle of flat ivory fortune sticks with red tips; "
    "(3) a red rectangular kneeling cushion with gold edging and one gold cloud-swirl on top; "
    "(4) a round purple meditation cushion (zafu) with a darker rim and a gold button on top; "
    "(5) a wooden fish (muyu) percussion block, rounded and warm brown, resting on a small red cushion, with its short padded mallet beside it; "
    "(6) a bronze singing bowl (qing) on a small red cushion with a short wooden striker; "
    "(7) a loop of dark-brown wooden prayer beads with one gold bead and a red tassel; "
    "(8) a lotus lamp: a gold base with two rings of soft pink lotus petals and a warm glowing flame in the centre; "
    "(9) a small blessing lamp: a gold stand with a warm amber glass shade, softly glowing.", OBJECT)

S['props_temple'] = ('3:2 landscape',
    "Layout: a prop chart, nine separate items in a neat 3 x 3 grid, each shown alone at a three-quarter angle.",
    "the furnishings of a Taiwanese temple: "
    "(1) a large three-legged bronze incense burner with a round belly, gold rim and a small hexagonal pavilion roof on four posts; "
    "(2) a red offering table with gold edging, carrying two blue-and-white flower vases, a plate of oranges and two red candles with small flames; "
    "(3) a round red paper lantern with gold top and bottom caps and a gold tassel; (4) the same lantern in golden yellow; "
    "(5) a bronze temple bell hanging in a short red wooden frame; (6) a red temple drum with gold studs on a short red stand; "
    "(7) a tall hexagonal blessing-lamp tower: a red column covered in a grid of tiny glowing amber lamp cells, with a gold hexagonal roof; "
    "(8) a round ceramic pot of bright flowers; (9) a fortune-slip cabinet: a red-brown chest of many small square drawers, each with a tiny gold knob.", OBJECT)

# ───────── 公廟 ─────────
S['temple_hall'] = ('3:2 landscape',
    "Layout: two views of the SAME single building side by side on one plain background: LEFT a straight front elevation view, RIGHT a three-quarter view from slightly above. "
    "Whole building visible in both, generous margin, nothing cropped.",
    "the main hall of a traditional Taiwanese (Minnan / Hokkien style) temple as a cute chunky toy building: a raised ivory stone platform with a short flight of front steps and low stone balustrades; "
    "a row of round vermilion-red columns, the two centre front columns are grey stone dragon columns with a simplified dragon coiling around each; "
    "vermilion walls with a pale stone base course; three pairs of red doors with gold studs, the centre doors open; a blank dark-blue name plaque with a gold frame above the centre door (the plaque is EMPTY, no writing); "
    "a double-eaved hip-and-gable roof of warm orange glazed tiles with strongly upturned swallowtail ridge ends; "
    "on the main ridge two small green ceramic dragons facing a little gold-and-red pagoda in the middle; round red lanterns hanging under the eaves.", SCENE.replace(
        "Camera: isometric-style three-quarter view from above (about 35 degrees), the whole playset visible with generous margin, nothing cropped. The playset sits on one thick base slab with rounded corners.",
        "Camera: as described in the layout. The building stands on its own platform; no extra scenery."))

S['temple_parts'] = ('3:2 landscape',
    "Layout: a building-kit chart, nine separate pieces in a neat 3 x 3 grid, each shown alone at a three-quarter angle.",
    "the modular building pieces of a traditional Taiwanese temple toy playset: "
    "(1) a short section of orange glazed tile roof with an upturned swallowtail ridge end; "
    "(2) a ridge ornament: two small green ceramic dragons facing a little gold-and-red pagoda; "
    "(3) a grey stone dragon column with a simplified dragon coiling around it, on a round stone base; "
    "(4) a plain round vermilion-red column on a round stone base with a gold capital block; "
    "(5) a pair of cute stone guardian lions on square pedestals, one with a ball under its paw, one with a cub, with big round glossy eyes; "
    "(6) a pair of red temple door leaves with rows of round gold studs and gold ring handles; "
    "(7) a blank horizontal name plaque, dark blue with a thick gold frame, completely EMPTY; "
    "(8) a short section of ivory stone balustrade with rounded posts topped by small balls; "
    "(9) a short flight of ivory stone steps with a carved sloping centre ramp showing one cloud-swirl.", OBJECT)

S['temple_longshan'] = ('3:2 landscape',
    "Layout: one single diorama filling the frame.",
    "a whole traditional Taiwanese temple complex in the layout of Lungshan Temple in Wanhua, Taipei, as a cute toy playset, front (south) at the bottom of the image: "
    "a four-column stone entrance gateway with three small orange roofs; a stone-paved forecourt with a small rock-and-waterfall pool on the right side and a koi pond on the left; "
    "a front hall with three bays and a double-eaved orange roof, flanked by two smaller side gate halls; "
    "a square courtyard behind it with one large bronze incense burner in the centre; "
    "in the middle of the courtyard the tall MAIN HALL on a high stone platform with a double-eaved orange roof and green ridge dragons, the largest building; "
    "long side wings on the left and right of the courtyard, each with a small hexagonal two-tier tower (bell tower and drum tower); "
    "a long rear hall across the back with three roofs. Strings of red and yellow lanterns across the forecourt; a few round green trees and flower pots.", SCENE)

S['temple_generic'] = ('3:2 landscape',
    "Layout: one single diorama filling the frame.",
    "a small neighbourhood Taiwanese folk temple as a cute toy playset: one single-eaved hall with an orange swallowtail roof and green ridge dragons, two stone dragon columns in front, "
    "open red doors showing a red-and-gold altar niche inside (the niche is EMPTY, no statue); a blank dark-blue plaque with a gold frame over the door; "
    "a small stone-paved forecourt with one bronze incense burner in the centre, a red offering table, two strings of red and yellow lanterns on red poles, "
    "low brick-red side walls, two round green trees and two flower pots.", SCENE)

S['temple_altar'] = ('3:2 landscape',
    "Layout: one single diorama filling the frame, seen from the front and slightly above, like looking into an open-fronted room box.",
    "the interior of a Taiwanese temple hall as a cute toy room box with the front wall removed: vermilion walls, two red columns; "
    "at the back a wide red altar platform with a gold front rail and a gold-framed altar niche with a small orange canopy roof (the niche and the platform are EMPTY, no statues); "
    "three small blank dark-red name tablets with gold frames along the front of the platform (EMPTY, no writing); "
    "in front a red offering table with flower vases, a plate of oranges and two red candles; a red kneeling cushion on the ivory stone floor in front of the table; "
    "two round red lanterns hanging from the ceiling beam; the ceiling beam painted in a simple band of red, teal and gold blocks.", SCENE)

# ───────── 地圖 ─────────
S['map_taiwan'] = ('2:3 portrait',
    "Layout: one single diorama filling the frame, seen from above at a steep angle (about 60 degrees), north at the top.",
    "a toy relief map of the island of Taiwan (the real sweet-potato leaf shape: long north-south, pointed southern tip, wider in the middle, mountains along the eastern half, flat plains on the west), "
    "floating on a glossy aqua-blue sea slab: a pale sand beach rim around the whole coast, bright soft-green land, a chain of chunky rounded green mountains down the centre-east with the tallest ones snow-capped, "
    "many tiny round trees; one thin grey railway loop around the island and one orange high-speed-rail line down the west coast with small white round stations; "
    "about a dozen tiny cute temple markers (red walls, orange roof, gold ball on top) scattered around the island, most on the west side; "
    "a few tiny offshore islets on the west and southeast; three or four puffy ivory clouds floating above the sea.", SCENE.replace(
        "Camera: isometric-style three-quarter view from above (about 35 degrees), the whole playset visible with generous margin, nothing cropped. The playset sits on one thick base slab with rounded corners.",
        "Camera: as described in the layout; the whole island and some sea around it visible with generous margin, nothing cropped.").replace(
        "Palette: ivory white and warm pale stone as the base (about half), vermilion red columns and doors, warm orange glazed roof tiles, jade teal green accents, polished gold. Flat clean colours, no gradients.",
        "Palette: aqua-blue sea, pale sand, soft fresh green land, deeper green mountains, ivory clouds and snow, vermilion red and warm orange for temples and the rail line, small polished gold details. Flat clean colours, no gradients."))

S['map_elements'] = ('3:2 landscape',
    "Layout: a chart of twelve separate small items in a neat 4 x 3 grid, each shown alone at a three-quarter angle.",
    "the map pieces of a Taiwan pilgrimage board-game: "
    "(1) a tiny temple marker, active: red walls, orange upturned roof, gold ball on top, standing on a glowing gold ring base; "
    "(2) the same tiny temple marker, locked: entirely pale grey, on a plain white ring base; "
    "(3) a chunky rounded green mountain; (4) a taller rounded mountain with an ivory snow cap; (5) a cluster of three tiny round trees; (6) a puffy ivory cloud; "
    "(7) a small white round railway station disc with an orange roof; (8) a cute green city bus; (9) a cute orange-and-blue local train engine with one carriage; "
    "(10) a cute white high-speed train with one orange stripe and a rounded nose; (11) a cute small white passenger plane with a red tail; "
    "(12) a tiny sandy islet with one palm tree. Vehicles have no faces.", OBJECT)

# ───────── 玩家的家 ─────────
S['home_room'] = ('3:2 landscape',
    "Layout: one single cutaway diorama filling the frame: a room box with the front and right walls removed so the whole interior is visible, plus a strip of garden in front.",
    "the player's home: a calm Japanese-era Taiwanese tatami meditation room as a cute toy playset: pale green-gold tatami floor mats with dark green borders; cream walls with warm wooden posts and wainscot; "
    "a paper-screen window with a wooden lattice on the left wall, softly glowing; "
    "at the centre of the back wall a wooden home altar table with gold edging, carrying two pink lotus lamps, a plate of fruit and a flower vase, with an EMPTY space in the middle for a statue, "
    "and two blank ivory hanging scrolls on the wall either side (EMPTY, no writing); a red kneeling cushion and a purple round meditation cushion in front of the altar, with a wooden fish and a bronze singing bowl beside them; "
    "in the back-left corner a small wooden display shelf with gold edging (EMPTY shelves); on the right a low wooden writing desk with a red notebook, a blue pen pot and a small amber lamp; "
    "a futon bed with a soft blue quilt and a white pillow; a low tea table with a brown teapot and two white cups; "
    "a wooden veranda step along the front; in the garden strip: three round stepping stones, a small stone lantern, a clump of green bamboo, a round tree, and a little wooden garden gate with a dark roof.", SCENE)

S['home_furniture'] = ('3:2 landscape',
    "Layout: a furniture chart, twelve separate items in a neat 4 x 3 grid, each shown alone at a three-quarter angle.",
    "the furniture of a calm tatami meditation room: "
    "(1) a wooden home altar table with gold edging; (2) a small wooden display shelf with three tiers and gold edging, empty; "
    "(3) a low wooden writing desk with a red notebook and a blue pen pot holding three pens; (4) a small amber-shaded desk lamp on a gold stand; "
    "(5) a futon bed with a soft blue quilt and a white pillow; (6) a low tea table with a round brown teapot and two white cups; "
    "(7) a blank ivory hanging scroll with dark wooden rods, completely EMPTY; (8) a paper-screen window panel with a wooden lattice; "
    "(9) a grey stone garden lantern with a softly glowing window; (10) a clump of three green bamboo stalks in a low stone ring; "
    "(11) a little wooden garden gate with a dark tiled roof; (12) a single pale green tatami mat with a dark green border.", OBJECT.replace(
        "Palette: ivory white as the base, vermilion red, warm orange, jade teal green, deep navy as the dark colour, polished gold. Flat clean colours, no gradients, no patterns.",
        "Palette: ivory white and warm honey wood as the base, soft blue, pale tatami green, vermilion red accents, polished gold. Flat clean colours, no gradients, no patterns."))

# ───────── 介面圖示 ─────────
S['ui_icons'] = ('1:1 square',
    "Layout: an icon chart, sixteen separate small 3D icons in a neat 4 x 4 grid, each centred in its own cell, all the same size, each shown straight-on with a slight three-quarter tilt.",
    "the interface icons of a temple pilgrimage game, each a single chunky glossy toy object: "
    "(1) two mitten hands pressed together in prayer; (2) a round speech bubble; (3) a small red passport booklet with a gold cloud-swirl on the cover; (4) a chunky video camera; "
    "(5) a tiny house with an orange roof; (6) a folded map with a red pin; (7) a round speaker with two sound waves; (8) a gold padlock; "
    "(9) a pair of red crescent moon blocks; (10) a bamboo fortune-stick tube; (11) a pink lotus lamp with a flame; (12) a wooden fish with a mallet; "
    "(13) a loop of prayer beads; (14) a bronze temple bell; (15) a red round stamp seal with a gold handle; (16) a gold compass with a red needle.", OBJECT)


def build(key):
    aspect, layout, subject, style = S[key]
    return "\n".join([
        f"Generate one image with your image generation tool and save it as ./art/concept/{key}.png (aspect {aspect}).",
        REF_FIG,
        layout,
        f"Subject: {subject}",
        style,
        "After saving, print the path and pixel size.",
    ]) + "\n"


if __name__ == '__main__':
    for k in S:
        (OUT / f'{k}.txt').write_text(build(k))
    print(len(S), 'prompts:', ' '.join(S))
