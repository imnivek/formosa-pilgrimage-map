# 神明規格表：每尊神＝「模組組合＋色票」。新增神明只要加一筆，不必寫建模程式。
# 欄位：posture 姿勢（lotus 盤坐／chair 垂足坐／stand 立姿）、seat 座台、head 冠帽、beard 鬚、
#       eyes 眼（round／serene 垂目／smile 笑眼／fierce 怒目）、brows 眉、held 持物（L＝神像左手、R＝右手）、
#       colors：main 主色（外袍）、inner 副色（內襯／下裳）、accent 點綴色（背光、寶石）、dark 深色。
IVORY = '#f4ecdf'
NAVY = '#1f2a44'
SKIN = '#fbdcc6'

DEITIES = {
    'guanyin': dict(name='觀世音菩薩', posture='lotus', seat='lotus', head='veil', eyes='serene', brows='gentle', urna=True, ears='long',
                    hair='#5a3d2e', held=dict(L='vase', R='willow'), colors=dict(main=IVORY, inner='#b7c9a4', accent='#f2a0b4', dark='#8fa37e')),
    'wenshu': dict(name='文殊菩薩', posture='lotus', seat='lotus', head='crown5', eyes='serene', brows='gentle', urna=True, ears='long',
                   held=dict(R='sword'), colors=dict(main=IVORY, inner='#e9b949', accent='#4f8fc9', dark='#2c4a73')),
    'puxian': dict(name='普賢菩薩', posture='lotus', seat='lotus', head='crown5', eyes='serene', brows='gentle', urna=True, ears='long',
                   held=dict(L='lotus'), colors=dict(main=IVORY, inner='#e9b949', accent='#3f9a84', dark='#2a6a5a')),
    'dizang': dict(name='地藏王菩薩', posture='lotus', seat='lotus', head='crown5', eyes='serene', brows='gentle', urna=True, ears='long',
                   held=dict(L='pearl', R='xizhang'), colors=dict(main='#dba63f', inner='#b5302a', accent='#e9b949', dark='#7a2520')),
    'mazu': dict(name='天上聖母', posture='chair', seat='throne', head='mian', eyes='round', brows='gentle',
                 held=dict(R='tablet', L='tablet_hand'), colors=dict(main='#c8322b', inner=IVORY, accent='#e2574c', dark=NAVY)),
    'zhusheng': dict(name='註生娘娘', posture='chair', seat='throne', head='phoenix', eyes='round', brows='gentle',
                     held=dict(L='book', R='brush'), colors=dict(main='#e56f8c', inner=IVORY, accent='#f2a0b4', dark=NAVY)),
    'wangmu': dict(name='瑤池金母', posture='chair', seat='throne', head='phoenix', eyes='round', brows='gentle',
                   held=dict(L='peach'), colors=dict(main='#e9b63a', inner=IVORY, accent='#e2574c', dark=NAVY)),
    'guangong': dict(name='關聖帝君', posture='chair', seat='throne', head='warrior', eyes='fierce', brows='fierce', beard='black_long', armor=True,
                     skin='#d9453b', held=dict(R='guandao', L='beard'), colors=dict(main='#2f8a57', inner=IVORY, accent='#9fd0a8', dark=NAVY)),
    'wenchang': dict(name='文昌帝君', posture='chair', seat='throne', head='official', eyes='round', brows='bold', beard='short',
                     held=dict(R='brush', L='book'), colors=dict(main='#b5302a', inner=IVORY, accent='#e2574c', dark='#2a2422')),
    'kuixing': dict(name='大魁星君', posture='chair', seat='throne', head='official', eyes='fierce', brows='fierce', skin='#d9a27e',
                    held=dict(R='brush', L='ingot'), colors=dict(main='#3d6fa8', inner=IVORY, accent='#7fb0e0', dark='#2a2422')),
    'yuelao': dict(name='月老神君', posture='chair', seat='throne', head='elder', eyes='smile', brows='elder', beard='white_long',
                   held=dict(R='thread_staff', L='book'), colors=dict(main='#e7a93a', inner=IVORY, accent='#e2574c', dark='#8a2520')),
    'huatuo': dict(name='華佗仙師', posture='chair', seat='throne', head='scholar', eyes='round', brows='bold', beard='black',
                   held=dict(L='gourd'), colors=dict(main='#3d6fa8', inner=IVORY, accent='#7fb0e0', dark=NAVY, sub='#26486f')),
    'tudigong': dict(name='福德正神', posture='chair', seat='throne', head='yuanwai', eyes='smile', brows='elder', beard='white_long',
                     held=dict(L='ingot', R='staff'), colors=dict(main='#e9a13a', inner=IVORY, accent='#f0c040', dark='#5a3a26')),
    'chenghuang': dict(name='城隍爺', posture='chair', seat='throne', head='official', eyes='round', brows='fierce', beard='black',
                       held=dict(R='tablet', L='tablet_hand'), colors=dict(main='#2f4f8f', inner=IVORY, accent='#7fb0e0', dark='#2a2422')),
    'shuixian': dict(name='水仙尊王', posture='chair', seat='throne', head='emperor', eyes='round', brows='bold', beard='black',
                     held=dict(R='tablet', L='tablet_hand'), colors=dict(main='#2a7fae', inner=IVORY, accent='#7fd0e0', dark=NAVY)),
    'sanguan': dict(name='三官大帝', posture='chair', seat='throne', head='emperor', eyes='round', brows='bold', beard='black',
                    held=dict(R='tablet', L='tablet_hand'), colors=dict(main='#d9a52e', inner=IVORY, accent='#e2574c', dark=NAVY)),
    'wangye': dict(name='王爺', posture='chair', seat='throne', head='emperor', eyes='fierce', brows='fierce', beard='black', skin='#e0a987',
                   held=dict(R='tablet', L='tablet_hand'), colors=dict(main='#7b3fa0', inner=IVORY, accent='#b98ad6', dark=NAVY)),
    'nezha': dict(name='中壇元帥', posture='stand', seat='cloud', head='buns', eyes='round', brows='bold',
                  held=dict(R='spear', L='ring'), colors=dict(main='#d9463a', inner=IVORY, accent='#f0c040', dark=NAVY)),
    'weituo': dict(name='韋馱菩薩', posture='stand', seat='cloud', head='helmet', eyes='round', brows='bold', armor=True,
                   held=dict(R='vajra', L='vajra_hand'), colors=dict(main=IVORY, inner='#c8322b', accent='#e2574c', dark=NAVY)),
    'qielan': dict(name='伽藍菩薩', posture='stand', seat='cloud', head='helmet', eyes='fierce', brows='fierce', beard='black_long', armor=True,
                   skin='#d9453b', held=dict(R='guandao'), colors=dict(main='#2f8a57', inner=IVORY, accent='#9fd0a8', dark=NAVY)),
    # 新增神明示範：只加規格，不寫建模程式（龍山寺後殿配祀）
    'chitou': dict(name='池頭夫人', posture='chair', seat='throne', head='phoenix', eyes='round', brows='gentle',
                   held=dict(L='lotus'), colors=dict(main='#3f9a84', inner=IVORY, accent='#f2a0b4', dark=NAVY)),
    'ziyang': dict(name='紫陽夫子', posture='chair', seat='throne', head='scholar', eyes='round', brows='elder', beard='white_long',
                   held=dict(L='book'), colors=dict(main='#6b4a9a', inner=IVORY, accent='#b98ad6', dark='#2a2422')),
}

# 信眾外觀（要與 public/src/data.js 的 LOOKS 對齊）
PILGRIM = dict(skin='#ffe0c2', hair='#2b2420', top='#d94a3d', pants='#6b6f7a', hair_styles=5, hats=3)
