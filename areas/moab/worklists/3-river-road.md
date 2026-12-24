# Moab 中英说明清单 3 · River Road

8 个停车点，41 面岩壁或石群，共 249 条线路，其中 92 条待写。

## 停车点和走法核对提示

车程从 Moab 市中心算起。未核实的图钉按道路估计。即使有 OpenStreetMap 停车场记录，仍需核实实际入口和停车限制。

|停车点 key · 名称|纬度，经度|车程（公里）|未核实|走法提示|
|---|---|---:|---|---|
|lions · US 191 bridge north bank parking|38.6049155, -109.5733958|5.0|否|北岸下水点与南岸 Lions Park 分开。逐线查水陆入口，尤其是 Escape Route。|
|mile-one · River Road south bank • Miles 0–1|38.6044903, -109.5584467|5.8|否|Mile 1 上方找 Sorcerer 两塔。Mile 0 从南岸 191 与 128 路口起步，不能从图钉直走。|
|dihedrals · River Road Dihedrals access|38.6074804, -109.5406294|8.3|是|停车带下车后确认内角岩壁，注意车流。|
|lighthouse · Buffalo Chip Boulder access|38.6475535, -109.4774583|15.9|是|各塔起点有差别，分别查 Buffalo Chip、河侧停车带和金属路标。|
|big-bend-east · Big Bend / Group Site parking|38.6500718, -109.4790058|16.3|否|团体营地一带找沟口，先核对日间停车位置。|
|big-bend · Big Bend parking|38.6507087, -109.48374|16.6|否|从路边停车带进石群，Army of Darkness 要沿路回走，按各石块名定位。|
|utopia · Utopia parking|38.6468928, -109.4936858|17.6|否|核实 Big Bend 上游约半英里的河侧停车带及限速牌，勿按图上步道起点走。|
|take-out · Take-Out Beach parking|38.6617777, -109.5001239|20.5|否|辨认快挂标志，过公路后沿墙底分往各分区。|

## 需要越野接近或核对步道缺口的岩壁

离路超过 400 米的有 8 处。离路数值是图上直线距离，可能源自缺失的小径、分散的起点或错误的步道连接。先核实真实入口并写完中英走法，只有在离路超过 400 米且确认确实需离开步道时才能加 `offOk`。入口或坐标有误时先纠正，不用该字段跳过问题。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|mile-0|mile-one|82|1446|有。南岸 191 与 128 路口起步，非 Mile 1 图钉。不要沿自动连线走。|
|anasazi-buttress|dihedrals|0|413|仅有公路里程和方向。Foam Flake 另查下一个停车带。|
|big-bend-butte|lighthouse|0|507|有。核实 Buffalo Chip 对面的石垒和小径。|
|dolomite-spire|lighthouse|44|544|有。核实过路处、绕过 Lighthouse 后到上方缺口的攀爬段。|
|lighthouse-tower|lighthouse|70|547|有。停车后向 Moab 回走，核实金属路标。|
|ogrady|lighthouse|110|560|有简述。自 Buffalo Chip 接攀岩小径。|
|podium-spire|big-bend-east|0|1047|**明确提及越野或无路**。有。入沟后小径消失，碎石坡无路。核实团体营地停车权限。|
|utopia|utopia|3|576|有。Big Bend 上游约半英里，从干沟上右侧坡脊。图上起点偏离 429 米。|

### 较短的接近段

以下列出离路 100–400 米的点和更短但需特别核实的路段，供查找短途越野、攀爬和缺失的小径。无需为这一距离添加 `offOk`。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|northside-routes|lions|44|288|仅大致方位，逐线查水陆入口|
|mile-1|mile-one|119|112|有。|
|sorcerers-apprentice|mile-one|69|245|有。|
|sorcerer|mile-one|69|259|有。|
|shackleton-boulder|big-bend-east|106|195|有。|
|el-japoniste-boulder|big-bend-east|241|357|有。|
|the-hueco-traverse-boulder|big-bend|0|116|有。|
|corbin-boulder|big-bend|0|118|有。|
|portal-cave|big-bend|0|125|有。|
|sand-traverse|big-bend|0|139|有。|
|big-horn-beaver|big-bend|0|140|有。|
|the-punisher-boulder|big-bend|0|143|有。|
|split-decision|big-bend|0|153|有。|
|army-of-darkness-boulder|big-bend|102|184|有。|
|peanut-gallery|take-out|72|19|有。查清西壁与其他岩壁的分岔，不要混用攀爬段。|
|the-theater|take-out|72|47|有。核实短攀爬后的转向。|
|the-stage|take-out|123|9|有。核实小径上的短攀爬段。|
|the-marquee|take-out|72|113|有。|
|the-cinema|take-out|226|117|有。|
|beach-view|take-out|110|297|有。干沟转东侧坡。|

