// 臺灣前 20 大廟宇 O2O 朝聖資料（四語名稱・觀光客交通・建築平面圖・文化史跡・Google Maps 導航）
import { h } from './ui.js';
import { t, pick, getLang, reg } from './i18n.js';

export const REGIONS = [
  { id: 'all',     key: 'map_all',     center: [-0.4, 1.6], dist: null },
  { id: 'north',   key: 'reg_north',   center: [4.2, -11.8], dist: 16 },
  { id: 'central', key: 'reg_central', center: [-3.2, -3.2], dist: 18 },
  { id: 'south',   key: 'reg_south',   center: [-4.6, 8.8],  dist: 19 },
  { id: 'east',    key: 'reg_east',    center: [5.4, -0.5],  dist: 24 },
  { id: 'island',  key: 'reg_island',  center: [-11.8, 1.5], dist: 16 },
];

// 簡潔建立四語物件
const L = (zh, en, ja, ko) => reg({ 'zh-TW': zh, en, ja, ko });

// 平面圖殿堂物件產生器
const H = (name, deity, desc, row, span = 2) => ({ name, deity, desc, row, span });

export const O2O_DATA = {
  longshan: {
    region: 'north',
    name: L('艋舺龍山寺', 'Bangka Lungshan Temple', '艋舺龍山寺', '멍자 용산사'),
    city: L('臺北・萬華', 'Wanhua, Taipei', '台北・万華', '타이베이 완화'),
    deity: L('觀世音菩薩', 'Guanyin Bodhisattva', '観世音菩薩', '관세음보살'),
    blurb: L('建於 1738 年的臺北發源古剎，佛道儒合一，必看全臺唯一銅鑄蟠龍柱與無釘八角藻井。',
      'Founded in 1738, Taipei’s most iconic temple blending Buddhist and Taoist traditions, famed for its bronze dragon pillars and nail-free octagonal caisson.',
      '1738年創建の台北最古級の名刹。仏教と道教が融合し、台湾唯一の銅製龍柱と釘を使わない八角藻井が必見です。',
      '1738년 창건된 타이베이 대표 고찰. 불교와 도교가 어우러지며 대만 유일의 청동 용기둥과 못 없는 팔각 조정이 유명합니다.'),
    address: '臺北市萬華區廣州街211號',
    hours: '06:00 – 22:00',
    photo: 'images/heritage/dragon.jpg',
    transit: L(
      ['🚇 台北捷運板南線（藍線）「龍山寺站」1 號出口，步行 3 分鐘即達山門', '🚆 台鐵「萬華車站」步行約 7 分鐘'],
      ['🚇 Taipei MRT Bannan Line (Blue) to Longshan Temple Station, Exit 1 (3-min walk)', '🚆 TRA Wanhua Station (7-min walk)'],
      ['🚇 台北MRT板南線（青）「龍山寺駅」1番出口より徒歩3分', '🚆 台鉄「万華駅」より徒歩約7分'],
      ['🚇 타이베이 MRT 반난선(파란색) 용산사역 1번 출구 도보 3분', '🚆 대만철도 완화역 도보 7분']
    ),
    nearby: L('剝皮寮歷史街區・華西街觀光夜市・廣州街夜市', 'Bopiliao Historic Block · Huaxi Street Night Market', '剝皮寮歴史街区・華西街観光夜市', '보피랴오 역사거리 · 화시제 야시장'),
    floorplan: {
      layout: L('三進四合院「回」字型格局', '3-Courtyard Traditional Siheyuan', '三進四合院「回」字型配置', '3진 사합원 전통 배치'),
      halls: [
        H(L('山門與淨心瀑布', 'Main Gate & Waterfall', '山門・浄心滝', '산문과 폭포'), L('入龍門・出虎口', 'Enter Dragon / Exit Tiger', '龍門から入る', '용문으로 입장'), L('左側龍門進、右側虎口出，先觀淨心瀑布洗塵。', 'Enter via the Dragon Gate on the right (facing temple).', '右側の龍門から入り、左側の虎口から出ます。', '오른쪽 용문으로 들어가 왼쪽 호구로 나옵니다.'), 0, 2),
        H(L('三川殿（前殿）', 'Front Hall', '三川殿（前殿）', '삼천전 (전전)'), L('銅鑄龍柱・八角藻井', 'Bronze Pillars & Caisson', '銅製龍柱・八角藻井', '청동 용기둥 · 팔각 조정'), L('抬頭看無釘八角網目藻井與全臺唯一青銅龍柱。', 'Look up at the intricate nail-free octagonal caisson.', '釘を使わない八角藻井と青銅の龍柱が見どころ。', '못 없는 팔각 조정과 청동 용기둥을 감상하세요.'), 1, 2),
        H(L('圓通寶殿（正殿）', 'Main Hall', '円通宝殿（正殿）', '원통보전 (정전)'), L('觀世音菩薩', 'Guanyin', '観世音菩薩', '관세음보살'), L('主祀觀音佛祖，二戰空襲中奇蹟完好留存。', 'Dedicated to Guanyin, miraculously spared in WWII.', '戦災を免れた奇跡の観音様が鎮座します。', '제2차 세계대전 공습에서도 기적적으로 보존된 정전.'), 2, 2),
        H(L('後殿（天上聖母／文昌／月老）', 'Rear Hall (Mazu / Wenchang / Yuelao)', '後殿（媽祖・文昌・月下老人）', '후전 (마조·문창·월하노인)'), L('媽祖・關公・月老', 'Mazu, Guan Yu, Yuelao', '媽祖・関羽・月下老人', '마조·관우·월하노인'), L('一次祈求學業、事業、健康與良緣紅線。', 'Pray for love (Yuelao), exams (Wenchang), and safety (Mazu).', '縁結びの月下老人や学業の文昌帝君が並びます。', '인연(월하노인), 학업(문창), 안전(마조)을 기원합니다.'), 3, 2),
      ],
    },
    heritage: [
      { ic: '🐉', title: L('全臺唯一銅鑄蟠龍柱', 'Taiwan’s Only Bronze Dragon Pillars', '台湾唯一の銅製蟠龍柱', '대만 유일 청동 반룡주'), desc: L('1919 年鑄造，以青銅打造立體盤龍與封神榜人物，是台灣廟宇罕見珍品。', 'Cast in 1919 in bronze with relief figures from classic mythology—unique in Taiwan.', '1919年鋳造の希少な青銅龍柱。細密な人物彫刻が圧巻です。', '1919년 주조된 희귀 청동 용기둥으로 정교한 신화 조각이 돋보입니다.') },
      { ic: '🕸️', title: L('無釘八角網目藻井', 'Nail-Free Octagonal Caisson', '釘を使わない八角藻井', '못 없는 팔각 목조 조정'), desc: L('純木榫卯層層往上收束如蜘蛛網，展現台灣大木匠師極致結構美學。', 'Interlocking wooden brackets spiraling upward like a cobweb without a single nail.', '釘を一本も使わず木組みだけで組まれた見事な天井装飾。', '못 하나 없이 나무 짜맞춤만으로 완성한 전통 목조 천장 걸작.') },
    ],
  },

  xiahai: {
    region: 'north',
    name: L('臺北霞海城隍廟', 'Taipei Xia-Hai City God Temple', '台北霞海城隍廟', '타이베이 샤하이 성황묘'),
    city: L('臺北・大同迪化街', 'Dadaocheng, Taipei', '台北・迪化街', '타이베이 디화제'),
    deity: L('霞海城隍爺・月下老人', 'City God & Yuelao (Matchmaker)', '霞海城隍爺・月下老人', '성황신 · 월하노인'),
    blurb: L('1859 年建於大稻埕，全球旅人求良緣必訪的月老聖地，提供英日韓多語參拜導覽。',
      'Built in 1859 in historic Dadaocheng, world-famous for Yuelao (God of Love) with multilingual guides in EN/JA/KO.',
      '1859年創建、迪化街の中心に佇む最強の縁結びスポット。日本語での参拝案内も充実しています。',
      '1859년 다다오청에 세워진 세계적인 인연 기원 명소. 한국어 참배 안내와 평안차 제공.'),
    address: '臺北市大同區迪化街一段61號',
    hours: '07:00 – 19:00',
    photo: 'images/temples/xiahai.jpg',
    transit: L(
      ['🚇 台北捷運松山新店線（綠線）「北門站」3 號出口，沿塔城街接迪化街步行 8 分鐘', '🚌 捷運雙連站 2 號出口轉公車 811／民生幹線至迪化街口'],
      ['🚇 Taipei MRT Songshan-Xindian Line (Green) to Beimen Station, Exit 3 (8-min walk)', '🚌 MRT Shuanglian Exit 2 → Bus 811 to Dihua St.'],
      ['🚇 台北MRT松山新店線（緑）「北門駅」3番出口より徒歩8分', '🚌 MRT双連駅よりバス811で迪化街口下車'],
      ['🚇 타이베이 MRT 쑹산신뎬선(초록색) 베이먼역 3번 출구 도보 8분', '🚌 솽롄역 2번 출구에서 811번 버스 환승']
    ),
    nearby: L('迪化街百年巴洛克街屋・永樂布市・大稻埕碼頭夕陽', 'Dihua Street Old Town · Yongle Fabric Market · Dadaocheng Wharf', '迪化街レトロ街並み・永楽市場・大稲埕埠頭', '디화제 옛거리 · 융러시장 · 다다오청 부두'),
    floorplan: {
      layout: L('百年「雞母穴」精巧單進格局', 'Compact Single-Hall Historic Layout', '風水「鶏母穴」のコンパクトな単進配置', '풍수 명당의 아담한 단진 구조'),
      halls: [
        H(L('廟埕天公爐與平安茶亭', 'Courtyard & Peace Tea', '廟埕・平安茶コーナー', '앞마당 · 평안차'), L('玉皇上帝', 'Jade Emperor', '玉皇大帝', '옥황상제'), L('入口免費提供紅棗枸杞平安茶，多語志工親切引導。', 'Free sweet red-date tea and multilingual worship guides.', '無料の縁結び茶と多言語ガイドが迎えてくれます。', '무료 대추 구기자 평안차와 다국어 안내 제공.'), 0, 2),
        H(L('正殿（階梯式神龕）', 'Main Altar (Tiered)', '正殿（階段式神壇）', '정전 (계단식 신단)'), L('霞海城隍爺・月下老人', 'City God & Yuelao', '城隍爺・月下老人', '성황신 · 월하노인'), L('百餘尊神像呈階梯狀排列，前排即為超靈驗月下老人。', 'Over 600 small statues arranged in tiers, led by Yuelao.', '数百の神像が並ぶ独特の構造。月下老人にお参り。', '계단식으로 모신 수백 신상과 인연의 신 월하노인.'), 1, 2),
        H(L('義勇公與偏殿', 'Side Shrines', '義勇公・偏殿', '의용공 · 편전'), L('38 義勇公・城隍夫人', '38 Martyrs & Lady City God', '義勇公・城隍夫人', '38 의용공 · 성황부인'), L('向城隍夫人祈求家庭幸福美滿、向義勇公祈求除小人。', 'Pray to Lady City God for a happy marriage.', '城隍夫人には夫婦円満を祈願します。', '성황부인께 가정 화목과 행복한 결혼을 기원합니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '❤️', title: L('享譽國際的月老紅線文化', 'World-Famous Red String of Fate', '世界的に有名な赤い糸文化', '세계적인 월하노인 붉은 실 문화'), desc: L('每年見證數千對海內外情侶還願喜餅，廟方提供英日韓多語步驟說明。', 'Thousands of couples return each year with wedding cakes; multilingual guides available.', '毎年数千組のカップルがお礼参りに訪れる、国際的な縁結びの聖地。', '매년 수천 쌍이 감사 인사를 전하는 국제적 인연 기원 성지.') },
      { ic: '🏛️', title: L('160 年不擴建的「雞母穴」古廟', 'Unchanged Since 1859', '1859年から変わらぬ原貌', '1859년 원형을 간직한 고찰'), desc: L('佔地雖僅 46 坪卻容納六百餘尊神像，完整保留清代大稻埕信仰核心。', 'Preserves its original 1859 footprint without expansion, housing 600+ historic statues.', '46坪の小さな敷地に600体以上の神像を祀る貴重な歴史建築。', '아담한 규모 속에 600여 신상을 모신 청나라 시대 원형 사찰.') },
    ],
  },

  baoan: {
    region: 'north',
    name: L('大龍峒保安宮', 'Dalongdong Baoan Temple', '大龍峒保安宮', '다룽둥 보안궁'),
    city: L('臺北・大同大龍峒', 'Dalongdong, Taipei', '台北・大龍峒', '타이베이 다룽둥'),
    deity: L('保生大帝（醫神）', 'Baosheng Dadi (God of Medicine)', '保生大帝（医神）', '보생대제 (의술의 신)'),
    blurb: L('榮獲聯合國教科文組織（UNESCO）亞太文化資產保存獎的國定古蹟，建築美學冠絕全臺。',
      'Winner of the UNESCO Asia-Pacific Heritage Conservation Award, renowned for exquisite woodcarving and murals.',
      'ユネスコ（UNESCO）アジア太平洋文化遺産保全賞を受賞した国定古跡。彫刻と壁画の美しさは台湾随一。',
      '유네스코(UNESCO) 아태 문화유산 보존상을 수상한 국정 고적. 정교한 목조각과 벽화가 압권입니다.'),
    address: '臺北市大同區哈密街61號',
    hours: '06:00 – 21:00',
    photo: 'images/temples/baoan.jpg',
    transit: L(
      ['🚇 台北捷運淡水信義線（紅線）「圓山站」2 號出口，穿過大龍街與臺北孔廟步行 7 分鐘'],
      ['🚇 Taipei MRT Tamsui-Xinyi Line (Red) to Yuanshan Station, Exit 2 (7-min walk past Confucius Temple)'],
      ['🚇 台北MRT淡水信義線（赤）「圓山駅」2番出口より台北孔子廟経由で徒歩7分'],
      ['🚇 타이베이 MRT 단수이신이선(빨간색) 위안산역 2번 출구 도보 7분 (공자묘 인접)']
    ),
    nearby: L('臺北孔廟・大龍街夜市・花博公園圓山園區', 'Taipei Confucius Temple · Dalong Night Market · Taipei Expo Park', '台北孔子廟・大龍街夜市・花博公園', '타이베이 공자묘 · 다룽제 야시장 · 원산 화보공원'),
    floorplan: {
      layout: L('國定古蹟三殿回字型宏偉格局', 'National Monument 3-Hall Layout', '国定古跡・三殿回字型配置', '국정 고적 3전 회자형 배치'),
      halls: [
        H(L('三川殿與仁獸法獸石獅', 'Front Hall & Open-Mouth Lions', '三川殿・阿吽のない石獅子', '삼천전 · 쌍개구 석사자'), L('對場作木雕', 'Dueling Master Carvings', '対場作木彫', '장인 대결 목조각'), L('左右兩側由不同名師「對場競技」打造，細看龍柱與雙雙張口石獅。', 'East and west wings carved by rival masters; both stone lions have open mouths.', '東西を異なる名工が競作した木彫と、両方口を開けた珍しい石獅子。', '동서 양쪽을 다른 장인이 경쟁 제작한 목조각과 두 마리 모두 입을 벌린 석사자.'), 0, 2),
        H(L('正殿與潘麗水迴廊壁畫', 'Main Hall & Pan Li-Shui Murals', '正殿・潘麗水壁画回廊', '정전 · 판리수이 벽화 회랑'), L('保生大帝・36 官將', 'Baosheng Dadi', '保生大帝（医神）', '보생대제 (건강 수호)'), L('祈求身體健康與醫療順遂，迴廊珍藏七幅國寶畫師潘麗水巨幅壁畫。', 'Pray for health; admire 7 monumental folk-tale murals around the corridor.', '健康長寿の医神。回廊には国宝画師・潘麗水の7大壁画が残ります。', '건강을 기원하며 회랑의 국보 화가 판리수이 벽화 7점을 감상하세요.'), 1, 2),
        H(L('後殿（神農殿）與凌霄寶殿', 'Rear Hall & Lingxiao Hall', '後殿（神農殿）・凌霄宝殿', '후전(신농전) · 능소보전'), L('神農大帝・玉皇上帝', 'Shennong & Jade Emperor', '神農大帝・玉皇大帝', '신농대제 · 옥황상제'), L('主祀藥草之神神農大帝，後方樓閣可俯瞰三進飛簷屋頂。', 'Dedicated to Shennong; upper terrace overlooks the sweeping tiled roofs.', '薬草の神・神農大帝を祀り、上階から美しい屋根瓦を一望できます。', '약초의 신 신농대제를 모시며 위층에서 웅장한 지붕선을 감상할 수 있습니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🏆', title: L('UNESCO 亞太文化資產保存獎', 'UNESCO Heritage Award (2003)', 'ユネスコ文化遺産保全賞', '유네스코 문화유산 보존상'), desc: L('以傳統古法自力修復古蹟，獲聯合國教科文組織國際肯定，成為台灣古蹟修護典範。', 'Honored by UNESCO in 2003 for authentic, community-funded traditional restoration.', '伝統技法による自主修復が2003年ユネスコに高く評価されました。', '전통 기법으로 자체 복원해 2003년 유네스코 보존상을 수상했습니다.') },
      { ic: '🎨', title: L('國寶畫師潘麗水七幅經典壁畫', 'Master Pan Li-Shui’s 7 Murals', '国宝画師・潘麗水の七大壁画', '국보 화가 판리수이의 7대 벽화'), desc: L('正殿四周迴廊保留 1973 年彩繪真跡，筆觸剛柔並濟，宛如免費宗教美術館。', 'Seven vibrant 1973 mythological murals lining the main hall corridor.', '正殿回廊を彩る1973年の肉筆壁画はまさに生きた美術館です。', '1973년 그려진 7폭의 대형 신화 벽화가 회랑을 장식합니다.') },
    ],
  },

  xingtian: {
    region: 'north',
    name: L('臺北行天宮', 'Xingtian Temple', '行天宮（恩主公廟）', '타이베이 싱톈궁'),
    city: L('臺北・中山', 'Zhongshan, Taipei', '台北・中山', '타이베이 중산'),
    deity: L('關聖帝君（五聖恩主）', 'Guan Yu (God of Integrity & Business)', '関聖帝君（関羽）', '관성제군 (관우)'),
    blurb: L('全臺首創「無香無供」環保清淨道場，以雙手合十心香與免費藍衣志工收驚聞名國際。',
      'Taiwan’s pioneering incense-free eco-temple, famous for quiet contemplation and free spiritual calming blessings.',
      '線香・供物を廃止した台湾初のエコ寺院。青い法衣のボランティアによる無料「収驚（お祓い）」が有名。',
      '대만 최초의 무향·무공물 친환경 사찰. 파란 옷 봉사자의 무료 수경(마음 안정 의식)으로 유명합니다.'),
    address: '臺北市中山區民權東路二段109號',
    hours: '04:00 – 22:00',
    photo: 'images/temples/xingtian.jpg',
    transit: L(
      ['🚇 台北捷運中和新蘆線（橘線）「行天宮站」3 號出口，直行松江路步行 5 分鐘'],
      ['🚇 Taipei MRT Zhonghe-Xinlu Line (Orange) to Xingtian Temple Station, Exit 3 (5-min walk)'],
      ['🚇 台北MRT中和新蘆線（オレンジ）「行天宮駅」3番出口より松江路を直進徒歩5分'],
      ['🚇 타이베이 MRT 중허신루선(주황색) 싱톈궁역 3번 출구 도보 5분']
    ),
    nearby: L('行天宮命理地下街・松江市場美食・榮星花園', 'Fortune-Telling Alley · Songjiang Market', '行天宮占い横丁・松江市場グルメ', '싱톈궁 지하 점술 거리 · 쑹장 시장'),
    floorplan: {
      layout: L('莊嚴寬敞三合院青石道場', 'Spacious Open-Courtyard Sanctuary', '開放的な青石中庭と三合院', '탁 트인 청석 안뜰과 삼합원'),
      halls: [
        H(L('五門前殿', 'Five-Bay Front Gate', '前殿', '전전'), L('入廟禮儀', 'Mindful Entry', '合掌参拝', '합장 입장'), L('不設香爐與功德箱，雙手合十即可靜心入殿。', 'No incense or donation boxes—simply clasp your hands.', '線香も賽銭箱もなく、合掌だけで清らかに参拝できます。', '향로와 시주함 없이 두 손 모아 경건하게 참배합니다.'), 0, 2),
        H(L('寬闊丹墀（中庭）', 'Central Stone Courtyard', '中庭（丹墀）', '중앙 안뜰'), L('免費收驚區（右側）', 'Free Soul-Calming Line', '無料「収驚」コーナー', '무료 수경 체험'), L('每日 11:20 起可排隊體驗藍衣效勞生免費「收驚」祈福。', 'Join the queue for a traditional calming blessing by volunteers.', '毎日11:20頃から青い衣の奉仕者による無料お祓いが受けられます。', '매일 11:20부터 무료로 전통 마음 안정 의식(수경)을 체험할 수 있습니다.'), 1, 2),
        H(L('正殿（五聖恩主）', 'Main Hall (Five Holy Lords)', '正殿（五聖恩主）', '정전 (오성은주)'), L('關聖帝君領銜', 'Guan Yu & Four Lords', '関聖帝君・呂洞賓ほか', '관성제군 외 4성'), L('祈求事業誠信、平安順遂與內心清明。', 'Pray for career integrity, protection, and clarity.', '商売繁盛・誠実・厄除けの象徴です。', '사업 번창, 성실함, 평안을 기원합니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🌿', title: L('「心香一柱」環保宗教先驅', 'Incense-Free Eco-Worship Pioneer', '線香廃止のエコ参拝先駆者', '무향 친환경 참배의 선구자'), desc: L('2014 年主動撤除香爐與供桌，大幅改善空氣品質，成為亞洲寺廟轉型指標。', 'Removed all incense burners in 2014, setting a global standard for eco-friendly temples.', '2014年に香炉を撤去し、心で祈る現代的参拝スタイルを確立しました。', '2014년 향로를 철거하고 마음으로 기도하는 친환경 사찰 모델을 제시했습니다.') },
      { ic: '💙', title: L('藍衣效勞生免費「收驚」體驗', 'Free Traditional Calming Blessing', '無料「収驚（お祓い）」体験', '무료 전통 수경(안정) 의식'), desc: L('旅人可排隊免費體驗台灣獨有的傳統安神祈福儀式，感受溫暖人情味。', 'Visitors of all faiths are welcome to receive a gentle calming ritual for free.', '旅行者でも無料で体験できる台湾ならではの癒やしの伝統儀式。', '외국인 여행자도 무료로 체험할 수 있는 대만 고유 치유 의식.') },
    ],
  },

  songshan: {
    region: 'north',
    name: L('松山慈祐宮', 'Songshan Ciyou Temple', '松山慈祐宮', '쑹산 츠유궁'),
    city: L('臺北・松山饒河街', 'Songshan, Taipei', '台北・松山（饒河夜市）', '타이베이 쑹산 라오허제'),
    deity: L('天上聖母（錫口媽祖）', 'Mazu (Sea Goddess)', '天上聖母（媽祖）', '천상성모 (마조)'),
    blurb: L('建於 1753 年，捷運松山站出口即達，緊鄰饒河街觀光夜市，夜間飛簷青龍燈火絕美。',
      'Built in 1753 right beside Raohe Night Market & MRT Songshan Exit 5; dazzling six-story temple illuminated at night.',
      '1753年創建。MRT松山駅出口すぐ、饒河街観光夜市の隣にそびえる6階建ての豪華な媽祖廟。',
      '1753년 창건. MRT 쑹산역 출구 바로 앞, 라오허제 야시장 옆에 우뚝 솟은 화려한 6층 마조 사찰.'),
    address: '臺北市松山區八德路四段761號',
    hours: '05:30 – 22:30',
    photo: 'images/temples/songshan.jpg',
    transit: L(
      ['🚇 台北捷運松山新店線（綠線）「松山站」5 號出口，步行僅 1 分鐘！', '🚆 台鐵「松山火車站」步行 3 分鐘'],
      ['🚇 Taipei MRT Songshan-Xindian Line (Green) to Songshan Station, Exit 5 (1-min walk!)', '🚆 TRA Songshan Station (3-min walk)'],
      ['🚇 台北MRT松山新店線（緑）「松山駅」5番出口より徒歩1分！', '🚆 台鉄「松山駅」より徒歩3分'],
      ['🚇 타이베이 MRT 쑹산신뎬선(초록색) 쑹산역 5번 출구 도보 1분!', '🚆 대만철도 쑹산역 도보 3분']
    ),
    nearby: L('饒河街觀光夜市（步行 10 秒）・彩虹橋河濱夜景・五分埔', 'Raohe Street Night Market (10 sec!) · Rainbow Bridge', '饒河街観光夜市（すぐ隣）・彩虹橋夜景', '라오허제 야시장(바로 옆) · 레인보우 브리지 야경'),
    floorplan: {
      layout: L('六層樓巍峨樓閣式媽祖廟', 'Six-Story Vertical Temple Complex', '6階建ての重層宮殿建築', '6층 웅장한 누각식 마조 사찰'),
      halls: [
        H(L('一樓正殿（錫口媽祖）', '1F Main Hall (Mazu)', '1階 正殿（媽祖）', '1층 정전 (마조)'), L('天上聖母・虎爺', 'Mazu & Tiger God', '天上聖母・虎爺', '천상성모 · 호야'), L('瞻仰 1753 年開基媽祖與壯觀層層光明燈牆。', 'Historic 1753 Mazu altar flanked by glowing blessing-lamp walls.', '1753年からの媽祖像と無数の光明灯が圧巻。', '1753년 마조 신상과 장관을 이루는 광명등 벽면.'), 0, 2),
        H(L('二至五樓眾神殿堂', '2F–5F Multi-Deity Halls', '2〜5階 諸神殿', '2~5층 제신전'), L('註生娘娘・福德正神・觀音', 'Fertility, Earth & Guanyin', '註生娘娘・土地公・観音', '주생낭랑 · 토지공 · 관음'), L('依序登樓參拜，可近距離欣賞各樓層藻井與彩繪。', 'Ascend floor by floor to admire intricate ceilings and altars.', '階段を上がりながら各階の天井装飾や神様を参拝できます。', '층마다 올라가며 다양한 신과 천장 장식을 감상합니다.'), 1, 2),
        H(L('六樓凌霄寶殿', '6F Lingxiao Hall', '6階 凌霄宝殿', '6층 능소보전'), L('玉皇上帝', 'Jade Emperor', '玉皇大帝', '옥황상제'), L('最高層玉皇殿，視野遼闊俯瞰松山夜色。', 'Top-floor celestial hall with views over Songshan.', '最上階の玉皇殿からは松山の夜景も望めます。', '최상층 옥황전에서 쑹산의 야경을 내려다볼 수 있습니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🐲', title: L('屋頂飛躍青龍剪黏與夜間點燈', 'Blue Dragon Roofs & Night Glow', '屋根の青龍彫刻とライトアップ', '지붕 청룡 조각과 야간 조명'), desc: L('屋脊青龍象徵鎮火避災，入夜後金碧輝煌，與饒河夜市牌樓並列台北必拍夜景。', 'Azure dragons guard against fire; illuminated nightly right next to Raohe Night Market.', '防火の象徴である青龍の屋根装飾。夜のライトアップと夜市の対比が絶景。', '화재를 막는 청룡 지붕 장식과 라오허제 야시장 야경의 환상적인 조화.') },
      { ic: '🏮', title: L('「錫口慈祐宮」清代渡口見證', 'Historic "Xikou" River Port Plaque', '古名「錫口」の歴史匾額', '옛 지명 "시커우" 역사 현판'), desc: L('保留松山古地名「錫口」匾額，見證 270 年來基隆河商港發展史。', 'Preserves the historic plaque "Xikou", recalling Songshan’s 18th-century river-port roots.', '松山の古名「錫口」の匾額が270年の港町の歴史を物語ります。', '쑹산의 옛 지명 "시커우" 현판이 270년 역사를 전해줍니다.') },
    ],
  },

  hsinchu: {
    region: 'north',
    name: L('新竹都城隍廟', 'Hsinchu City God Temple', '新竹都城隍廟', '신주 도성황묘'),
    city: L('新竹・北區', 'North Dist., Hsinchu', '新竹・北区', '신주 북구'),
    deity: L('威靈公都城隍爺', 'Supreme City God', '威霊公都城隍爺', '도성황신'),
    blurb: L('全臺官階最高的城隍廟，光緒帝賜匾「金門保障」，與百年廟口美食市集完美共生。',
      'Taiwan’s highest-ranking City God temple, crowned by an imperial Qing plaque and surrounded by a legendary food market.',
      '台湾最高位の城隍廟。光緒帝直筆の匾額と、境内を囲む名物グルメ屋台街が名物です。',
      '대만 최고 품계의 성황묘. 청나라 황제 현판과 사찰 안을 둘러싼 100년 전통 먹거리 시장이 명물입니다.'),
    address: '新竹市北區中山路75號',
    hours: '04:30 – 22:30',
    photo: 'images/temples/hsinchu.jpg',
    transit: L(
      ['🚆 台鐵「新竹火車站」前站出站，沿中正路轉中山路步行 10 分鐘', '🚄 高鐵新竹站轉台鐵六家線至新竹站'],
      ['🚆 TRA Hsinchu Station (10-min walk via Zhongzheng Rd. → Zhongshan Rd.)', '🚄 HSR Hsinchu → TRA Liujia Line to Hsinchu'],
      ['🚆 台鉄「新竹駅」正面出口より徒歩10分', '🚄 新幹線新竹駅から台鉄六家線で新竹駅へ'],
      ['🚆 대만철도 신주역 도보 10분', '🚄 고속철 신주역에서 류자선 환승 후 신주역 하차']
    ),
    nearby: L('廟口貢丸米粉市集・東門市場・新竹州廳', 'Temple Food Court (Pork Balls & Rice Noodles) · Dongmen Market', '廟口グルメ（貢丸・ビーフン）・東門市場', '성황묘 먹거리 시장(공완·미펀) · 둥먼 시장'),
    floorplan: {
      layout: L('市集包圍的官廟三殿格局', 'Imperial Temple Surrounded by Food Stalls', '名物屋台街に囲まれた三殿配置', '먹거리 시장이 감싸는 3전 구조'),
      halls: [
        H(L('龍鯉牌樓與廟口小吃區', 'Archway & Food Market', '牌楼・廟口屋台街', '패루 · 먹거리 시장'), L('百年庶民美食', 'Historic Street Food', '新竹グルメ', '신주 전통 먹거리'), L('全國獨一無二把傳統小吃攤包在廟埕內的文化奇景。', 'Unique temple courtyard buzzing with iconic Hsinchu snacks.', '境内の屋台で名物ビーフンや肉団子スープが味わえます。', '사찰 안마당에서 신주 명물 쌀국수와 어묵탕을 즐길 수 있습니다.'), 0, 2),
        H(L('三川殿與巨型算盤', 'Front Hall & Giant Abacus', '三川殿・巨大そろばん', '삼천전 · 대형 주판'), L('算盡人間善惡', 'Weighing Good & Evil', '善悪を測る算盤', '선악을 계산하는 주판'), L('抬頭必看懸掛的大算盤與光緒御賜「金門保障」金匾。', 'Look up for the giant abacus and Emperor Guangxu’s gold plaque.', '頭上の巨大そろばんと光緒帝の金匾額が必見。', '천장의 대형 주판과 광서제 황금 현판이 필수 관람 포인트.'), 1, 2),
        H(L('正殿與法蓮寺後殿', 'Main Hall & Rear Guanyin Hall', '正殿・法蓮寺後殿', '정전 · 법련사 후전'), L('都城隍爺・觀世音菩薩', 'City God & Guanyin', '都城隍爺・観音菩薩', '도성황신 · 관세음보살'), L('祈求正義公平、化險為夷與閤家平安。', 'Pray for justice, protection, and family peace.', '正義と厄除け、家内安全を祈願します。', '정의와 액운 타파, 가정 평안을 기원합니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🧮', title: L('大算盤與光緒御匾「金門保障」', 'Giant Abacus & Imperial Plaque', '巨大そろばんと皇帝御匾', '대형 주판과 황제 어필 현판'), desc: L('1891 年清光緒帝敕封晉升為「都城隍」，大算盤象徵因果分明、勸人行善。', 'Elevated to Supreme City God in 1891; the giant abacus reminds visitors to live honorably.', '1891年に皇帝から最高位を授与。巨大そろばんは勧善懲悪の象徴。', '1891년 황제로부터 최고위를 하사받았으며 대형 주판은 권선징악의 상징입니다.') },
      { ic: '🍜', title: L('全台唯一廟內共生百年小吃街', 'Iconic In-Temple Food Court', '境内と一体化した名物屋台街', '사찰 내부 100년 먹거리 장터'), desc: L('信仰與庶民飲食合而為一，拜完城隍爺轉身就能品嚐貢丸湯、炒米粉與潤餅。', 'Faith meets flavor—enjoy famous Hsinchu rice noodles and meatball soup right inside the grounds.', '参拝後すぐ名物の新竹ビーフンや貢丸スープを楽しめる唯一無二の空間。', '참배 직후 신주 명물 쌀국수와 완자탕을 바로 맛볼 수 있는 독특한 공간.') },
    ],
  },

  baishatun: {
    region: 'central',
    name: L('白沙屯拱天宮', 'Baishatun Gongtian Temple', '白沙屯拱天宮', '바이사툰 공톈궁'),
    city: L('苗栗・通霄', 'Tongxiao, Miaoli', '苗栗・通霄', '먀오리 퉁샤오'),
    deity: L('天上聖母（白沙屯媽祖）', 'Baishatun Mazu', '白沙屯媽祖', '바이사툰 마조'),
    blurb: L('以「粉紅超跑」無固定路線徒步進香震撼世界，是台灣最具生命力的國家無形文化資產。',
      'Famed for the spontaneous "Pink Ferrari" Mazu pilgrimage—no fixed route, guided purely by Mazu’s palanquin.',
      'ルート未定で突き進む「ピンクのスーパーカー」巡礼で世界中から注目を集める国家重要民俗の聖地。',
      '정해진 경로 없이 가마가 이끄는 대로 행진하는 "핑크 슈퍼카" 순례로 세계적 주목을 받는 성지.'),
    address: '苗栗縣通霄鎮白東里8號',
    hours: '05:00 – 21:30',
    photo: 'images/temples/baishatun.jpg',
    transit: L(
      ['🚆 台鐵海線「白沙屯火車站」出站步行約 10 分鐘即可抵達（觀光客最方便直達火車！）'],
      ['🚆 TRA Coastal Line to Baishatun Station (10-min easy walk directly to the temple!)'],
      ['🚆 台鉄海線「白沙屯駅」より徒歩約10分（直通で最も便利なアクセス！）'],
      ['🚆 대만철도 해선 바이사툰역 하차 후 도보 10분 (직통 열차로 가장 편리!)']
    ),
    nearby: L('白沙屯濱海步道・拱天宮老街・好望角風車海景', 'Baishatun Coastal Trail · Cape of Good Hope', '白沙屯海岸歩道・好望角の絶景', '바이사툰 해안 산책로 · 하오왕자오 풍차 전망대'),
    floorplan: {
      layout: L('三層樓濱海古廟格局', '3-Story Coastal Temple Layout', '3階建ての海辺の古廟', '3층 해변 고찰 구조'),
      halls: [
        H(L('一樓正殿（軟身大媽）', '1F Main Hall (Articulated Mazu)', '1階 正殿（軟身媽祖）', '1층 정전 (연신 마조)'), L('白沙屯大媽・文身千里眼順風耳', 'Baishatun Mazu', '白沙屯大媽', '바이사툰 마조'), L('清代罕見關節可動「軟身媽祖」與戴官帽穿鞋的文官千里眼順風耳。', 'Rare Qing-era jointed Mazu statue & scholarly-robed guardian generals.', '関節が動く希少な「軟身媽祖」と文官姿の千里眼・順風耳。', '관절이 움직이는 청대 희귀 연신 마조와 문관 복장의 수호신.'), 0, 2),
        H(L('一樓後殿（聖父母殿）', '1F Rear Hall (Mazu’s Parents)', '1階 聖父母殿', '1층 성부모전'), L('聖父母', 'Mazu’s Parents', '媽祖の両親', '마조의 부모신'), L('供奉媽祖雙親與二媽、三媽副駕。', 'Honors Mazu’s parents alongside Secondary Mazu statues.', '媽祖のご両親と二媽・三媽を祀ります。', '마조의 부모님과 부가 신상을 모신 공간.'), 1, 2),
        H(L('二、三樓（玉皇／觀音／金母）', '2F–3F Celestial Halls', '2・3階（玉皇・観音・金母）', '2·3층 옥황·관음·금모전'), L('玉皇大帝・觀世音・文昌', 'Jade Emperor & Guanyin', '玉皇大帝・観音・文昌', '옥황상제 · 관음 · 문창'), L('二樓天公爐與觀音殿、文昌太歲殿，三樓金母殿。', 'Upper floors house the Jade Emperor, Guanyin, and Wenchang altars.', '上階には玉皇大帝・観音・文昌・太歳殿が整然と並びます。', '위층에는 옥황상제, 관음, 문창, 태세전이 자리합니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🩷', title: L('國家重要民俗「粉紅超跑」進香', 'Iconic "Pink Ferrari" Pilgrimage', '「ピンクのスーパーカー」徒歩巡礼', '국가 중요 민속 "핑크 슈퍼카" 순례'), desc: L('粉紅色防雨布神轎行進疾速且無固定路線，每年吸引數十萬海內外香燈腳徒步 400 公里。', 'Named for its pink rain cover & brisk pace—hundreds of thousands walk 400 km with zero fixed route.', 'ピンクの覆いを掛けた神輿が自由気ままに400kmを突き進む圧巻の巡礼。', '분홍색 덮개를 쓴 가마가 정해진 길 없이 400km를 행진하는 감동적인 순례.') },
      { ic: '👑', title: L('清代唐山名師雕塑「軟身媽祖」', 'Rare Qing Articulated Mazu Statue', '希少な清代「軟身媽祖」', '청대 희귀 관절형 "연신 마조"'), desc: L('四肢關節可動，每年進香前由執侍婦女以茉草水沐浴更衣，歷史比建廟更悠久。', 'Jointed wooden limbs dressed in freshly embroidered robes before every pilgrimage.', '毎年巡礼前に新しい法衣に着替える、廟より古い歴史を持つご本尊。', '매년 순례 전 새 예복으로 갈아입히는 사찰보다 오래된 보물 신상.') },
    ],
  },

  dajia: {
    region: 'central',
    name: L('大甲鎮瀾宮', 'Dajia Jenn Lann Temple', '大甲鎮瀾宮', '다자 전란궁'),
    city: L('臺中・大甲', 'Dajia, Taichung', '台中・大甲', '타이중 다자'),
    deity: L('天上聖母（大甲媽祖）', 'Dajia Mazu', '大甲媽祖', '다자 마조'),
    blurb: L('Discovery 譽為世界三大宗教盛事的大甲媽祖遶境起點，地下室珍藏純金與翡翠媽祖。',
      'Starting point of the world-famous 9-day Dajia Mazu Pilgrimage, housing solid-gold and jade Mazu statues.',
      '世界三大宗教行事の一つ「大甲媽祖巡礼」の起点。地下文化館には純金と翡翠の媽祖像を安置。',
      '세계 3대 종교 축제 중 하나인 다자 마조 순례의 출발지. 지하관에 순금·비취 마조상이 있습니다.'),
    address: '臺中市大甲區順天路158號',
    hours: '03:00 – 23:00',
    photo: 'images/temples/dajia.jpg',
    transit: L(
      ['🚆 台鐵海線「大甲火車站」出站直走蔣公路步行 5 分鐘即達！', '🚌 高鐵台中站搭台中公車 93 或 658 路直達大甲'],
      ['🚆 TRA Coastal Line to Dajia Station (straight 5-min walk along Jianggong Rd.)', '🚌 HSR Taichung → Bus 93 or 658 to Dajia'],
      ['🚆 台鉄海線「大甲駅」より蒋公路を直進徒歩5分！', '🚌 新幹線台中駅より市バス93または658で直行'],
      ['🚆 대만철도 해선 다자역 하차 후 직진 도보 5분!', '🚌 고속철 타이중역에서 93·658번 버스 직행']
    ),
    nearby: L('蔣公路美食夜市（大甲芋頭酥・粉腸）・大甲鐵砧山', 'Jianggong Rd. Food Street (Taro Pastries) · Tiezhanshan', '蒋公路グルメ街（タロイモケーキ名物）', '장공루 먹거리 거리(타로 파이 명물)'),
    floorplan: {
      layout: L('雕樑畫棟三殿式大廟＋地下文化館', '3-Hall Grand Temple + Underground Museum', '壮麗な三殿＋地下媽祖文化館', '화려한 3전 + 지하 마조 문화관'),
      halls: [
        H(L('三川殿與雙龍抱柱', 'Front Hall & Stone Dragons', '三川殿', '삼천전'), L('石雕・交趾陶', 'Stone & Koji Ceramics', '石彫・交趾焼', '석조각 · 교지도'), L('門前精雕石獅與屋頂色彩繽紛的交趾陶人物群像。', 'Intricate stone dragons and colorful Koji ceramic roof art.', '鮮やかな交趾焼の屋根装飾と精巧な龍柱が出迎えます。', '화려한 교지도 지붕 장식과 정교한 용기둥이 압권입니다.'), 0, 2),
        H(L('正殿（大甲媽祖）', 'Main Hall (Dajia Mazu)', '正殿（大甲媽祖）', '정전 (다자 마조)'), L('鎮殿媽・正爐媽', 'Dajia Mazu', '大甲媽祖', '다자 마조'), L('香火鼎盛的正殿，每年農曆三月於此起駕展開九天八夜遶境。', 'Heart of the annual 340 km nine-day Mazu pilgrimage.', '毎年340kmの大巡礼がここから盛大にスタートします。', '매년 340km 대순례가 장엄하게 출발하는 정전.'), 1, 2),
        H(L('地下一樓媽祖文化館', 'B1 Mazu Cultural Museum', '地下1階 媽祖文化館', '지하 1층 마조 문화관'), L('純金媽祖・翡翠媽祖', 'Gold & Jade Mazu Statues', '純金媽祖・翡翠媽祖', '순금 마조 · 비취 마조'), L('免費參觀重達 276 公斤純金媽祖與整塊緬甸翡翠雕成的翡翠媽祖！', 'Free museum featuring a 276 kg solid gold Mazu and giant emerald-jade Mazu!', '276kgの純金媽祖と一枚岩の翡翠媽祖を無料で見学可能！', '276kg 순금 마조상과 통 비취 마조상을 무료로 관람할 수 있습니다!'), 2, 2),
      ],
    },
    heritage: [
      { ic: '✨', title: L('鎮宮之寶：276 公斤純金媽祖與翡翠媽祖', '276 kg Solid Gold & Giant Jade Mazu', '276kg純金媽祖＆翡翠媽祖', '276kg 순금 마조 & 대형 비취 마조'), desc: L('由百萬信眾還願金牌熔鑄而成的純金神像，展示於地下文化館，免費開放參觀。', 'Cast from gold plaques donated by grateful pilgrims—free to view in the B1 museum.', '信者から奉納された金メダルを鋳造した圧巻の純金像を地下で公開。', '신도들이 바친 순금 패를 녹여 제작한 보물 신상을 지하관에서 공개.') },
      { ic: '🥁', title: L('世界三大宗教盛事：九天八夜大甲媽遶境', 'World-Famous 9-Day Mazu Pilgrimage', '世界三大宗教行事・大甲媽祖巡礼', '세계 3대 종교 축제 다자 마조 순례'), desc: L('跨四縣市徒步 340 公里，沿途免費點心站與鑽轎底體驗展現台灣最強人情味。', '340 km walk across 4 counties with free food stalls and "crawling under the palanquin" blessings.', '沿道の無料グルメや「神輿くぐり」など台湾の温かさを体感できる大祭。', '무료 먹거리 나눔과 가마 아래 통과 축복 등 대만의 정을 느낄 수 있는 축제.') },
    ],
  },

  lukang: {
    region: 'central',
    name: L('鹿港天后宮', 'Lukang Tianhou Temple', '鹿港天后宮', '루강 톈허우궁'),
    city: L('彰化・鹿港', 'Lukang, Changhua', '彰化・鹿港', '장화 루강'),
    deity: L('天上聖母（湄洲開基二媽）', 'Original Meizhou Mazu', '湄洲開基媽祖', '메이저우 개기 마조'),
    blurb: L('全臺唯一奉祀 1683 年湄洲祖廟開基二媽的古蹟大廟，三川殿八卦藻井與石雕冠絕全台。',
      'Taiwan’s only temple enshrining the 1683 original Meizhou Mazu; famed for Master Wang Yi-Shun’s octagonal caisson.',
      '1683年に湄洲祖廟から渡った開基媽祖を祀る台湾唯一の名刹。王益順作の八卦藻井は必見。',
      '1683년 메이저우 본묘에서 모셔온 개기 마조가 있는 대만 유일의 사찰. 팔각 조정과 석조각이 일품입니다.'),
    address: '彰化縣鹿港鎮中山路430號',
    hours: '06:00 – 22:00',
    photo: 'images/temples/lukang.jpg',
    transit: L(
      ['🚌 高鐵台中站 5 號出口搭「台灣好行 6936 鹿港祈福線」至鹿港老街，步行 5 分鐘', '🚆 台鐵彰化站轉彰化客運 6900／6933 至鹿港'],
      ['🚌 HSR Taichung Exit 5 → Taiwan Tourist Shuttle 6936 (Lukang Route) → 5-min walk', '🚆 TRA Changhua → Bus 6900/6933 to Lukang'],
      ['🚌 新幹線台中駅5番出口より「台湾好行6936鹿港線」で鹿港老街下車、徒歩5分', '🚆 台鉄彰化駅からバス6900/6933で鹿港へ'],
      ['🚌 고속철 타이중역 5번 출구 "대만하오싱 6936 루강선" 하차 도보 5분', '🚆 대만철도 장화역에서 6900/6933번 버스']
    ),
    nearby: L('鹿港老街（瑤林街・埔頭街）・摸乳巷・桂花巷藝術村', 'Lukang Old Street · Guihua Alley Art Village', '鹿港老街・桂花巷芸術村', '루강 옛거리 · 구이화샹 예술촌'),
    floorplan: {
      layout: L('三進二院國定藝術古蹟', '3-Section Historic Monument', '三進二院の歴史建築', '3진 2원 전통 고적 배치'),
      halls: [
        H(L('三川殿（王益順八卦藻井）', 'Front Hall (Octagonal Caisson)', '三川殿（八卦藻井）', '삼천전 (팔각 조정)'), L('精雕龍柱・木作藻井', 'Master Wood & Stone Art', '名匠の龍柱と藻井', '명장의 용기둥과 조정'), L('泉州大木名師王益順操刀的八卦藻井，以及細如蕾絲的石窗雕花。', 'Carved by Master Wang Yi-Shun with lace-like stone window reliefs.', '名匠・王益順による華麗な八卦藻井と繊細な石窓彫刻。', '명장 왕이순의 팔각 조정과 레이스처럼 정교한 석조 창살.'), 0, 2),
        H(L('正殿（湄洲開基二媽）', 'Main Hall (1683 Meizhou Mazu)', '正殿（湄洲開基媽祖）', '정전 (1683년 개기 마조)'), L('黑面開基媽祖', 'Incense-Darkened Mazu', '黒面開基媽祖', '흑면 개기 마조'), L('歷經三百多年香火燻成溫潤烏黑面容的開基聖母。', 'Darkened to a warm ebony patina by over 340 years of incense.', '340年以上の線香の煙で黒く艶やかになった歴史的媽祖像。', '340여 년의 향 연기로 검고 윤기 있게 변한 개기 마조상.'), 1, 2),
        H(L('後殿凌霄寶殿與文物館', 'Rear Hall & Heritage Museum', '後殿・媽祖文物館', '후전 · 마조 문물관'), L('玉皇上帝・歷代古物', 'Jade Emperor & Relics', '玉皇大帝・古美術品', '옥황상제 · 고대 유물'), L('收藏清代古鳳冠、鳳袍、古神轎與歷代御匾。', 'Displays Qing-era phoenix crowns, embroidered robes, and palanquins.', '清代の鳳冠・刺繍衣装・古神輿を展示する文物館を併設。', '청나라 시대 봉관, 자수 예복, 옛 가마를 전시하는 문물관.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🗿', title: L('三川殿石雕與王益順八卦藻井', 'Master Wang’s Caisson & Stone Art', '王益順の八卦藻井と石彫刻', '왕이순의 팔각 조정과 석조각'), desc: L('石柱人物與花鳥採透雕技法，抬頭即見如彩蓮綻放的木雕八卦藻井。', 'Openwork stone carvings and a lotus-like octagonal wooden dome overhead.', '透かし彫りの石彫刻と見事な八角天井は台湾建築の頂点。', '투각 석조각과 연꽃처럼 펼쳐진 목조 팔각 천장의 극치.') },
      { ic: '⛵', title: L('1683 年湄洲祖廟「開基二媽」', '1683 Original Meizhou Mazu', '1683年渡来の湄洲開基媽祖', '1683년 메이저우 본묘 개기 마조'), desc: L('全台唯一源自湄洲祖廟的開基神尊，百年香火熏成溫潤黑面，見證鹿港「二鹿」黃金歲月。', 'Brought from Meizhou in 1683—Taiwan’s oldest surviving Meizhou temple statue.', '1683年に施琅将軍が奉じた台湾唯一の湄洲開基媽祖。', '1683년 메이저우에서 직접 모셔온 대만 유일의 개기 마조.') },
    ],
  },

  lukang_longshan: {
    region: 'central',
    name: L('鹿港龍山寺', 'Lukang Longshan Temple', '鹿港龍山寺', '루강 용산사'),
    city: L('彰化・鹿港', 'Lukang, Changhua', '彰化・鹿港', '장화 루강'),
    deity: L('觀世音菩薩', 'Guanyin Bodhisattva', '観世音菩薩', '관세음보살'),
    blurb: L('譽為「臺灣紫禁城」的國定古蹟，擁有全臺最大最古老的 1831 年戲台八卦藻井。',
      'Called the "Forbidden City of Taiwan," preserving the island’s largest and oldest 1831 octagonal stage caisson.',
      '「台湾の紫禁城」と称される国定古跡。1831年建造・台湾最大最古の戯台「八卦藻井」は必見。',
      '"대만의 자금성"이라 불리는 국정 고적. 1831년 제작된 대만 최대·최고(最古)의 무대 팔각 조정이 압권입니다.'),
    address: '彰化縣鹿港鎮金門巷81號',
    hours: '07:00 – 20:00',
    photo: 'images/temples/lukang_longshan.jpg',
    transit: L(
      ['🚌 高鐵台中站搭「台灣好行 6936 鹿港祈福線」於「鹿港龍山寺站」下車步行 3 分鐘'],
      ['🚌 HSR Taichung → Taiwan Tourist Shuttle 6936 to Lukang Longshan Temple Stop (3-min walk)'],
      ['🚌 新幹線台中駅より「台湾好行6936」で「鹿港龍山寺」下車、徒歩3分'],
      ['🚌 고속철 타이중역에서 "대만하오싱 6936" 루강 용산사 정류장 하차 도보 3분']
    ),
    nearby: L('鹿港民俗文物館・摸乳巷・九曲巷（步行 5 分鐘圈）', 'Lukang Folk Arts Museum · Nine-Turns Lane', '鹿港民俗文物館・九曲巷', '루강 민속문물관 · 구곡항'),
    floorplan: {
      layout: L('清代最完整三進二院七開間古剎', 'Finest Qing 3-Section 7-Bay Monastery', '清代最完全な三進二院七開間建築', '청대 원형 3진 2원 7칸 고찰'),
      halls: [
        H(L('純木山門（十二柱斗拱）', 'Timber Mountain Gate', '木造山門', '목조 산문'), L('古樸原木結構', 'Unpainted Aged Timber', '重厚な木組み', '고풍스러운 원목 구조'), L('全台少見保留純樸原木風華的山門，氣勢沉靜莊嚴。', 'Serene, monumental wooden gateway preserving Qing craftsmanship.', '素朴で重厚な清代木造建築の美しさが際立つ山門。', '화려한 채색 대신 청대 원목의 장중함이 돋보이는 산문.'), 0, 2),
        H(L('五門殿與戲台八卦藻井', 'Five-Door Hall & 1831 Caisson', '五門殿・戯台八卦藻井', '오문전 · 1831년 무대 팔각 조정'), L('台灣木作第一奇蹟', 'Taiwan’s Finest Wood Dome', '台湾木工建築の頂点', '대만 목조 건축의 정점'), L('站在古戲台中央抬頭仰望 1831 年建成的全臺最大八卦藻井，兼具天然音響擴音功能！', 'Stand on the opera stage beneath the 1831 acoustic octagonal dome!', '1831年築の巨大八卦藻井は音響共鳴装置も兼ねています。', '1831년 제작된 대만 최대 팔각 조정 아래 서면 음향 공명 원리를 느낄 수 있습니다!'), 1, 2),
        H(L('正殿與後殿（觀音／阿彌陀佛）', 'Main & Rear Halls', '正殿・後殿', '정전 · 후전'), L('觀世音菩薩・十八羅漢', 'Guanyin & 18 Arhats', '観世音菩薩・十八羅漢', '관세음보살 · 18나한'), L('寬敞寧靜的中庭與七開間正殿，適合放慢腳步冥想散步。', 'Tranquil courtyard ideal for slow architectural appreciation.', '静寂に包まれた広大な中庭で心安らぐ時間を過ごせます。', '고요하고 넓은 안뜰에서 여유롭게 사색할 수 있는 공간.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🎭', title: L('1831 年戲台八卦藻井（聲學奇蹟）', '1831 Acoustic Octagonal Caisson', '1831年戯台・音響八卦藻井', '1831년 음향 공명 팔각 조정'), desc: L('直徑逾五公尺、純木榫卯零鐵釘，古時演戲時能像天然音響一樣把樂聲擴散到整個中庭。', 'Over 5 meters wide with zero nails—engineered to amplify traditional opera music naturally.', '直径5m超の無釘木造ドーム。伝統劇の音を中庭に響かせる天然スピーカー。', '지름 5m 이상의 무못 목조 돔으로 전통 공연 소리를 증폭시키는 음향 걸작.') },
      { ic: '🏛️', title: L('「臺灣紫禁城」建築活教材', '"Forbidden City of Taiwan"', '「台湾の紫禁城」と称される美', '"대만의 자금성" 건축 교과서'), desc: L('佔地一千六百坪，完整保留清代建築比例與溫潤木色，是建築迷來台必朝聖第一站。', 'Taiwan’s best-preserved Qing monastery—a must-visit for architecture lovers.', '1600坪の敷地に清代の黄金比をそのまま残す建築ファン必訪の地。', '청나라 시대 건축 비례와 고풍스러운 원목 미학을 완벽히 보존한 명소.') },
    ],
  },

  zinan: {
    region: 'central',
    name: L('竹山紫南宮', 'Zhushan Zinan Temple', '竹山紫南宮', '주산 즈난궁'),
    city: L('南投・竹山', 'Zhushan, Nantou', '南投・竹山', '난터우 주산'),
    deity: L('福德正神（土地公）', 'Tudigong (God of Wealth & Earth)', '福徳正神（土地公）', '복덕정신 (재물 토지공)'),
    blurb: L('全臺最旺求財聖地，以擲聖筊借「發財金」、鑽金雞孔與七星級竹筍建築聞名。',
      'Taiwan’s #1 wealth temple, famous for borrowing "Fortune Seed Money" via divination blocks and its Golden Rooster.',
      '台湾最強の金運パワースポット。神様から元手を借りる「発財金」と黄金の鶏像が名物です。',
      '대만 최고의 재물운 성지. 점괘로 "발재금(종잣돈)"을 빌리는 문화와 황금 닭 조형물로 유명합니다.'),
    address: '南投縣竹山鎮社寮里大公街40號',
    hours: '07:00 – 21:00',
    photo: 'images/temples/zinan.jpg',
    transit: L(
      ['🚌 高鐵台中站搭「台灣好行 6883 溪頭線」至竹山交流道，轉乘紫南宮免費接駁車直達'],
      ['🚌 HSR Taichung → Taiwan Tourist Shuttle 6883 to Zhushan → Free Zinan Temple Shuttle'],
      ['🚌 新幹線台中駅より「台湾好行6883」で竹山下車→紫南宮無料シャトルバス直通'],
      ['🚌 고속철 타이중역 "대만하오싱 6883" 주산 하차 → 즈난궁 무료 셔틀버스']
    ),
    nearby: L('社寮老街在地竹筍小吃・溪頭自然教育園區', 'Bamboo-Shoot Street Food · Xitou Forest', '竹の子名物グルメ・渓頭自然公園', '죽순 특산 먹거리 · 시터우 자연공원'),
    floorplan: {
      layout: L('求財祈福主題園區配置', 'Fortune-Seeking Temple Complex', '金運祈願テーマパーク型配置', '재물 기원 테마 사찰 단지'),
      halls: [
        H(L('正殿（土地公與土地婆）', 'Main Shrine (Tudigong)', '正殿（土地公・土地婆）', '정전 (토지공·토지파)'), L('祈福・摸金元寶', 'Fortune & Gold Ingot', '金運・金元宝', '재물운 · 황금 원보'), L('向土地公祈求創業順利與財源廣進。', 'Pray for business prosperity and touch the lucky gold ingot.', '商売繁盛を祈願し、幸運の金元宝を撫でます。', '사업 번창을 기원하고 행운의 황금 원보를 만져보세요.'), 0, 2),
        H(L('金雞母與發財金中心', 'Golden Rooster & Seed Money', '黄金の鶏・発財金窓口', '황금 닭 · 발재금 센터'), L('鑽金雞孔添財運', 'Crawl Under Golden Rooster', '金鶏くぐり', '황금 닭 통과하기'), L('繞行並撫摸巨型金雞母，體驗獨特的「借還發財金」文化。', 'Touch the Golden Rooster and explore the Fortune Seed Money tradition.', '黄金の鶏を撫でて金運アップ！発財金の借入文化も見学可能。', '황금 닭을 만지며 재물운을 기원하고 발재금 문화를 체험하세요.'), 1, 2),
        H(L('七星級「金筍迎客」地標', '7-Star Bamboo-Shoot Pavilion', '七つ星「金筍」建築', '7성급 황금 죽순 랜드마크'), L('竹山竹藝地標', 'Bamboo Architecture', '竹細工アート建築', '대나무 공예 건축'), L('以當地特產冬筍為造型的超人氣打卡建築地標。', 'Iconic bamboo-shoot-shaped landmark celebrating local craft.', '名産のタケノコを模した世界的に有名なユニーク建築。', '지역 특산물 죽순을 형상화한 유명한 랜드마크 건축물.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '💰', title: L('年流通數億的「借還發財金」文化', 'Famous "Fortune Seed Money" Tradition', '年間数億元が動く「発財金」文化', '연간 수억 원이 오가는 "발재금" 문화'), desc: L('源於光復初期土地公救急鄉里的善舉，演變成全台獨有的信用與創業祝福文化。', 'Originated as community micro-loans—now Taiwan’s beloved symbol of trust and prosperity.', '困窮した村人を助けた歴史から生まれた、信頼と商売繁盛の象徴。', '어려운 이웃을 돕던 미풍양속에서 유래한 대만 고유 창업 축복 문화.') },
      { ic: '🐓', title: L('招財金雞與竹藝地標', 'Golden Rooster & Bamboo Craft', '招財金鶏と竹の建築美', '재물 황금 닭과 죽순 건축'), desc: L('摸金雞不同部位各有吉祥寓意，展現台灣民間信仰幽默親民的一面。', 'Touching different parts of the rooster brings specific blessings—fun and approachable.', '金鶏の撫でる場所ごとに異なるご利益がある親しみやすい文化。', '황금 닭의 부위마다 다른 복을 준다는 유쾌하고 친근한 민속 문화.') },
    ],
  },

  beigang: {
    region: 'central',
    name: L('北港朝天宮', 'Beigang Chaotian Temple', '北港朝天宮', '베이강 차오톈궁'),
    city: L('雲林・北港', 'Beigang, Yunlin', '雲林・北港', '윈린 베이강'),
    deity: L('天上聖母（北港媽祖）', 'Beigang Mazu', '北港媽祖', '베이강 마조'),
    blurb: L('1694 年創建的國定古蹟，全台媽祖分靈總本山，必看觀音殿「孝子釘」與滿殿剪黏藝術。',
      'National Monument founded in 1694—Taiwan’s mother Mazu temple, famed for the Filial Son’s Nail and roof ceramics.',
      '1694年創建の国定古跡。台湾媽祖信仰の総本山で、「孝子釘」と豪華な屋根装飾が必見です。',
      '1694년 창건된 국정 고적. 대만 마조 신앙의 총본산으로 "효자못"과 화려한 지붕 도자 장식이 유명합니다.'),
    address: '雲林縣北港鎮中山路178號',
    hours: '04:30 – 00:00',
    photo: 'images/temples/beigang.jpg',
    transit: L(
      ['🚌 高鐵嘉義站 2 號出口轉搭「台灣好行 Y02 北港虎尾線」或嘉義客運 7235 直達北港，步行 6 分鐘'],
      ['🚌 HSR Chiayi Exit 2 → Taiwan Tourist Shuttle Y02 or Bus 7235 to Beigang (6-min walk)'],
      ['🚌 新幹線嘉義駅2番出口より「台湾好行Y02」またはバス7235で北港下車、徒歩6分'],
      ['🚌 고속철 자이역 2번 출구 "대만하오싱 Y02" 또는 7235번 버스 베이강 하차 도보 6분']
    ),
    nearby: L('北港老街（中山路麻油與大餅）・北港女兒橋・北港武德宮', 'Beigang Old Street (Sesame Oil & Cakes) · Daughter Bridge', '北港老街（ごま油・中華菓子）・北港女児橋', '베이강 옛거리(참기름·전통과자) · 딸의 다리'),
    floorplan: {
      layout: L('四進四落宮殿式國定古蹟', '4-Tiered Imperial National Monument', '四進四落の壮麗な宮殿配置', '4진 4락 궁전식 국정 고적'),
      halls: [
        H(L('三川殿（龍虎石雕）', 'Front Hall (Dragon & Tiger)', '三川殿', '삼천전'), L('剪黏交趾陶屋脊', 'Ceramic Roof Art', '絢爛な屋根装飾', '화려한 도자 지붕'), L('全台最密集的屋頂剪黏藝術與層疊斗拱。', 'Dazzling ceramic-mosaic dragons and layered wooden brackets.', '色鮮やかな剪黏装飾と幾重にも重なる斗拱が圧巻。', '화려한 도자 모자이크 용과 겹겹이 쌓인 공포 구조.'), 0, 2),
        H(L('正殿（北港媽祖）', 'Main Hall (Beigang Mazu)', '正殿（北港媽祖）', '정전 (베이강 마조)'), L('開基湄洲媽祖', 'Founder Mazu', '開基媽祖', '개기 마조'), L('全臺分靈遍布海內外的媽祖信仰中心，香火終年不絕。', 'Mother temple to thousands of Mazu shrines worldwide.', '世界中に分霊を持つ台湾媽祖信仰の総本山。', '전 세계 수천 사찰로 분령된 대만 마조 신앙의 중심.'), 1, 2),
        H(L('觀音殿（孝子釘）與後殿', 'Guanyin Hall & Rear Halls', '観音殿（孝子釘）・後殿', '관음전(효자못) · 후전'), L('觀音佛祖・文昌・聖父母', 'Guanyin & Wenchang', '観音・文昌・聖父母', '관음 · 문창 · 성부모'), L('別忘了在觀音殿前青石階尋找奇蹟般的「孝子釘」！', 'Spot the legendary iron nail driven into solid stone in front of Guanyin Hall!', '観音殿前の石畳に残る「孝子釘」をぜひ探してみてください。', '관음전 앞 돌계단에 박힌 전설의 "효자못"을 꼭 찾아보세요!'), 2, 2),
      ],
    },
    heritage: [
      { ic: '📌', title: L('石階上的「孝子釘」傳奇', 'Legend of the Filial Son’s Nail', '石段に刺さる「孝子釘」伝説', '돌계단에 박힌 "효자못" 전설'), desc: L('清代孝子蕭氏徒手將鐵釘敲入青石祈求尋回失散母親，果真重逢，鐵釘至今留存。', 'A Qing-era son miraculously hammered an iron nail into stone by hand to pray for his lost mother—still visible today.', '行方不明の母を思い素手で石に打ち込んだ釘が今も残る感動の史跡。', '어머니를 찾으려 맨손으로 돌에 박은 쇠못이 지금도 남아 있는 전설의 유적.') },
      { ic: '🏯', title: L('百年廟街與「北港迎媽祖」犁炮民俗', 'Historic Temple Axis & Firecracker Festival', '歴史的参道と伝統の爆竹祭り', '100년 사찰 거리와 전통 마조 축제'), desc: L('正門直通筆直的百年中山路老街，每年農曆三月十九日迎媽祖更是國家重要民俗。', 'Facing straight down historic Zhongshan Road—site of Taiwan’s most electrifying Mazu festival.', '門前から伸びる歴史的参道と、国家重要民俗の勇壮な祭りが見どころ。', '정문에서 일직선으로 뻗은 100년 옛거리와 장엄한 마조 축제의 무대.') },
    ],
  },

  nankunshen: {
    region: 'south',
    name: L('南鯤鯓代天府', 'Nankunshen Daitian Temple', '南鯤鯓代天府', '난쿤선 다이톈푸'),
    city: L('臺南・北門', 'Beimen, Tainan', '台南・北門', '타이난 베이먼'),
    deity: L('五府千歲（王爺總廟）', 'Five Royal Lords (Wangye)', '五府千歳（王爺総本山）', '오부천세 (왕야 총본산)'),
    blurb: L('米其林綠色指南三星景點！1662 年創建的「臺灣王爺總廟」，坐擁亞洲最大檜木山門與江南園林。',
      'Michelin Green Guide 3-Star site! Founded in 1662 as Taiwan’s grandest Wangye temple with a giant cypress gate and garden.',
      'ミシュラン・グリーンガイド三つ星！1662年創建の王爺総本山。アジア最大の檜山門と江南庭園が圧巻。',
      '미슐랭 그린가이드 3스타! 1662년 창건된 왕야 총본산으로 아시아 최대 편백나무 산문과 강남 정원이 장관입니다.'),
    address: '臺南市北門區鯤江里976號',
    hours: '05:00 – 21:00',
    photo: 'images/temples/nankunshen.jpg',
    transit: L(
      ['🚌 台鐵「新營火車站」轉大台南公車「棕 1」或「藍 1」直達南鯤鯓站下車即達', '🚌 台南火車站搭「藍幹線」至佳里轉「藍 1／藍 2」'],
      ['🚌 TRA Xinying Station → Tainan Bus Brown 1 or Blue 1 directly to Nankunshen', '🚌 Tainan Station → Blue Main Line to Jiali → Blue 1/2'],
      ['🚌 台鉄「新営駅」より大台南バス「棕1」または「藍1」で南鯤鯓下車すぐ', '🚌 台南駅から藍幹線→佳里で藍1/2乗換'],
      ['🚌 대만철도 신잉역에서 타이난 버스 브라운1·블루1 직행 하차', '🚌 타이난역 블루간선 → 자리 환승 후 블루1/2']
    ),
    nearby: L('大鯤園江南山水庭園・井仔腳瓦盤鹽田夕陽・北門水晶教堂', 'Dakun Garden · Jingzijiao Salt Fields Sunset', '大鯤園庭園・井仔脚塩田の夕日', '다쿤원 정원 · 징자이자오 염전 일몰'),
    floorplan: {
      layout: L('宏偉王爺總廟＋大鯤園園林園區', 'Grand Royal-Lord Complex + Landscape Garden', '広大な王爺総本山＋大鯤園庭園', '웅장한 왕야 총본산 + 다쿤원 정원'),
      halls: [
        H(L('亞洲最大五門純檜木山門', 'Asia’s Largest Cypress Gate', 'アジア最大の檜山門', '아시아 최대 편백나무 산문'), L('十二根紅檜巨柱', '12 Giant Red Cypress Pillars', '12本の紅檜巨柱', '12개의 거대 홍편백 기둥'), L('不用一根鋼筋水泥，純以十二根巨型紅檜木榫接而成的震撼牌樓。', 'Monumental 5-portal gateway built from 12 massive red cypress trunks.', '12本の巨大な紅檜だけで組まれた圧巻の五門牌楼。', '12그루의 거대한 홍편백으로만 짜맞춘 압도적인 5문 산문.'), 0, 2),
        H(L('正殿（五府千歲）與萬善堂', 'Main Hall (Five Royal Lords)', '正殿（五府千歳）・万善堂', '정전(오부천세) · 만선당'), L('李池吳朱范五王', 'Five Royal Lords', '李・池・呉・朱・范五王', '이·지·오·주·범 5왕'), L('三百六十年古蹟主殿，建築彩繪與石雕名列國定古蹟。', '360-year-old National Monument enshrining the Five Royal Lords.', '360年の歴史を誇る国定古跡の正殿。', '360년 역사의 국정 고적 정전.'), 1, 2),
        H(L('凌霄寶殿與大鯤園', 'Lingxiao Hall & Dakun Garden', '凌霄宝殿・大鯤園', '능소보전 · 다쿤원'), L('萬兩黃金玉旨牌', 'Golden Imperial Plaque', '黄金の玉旨牌', '만 냥 황금 옥지패'), L('一萬零八百兩純金打造玉旨牌，旁有古色古香大鯤園山水庭園。', 'Houses a dazzling solid-gold imperial plaque beside a classical garden.', '純金製の玉旨牌と、写真映え抜群の伝統庭園「大鯤園」。', '순금 옥지패와 아름다운 전통 산수 정원 "다쿤원"이 인접합니다.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '⭐', title: L('米其林綠色指南三星必訪古蹟', 'Michelin Green Guide 3-Star Site', 'ミシュラン・グリーンガイド三つ星', '미슐랭 그린가이드 3스타 명소'), desc: L('全臺少數榮獲米其林三星評價的宗教建築群，結合國定古蹟、金殿與山水園林。', 'One of Taiwan’s very few Michelin 3-star heritage complexes—ideal for international visitors.', '台湾でも数少ないミシュラン三つ星評価の宗教建築群。', '대만에서 손꼽히는 미슐랭 3스타 문화유산 사찰 단지.') },
      { ic: '🌲', title: L('十二根紅檜巨柱五門山門', '12-Pillar Red Cypress Gateway', '12本の紅檜巨柱山門', '12개 홍편백 거대 기둥 산문'), desc: L('每根巨木均逾千年樹齡，展現南台灣最磅礴的宗教建築氣勢。', 'Crafted from 12 thousand-year-old cypress trunks in classic mortise-and-tenon joinery.', '樹齢千年の紅檜12本が支える南台湾最大の壮観な山門。', '수령 천 년의 편백나무 12그루로 세운 남대만 최대 규모의 산문.') },
    ],
  },

  tainan_mazu: {
    region: 'south',
    name: L('臺南祀典大天后宮', 'Official Grand Mazu Temple', '台南祀典大天后宮', '타이난 사뎬 대천후궁'),
    city: L('臺南・中西區', 'West Central, Tainan', '台南・中西区', '타이난 중시구'),
    deity: L('天上聖母（官建媽祖）', 'Imperial Mazu', '官建天上聖母', '관건 천상성모'),
    blurb: L('1684 年由明寧靖王府改建的全臺第一座官建媽祖廟，大門採皇家「門釘」與歷代皇帝御匾。',
      'Taiwan’s first official Mazu temple (1684), converted from a Ming prince’s palace—featuring royal door studs & imperial plaques.',
      '1684年に明の王府を改築した台湾初の官建媽祖廟。皇帝の門釘と歴代皇帝の御匾額が圧巻。',
      '1684년 명나라 왕부를 개조한 대만 최초의 관건 마조묘. 황실 문정(문못)과 역대 황제 현판이 장관입니다.'),
    address: '臺南市中西區永福路二段227巷18號',
    hours: '05:30 – 21:00',
    photo: 'images/temples/tainan_mazu.jpg',
    transit: L(
      ['🚌 台鐵「台南火車站」轉台灣好行 99／公車 3、5 號至「赤崁樓站」，步行 2 分鐘即達', '🚶 從台南火車站悠閒漫步約 15 分鐘'],
      ['🚌 TRA Tainan Station → Bus 3, 5, or Shuttle 99 to Chihkan Tower Stop (2-min walk)', '🚶 15-min scenic walk from Tainan Station'],
      ['🚌 台鉄「台南駅」よりバス3・5番または台湾好行99で「赤崁楼」下車、徒歩2分', '🚶 台南駅から徒歩約15分'],
      ['🚌 대만철도 타이난역에서 3·5번 버스 또는 99번 셔틀 "츠칸러우" 하차 도보 2분', '🚶 타이난역에서 도보 15분']
    ),
    nearby: L('赤崁樓（步行 1 分鐘）・祀典武廟・國華街小吃', 'Chihkan Tower (1 min!) · Official God of War Temple · Guohua St.', '赤崁楼（徒歩1分）・祀典武廟・国華街グルメ', '츠칸러우(도보 1분) · 사뎬 무묘 · 궈화제 먹거리'),
    floorplan: {
      layout: L('明代王府改建四進皇室格局', '4-Hall Former Ming Palace Layout', '明代王府改築の四進皇室配置', '명나라 왕부 개조 4진 황실 구조'),
      halls: [
        H(L('三川殿（皇家門釘）', 'Front Gate (Royal Door Studs)', '三川殿（皇室門釘）', '삼천전 (황실 문정)'), L('不繪門神・尊榮門釘', '72 Gold Studs, No Door Gods', '門神なしの72門釘', '문신 대신 72개 황금 문정'), L('因媽祖受封天后位同皇后，正門比照皇宮採 72 顆立體門釘！', 'Like an imperial palace, the doors bear 72 golden studs instead of painted door gods!', '皇后と同格のため、門神ではなく皇宮仕様の72個の門釘が並びます。', '황후와 동격인 천후를 기려 문신 대신 황궁 양식의 72개 문정을 달았습니다!'), 0, 2),
        H(L('拜殿（1685 年施琅古碑）', 'Worship Hall (1685 Stele)', '拝殿（1685年施琅古碑）', '배전 (1685년 시랑 고비)'), L('平台紀略碑', 'Earliest Qing Stele', '台湾最古の清代石碑', '대만 최고 청대 석비'), L('牆上嵌有全臺現存最早清碑「平台紀略碑」，見證 1685 年歷史。', 'Houses Taiwan’s oldest surviving Qing stone stele (1685).', '壁に嵌め込まれた1685年の石碑は台湾現存最古の清碑です。', '대만 현존 가장 오래된 청나라 석비(1685년)가 벽면에 보존되어 있습니다.'), 1, 2),
        H(L('正殿與後殿（泥塑大媽祖／月老）', 'Main & Rear Halls', '正殿（泥塑大媽祖）・月老殿', '정전(대형 소조 마조) · 월하노인'), L('300 年金面媽祖・臺南四大月老', '300-Yr Mazu & Famous Yuelao', '300年泥塑媽祖・縁結び月老', '300년 마조상 · 타이난 4대 월하노인'), L('仰望 300 年歷史巨型泥塑金面媽祖與五朝皇帝御匾，後殿月老亦超靈驗。', 'Marvel at the 300-year-old clay Mazu, 5 imperial plaques, and Tainan’s famed Matchmaker.', '300年前の巨大な泥塑媽祖像と5皇帝の御匾額、後殿の縁結び月老も人気。', '300년 역사의 대형 소조 마조상과 5황제 현판, 유명한 월하노인.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '👑', title: L('皇宮規格「門釘」與五朝皇帝御匾', 'Royal Door Studs & 5 Imperial Plaques', '皇宮仕様の門釘と五朝皇帝御匾', '황궁 양식 문정과 5황제 어필 현판'), desc: L('康熙、雍正、乾隆、咸豐、光緒五位皇帝御筆齊聚一堂，全臺僅此一家。', 'Plaques bestowed by five Qing emperors hang side-by-side—unmatched anywhere in Taiwan.', '康熙・雍正・乾隆・咸豊・光緒の5皇帝の御匾が揃う台湾唯一の廟。', '강희·옹정·건륭·함풍·광서 5황제의 어필 현판이 한자리에 모인 유일한 사찰.') },
      { ic: '📜', title: L('全臺最早清碑「平台紀略碑」（1685）', 'Taiwan’s Oldest Qing Stele (1685)', '台湾最古の清代石碑（1685年）', '대만 최고(最古) 청대 석비 (1685)'), desc: L('原明寧靖王府邸改建，走進巷弄內即如穿越回 17 世紀府城歷史現場。', 'Step off the lane into a 17th-century royal palace turned historic sanctuary.', '明の王府跡に建つ、17世紀の台南へタイムスリップできる至宝。', '명나라 왕부 터에 세워진 17세기 타이난 역사의 현장.') },
    ],
  },

  sanfeng: {
    region: 'south',
    name: L('高雄三鳳宮', 'Kaohsiung Sanfeng Temple', '高雄三鳳宮', '가오슝 산펑궁'),
    city: L('高雄・三民', 'Sanmin, Kaohsiung', '高雄・三民', '가오슝 산민구'),
    deity: L('中壇元帥（三太子）', 'Nezha (Third Prince)', '中壇元帥（三太子）', '중단원수 (삼태자)'),
    blurb: L('全臺最大三太子廟！夜晚中庭上千盞紅燈籠點亮，榮登國際攝影師最愛的高雄夜拍聖地。',
      'Taiwan’s grandest Nezha temple—famous worldwide for its glowing sea of 1,000+ red lanterns at night.',
      '台湾最大の三太子（哪吒）廟。夜に中庭を埋め尽くす千個以上の赤い提灯は高雄随一の絶景スポット！',
      '대만 최대의 삼태자 사찰. 밤마다 안뜰을 가득 채우는 천여 개의 붉은 홍등 야경이 세계적 명소입니다!'),
    address: '高雄市三民區河北二路134號',
    hours: '05:00 – 22:00',
    photo: 'images/temples/sanfeng.jpg',
    transit: L(
      ['🚆 台鐵「三塊厝火車站」步行 7 分鐘（最推薦！）', '🚇 高雄捷運橘線「前金站（舊市議會）」步行 10 分鐘'],
      ['🚆 TRA Sankuaicuo Station (7-min walk — easiest!)', '🚇 Kaohsiung MRT Orange Line to Qianjin Station (10-min walk)'],
      ['🚆 台鉄「三塊厝駅」より徒歩7分（最寄り！）', '🚇 高雄MRTオレンジ線「前金駅」より徒歩10分'],
      ['🚆 대만철도 산콰이춰역 도보 7분 (가장 편리!)', '🚇 가오슝 MRT 오렌지선 첸진역 도보 10분']
    ),
    nearby: L('三鳳中街南北貨老街・六合夜市・愛河夜景', 'Sanfeng Central Street · Liuhe Night Market · Love River', '三鳳中街・六合夜市・愛河夜景', '산펑중제 시장 · 류허 야시장 · 아이허 강 야경'),
    floorplan: {
      layout: L('北方宮殿式三層樓＋千燈中庭', '3-Story Palace + 1,000-Lantern Courtyard', '北方宮殿式三層楼＋千提灯の中庭', '북방 궁전식 3층 + 홍등 안뜰'),
      halls: [
        H(L('三川門（潘麗水門神真跡）', 'Front Gate (Pan Li-Shui Door Gods)', '三川門（潘麗水の門神）', '삼천문 (판리수이 문신화)'), L('國寶手繪門神', 'Master-Painted Door Gods', '国宝画師の門神画', '국보 화가의 문신화'), L('進門先細看國寶畫師潘麗水手繪的威嚴門神彩繪。', 'Admire hand-painted guardian door gods by Master Pan Li-Shui.', '国宝画師・潘麗水の手描き門神画が出迎えます。', '국보 화가 판리수이가 직접 그린 장엄한 문신화를 감상하세요.'), 0, 2),
        H(L('一樓紅燈籠中庭與三太子正殿', '1F Lantern Courtyard & Nezha Hall', '1階 紅提灯中庭・三太子正殿', '1층 홍등 안뜰 · 삼태자 정전'), L('中壇元帥（三太子）', 'Nezha (Third Prince)', '中壇元帥（三太子）', '중단원수 (삼태자)'), L('傍晚點燈後，走上二樓迴廊往下俯拍千盞紅燈籠海，張張皆是大片！', 'Go up to the 2F balcony at dusk for the iconic view over 1,000 glowing lanterns!', '夕暮れ後に2階回廊から見下ろす千の紅提灯は絶景撮影スポット！', '해 질 녘 2층 회랑에서 내려다보는 천여 개 홍등 야경이 최고의 포토존!'), 1, 2),
        H(L('二樓大雄寶殿・三樓凌霄寶殿', '2F Buddha Hall · 3F Jade Emperor', '2階 大雄宝殿・3階 凌霄宝殿', '2층 대웅보전 · 3층 능소보전'), L('釋迦牟尼佛・玉皇上帝', 'Buddha & Jade Emperor', '釈迦如来・玉皇大帝', '석가모니불 · 옥황상제'), L('三層樓結合佛道尊神，二樓迴廊是拍攝紅燈籠最佳角度。', 'Upper corridors offer the best panoramic angle of the lantern sea.', '上層階からは提灯の海と重層宮殿屋根を一望できます。', '2층과 3층 회랑에서 붉은 등불 바다를 파노라마로 감상하세요.'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🏮', title: L('千盞大紅燈籠夜景奇觀', 'Sea of 1,000 Glowing Red Lanterns', '千個の紅提灯ライトアップ', '천여 개 붉은 홍등 야경 명소'), desc: L('每日傍晚亮燈至晚間十點，二樓迴廊俯瞰壯麗紅燈籠海，是高雄必訪文化地標。', 'Lit nightly until 10 PM; the 2F balcony overlooks one of Asia’s most photogenic temple courtyards.', '毎晩22時まで点灯。2階回廊からの眺めは台湾屈指のフォトスポット。', '매일 밤 10시까지 점등되며 2층 회랑에서 찍는 야경이 가오슝 필수 코스.') },
      { ic: '🎨', title: L('國寶畫師潘麗水門神彩繪', 'Master Pan Li-Shui’s Door Gods', '国宝画師・潘麗水の門神画', '국보 화가 판리수이의 문신화'), desc: L('門神眼神隨觀者移動而轉動，展現台灣傳統廟宇彩繪的最高藝術成就。', 'Lifelike guardian portraits whose eyes seem to follow you as you pass through.', '見る角度で視線が追ってくるような迫真の門神画は必見です。', '어느 각도에서 보아도 눈이 따라오는 듯 생생한 전통 문신화.') },
    ],
  },

  donglong: {
    region: 'south',
    name: L('東港東隆宮', 'Donggang Donglong Temple', '東港東隆宮', '둥강 둥룽궁'),
    city: L('屏東・東港', 'Donggang, Pingtung', '屏東・東港', '핑둥 둥강'),
    deity: L('溫府千歲（王爺）', 'Lord Wen (Wangye)', '温府千歳', '온부천세 (왕야)'),
    blurb: L('矗立耗資八千萬純金箔打造的「黃金牌樓」，更是三年一科國家民俗「東港迎王燒王船」主場。',
      'Iconic for its gleaming gold-leaf entrance archway and the triennial "King Boat Burning" national heritage festival.',
      '純金箔で覆われた豪華な「黄金牌楼」と、3年に一度の国家重要民俗「王船焼き祭り」の聖地。',
      '순금박으로 장식한 "황금 패루"와 3년마다 열리는 국가 중요 민속 "왕선 소각 축제"의 성지입니다.'),
    address: '屏東縣東港鎮東隆街21-1號',
    hours: '05:00 – 22:00',
    photo: 'images/temples/donglong.jpg',
    transit: L(
      ['🚌 高鐵左營站 2 號出口搭「台灣好行 9127D 大鵬灣琉球線」至東港轉運站，步行 10 分鐘'],
      ['🚌 HSR Zuoying Exit 2 → Taiwan Tourist Shuttle 9127D to Donggang Transfer Station (10-min walk)'],
      ['🚌 新幹線左営駅2番出口より「台湾好行9127D」で東港転運站下車、徒歩10分'],
      ['🚌 고속철 쭤잉역 2번 출구 "대만하오싱 9127D" 둥강 터미널 하차 도보 10분']
    ),
    nearby: L('華僑市場（黑鮪魚生魚片）・小琉球渡船頭・大鵬灣', 'Huaqiao Seafood Market · Xiaoliuqiu Ferry Pier', '華僑市場（マグロ刺身）・小琉球フェリー港', '화차오 수산시장(참치회) · 샤오류추 페리 선착장'),
    floorplan: {
      layout: L('黃金牌樓・正殿・王船廠三區配置', 'Gold Archway · Main Hall · King Boat Shed', '黄金牌楼・正殿・王船廠配置', '황금 패루 · 정전 · 왕선 제작소'),
      halls: [
        H(L('純金箔黃金牌樓', 'Pure Gold-Leaf Archway', '純金箔・黄金牌楼', '순금박 황금 패루'), L('東港最閃耀地標', 'Donggang’s Golden Icon', '東港の黄金シンボル', '둥강의 황금 랜드마크'), L('在南台灣艷陽下金光閃閃，是打卡留念與迎王祭典的起點。', 'Gleaming under the southern sun—an unforgettable gateway.', '南国の太陽に輝く純金箔の牌楼は必見の撮影スポット。', '남대만의 햇살 아래 눈부시게 빛나는 순금박 패루.'), 0, 2),
        H(L('正殿（溫府千歲與改運打屁股）', 'Main Hall (Lord Wen)', '正殿（温府千歳）', '정전 (온부천세)'), L('溫府千歲・班頭改運', 'Lord Wen & Ritual Blessing', '温府千歳・厄払い儀式', '온부천세 · 액막이 의식'), L('獨特的「大漢樂團班頭改運」民俗儀式，為信眾祈福消災。', 'Unique traditional fortune-renewal ritual performed by temple elders.', '伝統装束の班頭による珍しい厄払い儀式が受けられます。', '전통 복장의 반두가 진행하는 독특한 액막이 개운 의식.'), 1, 2),
        H(L('王船廠（木造王船展示）', 'King Boat Pavilion', '王船廠（木造王船）', '왕선창 (목조 왕선 전시)'), L('國寶造船工藝', 'Master Shipwright Craft', '伝統木造船の匠技', '전통 목조선 장인 기술'), L('近距離觀賞由國寶造船師遵循古法打造的彩繪木造王船！', 'See a full-size hand-crafted wooden King Boat up close!', '伝統技法で造られた極彩色の木造王船を間近に見学できます。', '전통 기법으로 제작된 화려한 실물 목조 왕선을 가까이서 관람하세요!'), 2, 2),
      ],
    },
    heritage: [
      { ic: '⛵', title: L('國家重要民俗「東港迎王平安祭典」', 'Triennial King Boat Festival', '国家重要民俗・東港迎王王船祭', '국가 중요 민속 둥강 왕선 축제'), desc: L('每三年打造華麗純木王船，於海灘恭送代天巡狩千歲爺「燒王船」帶走瘟疫厄運。', 'Every 3 years, a richly painted wooden ship is burned on the beach to carry away misfortune.', '3年に一度、精巧な木造王船を浜辺で焚き上げ疫病を祓う壮大な祭典。', '3년마다 정교한 목조 왕선을 해변에서 태우며 액운을 보내는 장엄한 축제.') },
      { ic: '✨', title: L('純金箔「黃金牌樓」', 'Pure Gold-Leaf Grand Archway', '純金箔の「黄金牌楼」', '순금박 "황금 패루"'), desc: L('貼滿純正金箔的宏偉山門，象徵東港漁港百年的繁榮與對溫王爺的虔誠。', 'Adorned in genuine gold leaf, reflecting a century of maritime gratitude.', '本物の金箔を貼った壮麗な牌楼は東港の誇りです。', '진짜 순금박을 입힌 웅장한 패루는 둥강 어항의 자부심입니다.') },
    ],
  },

  jiaoxi: {
    region: 'east',
    name: L('礁溪協天廟', 'Jiaoxi Xietian Temple', '礁溪協天廟', '자오시 셰톈궁'),
    city: L('宜蘭・礁溪', 'Jiaoxi, Yilan', '宜蘭・礁渓（温泉街）', '이란 자오시'),
    deity: L('關聖帝君（蠶絲關公）', 'Guan Yu (Silk-Crafted Statue)', '関聖帝君（関羽）', '관성제군 (관우)'),
    blurb: L('北台灣最大關帝廟，鎮殿奉祀全臺罕見「蠶絲關聖帝君」，可順遊礁溪溫泉輕鬆一日朝聖。',
      'Northern Taiwan’s grandest Guan Yu temple, enshrining a rare silk-crafted statue—right in Jiaoxi Hot Spring town.',
      '北台湾最大の関帝廟。希少な「蚕糸製の関羽像」を祀り、礁渓温泉街の散策と合わせて楽しめます。',
      '북대만 최대 관제묘. 희귀한 명주실 관우상을 모시고 있으며 자오시 온천 여행과 함께 즐기기 좋습니다.'),
    address: '宜蘭縣礁溪鄉中山路一段51號',
    hours: '05:00 – 22:00',
    photo: 'images/temples/jiaoxi.jpg',
    transit: L(
      ['🚌 台北轉運站搭葛瑪蘭客運（約 50 分鐘）至「礁溪轉運站」，沿中山路步行 8 分鐘', '🚆 台鐵「礁溪火車站」步行 8 分鐘'],
      ['🚌 Kamalan Bus from Taipei Bus Station (~50 min) to Jiaoxi → 8-min walk', '🚆 TRA Jiaoxi Station (8-min walk)'],
      ['🚌 台北バスターミナルより葛瑪蘭バス（約50分）で礁渓下車、徒歩8分', '🚆 台鉄「礁渓駅」より徒歩8分'],
      ['🚌 타이베이 버스터미널 카말란 버스(약 50분) 자오시 하차 도보 8분', '🚆 대만철도 자오시역 도보 8분']
    ),
    nearby: L('湯圍溝溫泉公園免費泡腳池・礁溪老街蔥油餅', 'Tangweigou Hot Spring Footbath · Jiaoxi Scallion Pancakes', '湯囲溝温泉公園（無料足湯）・礁渓グルメ', '탕웨이거우 온천 무료 족욕장 · 자오시 파전'),
    floorplan: {
      layout: L('正殿＋全臺罕見「夫人殿」配置', 'Main Hall + Rare Lady Guan Shrine', '正殿＋台湾希少「夫人殿」配置', '정전 + 희귀 "부인전" 구조'),
      halls: [
        H(L('正殿（蠶絲關聖帝君）', 'Main Hall (Silk Guan Yu)', '正殿（蚕糸関聖帝君）', '정전 (명주실 관우)'), L('關聖帝君・關平・周倉', 'Guan Yu & Generals', '関聖帝君', '관성제군'), L('1804 年開基，鎮殿神像以獨特蠶絲技法雕塑而成。', 'Founded in 1804 with a unique silk-crafted statue of Guan Yu.', '1804年創建。蚕糸を用いた希少な技法で作られた関羽像。', '1804년 창건되었으며 희귀한 명주실 기법으로 만든 관우상을 모십니다.'), 0, 2),
        H(L('夫人殿（全台罕見）', 'Lady Guan Hall (Rare)', '夫人殿（台湾希少）', '부인전 (대만 희귀)'), L('關聖帝君夫人', 'Lady Guan', '関羽夫人', '관우 부인'), L('全台少見專祀關公夫人的殿堂，祈求家庭和樂與女性平安。', 'One of Taiwan’s few shrines dedicated to Guan Yu’s wife.', '関羽夫人を単独で祀る全国でも珍しいお堂。', '관우의 부인을 단독으로 모신 대만에서도 드문 전각.'), 1, 2),
      ],
    },
    heritage: [
      { ic: '🧵', title: L('全臺罕見「蠶絲」關聖帝君金身', 'Rare Silk-Crafted Guan Yu Statue', '希少な「蚕糸」造りの関羽像', '희귀 "명주실" 제작 관우 신상'), desc: L('採用古法蠶絲與漆藝層層塑形，體輕堅固且神韻威武莊嚴。', 'Layered with silk fibers and lacquer in an ancient technique for enduring dignity.', '古来の蚕糸と漆の技法で造られた、威厳あるご本尊。', '전통 명주실과 옻칠 기법으로 정교하게 빚은 위엄 있는 신상.') },
      { ic: '♨️', title: L('溫泉小鎮的慢活朝聖體驗', 'Hot Spring & Temple Day Trip', '温泉と参拝の癒やし旅', '온천과 참배를 함께하는 힐링 코스'), desc: L('從台北搭客運不到一小時即可抵達，參拜後直接到湯圍溝免費泡美人湯溫泉足浴。', 'Less than 1 hour from Taipei—pair your temple visit with a free geothermal footbath.', '台北からバスで50分。参拝後は美人の湯の無料足湯でリラックス。', '타이베이에서 버스로 50분! 참배 후 무료 온천 족욕으로 힐링하세요.') },
    ],
  },

  shengan: {
    region: 'east',
    name: L('花蓮勝安宮', 'Hualien Sheng-an Temple', '花蓮勝安宮', '화롄 성안궁'),
    city: L('花蓮・吉安', 'Ji’an, Hualien', '花蓮・吉安', '화롄 지안'),
    deity: L('天上王母娘娘', 'Queen Mother of the West', '王母娘娘', '왕모낭랑'),
    blurb: L('1949 年「臺灣母娘信仰發源地」，莊嚴八卦山門與黃色道服文化成為東台灣信仰地標。',
      'Birthplace of Taiwan’s Queen Mother of the West faith (1949), marked by its iconic Bagua archway in Hualien.',
      '1949年発祥・台湾「王母娘娘」信仰の総本山。八卦山門と黄色い道服が印象的な東台湾の聖地。',
      '1949년 시작된 대만 왕모낭랑 신앙의 발원지. 팔괘 산문과 노란 도복 문화가 인상적인 동대만 성지.'),
    address: '花蓮縣吉安鄉勝安村慈惠三街118號',
    hours: '05:00 – 21:00',
    photo: 'images/temples/shengan.jpg',
    transit: L(
      ['🚆 台鐵「花蓮火車站」出站轉計程車約 10 分鐘，或搭花蓮客運至勝安宮站步行 3 分鐘'],
      ['🚆 TRA Hualien Station → 10-min taxi or Hualien Bus to Sheng-an Temple Stop (3-min walk)'],
      ['🚆 台鉄「花蓮駅」よりタクシー約10分、または花蓮バスで勝安宮下車徒歩3分'],
      ['🚆 대만철도 화롄역에서 택시 약 10분 또는 화롄 버스 성안궁 정류장 하차 도보 3분']
    ),
    nearby: L('花蓮慈惠堂總堂（步行 1 分鐘）・東大門夜市・吉安慶修院', 'Cihui Temple HQ · Dongdamen Night Market · Ji’an Shrine', '慈恵堂総堂（すぐ隣）・東大門夜市・慶修院', '츠후이당 본당(바로 옆) · 둥다먼 야시장 · 칭슈원'),
    floorplan: {
      layout: L('道教聖山八卦牌樓建築群', 'Taoist Bagua Gateway Complex', '道教聖山の八卦牌楼建築群', '도교 성산 팔괘 패루 건축군'),
      halls: [
        H(L('八卦山門牌樓', 'Bagua Entrance Archway', '八卦山門', '팔괘 산문'), L('東台灣地標', 'Eastern Taiwan Landmark', '東台湾のシンボル', '동대만 랜드마크'), L('氣勢宏偉的道教八卦山門，背景常可見壯麗中央山脈雲霧。', 'Grand Taoist gateway framed by the Central Mountain Range.', '中央山脈を背にそびえる荘厳な八卦牌楼。', '중앙산맥을 배경으로 우뚝 선 장엄한 팔괘 산문.'), 0, 2),
        H(L('王母娘娘正殿與開基堂', 'Queen Mother Main Hall', '王母娘娘正殿', '왕모낭랑 정전'), L('天上王母娘娘', 'Queen Mother of the West', '天上王母娘娘', '천상 왕모낭랑'), L('母娘信仰發源聖地，祈求長輩安康、家庭圓滿與心靈安定。', 'Origin shrine of the Mother Goddess faith; pray for family harmony.', '家族円満と長寿を祈る台湾母娘信仰の原点。', '가족의 건강과 화목을 기원하는 대만 모낭 신앙의 원점.'), 1, 2),
      ],
    },
    heritage: [
      { ic: '🏔️', title: L('臺灣母娘信仰總源頭（1949）', 'Origin of Taiwan’s Mother Goddess Faith', '台湾「母娘信仰」発祥の聖地', '대만 모낭 신앙의 발원지 (1949)'), desc: L('自 1949 年起分靈遍及全台與海外，展現戰後台灣本土宗教蓬勃發展的獨特歷史。', 'Since 1949, branch temples have spread across Taiwan and overseas.', '1949年の発祥以来、台湾全土と海外に分霊が広がる信仰の原点。', '1949년 이래 대만 전역과 해외로 퍼져나간 고유 신앙의 중심.') },
    ],
  },

  taitung: {
    region: 'east',
    name: L('臺東天后宮', 'Taitung Tianhou Temple', '台東天后宮', '타이둥 톈허우궁'),
    city: L('臺東・臺東市', 'Taitung City', '台東・台東市', '타이둥시'),
    deity: L('天上聖母（後山媽祖）', 'Taitung Mazu', '台東媽祖', '타이둥 마조'),
    blurb: L('1889 年創建的後山百年大廟，珍藏光緒皇帝「靈昭誠佑」御匾，也是元宵遶境炮炸寒單爺主場。',
      'Built in 1889 with an Emperor Guangxu plaque; centerpiece of Taitung’s thrilling Lantern Festival parades.',
      '1889年創建の東台湾最古級媽祖廟。光緒帝の御匾額と元宵節の勇壮な「寒単爺」祭りで有名。',
      '1889년 창건된 동부 대표 마조 사찰. 광서제 현판과 원소절 폭죽 축제의 중심지입니다.'),
    address: '臺東縣臺東市中華路一段222號',
    hours: '05:30 – 21:30',
    photo: 'images/temples/taitung.jpg',
    transit: L(
      ['🚌 台鐵「台東火車站」轉普悠瑪客運市區循環線至中華正氣路口，步行 5 分鐘（緊鄰正氣夜市）'],
      ['🚌 TRA Taitung Station → Puyuma City Bus to Zhonghua-Zhengqi Intersection (5-min walk)'],
      ['🚌 台鉄「台東駅」より普悠瑪市内循環バスで中華正気路口下車、徒歩5分'],
      ['🚌 대만철도 타이둥역 푸유마 시내순환버스 중화·정치 교차로 하차 도보 5분']
    ),
    nearby: L('正氣路觀光夜市・鐵花村音樂聚落・臺東海濱公園', 'Zhengqi Night Market · Tiehua Music Village · Seaside Park', '正気路夜市・鉄花村音楽集落・台東海岸公園', '정치루 야시장 · 톄화춘 음악마을 · 해변공원'),
    floorplan: {
      layout: L('後山百年三進古廟格局', 'Historic 3-Hall Eastern Temple', '東台湾の伝統三進配置', '동부 100년 3진 고찰 배치'),
      halls: [
        H(L('三川殿與百年石獅', 'Front Hall & Historic Lions', '三川殿', '삼천전'), L('光緒年間古物', 'Qing-Era Heritage', '清代建築装飾', '청대 건축 유산'), L('見證清末開山撫番與東台灣開墾史的百年山門。', 'Over 130 years of eastern Taiwan pioneering history.', '清末の東台湾開拓史を伝える百年古刹の玄関口。', '청말 동대만 개척사를 간직한 130년 역사의 정문.'), 0, 2),
        H(L('正殿（光緒帝「靈昭誠佑」匾）', 'Main Hall (Imperial Plaque)', '正殿（光緒帝御匾）', '정전 (광서제 현판)'), L('天上聖母', 'Mazu', '天上聖母', '천상성모'), L('殿內高懸光緒帝御賜金匾，展現官民共同守護後山的信仰力量。', 'Crowned by Emperor Guangxu’s 1890 imperial plaque.', '光緒帝から賜った「霊昭誠佑」の御匾額が輝きます。', '광서제가 하사한 "영소성우" 황금 현판이 걸려 있습니다.'), 1, 2),
      ],
    },
    heritage: [
      { ic: '🧨', title: L('台灣元宵三大盛事：臺東元宵遶境與炸寒單', 'Taitung Lantern Festival & Handan Ritual', '台湾三大元宵祭・台東パレード＆炸寒単', '대만 3대 원소절 축제 타이둥 퍼레이드'), desc: L('每年元宵節上百陣頭齊聚天后宮，與平溪天燈、鹽水蜂炮並列台灣最具震撼力民俗慶典。', 'Ranked alongside Pingxi Sky Lanterns as one of Taiwan’s top 3 Lantern Festival spectacles.', '平渓ランタン・塩水ロケット花火と並ぶ台湾三大元宵祭の舞台。', '핑시 천등, 옌수이 폭죽과 나란히 꼽히는 대만 3대 원소절 축제.') },
    ],
  },

  penghu: {
    region: 'island',
    name: L('澎湖天后宮', 'Penghu Tianhou Temple', '澎湖天后宮', '펑후 톈허우궁'),
    city: L('澎湖・馬公', 'Magong, Penghu', '澎湖・馬公', '펑후 마궁'),
    deity: L('天上聖母（開臺金面媽祖）', 'Taiwan’s Oldest Golden Mazu', '開台金面媽祖', '개대 금면 마조'),
    blurb: L('全臺歷史最悠久媽祖廟（1604 年前已立）！珍藏全臺最古石碑「沈有容諭退紅毛番碑」。',
      'Taiwan’s oldest Mazu temple (pre-1604)! Houses Taiwan’s oldest historic stele recording a 1604 maritime encounter with the Dutch.',
      '台湾最古の媽祖廟（1604年以前創建）！オランダ艦隊との歴史を刻む台湾最古の石碑を所蔵。',
      '대만에서 가장 오래된 마조 사찰(1604년 이전)! 네덜란드 함대와의 역사를 기록한 대만 최고(最古) 석비를 소장합니다.'),
    address: '澎湖縣馬公市正義街1號',
    hours: '07:00 – 19:00',
    photo: 'images/temples/penghu.jpg',
    transit: L(
      ['✈️ 台北／台中／高雄搭國內班機約 50 分鐘抵澎湖機場，轉公車或計程車 15 分鐘直達馬公中央老街口'],
      ['✈️ 50-min domestic flight from Taipei/Taichung/Kaohsiung to Penghu Airport → 15-min taxi/bus to Magong Old Street'],
      ['✈️ 台北・台中・高雄から国内線約50分で澎湖空港へ→タクシー／バス15分で馬公中央老街口'],
      ['✈️ 타이베이·타이중·가오슝에서 국내선 약 50분 펑후 공항 도착 → 택시·버스 15분 마궁 옛거리']
    ),
    nearby: L('馬公中央老街（四眼井・摸乳巷）・觀音亭彩虹橋夕陽', 'Magong Central Old Street · Four-Eyes Well · Rainbow Bridge', '中央老街（四眼井）・観音亭夕日', '마궁 중앙 옛거리(사안정) · 관음정 일몰'),
    floorplan: {
      layout: L('依山坡層層抬升的明代國定古蹟', 'Terraced Ming-Era National Monument', '坂道に沿って高まる明代国定古跡', '경사를 따라 높아지는 명대 국정 고적'),
      halls: [
        H(L('山門與三川殿（潮州匠師木雕）', 'Front Hall (Chaozhou Woodwork)', '山門・三川殿', '산문 · 삼천전'), L('藍木大師鑿花工藝', 'Master Lan Mu Carvings', '名匠・藍木の木彫', '명장 란무의 목조각'), L('廣東潮州名師藍木操刀的精緻鑿花與擂金畫，風格獨樹一幟。', 'Exquisite gilded carvings by Chaozhou master Lan Mu.', '潮州の名匠・藍木による華麗な透かし彫りと金彩画。', '차오저우 명장 란무의 정교한 투각 목조각과 금채화.'), 0, 2),
        H(L('正殿（開臺金面媽祖）', 'Main Hall (Golden-Face Mazu)', '正殿（金面媽祖）', '정전 (금면 마조)'), L('四百年金面聖母', '400-Year Golden Mazu', '400年の金面媽祖', '400년 금면 마조'), L('全臺最早的媽祖金身，見證明代大航海時代黑水溝航運史。', 'Taiwan’s oldest Mazu temple, guiding sailors since the Ming Dynasty.', '明代の大航海時代から船乗りを守り続ける台湾最古の媽祖。', '명대 대항해 시대부터 뱃사람을 지켜온 대만 최고의 마조.'), 1, 2),
        H(L('清風閣（1604 年沈有容古碑）', 'Qingfeng Pavilion (1604 Stele)', '清風閣（1604年古碑）', '청풍각 (1604년 고비)'), L('全台最古石碑', 'Taiwan’s Oldest Stele', '台湾現存最古の石碑', '대만 현존 최고 석비'), L('必看 1604 年明萬曆「沈有容諭退紅毛番韋麻郎等」歷史石碑真跡！', 'View Taiwan’s oldest stone inscription (1604) documenting the Dutch arrival!', '1604年に刻まれた台湾最古の石碑（オランダ船退去記念碑）を展示！', '1604년 네덜란드 함대와의 만남을 기록한 대만 최고(最古) 석비 전시!'), 2, 2),
      ],
    },
    heritage: [
      { ic: '🪨', title: L('全臺最古歷史石碑（1604 年明萬曆）', 'Taiwan’s Oldest Historic Stele (1604)', '台湾現存最古の石碑（1604年）', '대만 현존 가장 오래된 석비 (1604)'), desc: L('記載明將沈有容與荷蘭東印度公司韋麻郎在澎湖的歷史交涉，是台灣躍上世界大航海舞台的見證。', 'Records Ming General Shen Yourong’s 1604 parley with Dutch VOC admiral Wybrand van Warwijck.', '明の将軍とオランダ東インド会社の交渉を記す、大航海時代の貴重な史料。', '명나라 장군과 네덜란드 동인도회사의 1604년 교섭을 기록한 대항해시대 사료.') },
      { ic: '⛩️', title: L('420 年全臺開基媽祖廟', 'Taiwan’s Oldest Mazu Temple (420+ Yrs)', '420年の歴史を持つ台湾最古の媽祖廟', '420년 역사의 대만 최고 마조 사찰'), desc: L('依地勢逐進升高，融合閩南石雕與潮州金彩木作，是離島最珍貴的國定古蹟。', 'Terraced sanctuary blending Minnan stonework and gilded Chaozhou woodwork.', '高低差を活かした建築美と潮州派の繊細な木彫が光る離島の国定古跡。', '지형을 살린 계단식 배치와 정교한 목조각이 빛나는 국정 고적.') },
    ],
  },
};

export function templeName(temple) {
  const o = O2O_DATA[temple?.id];
  return o ? pick(o.name, temple.name) : (temple?.name || '');
}
export function templeCity(temple) {
  const o = O2O_DATA[temple?.id];
  return o ? pick(o.city, temple.city) : (temple?.city || '');
}
export function templeDeity(temple) {
  const o = O2O_DATA[temple?.id];
  return o ? pick(o.deity, temple.deity) : (temple?.deity || '');
}
export function templeBlurb(temple) {
  const o = O2O_DATA[temple?.id];
  return o ? pick(o.blurb, temple.blurb) : (temple?.blurb || '');
}
export function googleMapsUrl(temple) {
  const o = O2O_DATA[temple?.id];
  const q = o?.address ? `${o.address} ${temple.name}` : `${temple.lat},${temple.lon}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

// ───────── 互動 O2O 朝聖指南彈窗（交通・平面圖・文化史跡三頁籤） ─────────
export function openTempleGuide(game, temple, initialTab = 'transit') {
  const o = O2O_DATA[temple.id];
  if (!o) return;
  let tab = initialTab;
  let selHall = 0;

  const wrap = h('div', { class: 'o2o-wrap' });
  const tabs = [
    { id: 'transit',  label: t('o2o_tab_transit') },
    { id: 'floor',    label: t('o2o_tab_floor') },
    { id: 'heritage', label: t('o2o_tab_heritage') },
  ];

  function buildPhotoBanner() {
    const frame = h('div', { class: 'o2o-hero' });
    const img = h('img', { class: 'o2o-img', src: o.photo, alt: templeName(temple) });
    const badge = h('span', { class: 'hp-badge' }, t('o2o_photo_real'));
    const fallback = h('div', { class: 'o2o-art-fallback hidden' },
      h('div', { class: 'o2o-art-seal' }, temple.name.slice(0, 2)),
      h('div', { class: 'o2o-art-meta' }, h('b', {}, templeName(temple)), h('small', {}, `${templeCity(temple)} · ${templeDeity(temple)}`))
    );
    img.onerror = () => {
      img.classList.add('hidden');
      fallback.classList.remove('hidden');
      badge.textContent = t('o2o_photo_art');
    };
    const cap = h('div', { class: 'hp-cap' }, badge, h('span', { class: 'hp-sub' }, `${templeCity(temple)} · ${templeDeity(temple)}`));
    frame.append(img, fallback, cap);
    return frame;
  }

  function render() {
    wrap.replaceChildren();
    wrap.append(buildPhotoBanner());
    const seg = h('div', { class: 'seg o2o-seg' }, tabs.map((tb) => h('button', {
      class: tb.id === tab ? 'on' : '',
      on: { click: () => { game.sound.tick(); tab = tb.id; render(); } },
    }, tb.label)));
    wrap.append(seg);

    if (tab === 'transit') {
      const steps = pick(o.transit, []);
      wrap.append(
        h('div', { class: 'o2o-card' },
          h('div', { class: 'o2o-row' }, h('span', { class: 'o2o-k' }, `📍 ${t('o2o_addr')}`), h('span', { class: 'o2o-v' }, o.address)),
          h('div', { class: 'o2o-row' }, h('span', { class: 'o2o-k' }, `🕒 ${t('o2o_hours')}`), h('span', { class: 'o2o-v' }, o.hours)),
        ),
        h('h4', {}, t('o2o_transit_title')),
        h('div', { class: 'o2o-steps' }, (Array.isArray(steps) ? steps : [steps]).map((s) => h('div', { class: 'o2o-step' }, s))),
        h('div', { class: 'o2o-nearby' }, h('b', {}, `✨ ${t('o2o_nearby')}`), h('p', {}, pick(o.nearby))),
        h('a', { class: 'btn primary o2o-gmap-btn', href: googleMapsUrl(temple), target: '_blank', rel: 'noopener noreferrer' }, t('o2o_open_maps'))
      );
    } else if (tab === 'floor') {
      const halls = o.floorplan?.halls || [];
      const cur = halls[selHall] || halls[0];
      wrap.append(
        h('p', { class: 'o2o-fhint' }, `${pick(o.floorplan?.layout)} — ${t('o2o_floor_hint')}`),
        h('div', { class: 'fp-diagram' },
          h('div', { class: 'fp-axis' }, '⬇ FRONT → REAR ⬇'),
          ...halls.map((hl, idx) => h('button', {
            class: 'fp-hall' + (idx === selHall ? ' on' : ''),
            on: { click: () => { game.sound.tick(); selHall = idx; render(); } },
          },
            h('span', { class: 'fp-num' }, `${idx + 1}`),
            h('div', { class: 'fp-col' }, h('b', {}, pick(hl.name)), h('small', {}, pick(hl.deity)))
          ))
        ),
        cur && h('div', { class: 'fp-detail' },
          h('b', {}, `${selHall + 1}. ${pick(cur.name)}`),
          h('div', { class: 'fp-sub' }, `🙏 ${pick(cur.deity)}`),
          h('p', {}, pick(cur.desc))
        )
      );
    } else {
      wrap.append(
        h('h4', {}, t('o2o_heritage_title')),
        h('div', { class: 'o2o-hlist' }, (o.heritage || []).map((item) => h('div', { class: 'o2o-hcard' },
          h('div', { class: 'o2o-hic' }, item.ic),
          h('div', { class: 'o2o-hcol' }, h('b', {}, pick(item.title)), h('p', {}, pick(item.desc)))
        ))),
        h('a', { class: 'btn o2o-gmap-btn', href: googleMapsUrl(temple), target: '_blank', rel: 'noopener noreferrer' }, t('o2o_open_maps'))
      );
    }
  }

  render();
  const net = game.net, open = net.isUnlocked(temple);
  const actions = [];
  if (open) actions.push({ label: t('btn_enter_3d'), primary: true, fn: () => game.enterTemple(temple.id) });
  actions.push({ label: t('close') });
  game.ui.modal({ title: `⛩️ ${templeName(temple)}`, lead: templeBlurb(temple), body: wrap, actions, wide: true });
}
