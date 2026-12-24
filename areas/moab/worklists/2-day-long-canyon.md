# Moab 中英说明清单 2 · Day Canyon、Jug Handle 和 Long Canyon

7 个停车点，28 面岩壁或石群，共 213 条线路，其中 132 条待写。

## 停车点和走法核对提示

车程从 Moab 市中心算起。未核实的图钉按道路估计。即使有 OpenStreetMap 停车场记录，仍需核实实际入口和停车限制。

|停车点 key · 名称|纬度，经度|车程（公里）|未核实|走法提示|
|---|---|---:|---|---|
|day-canyon · Day Canyon access|38.5708743, -109.6559449|25.2|是|河侧下车，走铁路涵洞入沟，分辨左右壁。Wall Street South 的线分散在公路沿线。|
|jug-handle · Jug Handle Arch parking|38.5468033, -109.64853|28.4|否|由拱门附近入 Long Canyon 沟口，留意铁路。|
|physics · Physics Department access|38.5412283, -109.6541078|29.1|是|查 Long Canyon 入口以南约半英里的河侧停车带，自动步道起点有偏差。|
|shipyard · Long Canyon / Shipyard access|38.5462038, -109.660937|29.5|是|从第一处营地附近沿干沟上行。|
|gin · Long Canyon / Gin & Tonic access|38.545841, -109.668706|30.2|是|从沟底找两侧岩塔，Triple Buttress 在南侧。|
|switchback · Long Canyon / First Switchback access|38.5469218, -109.6856159|32.3|是|第一个急弯附近下车，往南去 Warrior，其余看北侧坡。|
|maverick · Long Canyon / Maverick access|38.5456342, -109.6988203|34.1|是|上段连续弯路后辨认 Maverick，Longs Canyon Tower 在更上游。|

## 需要越野接近或核对步道缺口的岩壁

离路超过 400 米的有 6 处。离路数值是图上直线距离，可能源自缺失的小径、分散的起点或错误的步道连接。先核实真实入口并写完中英走法，只有在离路超过 400 米且确认确实需离开步道时才能加 `offOk`。入口或坐标有误时先纠正，不用该字段跳过问题。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|wall-street-south|day-canyon|0|481|无统一走法。仅指向区域说明，Skinwalker 与 Jug Handle 一带分别核对停车带。|
|physics-department|physics|232|523|有。入口以南约半英里的停车带南侧有隐约小径，图上起点偏离 597 米。|
|the-shipyard|shipyard|117|476|有。第一处营地、沙沟、碎石坡，核对离沟位置。|
|gitche-gumee|gin|93|788|有上方进场的记录，含攀爬。经 Warrior 的横切只是推测。|
|forming-arch|switchback|18|439|有。石垒和隐约小径经过陡沟。|
|warrior-tower|switchback|1190|654|有。坡脊横切至鞍部，核对实际停车带。|

### 较短的接近段

以下列出离路 100–400 米的点和更短但需特别核实的路段，供查找短途越野、攀爬和缺失的小径。无需为这一距离添加 `offOk`。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|raptor-tower|day-canyon|1283|150|仅相对位置|
|boognish-tower|day-canyon|1283|155|有。核实离开旧路后上干沟、碎石坡的位置。|
|priapism-pillar|day-canyon|2335|110|有。|
|pillar-of-bubdom|day-canyon|2532|116|有。|
|bootleg-tower|day-canyon|2532|117|仅指向 Day Canyon|
|shady-crag|jug-handle|464|194|有。|
|offwidth-city|jug-handle|434|253|仅起点和用时|
|left-side|jug-handle|711|210|有山脊记录，小径不确定|
|deadmans-buttress|shipyard|0|238|有。|
|gin-tectonics|gin|0|348|有。|
|triple-buttress|gin|93|393|有。|
|first-switchback|switchback|264|217|**明确提及越野或无路**。有。区域页记录 2021 年 11 月尚无成形小径，需复核近况。|
|reptilian-wall|switchback|1074|222|有。查清离沟上平台的位置。|
|maverick-buttress|maverick|116|151|有。|
|the-galactica-wall|maverick|425|211|有。|
|longs-canyon-tower|maverick|612|94|有。区域页仅给相对车程，另查塔脚。|

## 写作范围

- 对照 `areas/README.md`，在 `text/2-day-long-canyon.json` 中按 `crags` 的 key 和 `routes`、`sectors` 的编号分别写中英文。先查区域页、上级页和准入资料。区域页缓存见 `census/cache/<编号>-*.html`，线路页见本区 `data-src/cache/route-<编号>.html`。
- 岩壁写步行时间 `walk`、日照与岩质 `sun`、到墙脚的走法 `way`。有依据的风险写 `warn`。步道为 0 表示没有生成步道段。勿把自动估时、直线或图钉当作实地走法。
- 线路写特点 `sum` 和起点 `loc`。传统攀和多段线另查 `gear`、`descent`、`time`、`pitches`。记录来源，按资料约定标明核实状态，缺依据的字段留空。保护评级中的“—”表示资料未列。
- 列出 3.0 星及以上的线路，另含 5.10d／5.10+ 及以下的多段线，以及 5.9 及以下且至少 2.5 星的运动攀和传统攀。器械攀登仅列 3.5 星及以上的线路。每条只列一次。