## 写作范围

- 对照 `areas/README.md`，在 `text/3-river-road.json` 中按 `crags` 的 key 和 `routes`、`sectors` 的编号分别写中英文。先查区域页、上级页和准入资料。区域页缓存见 `census/cache/<编号>-*.html`，线路页见本区 `data-src/cache/route-<编号>.html`。
- 岩壁写步行时间 `walk`、日照与岩质 `sun`、到墙脚的走法 `way`。有依据的风险写 `warn`。步道为 0 表示没有生成步道段。勿把自动估时、直线或图钉当作实地走法。
- 线路写特点 `sum` 和起点 `loc`。传统攀和多段线另查 `gear`、`descent`、`time`、`pitches`。记录来源，按资料约定标明核实状态，缺依据的字段留空。保护评级中的“—”表示资料未列。
- 列出 3.0 星及以上的线路，另含 5.10d／5.10+ 及以下的多段线，以及 5.9 及以下且至少 2.5 星的运动攀和传统攀。器械攀登仅列 3.5 星及以上的线路。每条只列一次。

## lions · US 191 bridge north bank parking

- **northside-routes** · [Northside Routes](https://www.mountainproject.com/area/105965872/northside-routes) · MP 105965872 · 11 条（Trad, Grade II × 1、Trad, Grade III × 3、Trad × 5、Trad, Aid × 1、Trad, Grade IV × 1） · 步道 44 米 / 离路 288 米 · walk / sun / way / warn（按需）
  - 108711453 · [Blender](https://www.mountainproject.com/route/108711453/blender) · 5.10- · 保护 — · Trad, Grade II · 2 段 · 200 英尺 · 2.0 星 · 已缓存
  - 125642785 · [Bunny Ears Tower](https://www.mountainproject.com/route/125642785/bunny-ears-tower) · 5.10 · 保护 — · Trad, Grade III · 3 段 · 250 英尺 · 3.0 星 · 已缓存
  - 105965876 · [El Segundo](https://www.mountainproject.com/route/105965876/el-segundo) · 5.9 · 保护 — · Trad · 2 段 · 150 英尺 · 3.0 星 · 已缓存
  - 106341683 · [Escape Route](https://www.mountainproject.com/route/106341683/escape-route) · 5.9+ · 保护 — · Trad, Grade III · 5 段 · 350 英尺 · 3.0 星 · 已缓存
  - 106341728 · [Fun Ramp](https://www.mountainproject.com/route/106341728/fun-ramp) · 5.9+ · 保护 — · Trad, Grade III · 6 段 · 600 英尺 · 1.7 星 · 已缓存
  - 112529746 · [Prima Donna](https://www.mountainproject.com/route/112529746/prima-donna) · 5.12+ · 保护 — · Trad · 1 段 · 70 英尺 · 4.0 星 · 已缓存
  - 106690393 · [Trail of The Navajo](https://www.mountainproject.com/route/106690393/trail-of-the-navajo) · 5.11 · 保护 — · Trad, Grade IV · 8 段 · 600 英尺 · 3.2 星 · 已缓存
  - 109768716 · [Unnamed Sweet Splitter pitch](https://www.mountainproject.com/route/109768716/unnamed-sweet-splitter-pitch) · 5.9 · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存


## mile-one · River Road south bank • Miles 0–1

- **mile-1** · [Mile 1](https://www.mountainproject.com/area/107135836/mile-1) · MP 107135836 · 4 条（Trad × 3、Sport × 1） · 步道 119 米 / 离路 112 米 · walk / sun / way / warn（按需）
  - 125629878 · [Goose Island Ridge](https://www.mountainproject.com/route/125629878/goose-island-ridge) · 5.6 · 保护 PG13 · Trad · 3 段 · 300 英尺 · 3.0 星 · 已缓存
  - 107135839 · [Mile 1 \| 5839](https://www.mountainproject.com/route/107135839/mile-1-5839) · 5.10- · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存

- **sorcerers-apprentice** · [The Sorcerer's Apprentice](https://www.mountainproject.com/area/105717095/the-sorcerers-apprentice) · MP 105717095 · 2 条（Trad × 2） · 步道 69 米 / 离路 245 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 按 Sorcerer 相邻塔坡。
  - 105717913 · [Sorcerer's Apprentice Right](https://www.mountainproject.com/route/105717913/sorcerers-apprentice-right) · 5.10+ · 保护 — · Trad · 3 段 · 280 英尺 · 2.8 星 · 已缓存

- **sorcerer** · [The Sorcerer](https://www.mountainproject.com/area/106758604/the-sorcerer) · MP 106758604 · 2 条（Trad, Grade II × 2） · 步道 69 米 / 离路 259 米 · walk / sun / way / warn（按需）
  - 106787798 · [Sorcerer's Crossing](https://www.mountainproject.com/route/106787798/sorcerers-crossing) · 5.12- · 保护 — · Trad, Grade II · 4 段 · 280 英尺 · 4.0 星 · 已缓存
  - 106758611 · [Sorcerer, The](https://www.mountainproject.com/route/106758611/the-sorcerer) · 5.11d · 保护 — · Trad, Grade II · 3 段 · 300 英尺 · 4.0 星 · 已缓存

- **mile-0** · [Mile 0](https://www.mountainproject.com/area/108631399/mile-0) · MP 108631399 · 2 条（Boulder × 1、Trad × 1） · 步道 82 米 / 离路 1446 米 · walk / sun / way / warn（按需）
  - 有。南岸 191 与 128 路口起步，非 Mile 1 图钉。不要沿自动连线走。
  - 204100211 · [Are we there yet](https://www.mountainproject.com/route/204100211/are-we-there-yet) · V7+ · 保护 — · Boulder · 1 段 · 100 英尺 · 4.0 星 · 已缓存


## dihedrals · River Road Dihedrals access

- **river-road-dihedrals** · [River Road Dihedrals](https://www.mountainproject.com/area/105716994/river-road-dihedrals) · MP 105716994 · 12 条（Trad × 5、Sport × 5、Trad, Sport × 1、Trad, Aid × 1） · 步道 0 米 / 离路 51 米 · walk / sun / way / warn（按需）
  - 106777929 · [Root Canal](https://www.mountainproject.com/route/106777929/root-canal) · 5.8 · 保护 — · Sport · 1 段 · 70 英尺 · 2.9 星 · 已缓存
  - 126921561 · [Stringduster](https://www.mountainproject.com/route/126921561/stringduster) · 5.11d · 保护 — · Sport · 1 段 · 90 英尺 · 3.3 星 · 已缓存
  - 105717706 · [Bloody Elbows](https://www.mountainproject.com/route/105717706/bloody-elbows) · 5.9 · 保护 — · Trad · 1 段 · 长度未载 · 2.6 星 · 已缓存
  - 105717997 · [Peapod Crack](https://www.mountainproject.com/route/105717997/peapod-crack) · 5.9 · 保护 — · Trad · 1 段 · 120 英尺 · 2.7 星 · 已缓存

- **anasazi-buttress** · [Anasazi Buttress](https://www.mountainproject.com/area/105717209/anasazi-buttress) · MP 105717209 · 5 条（Trad, Aid, Grade IV × 1、Trad × 1、Trad, Grade II × 1、Aid × 1、Trad, Aid, Grade III × 1） · 步道 0 米 / 离路 413 米 · walk / sun / way / warn（按需）
  - 仅有公路里程和方向。Foam Flake 另查下一个停车带。
  - 105888954 · [Artist Tears](https://www.mountainproject.com/route/105888954/artist-tears) · 5.8 C3 · 保护 — · Trad, Aid, Grade IV · 3 段 · 400 英尺 · 3.8 星 · 已缓存


## lighthouse · Buffalo Chip Boulder access

- **big-bend-butte** · [Big Bend Butte](https://www.mountainproject.com/area/105717167/big-bend-butte) · MP 105717167 · 3 条（Trad, Grade III × 2、Trad × 1） · 步道 0 米 / 离路 507 米 · walk / sun / way / warn（按需）
  - 有。核实 Buffalo Chip 对面的石垒和小径。
  - 106060687 · [Clearlight](https://www.mountainproject.com/route/106060687/clearlight) · 5.11 · 保护 PG13 · Trad, Grade III · 4 段 · 450 英尺 · 3.3 星 · 已缓存
  - 112869159 · [Grim Reaper](https://www.mountainproject.com/route/112869159/grim-reaper) · 5.10a · 保护 — · Trad, Grade III · 4 段 · 400 英尺 · 2.1 星 · 已缓存
  - 105718177 · [Infrared](https://www.mountainproject.com/route/105718177/infrared) · 5.11c · 保护 — · Trad · 4 段 · 400 英尺 · 3.9 星 · 已缓存

- **dolomite-spire** · [Dolomite Spire](https://www.mountainproject.com/area/105717164/dolomite-spire) · MP 105717164 · 3 条（Trad, Aid, Grade II × 1、Trad × 1、Trad, Aid, Grade III × 1） · 步道 44 米 / 离路 544 米 · walk / sun / way / warn（按需）
  - 有。核实过路处、绕过 Lighthouse 后到上方缺口的攀爬段。
  - 105718174 · [Dolofright](https://www.mountainproject.com/route/105718174/dolofright) · 5.11d · 保护 R · Trad · 2 段 · 200 英尺 · 4.0 星 · 已缓存

- **lighthouse-tower** · [Lighthouse Tower](https://www.mountainproject.com/area/105716919/lighthouse-tower) · MP 105716919 · 4 条（Trad, Grade III × 2、Trad, Grade II × 1、Trad × 1） · 步道 70 米 / 离路 547 米 · walk / sun / way / warn（按需）
  - 有。停车后向 Moab 回走，核实金属路标。
  - 106024105 · [Iron Maiden](https://www.mountainproject.com/route/106024105/iron-maiden) · 5.12 · 保护 PG13 · Trad, Grade III · 3 段 · 300 英尺 · 3.9 星 · 已缓存
  - 105717637 · [Lonely Vigil](https://www.mountainproject.com/route/105717637/lonely-vigil) · 5.10 · 保护 — · Trad, Grade II · 4 段 · 350 英尺 · 3.6 星 · 已缓存
  - 105717754 · [Poseidon Adventure](https://www.mountainproject.com/route/105717754/poseidon-adventure) · 5.10 · 保护 R · Trad, Grade III · 4 段 · 310 英尺 · 3.0 星 · 已缓存

- **ogrady** · [O'Grady](https://www.mountainproject.com/area/105886256/ogrady) · MP 105886256 · 1 条（Trad × 1） · 步道 110 米 / 离路 560 米 · walk / sun / way / warn（按需）
  - 有简述。自 Buffalo Chip 接攀岩小径。
  - 105886259 · [O'Grady](https://www.mountainproject.com/route/105886259/ogrady) · 5.12+ · 保护 — · Trad · 2 段 · 200 英尺 · 4.0 星 · 已缓存


## big-bend-east · Big Bend / Group Site parking

- **block-top-boulder** · [Block Top Boulder](https://www.mountainproject.com/area/106347513/block-top-boulder) · MP 106347513 · 13 条（Boulder × 13） · 步道 0 米 / 离路 79 米 · walk / sun / way / warn（按需）
  - 106347517 · [Brown Power](https://www.mountainproject.com/route/106347517/brown-power) · V4 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.6 星 · 已缓存
  - 106845593 · [Five Finger DIscount](https://www.mountainproject.com/route/106845593/five-finger-discount) · V9 · 保护 — · Boulder · 1 段 · 12 英尺 · 3.5 星 · 已缓存
  - 106960646 · [Block Party](https://www.mountainproject.com/route/106960646/block-party) · V5 · 保护 — · Boulder · 1 段 · 12 英尺 · 3.5 星 · 已缓存
  - 107931852 · [Eric's](https://www.mountainproject.com/route/107931852/erics) · V9+ · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存

- **the-d-o-o-f** · [The D.O.O.F.](https://www.mountainproject.com/area/204176500/the-doof) · MP 204176500 · 1 条（Boulder × 1） · 步道 133 米 / 离路 81 米 · walk / sun / way / warn（按需）
  - 204176592 · [Dawn of Our Frustration](https://www.mountainproject.com/route/204176592/dawn-of-our-frustration) · V8 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.0 星 · 已缓存

- **shackleton-boulder** · [The Shackleton Boulder](https://www.mountainproject.com/area/125693188/the-shackleton-boulder) · MP 125693188 · 1 条（Boulder × 1） · 步道 106 米 / 离路 195 米 · walk / sun / way / warn（按需）
  - 125693287 · [Shackleton's Ladder](https://www.mountainproject.com/route/125693287/shackletons-ladder) · V7 · 保护 — · Boulder · 1 段 · 12 英尺 · 3.0 星 · 已缓存

- **el-japoniste-boulder** · [El Japoniste Boulder](https://www.mountainproject.com/area/127239090/el-japoniste-boulder) · MP 127239090 · 2 条（Boulder × 2） · 步道 241 米 / 离路 357 米 · walk / sun / way / warn（按需）
  - 127239114 · [El Japoniste](https://www.mountainproject.com/route/127239114/el-japoniste) · V8 · 保护 — · Boulder · 1 段 · 15 英尺 · 4.0 星 · 已缓存

- **podium-spire** · [Podium Spire](https://www.mountainproject.com/area/110653396/podium-spire) · MP 110653396 · 1 条（Trad, Grade II × 1） · 步道 0 米 / 离路 1047 米 · walk / sun / way / warn（按需）
  - **明确提及越野或无路**。有。入沟后小径消失，碎石坡无路。核实团体营地停车权限。
  - 110653400 · [Merrill/Poulson](https://www.mountainproject.com/route/110653400/merrillpoulson) · 5.9+ · 保护 — · Trad, Grade II · 2 段 · 210 英尺 · 2.3 星 · 已缓存


## big-bend · Big Bend parking

- **the-hidden-crack-boulder** · [The Hidden Crack Boulder](https://www.mountainproject.com/area/106631354/the-hidden-crack-boulder) · MP 106631354 · 2 条（Boulder × 2） · 步道 0 米 / 离路 20 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **orange-peel-boulder** · [Orange Peel Boulder](https://www.mountainproject.com/area/107611620/orange-peel-boulder) · MP 107611620 · 1 条（Boulder × 1） · 步道 0 米 / 离路 20 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **trail-boulder** · [Trail Boulder](https://www.mountainproject.com/area/107920436/trail-boulder) · MP 107920436 · 6 条（Boulder × 6） · 步道 0 米 / 离路 20 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **big-bend-various** · [Various Areas](https://www.mountainproject.com/area/106631345/various-areas) · MP 106631345 · 6 条（Boulder × 6） · 步道 0 米 / 离路 20 米 · walk / sun / way / warn（按需）
  - 106387913 · [Sloper City](https://www.mountainproject.com/route/106387913/sloper-city) · V8 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.0 星 · 已缓存
  - 107952266 · [Black Angus](https://www.mountainproject.com/route/107952266/black-angus) · V7 · 保护 — · Boulder · 1 段 · 25 英尺 · 3.9 星 · 已缓存
  - 121675932 · [Black Angus Slab](https://www.mountainproject.com/route/121675932/black-angus-slab) · V4 · 保护 — · Boulder · 1 段 · 18 英尺 · 3.5 星 · 已缓存
  - 200286074 · [Cloud 9 from Outer Space](https://www.mountainproject.com/route/200286074/cloud-9-from-outer-space) · V4-5 · 保护 — · Boulder · 1 段 · 12 英尺 · 4.0 星 · 已缓存

- **the-wash-boulder** · [The Wash Boulder](https://www.mountainproject.com/area/106631319/the-wash-boulder) · MP 106631319 · 5 条（Boulder × 5） · 步道 0 米 / 离路 42 米 · walk / sun / way / warn（按需）
  - 107633000 · [Washing Machine](https://www.mountainproject.com/route/107633000/washing-machine) · V2 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.0 星 · 已缓存
  - 112807600 · [Washed Up Extension](https://www.mountainproject.com/route/112807600/washed-up-extension) · V4+ · 保护 — · Boulder · 1 段 · 10 英尺 · 3.0 星 · 已缓存
  - 106588054 · [Washed Up](https://www.mountainproject.com/route/106588054/washed-up) · V4 · 保护 — · Boulder · 1 段 · 长度未载 · 3.2 星 · 已缓存

- **the-scoopula-boulder** · [The Scoopula Boulder](https://www.mountainproject.com/area/106631333/the-scoopula-boulder) · MP 106631333 · 3 条（Boulder × 3） · 步道 0 米 / 离路 57 米 · walk / sun / way / warn（按需）
  - 106588048 · [Scoopula](https://www.mountainproject.com/route/106588048/scoopula) · V10 · 保护 — · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存

- **the-black-box** · [The Black Box](https://www.mountainproject.com/area/106135587/the-black-box) · MP 106135587 · 13 条（Boulder × 13） · 步道 0 米 / 离路 77 米 · walk / sun / way / warn（按需）
  - 105804667 · [Arete Left Side](https://www.mountainproject.com/route/105804667/arete-left-side) · V3 · 保护 — · Boulder · 1 段 · 长度未载 · 3.1 星 · 已缓存
  - 107932354 · [Blue Light](https://www.mountainproject.com/route/107932354/blue-light) · V9 · 保护 — · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存

- **flat-top-boulder** · [Flat Top Boulder](https://www.mountainproject.com/area/106150077/flat-top-boulder) · MP 106150077 · 16 条（Boulder × 16） · 步道 0 米 / 离路 90 米 · walk / sun / way / warn（按需）
  - 121899177 · [Sticky's Arete](https://www.mountainproject.com/route/121899177/stickys-arete) · V6+ · 保护 — · Boulder · 1 段 · 10 英尺 · 4.0 星 · 已缓存
  - 203129346 · [Baby Daddy](https://www.mountainproject.com/route/203129346/baby-daddy) · V3-4 · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存

- **chaos-boulder** · [Chaos Boulder](https://www.mountainproject.com/area/106135564/chaos-boulder) · MP 106135564 · 12 条（Boulder × 12） · 步道 0 米 / 离路 91 米 · walk / sun / way / warn（按需）
  - 114444130 · [Death Flakes](https://www.mountainproject.com/route/114444130/death-flakes) · V1 · 保护 R · Boulder · 1 段 · 20 英尺 · 3.0 星 · 已缓存
  - 106013793 · [Chaos](https://www.mountainproject.com/route/106013793/chaos) · V8 · 保护 — · Boulder · 1 段 · 25 英尺 · 4.0 星 · 已缓存
  - 105717433 · [Circus Trick](https://www.mountainproject.com/route/105717433/circus-trick) · V6 · 保护 — · Boulder · 1 段 · 长度未载 · 3.8 星 · 已缓存
  - 106127755 · [Circus Trick Right](https://www.mountainproject.com/route/106127755/circus-trick-right) · V6 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.7 星 · 已缓存
  - 109990646 · [Grim Reacher Direct](https://www.mountainproject.com/route/109990646/grim-reacher-direct) · V8 · 保护 — · Boulder · 1 段 · 30 英尺 · 4.0 星 · 已缓存
  - 106135578 · [Grim Reacher, The](https://www.mountainproject.com/route/106135578/the-grim-reacher) · V5 · 保护 — · Boulder · 1 段 · 25 英尺 · 3.6 星 · 已缓存
  - 106379808 · [Hell Belly](https://www.mountainproject.com/route/106379808/hell-belly) · V10-11 · 保护 — · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存
  - 107957139 · [Hell Belly Stand](https://www.mountainproject.com/route/107957139/hell-belly-stand) · V8 · 保护 — · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存
  - 105804658 · [Phantom Fighter](https://www.mountainproject.com/route/105804658/phantom-fighter) · V11 · 保护 — · Boulder · 1 段 · 长度未载 · 3.5 星 · 已缓存
  - 109990741 · [Phantom Fighter (Stand)](https://www.mountainproject.com/route/109990741/phantom-fighter-stand) · V9 · 保护 — · Boulder · 1 段 · 20 英尺 · 3.5 星 · 已缓存
  - 106135567 · [Rampage](https://www.mountainproject.com/route/106135567/rampage) · V3 · 保护 — · Boulder · 1 段 · 18 英尺 · 3.0 星 · 已缓存

- **the-hueco-traverse-boulder** · [The Hueco Traverse Boulder](https://www.mountainproject.com/area/106631326/the-hueco-traverse-boulder) · MP 106631326 · 3 条（Boulder × 3） · 步道 0 米 / 离路 116 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **corbin-boulder** · [Corbin Boulder](https://www.mountainproject.com/area/108179096/corbin-boulder) · MP 108179096 · 4 条（Boulder × 4） · 步道 0 米 / 离路 118 米 · walk / sun / way / warn（按需）
  - 108179105 · [C Sharp](https://www.mountainproject.com/route/108179105/c-sharp) · V6 · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存

- **portal-cave** · [Portal Cave](https://www.mountainproject.com/area/200653883/portal-cave) · MP 200653883 · 5 条（Boulder × 5） · 步道 0 米 / 离路 125 米 · walk / sun / way / warn（按需）
  - 200653990 · [Universe, The](https://www.mountainproject.com/route/200653990/the-universe) · V9- · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存

- **sand-traverse** · [The Sand Traverse Boulder (AKA The Mushroom Boulder)](https://www.mountainproject.com/area/106631340/the-sand-traverse-boulder-aka-the-mushroom-boulder) · MP 106631340 · 2 条（Boulder × 2） · 步道 0 米 / 离路 139 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **big-horn-beaver** · [Big Horn Beaver](https://www.mountainproject.com/area/120598273/big-horn-beaver) · MP 120598273 · 3 条（Boulder × 3） · 步道 0 米 / 离路 140 米 · walk / sun / way / warn（按需）
  - 120598407 · [Brown SDS Direct](https://www.mountainproject.com/route/120598407/brown-sds-direct) · V5 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.0 星 · 已缓存

- **the-punisher-boulder** · [The Punisher Boulder](https://www.mountainproject.com/area/106631261/the-punisher-boulder) · MP 106631261 · 7 条（Boulder × 7） · 步道 0 米 / 离路 143 米 · walk / sun / way / warn（按需）
  - 106148107 · [Blankety Blank](https://www.mountainproject.com/route/106148107/blankety-blank) · V6 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.1 星 · 已缓存

- **split-decision** · [Split Decision](https://www.mountainproject.com/area/107929212/split-decision) · MP 107929212 · 1 条（Boulder × 1） · 步道 0 米 / 离路 153 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **army-of-darkness-boulder** · [Army of Darkness Boulder](https://www.mountainproject.com/area/106960661/army-of-darkness-boulder) · MP 106960661 · 9 条（Boulder × 9） · 步道 102 米 / 离路 184 米 · walk / sun / way / warn（按需）
  - 107931862 · [Left Hand Of Darkness](https://www.mountainproject.com/route/107931862/left-hand-of-darkness) · V8 · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存
  - 106960681 · [Army of Darkness](https://www.mountainproject.com/route/106960681/army-of-darkness) · V5 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.6 星 · 已缓存
  - 107931875 · [Right Hand Of Darkness](https://www.mountainproject.com/route/107931875/right-hand-of-darkness) · V8 · 保护 — · Boulder · 1 段 · 长度未载 · 4.0 星 · 已缓存
  - 106960665 · [Basketball Diaries](https://www.mountainproject.com/route/106960665/basketball-diaries) · V5 · 保护 — · Boulder · 1 段 · 20 英尺 · 3.4 星 · 已缓存
  - 108050887 · [Queen Amadala](https://www.mountainproject.com/route/108050887/queen-amadala) · V7 · 保护 — · Boulder · 1 段 · 长度未载 · 3.0 星 · 已缓存
  - 125451724 · [Drunkula](https://www.mountainproject.com/route/125451724/drunkula) · V4 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.3 星 · 已缓存


## utopia · Utopia parking

- **north-big-bend-boulders** · [North Big Bend Boulders](https://www.mountainproject.com/area/106203519/north-big-bend-boulders) · MP 106203519 · 2 条（Boulder × 2） · 步道 0 米 / 离路 73 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 原为 River Road 通用点，按 Big Bend 以北约 800 米。
  - 106203523 · [LSD Saint](https://www.mountainproject.com/route/106203523/lsd-saint) · V11-12 · 保护 R · Boulder · 1 段 · 25 英尺 · 4.0 星 · 已缓存
  - 117339587 · [Space Needle](https://www.mountainproject.com/route/117339587/space-needle) · V8 · 保护 — · Boulder · 1 段 · 25 英尺 · 4.0 星 · 已缓存

- **utopia** · [Utopia](https://www.mountainproject.com/area/107509723/utopia) · MP 107509723 · 7 条（Trad, Sport × 3、Sport × 1、Trad × 3） · 步道 3 米 / 离路 576 米 · walk / sun / way / warn（按需）
  - 有。Big Bend 上游约半英里，从干沟上右侧坡脊。图上起点偏离 429 米。
  - 107619348 · [Spear of Destiny](https://www.mountainproject.com/route/107619348/spear-of-destiny) · 5.9 · 保护 PG13 · Sport · 1 段 · 90 英尺 · 3.7 星 · 已缓存
  - 107509741 · [Terma](https://www.mountainproject.com/route/107509741/terma) · 5.8+ · 保护 PG13 · Trad · 3 段 · 330 英尺 · 2.9 星 · 已缓存
  - 107618574 · [Adam-Ondi-Ahman](https://www.mountainproject.com/route/107618574/adam-ondi-ahman) · 5.10+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存


## take-out · Take-Out Beach parking

- **peanut-gallery** · [Peanut Gallery](https://www.mountainproject.com/area/201145846/peanut-gallery) · MP 201145846 · 6 条（Sport × 5、TR × 1） · 步道 72 米 / 离路 19 米 · walk / sun / way / warn（按需）
  - 203017745 · [Unnamed #2](https://www.mountainproject.com/route/203017745/unnamed-2) · 5.10c/d · 保护 — · Sport · 1 段 · 50 英尺 · 4.0 星 · 已缓存
  - 203749270 · [Sidekick](https://www.mountainproject.com/route/203749270/sidekick) · 5.9+ · 保护 — · Sport · 1 段 · 50 英尺 · 3.0 星 · 已缓存

- **the-theater** · [The Theater](https://www.mountainproject.com/area/112542422/the-theater) · MP 112542422 · 23 条（Sport × 21、Trad × 2） · 步道 72 米 / 离路 47 米 · walk / sun / way / warn（按需）
  - 113069228 · [All the World's a Stage](https://www.mountainproject.com/route/113069228/all-the-worlds-a-stage) · 5.11d · 保护 — · Sport · 1 段 · 90 英尺 · 3.6 星 · 已缓存
  - 112556994 · [An Overflow of Good](https://www.mountainproject.com/route/112556994/an-overflow-of-good) · 5.11b · 保护 — · Sport · 1 段 · 90 英尺 · 3.4 星 · 已缓存
  - 126957650 · [Before the Dawn](https://www.mountainproject.com/route/126957650/before-the-dawn) · 5.11a · 保护 — · Sport · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 114227445 · [Protest Too Much](https://www.mountainproject.com/route/114227445/protest-too-much) · 5.11c · 保护 — · Sport · 1 段 · 长度未载 · 3.1 星 · 已缓存
  - 112556972 · [Taming of the Boo](https://www.mountainproject.com/route/112556972/taming-of-the-boo) · 5.10c · 保护 — · Sport · 1 段 · 75 英尺 · 3.2 星 · 已缓存
  - 122315288 · [Frothing For Pockets](https://www.mountainproject.com/route/122315288/frothing-for-pockets) · 5.10c · 保护 — · Sport · 1 段 · 70 英尺 · 3.1 星 · 已缓存
  - 204254382 · [Ticket Master](https://www.mountainproject.com/route/204254382/ticket-master) · 5.9 · 保护 — · Trad · 1 段 · 45 英尺 · 3.0 星 · 已缓存

- **the-stage** · [The Stage](https://www.mountainproject.com/area/120002714/the-stage) · MP 120002714 · 25 条（Sport × 23、Trad × 2） · 步道 123 米 / 离路 9 米 · walk / sun / way / warn（按需）
  - 120238976 · [Exhibitionist, The](https://www.mountainproject.com/route/120238976/the-exhibitionist) · 5.11a · 保护 — · Sport · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 201191025 · [Thespian, The](https://www.mountainproject.com/route/201191025/the-thespian) · 5.12c/d · 保护 — · Sport · 1 段 · 60 英尺 · 3.0 星 · 已缓存

- **the-marquee** · [The Marquee](https://www.mountainproject.com/area/124193563/the-marquee) · MP 124193563 · 2 条（Sport × 2） · 步道 72 米 / 离路 113 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **the-cinema** · [The Cinema](https://www.mountainproject.com/area/112542428/the-cinema) · MP 112542428 · 17 条（Trad × 1、Sport × 16） · 步道 226 米 / 离路 117 米 · walk / sun / way / warn（按需）
  - 122492280 · [Unknown Crack](https://www.mountainproject.com/route/122492280/unknown-crack) · 5.4 · 保护 — · Trad · 1 段 · 50 英尺 · 2.8 星 · 已缓存
  - 126088199 · [Trollstice](https://www.mountainproject.com/route/126088199/trollstice) · 5.6 · 保护 — · Sport · 1 段 · 65 英尺 · 2.7 星 · 已缓存
  - 116630583 · [Minions](https://www.mountainproject.com/route/116630583/minions) · 5.6 · 保护 — · Sport · 1 段 · 80 英尺 · 2.5 星 · 已缓存
  - 112554704 · [Encore](https://www.mountainproject.com/route/112554704/encore) · 5.11a · 保护 — · Sport · 1 段 · 80 英尺 · 3.3 星 · 已缓存
  - 120403157 · [Pale Rider](https://www.mountainproject.com/route/120403157/pale-rider) · 5.9 · 保护 — · Sport · 1 段 · 50 英尺 · 2.6 星 · 已缓存
  - 112542533 · [Men in Tights](https://www.mountainproject.com/route/112542533/men-in-tights) · 5.10a · 保护 — · Sport · 1 段 · 95 英尺 · 3.3 星 · 已缓存
  - 112542521 · [Adventures in Babysitting](https://www.mountainproject.com/route/112542521/adventures-in-babysitting) · 5.7+ · 保护 — · Sport · 1 段 · 90 英尺 · 2.8 星 · 已缓存

- **beach-view** · [Beach View](https://www.mountainproject.com/area/112254693/beach-view) · MP 112254693 · 2 条（Trad × 2） · 步道 110 米 / 离路 297 米 · walk / sun / way / warn（按需）
  - 112254706 · [Patience](https://www.mountainproject.com/route/112254706/patience) · 5.12 · 保护 — · Trad · 4 段 · 400 英尺 · 3.7 星 · 已缓存

本份共 41 面岩壁或石群、249 条线路，需写 92 条线路说明。