## day-canyon · Day Canyon access

- **wall-street-south** · [Wall Street South](https://www.mountainproject.com/area/105717241/wall-street-south) · MP 105717241 · 10 条（Trad × 10） · 步道 0 米 / 离路 481 米 · walk / sun / way / warn（按需）
  - 无统一走法。仅指向区域说明，Skinwalker 与 Jug Handle 一带分别核对停车带。
  - 106132103 · [Handle with Care](https://www.mountainproject.com/route/106132103/handle-with-care) · 5.9 · 保护 PG13 · Trad · 2 段 · 200 英尺 · 2.4 星 · 已缓存
  - 117683073 · [Rest A Sherd](https://www.mountainproject.com/route/117683073/rest-a-sherd) · 5.12 · 保护 — · Trad · 1 段 · 95 英尺 · 4.0 星 · 已缓存
  - 108907261 · [Say Your Prayers](https://www.mountainproject.com/route/108907261/say-your-prayers) · 5.13- · 保护 — · Trad · 1 段 · 120 英尺 · 3.5 星 · 已缓存
  - 105718459 · [Skinwalker](https://www.mountainproject.com/route/105718459/skinwalker) · 5.11 · 保护 — · Trad · 1 段 · 110 英尺 · 3.9 星 · 已缓存
  - 126581558 · [Ritual, The](https://www.mountainproject.com/route/126581558/the-ritual) · 5.13- · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 201159576 · [A Bit Mo](https://www.mountainproject.com/route/201159576/a-bit-mo) · 5.10+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 118917465 · [Stemasaurus Rex](https://www.mountainproject.com/route/118917465/stemasaurus-rex) · 5.12 · 保护 — · Trad · 1 段 · 70 英尺 · 4.0 星 · 已缓存

- **field-day-boulders** · [Field Day Boulders](https://www.mountainproject.com/area/201062697/field-day-boulders) · MP 201062697 · 7 条（Sport × 1、Sport, TR × 1、TR × 1、Boulder × 4） · 步道 465 米 / 离路 40 米 · walk / sun / way / warn（按需）
  - 201065422 · [Microcosm](https://www.mountainproject.com/route/201065422/microcosm) · 5.12- · 保护 — · Sport · 1 段 · 45 英尺 · 3.0 星 · 已缓存
  - 201065507 · [Seize The Day](https://www.mountainproject.com/route/201065507/seize-the-day) · 5.9+ · 保护 X · TR · 1 段 · 45 英尺 · 3.0 星 · 已缓存
  - 201065718 · [Unknown Arete, The](https://www.mountainproject.com/route/201065718/the-unknown-arete) · V1 · 保护 R · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存

- **day-right** · [Right Side Cragging](https://www.mountainproject.com/area/105716904/right-side-cragging) · MP 105716904 · 11 条（Trad × 8、Trad, Aid, Grade II × 1、Sport × 1、Boulder × 1） · 步道 465 米 / 离路 47 米 · walk / sun / way / warn（按需）
  - 125921558 · [Unnamed](https://www.mountainproject.com/route/125921558/unnamed) · 5.11 · 保护 — · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 204076273 · [Handyman Splits](https://www.mountainproject.com/route/204076273/handyman-splits) · 5.10 · 保护 — · Trad · 1 段 · 长度未载 · 3.0 星 · 已缓存
  - 204076394 · [Evanescent](https://www.mountainproject.com/route/204076394/evanescent) · 5.11- · 保护 — · Trad · 1 段 · 120 英尺 · 3.0 星 · 已缓存
  - 118096764 · [Full Price Fangers](https://www.mountainproject.com/route/118096764/full-price-fangers) · 5.11c/d · 保护 — · Trad · 1 段 · 50 英尺 · 3.8 星 · 已缓存
  - 116135204 · [Alba's Half Price Hand Jams](https://www.mountainproject.com/route/116135204/albas-half-price-hand-jams) · 5.9 · 保护 — · Trad · 1 段 · 40 英尺 · 2.5 星 · 已缓存
  - 106970898 · [Concepción](https://www.mountainproject.com/route/106970898/concepcion) · 5.13 · 保护 — · Trad · 1 段 · 220 英尺 · 3.5 星 · 已缓存
  - 109573087 · [Bee Line](https://www.mountainproject.com/route/109573087/bee-line) · 5.10c · 保护 PG13 · Trad · 1 段 · 115 英尺 · 3.0 星 · 已缓存
  - 106297965 · [Pocket Rocket](https://www.mountainproject.com/route/106297965/pocket-rocket) · 5.10c · 保护 — · Sport · 1 段 · 65 英尺 · 3.6 星 · 已缓存

- **boulder-house** · [Boulder House](https://www.mountainproject.com/area/119968282/boulder-house) · MP 119968282 · 1 条（Boulder × 1） · 步道 954 米 / 离路 70 米 · walk / sun / way / warn（按需）
  - 119968303 · [Ira's Roof](https://www.mountainproject.com/route/119968303/iras-roof) · V5 · 保护 — · Boulder · 1 段 · 20 英尺 · 3.0 星 · 已缓存

- **raptor-tower** · [Raptor Tower](https://www.mountainproject.com/area/119890177/raptor-tower) · MP 119890177 · 1 条（Trad × 1） · 步道 1283 米 / 离路 150 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **boognish-tower** · [Boognish Tower](https://www.mountainproject.com/area/108214198/boognish-tower) · MP 108214198 · 1 条（Trad, Sport × 1） · 步道 1283 米 / 离路 155 米 · walk / sun / way / warn（按需）
  - 108214204 · [Boognish Tower](https://www.mountainproject.com/route/108214204/boognish-tower) · 5.10 · 保护 PG13 · Trad, Sport · 1 段 · 120 英尺 · 3.5 星 · 已缓存

- **day-left** · [Left Side Cragging](https://www.mountainproject.com/area/200290427/left-side-cragging) · MP 200290427 · 25 条（Trad × 24、Trad, Grade II × 1） · 步道 1703 米 / 离路 89 米 · walk / sun / way / warn（按需）
  - 106589600 · [Kiss of the Spider Women](https://www.mountainproject.com/route/106589600/kiss-of-the-spider-women) · 5.12a/b · 保护 — · Trad · 1 段 · 100 英尺 · 3.4 星 · 已缓存
  - 105717475 · [Working Class Hero](https://www.mountainproject.com/route/105717475/working-class-hero) · 5.9 · 保护 — · Trad · 1 段 · 长度未载 · 3.1 星 · 已缓存
  - 108839185 · [Thicker than Water](https://www.mountainproject.com/route/108839185/thicker-than-water) · 5.10+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 201065746 · [String Theory](https://www.mountainproject.com/route/201065746/string-theory) · 5.12a · 保护 — · Trad · 1 段 · 80 英尺 · 4.0 星 · 已缓存
  - 201066040 · [String Theory (Extension)](https://www.mountainproject.com/route/201066040/string-theory-extension) · 5.12c · 保护 — · Trad · 1 段 · 120 英尺 · 4.0 星 · 已缓存
  - 125582493 · [Cleaver, The](https://www.mountainproject.com/route/125582493/the-cleaver) · 5.13b · 保护 — · Trad · 2 段 · 130 英尺 · 4.0 星 · 已缓存
  - 125582549 · [Screaming Deal](https://www.mountainproject.com/route/125582549/screaming-deal) · 5.11+ · 保护 — · Trad · 1 段 · 150 英尺 · 3.0 星 · 已缓存
  - 105718135 · [Android Waffle Hot Line](https://www.mountainproject.com/route/105718135/android-waffle-hot-line) · 5.10 · 保护 — · Trad · 2 段 · 190 英尺 · 3.5 星 · 已缓存
  - 106610447 · [Finger Bandit](https://www.mountainproject.com/route/106610447/finger-bandit) · 5.12+ · 保护 — · Trad · 1 段 · 50 英尺 · 3.6 星 · 已缓存
  - 200299549 · [Michelle’s Bitchen' Blue Subaru](https://www.mountainproject.com/route/200299549/michelles-bitchen-blue-subaru) · 5.10+ · 保护 — · Trad · 1 段 · 135 英尺 · 3.0 星 · 已缓存
  - 105718138 · [Brush Painted Datsun](https://www.mountainproject.com/route/105718138/brush-painted-datsun) · 5.10c · 保护 — · Trad · 1 段 · 70 英尺 · 3.7 星 · 已缓存
  - 200290278 · [4th of July Crack](https://www.mountainproject.com/route/200290278/4th-of-july-crack) · 5.10 · 保护 — · Trad · 1 段 · 长度未载 · 3.0 星 · 已缓存
  - 127376564 · [Lady Pants](https://www.mountainproject.com/route/127376564/lady-pants) · 5.11a · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 127224852 · [Day Canyon Daydream](https://www.mountainproject.com/route/127224852/day-canyon-daydream) · 5.10+ · 保护 — · Trad, Grade II · 4 段 · 350 英尺 · 3.0 星 · 已缓存
  - 127260619 · [Offwidth's Greatest Nightmare](https://www.mountainproject.com/route/127260619/offwidths-greatest-nightmare) · 5.12- · 保护 — · Trad · 3 段 · 300 英尺 · 4.0 星 · 已缓存
  - 127376906 · [Exit Wound](https://www.mountainproject.com/route/127376906/exit-wound) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 4.0 星 · 已缓存

- **priapism-pillar** · [Priapism Pillar](https://www.mountainproject.com/area/112776236/priapism-pillar) · MP 112776236 · 6 条（Sport × 1、Trad × 5） · 步道 2335 米 / 离路 110 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 采用区域页走法中给出的坐标 38.568912, -109.677495。
  - 112776241 · [Happily Ever Shafter](https://www.mountainproject.com/route/112776241/happily-ever-shafter) · 5.11- · 保护 — · Sport · 1 段 · 100 英尺 · 3.5 星 · 已缓存
  - 112776317 · [Total Eclipse](https://www.mountainproject.com/route/112776317/total-eclipse) · 5.10+ · 保护 — · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 112776297 · [Total Eclipse of the Shart](https://www.mountainproject.com/route/112776297/total-eclipse-of-the-shart) · 5.11 · 保护 — · Trad · 1 段 · 120 英尺 · 4.0 星 · 已缓存
  - 119857103 · [Brown Eye of Sauron](https://www.mountainproject.com/route/119857103/brown-eye-of-sauron) · 5.11- · 保护 — · Trad · 4 段 · 400 英尺 · 3.0 星 · 已缓存
  - 112776340 · [Wiley Cryote](https://www.mountainproject.com/route/112776340/wiley-cryote) · 5.11 · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存

- **pillar-of-bubdom** · [Pillar of Bubdom](https://www.mountainproject.com/area/106151440/pillar-of-bubdom) · MP 106151440 · 1 条（Trad, Aid, Grade II × 1） · 步道 2532 米 / 离路 116 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **bootleg-tower** · [Bootleg Tower](https://www.mountainproject.com/area/105954441/bootleg-tower) · MP 105954441 · 2 条（Sport × 1、Trad × 1） · 步道 2532 米 / 离路 117 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 原为 Day Canyon 通用点，按沟内约 2.6 公里定位。
  - 本墙只写岩壁说明。


## jug-handle · Jug Handle Arch parking

- **molcow** · [Mouth of Long Canyon Offwidth Boulders (MOLCOW area)](https://www.mountainproject.com/area/120431120/mouth-of-long-canyon-offwidth-boulders-molcow-area) · MP 120431120 · 3 条（Boulder × 2、Trad × 1） · 步道 44 米 / 离路 54 米 · walk / sun / way / warn（按需）
  - 120431136 · [MOLCOW](https://www.mountainproject.com/route/120431136/molcow) · V4 · 保护 — · Boulder · 1 段 · 20 英尺 · 3.7 星 · 已缓存
  - 123681500 · [Keep the Motor Running](https://www.mountainproject.com/route/123681500/keep-the-motor-running) · 5.9+ · 保护 PG13 · Trad · 1 段 · 15 英尺 · 3.0 星 · 已缓存

- **shady-crag** · [Shady Crag](https://www.mountainproject.com/area/109663414/shady-crag) · MP 109663414 · 14 条（Trad × 13、Sport × 1） · 步道 464 米 / 离路 194 米 · walk / sun / way / warn（按需）
  - 109663595 · [Finger Bang](https://www.mountainproject.com/route/109663595/finger-bang) · 5.11 · 保护 — · Trad · 1 段 · 65 英尺 · 3.2 星 · 已缓存
  - 110473441 · [Double Cracks](https://www.mountainproject.com/route/110473441/double-cracks) · 5.10+ · 保护 — · Trad · 1 段 · 90 英尺 · 3.1 星 · 已缓存
  - 114462937 · [Goby Dick](https://www.mountainproject.com/route/114462937/goby-dick) · 5.11- · 保护 — · Trad · 4 段 · 350 英尺 · 4.0 星 · 已缓存
  - 109663424 · [Mini Skirts And Halter Tops](https://www.mountainproject.com/route/109663424/mini-skirts-and-halter-tops) · 5.11- · 保护 — · Trad · 2 段 · 200 英尺 · 3.8 星 · 已缓存
  - 110450229 · [Jock Straps & Banana Hammocks](https://www.mountainproject.com/route/110450229/jock-straps-banana-hammocks) · 5.11+ · 保护 — · Trad · 1 段 · 50 英尺 · 3.7 星 · 已缓存
  - 110473416 · [Unnamed](https://www.mountainproject.com/route/110473416/unnamed) · 5.10- · 保护 — · Trad · 1 段 · 80 英尺 · 3.1 星 · 已缓存
  - 109663712 · [5/15/37](https://www.mountainproject.com/route/109663712/51537) · 5.12- · 保护 — · Trad · 1 段 · 60 英尺 · 3.3 星 · 已缓存
  - 119605959 · [Popped cherries](https://www.mountainproject.com/route/119605959/popped-cherries) · 5.9 · 保护 — · Trad · 1 段 · 30 英尺 · 2.8 星 · 已缓存

- **offwidth-city** · [Offwidth City](https://www.mountainproject.com/area/106787961/offwidth-city) · MP 106787961 · 4 条（Trad, Grade II × 2、Trad × 1、Trad, Grade III × 1） · 步道 434 米 / 离路 253 米 · walk / sun / way / warn（按需）
  - 108861648 · [Black-n-Stacks](https://www.mountainproject.com/route/108861648/black-n-stacks) · 5.10+ · 保护 PG13 · Trad, Grade II · 2 段 · 200 英尺 · 2.0 星 · 已缓存
  - 108861629 · [Ralph](https://www.mountainproject.com/route/108861629/ralph) · 5.12a/b · 保护 — · Trad · 1 段 · 120 英尺 · 3.2 星 · 已缓存
  - 108861599 · [Mayor, The](https://www.mountainproject.com/route/108861599/the-mayor) · 5.11d · 保护 — · Trad, Grade II · 3 段 · 350 英尺 · 3.3 星 · 已缓存
  - 106787971 · [Done Lubin'](https://www.mountainproject.com/route/106787971/done-lubin) · 5.11 · 保护 — · Trad, Grade III · 5 段 · 400 英尺 · 3.7 星 · 已缓存

- **left-side** · [Left Side](https://www.mountainproject.com/area/123677501/left-side) · MP 123677501 · 1 条（Trad × 1） · 步道 711 米 / 离路 210 米 · walk / sun / way / warn（按需）
  - 123677533 · [Lost Luebben (aka Scream and Slither), The](https://www.mountainproject.com/route/123677533/the-lost-luebben-aka-scream-and-slither) · 5.11 · 保护 R · Trad · 1 段 · 225 英尺 · 3.0 星 · 已缓存


## physics · Physics Department access

- **physics-department** · [Physics Department](https://www.mountainproject.com/area/106252706/physics-department) · MP 106252706 · 6 条（Boulder × 2、Trad × 4） · 步道 232 米 / 离路 523 米 · walk / sun / way / warn（按需）
  - 有。入口以南约半英里的停车带南侧有隐约小径，图上起点偏离 597 米。
  - 203823979 · [Synthetic Flying Machine](https://www.mountainproject.com/route/203823979/synthetic-flying-machine) · V10 · 保护 — · Boulder · 1 段 · 22 英尺 · 4.0 星 · 已缓存
  - 200226086 · [Engine, The](https://www.mountainproject.com/route/200226086/the-engine) · V8 · 保护 — · Boulder · 1 段 · 22 英尺 · 4.0 星 · 已缓存
  - 106625707 · [Blood Hush](https://www.mountainproject.com/route/106625707/blood-hush) · 5.12+ · 保护 — · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 106252721 · [Radioactive Porksickle](https://www.mountainproject.com/route/106252721/radioactive-porksickle) · 5.13- · 保护 — · Trad · 2 段 · 215 英尺 · 4.0 星 · 已缓存
  - 106252716 · [Strong Muons](https://www.mountainproject.com/route/106252716/strong-muons) · 5.12 · 保护 — · Trad · 1 段 · 120 英尺 · 3.0 星 · 已缓存
  - 106252710 · [Weak Bosons](https://www.mountainproject.com/route/106252710/weak-bosons) · 5.11+ · 保护 — · Trad · 1 段 · 101 英尺 · 3.3 星 · 已缓存


## shipyard · Long Canyon / Shipyard access

- **deadmans-buttress** · [Deadman's Buttress](https://www.mountainproject.com/area/105716916/deadmans-buttress) · MP 105716916 · 14 条（Trad, Grade II × 1、Trad × 12、Trad, Sport × 1） · 步道 0 米 / 离路 238 米 · walk / sun / way / warn（按需）
  - 106571927 · [Shit Eatin' Grin](https://www.mountainproject.com/route/106571927/shit-eatin-grin) · 5.12 · 保护 — · Trad, Grade II · 2 段 · 250 英尺 · 3.0 星 · 已缓存
  - 111851270 · [Chasin' Skirt](https://www.mountainproject.com/route/111851270/chasin-skirt) · 5.10+ · 保护 — · Trad · 2 段 · 150 英尺 · 3.2 星 · 已缓存
  - 117303996 · [Unnamed](https://www.mountainproject.com/route/117303996/unnamed) · 5.11 · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 105718519 · [Program Director](https://www.mountainproject.com/route/105718519/program-director) · 5.10b/c · 保护 — · Trad · 1 段 · 190 英尺 · 3.5 星 · 已缓存
  - 105718465 · [Chopper](https://www.mountainproject.com/route/105718465/chopper) · 5.10+ · 保护 — · Trad · 1 段 · 190 英尺 · 3.6 星 · 已缓存
  - 106606836 · [Chalk is Cheap](https://www.mountainproject.com/route/106606836/chalk-is-cheap) · 5.12- · 保护 — · Trad, Sport · 2 段 · 200 英尺 · 3.0 星 · 已缓存
  - 106612025 · [Dawn of an Error](https://www.mountainproject.com/route/106612025/dawn-of-an-error) · 5.11+ · 保护 — · Trad · 1 段 · 115 英尺 · 3.8 星 · 已缓存
  - 106787723 · [Dragon's Lair](https://www.mountainproject.com/route/106787723/dragons-lair) · 5.11 · 保护 — · Trad · 1 段 · 150 英尺 · 4.0 星 · 已缓存
  - 125725766 · [Dark Passenger, The](https://www.mountainproject.com/route/125725766/the-dark-passenger) · 5.12- · 保护 — · Trad · 2 段 · 200 英尺 · 3.6 星 · 已缓存
  - 202019530 · [Fisticuffs](https://www.mountainproject.com/route/202019530/fisticuffs) · 5.11- · 保护 — · Trad · 1 段 · 75 英尺 · 3.0 星 · 已缓存

- **the-shipyard** · [The Shipyard](https://www.mountainproject.com/area/105716928/the-shipyard) · MP 105716928 · 12 条（Sport × 1、Trad × 11） · 步道 117 米 / 离路 476 米 · walk / sun / way / warn（按需）
  - 有。第一处营地、沙沟、碎石坡，核对离沟位置。
  - 202026369 · [Wheres the Rum?](https://www.mountainproject.com/route/202026369/wheres-the-rum) · 5.8+ · 保护 — · Sport · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 202026339 · [Stewing Over Art](https://www.mountainproject.com/route/202026339/stewing-over-art) · 5.12- · 保护 — · Trad · 1 段 · 105 英尺 · 4.0 星 · 已缓存
  - 112861813 · [Supercavitator, The](https://www.mountainproject.com/route/112861813/the-supercavitator) · 5.12+ · 保护 — · Trad · 1 段 · 100 英尺 · 3.5 星 · 已缓存
  - 106587152 · [Torpedo Bay](https://www.mountainproject.com/route/106587152/torpedo-bay) · 5.12 · 保护 — · Trad · 1 段 · 50 英尺 · 3.1 星 · 已缓存
  - 122718319 · [Caution to the Wind](https://www.mountainproject.com/route/122718319/caution-to-the-wind) · 5.12 · 保护 — · Trad · 5 段 · 350 英尺 · 4.0 星 · 已缓存
  - 125329509 · [Valjean](https://www.mountainproject.com/route/125329509/valjean) · 5.12- · 保护 — · Trad · 3 段 · 300 英尺 · 3.0 星 · 已缓存


## gin · Long Canyon / Gin & Tonic access

- **gin-tectonics** · [Gin & Tectonics](https://www.mountainproject.com/area/121758687/gin-tectonics) · MP 121758687 · 9 条（Trad × 7、Trad, Aid × 1、Trad, Grade III × 1） · 步道 0 米 / 离路 348 米 · walk / sun / way / warn（按需）
  - 122293114 · [Triple Abyss](https://www.mountainproject.com/route/122293114/triple-abyss) · 5.12- · 保护 — · Trad · 3 段 · 260 英尺 · 3.0 星 · 已缓存
  - 121942073 · [Two Plumb](https://www.mountainproject.com/route/121942073/two-plumb) · 5.10+ · 保护 — · Trad · 2 段 · 170 英尺 · 2.0 星 · 已缓存
  - 121790219 · [Squiggly Line, The](https://www.mountainproject.com/route/121790219/the-squiggly-line) · 5.11 · 保护 — · Trad · 2 段 · 200 英尺 · 4.0 星 · 已缓存
  - 121623495 · [Alien's Head, The](https://www.mountainproject.com/route/121623495/the-aliens-head) · 5.11+ · 保护 — · Trad · 3 段 · 250 英尺 · 3.0 星 · 已缓存
  - 105717640 · [Peccadillo](https://www.mountainproject.com/route/105717640/peccadillo) · 5.11 · 保护 — · Trad · 1 段 · 长度未载 · 3.8 星 · 已缓存
  - 121550904 · [Nightwalker](https://www.mountainproject.com/route/121550904/nightwalker) · 5.11 C1+ · 保护 — · Trad, Aid · 3 段 · 280 英尺 · 3.5 星 · 已缓存
  - 109753338 · [Head Stack](https://www.mountainproject.com/route/109753338/head-stack) · 5.11 · 保护 — · Trad · 3 段 · 300 英尺 · 4.0 星 · 已缓存
  - 106594188 · [Gin and Tectonics](https://www.mountainproject.com/route/106594188/gin-and-tectonics) · 5.11+ · 保护 — · Trad, Grade III · 3 段 · 400 英尺 · 3.5 星 · 已缓存
  - 121751652 · [ArcWidth, The](https://www.mountainproject.com/route/121751652/the-arcwidth) · 5.12- · 保护 — · Trad · 4 段 · 330 英尺 · 4.0 星 · 已缓存

- **triple-buttress** · [Triple Buttress Area](https://www.mountainproject.com/area/110881715/triple-buttress-area) · MP 110881715 · 13 条（Trad × 13） · 步道 93 米 / 离路 393 米 · walk / sun / way / warn（按需）
  - 分区编号为 114367410（Buttress One）、110881739（Buttress Two (Bond Buttress)）、120541050（Carnivore Wall）。
  - 114367433 · [Unnamed 5.10](https://www.mountainproject.com/route/114367433/unnamed-510) · 5.10 · 保护 — · Trad · 3 段 · 长度未载 · 3.0 星 · 已缓存
  - 110881945 · [Jaws](https://www.mountainproject.com/route/110881945/jaws) · 5.11- · 保护 — · Trad · 1 段 · 55 英尺 · 3.0 星 · 已缓存
  - 114367385 · [Long 5.10](https://www.mountainproject.com/route/114367385/long-510) · 5.10 · 保护 — · Trad · 1 段 · 长度未载 · 3.5 星 · 已缓存
  - 110881980 · [Jinx](https://www.mountainproject.com/route/110881980/jinx) · 5.12- · 保护 — · Trad · 4 段 · 350 英尺 · 3.8 星 · 已缓存
  - 110881908 · [Sundawg](https://www.mountainproject.com/route/110881908/sundawg) · 5.11 · 保护 — · Trad · 1 段 · 55 英尺 · 3.5 星 · 已缓存
  - 110881755 · [Octopussy](https://www.mountainproject.com/route/110881755/octopussy) · 5.12- · 保护 — · Trad · 1 段 · 100 英尺 · 4.0 星 · 已缓存
  - 120541228 · [Herbivore](https://www.mountainproject.com/route/120541228/herbivore) · 5.11 · 保护 — · Trad · 1 段 · 60 英尺 · 3.0 星 · 已缓存
  - 120541301 · [Carnivore](https://www.mountainproject.com/route/120541301/carnivore) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 3.0 星 · 已缓存

- **gitche-gumee** · [Gitche Gumee](https://www.mountainproject.com/area/204239061/gitche-gumee) · MP 204239061 · 1 条（Trad, Aid × 1） · 步道 93 米 / 离路 788 米 · walk / sun / way / warn（按需）
  - 有上方进场的记录，含攀爬。经 Warrior 的横切只是推测。
  - 本墙只写岩壁说明。


## switchback · Long Canyon / First Switchback access

- **forming-arch** · [Forming Arch](https://www.mountainproject.com/area/110499345/forming-arch) · MP 110499345 · 6 条（Trad × 6） · 步道 18 米 / 离路 439 米 · walk / sun / way / warn（按需）
  - 有。石垒和隐约小径经过陡沟。
  - 114115208 · [Stingray](https://www.mountainproject.com/route/114115208/stingray) · 5.11+ · 保护 — · Trad · 1 段 · 110 英尺 · 3.0 星 · 已缓存
  - 110499353 · [Manta Ray](https://www.mountainproject.com/route/110499353/manta-ray) · 5.12 · 保护 — · Trad · 1 段 · 130 英尺 · 4.0 星 · 已缓存
  - 121699997 · [Looming](https://www.mountainproject.com/route/121699997/looming) · 5.9 · 保护 — · Trad · 1 段 · 80 英尺 · 4.0 星 · 已缓存
  - 114114965 · [Wakanda Forever](https://www.mountainproject.com/route/114114965/wakanda-forever) · 5.12 · 保护 — · Trad · 1 段 · 105 英尺 · 4.0 星 · 已缓存
  - 114115031 · [N'Jadaka (aka Killmonger)](https://www.mountainproject.com/route/114115031/njadaka-aka-killmonger) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 4.0 星 · 已缓存

- **first-switchback** · [First Switchback](https://www.mountainproject.com/area/121705630/first-switchback) · MP 121705630 · 7 条（Trad × 6、Trad, TR × 1） · 步道 264 米 / 离路 217 米 · walk / sun / way / warn（按需）
  - **明确提及越野或无路**。有。区域页记录 2021 年 11 月尚无成形小径，需复核近况。
  - 121706635 · [No More Tears](https://www.mountainproject.com/route/121706635/no-more-tears) · 5.11 · 保护 — · Trad · 1 段 · 120 英尺 · 3.8 星 · 已缓存
  - 121707044 · [Crock Pot](https://www.mountainproject.com/route/121707044/crock-pot) · 5.10+ · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 121706697 · [Four Guitars and Piano](https://www.mountainproject.com/route/121706697/four-guitars-and-piano) · 5.10 · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 121706869 · [Van Go](https://www.mountainproject.com/route/121706869/van-go) · 5.7 · 保护 — · Trad, TR · 1 段 · 30 英尺 · 3.0 星 · 已缓存

- **reptilian-wall** · [Reptilian Wall](https://www.mountainproject.com/area/105717256/reptilian-wall) · MP 105717256 · 17 条（Trad, Grade II × 1、Trad × 15、类型未载 × 1） · 步道 1074 米 / 离路 222 米 · walk / sun / way / warn（按需）
  - 107911649 · [Seventh Serpent](https://www.mountainproject.com/route/107911649/seventh-serpent) · 5.11 · 保护 — · Trad · 1 段 · 100 英尺 · 3.8 星 · 已缓存
  - 113870969 · [Unnamed Splitter](https://www.mountainproject.com/route/113870969/unnamed-splitter) · 5.10+ · 保护 — · Trad · 1 段 · 160 英尺 · 3.4 星 · 已缓存
  - 105718615 · [Don Iguana](https://www.mountainproject.com/route/105718615/don-iguana) · 5.10+ · 保护 — · Trad · 1 段 · 长度未载 · 3.1 星 · 已缓存
  - 109907639 · [Shed Your Skin](https://www.mountainproject.com/route/109907639/shed-your-skin) · 5.10+ · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 112869553 · [Cobra](https://www.mountainproject.com/route/112869553/cobra) · 5.12- · 保护 — · Trad · 1 段 · 140 英尺 · 4.0 星 · 已缓存
  - 106612259 · [No More Tears](https://www.mountainproject.com/route/106612259/no-more-tears) · 5.11- · 保护 — · Trad · 1 段 · 150 英尺 · 3.0 星 · 已缓存

- **warrior-tower** · [Warrior Tower](https://www.mountainproject.com/area/106604513/warrior-tower) · MP 106604513 · 2 条（Trad, Sport × 1、Trad, Aid, Grade III × 1） · 步道 1190 米 / 离路 654 米 · walk / sun / way / warn（按需）
  - 有。坡脊横切至鞍部，核对实际停车带。
  - 106604741 · [Direct Start to Happy Hunting Grounds](https://www.mountainproject.com/route/106604741/direct-start-to-happy-hunting-grounds) · 5.12 · 保护 — · Trad, Sport · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 106604527 · [Happy Hunting Grounds](https://www.mountainproject.com/route/106604527/happy-hunting-grounds) · 5.12a A0 · 保护 — · Trad, Aid, Grade III · 3 段 · 190 英尺 · 3.9 星 · 已缓存


## maverick · Long Canyon / Maverick access

- **maverick-buttress** · [Maverick Buttress](https://www.mountainproject.com/area/105716985/maverick-buttress) · MP 105716985 · 28 条（Trad × 27、Sport × 1） · 步道 116 米 / 离路 151 米 · walk / sun / way / warn（按需）
  - 112982412 · [Unknown Wide Crack](https://www.mountainproject.com/route/112982412/unknown-wide-crack) · 5.10+ · 保护 — · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 119911737 · [Unknown](https://www.mountainproject.com/route/119911737/unknown) · 5.10a/b · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 107813723 · [Mustang Man](https://www.mountainproject.com/route/107813723/mustang-man) · 5.11+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.5 星 · 已缓存
  - 105718003 · [Round-Up](https://www.mountainproject.com/route/105718003/round-up) · 5.10c · 保护 — · Trad · 1 段 · 80 英尺 · 3.2 星 · 已缓存
  - 105717676 · [Tequila Sunrise](https://www.mountainproject.com/route/105717676/tequila-sunrise) · 5.10+ · 保护 — · Trad · 1 段 · 80 英尺 · 3.5 星 · 已缓存
  - 106593471 · [Boot Hill](https://www.mountainproject.com/route/106593471/boot-hill) · 5.12b · 保护 — · Trad · 1 段 · 100 英尺 · 3.4 星 · 已缓存
  - 201841645 · [Gettin' Schooled](https://www.mountainproject.com/route/201841645/gettin-schooled) · 5.12b · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 105717607 · [Gunsmoke](https://www.mountainproject.com/route/105717607/gunsmoke) · 5.11a · 保护 — · Trad · 1 段 · 长度未载 · 3.7 星 · 已缓存
  - 105718273 · [Miss Kitty Likes It That Way](https://www.mountainproject.com/route/105718273/miss-kitty-likes-it-that-way) · 5.11c · 保护 — · Trad · 1 段 · 70 英尺 · 3.7 星 · 已缓存
  - 108395743 · [Just the Tip!](https://www.mountainproject.com/route/108395743/just-the-tip) · 5.12b · 保护 — · Trad · 1 段 · 100 英尺 · 3.9 星 · 已缓存
  - 114367354 · [Unnamed 11](https://www.mountainproject.com/route/114367354/unnamed-11) · 5.11 · 保护 — · Trad · 1 段 · 长度未载 · 3.0 星 · 已缓存
  - 115189015 · [Bump and Grind](https://www.mountainproject.com/route/115189015/bump-and-grind) · 5.12 · 保护 — · Trad · 3 段 · 270 英尺 · 4.0 星 · 已缓存
  - 126006240 · [Buckle Up](https://www.mountainproject.com/route/126006240/buckle-up) · 5.11 · 保护 — · Trad · 1 段 · 60 英尺 · 4.0 星 · 已缓存
  - 105717703 · [Maverick Buttress \| 7703](https://www.mountainproject.com/route/105717703/maverick-buttress-7703) · 5.11+ · 保护 — · Trad · 1 段 · 长度未载 · 3.5 星 · 已缓存

- **the-galactica-wall** · [The Galactica Wall](https://www.mountainproject.com/area/121796347/the-galactica-wall) · MP 121796347 · 4 条（Trad × 3、Trad, Aid × 1） · 步道 425 米 / 离路 211 米 · walk / sun / way / warn（按需）
  - 121874453 · [Number Three - D'Anna](https://www.mountainproject.com/route/121874453/number-three-danna) · 5.12- · 保护 — · Trad · 2 段 · 265 英尺 · 3.0 星 · 已缓存
  - 121850778 · [Caprica Six](https://www.mountainproject.com/route/121850778/caprica-six) · 5.11 · 保护 — · Trad · 4 段 · 230 英尺 · 3.0 星 · 已缓存

- **longs-canyon-tower** · [Longs Canyon Tower](https://www.mountainproject.com/area/106169718/longs-canyon-tower) · MP 106169718 · 2 条（Trad, Aid, Grade II × 1、Trad × 1） · 步道 612 米 / 离路 94 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 原为 Long Canyon 沟口，按 Maverick 上游及南坡。
  - 本墙只写岩壁说明。

- **pucker-pass** · [Pucker Pass](https://www.mountainproject.com/area/121796352/pucker-pass) · MP 121796352 · 5 条（Sport × 1、Trad × 4） · 步道 802 米 / 离路 33 米 · walk / sun / way / warn（按需）
  - 121796427 · [Sidewinder](https://www.mountainproject.com/route/121796427/sidewinder) · 5.11 · 保护 — · Trad · 1 段 · 160 英尺 · 4.0 星 · 已缓存
  - 121878435 · [Alluvial Systems](https://www.mountainproject.com/route/121878435/alluvial-systems) · 5.12 · 保护 — · Trad · 2 段 · 175 英尺 · 4.0 星 · 已缓存
  - 126211398 · [Cornea Laceration](https://www.mountainproject.com/route/126211398/cornea-laceration) · 5.11- · 保护 — · Trad · 1 段 · 90 英尺 · 4.0 星 · 已缓存
  - 123677824 · [Red Flags](https://www.mountainproject.com/route/123677824/red-flags) · 5.11+ · 保护 — · Trad · 1 段 · 90 英尺 · 3.5 星 · 已缓存

本份共 28 面岩壁或石群、213 条线路，需写 132 条线路说明。
