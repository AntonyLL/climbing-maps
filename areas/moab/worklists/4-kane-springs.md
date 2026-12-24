# Moab 中英说明清单 4 · Kane Springs 峡谷

9 个停车点，27 面岩壁或石群，共 156 条线路，其中 68 条待写。

## 停车点和走法核对提示

车程从 Moab 市中心算起。未核实的图钉按道路估计。即使有 OpenStreetMap 停车场记录，仍需核实实际入口和停车限制。

|停车点 key · 名称|纬度，经度|车程（公里）|未核实|走法提示|
|---|---|---:|---|---|
|pritchett · Pritchett Canyon parking|38.5357461, -109.5990614|7.8|否|路面转为土路处辨认沟口。|
|jackson-trail · Jackson Trail parking|38.5331751, -109.6007948|7.9|否|从溪口沿 Jackson Trail 过溪往下游。|
|amasa · Amasa Back access|38.5284828, -109.5968746|9.0|是|找 Amasa Back 步道口，零散线路须逐条核对位置。|
|hunter · Hunter Canyon parking|38.5098941, -109.5970231|12.8|否|从营地沟口沿 Hunter Canyon 步道往里。|
|ice-cream · Ice Cream Parlor parking|38.508608, -109.599949|13.3|否|在主墙下方辨认短上坡小径，Bakery 在旁边。|
|kiosk · Kane Creek / Cattle Guard access|38.503293, -109.604592|14.2|是|过主墙到防牲畜栅格旁，去 Scorched 要核对过溪路线。|
|ledge-c · Ledge C access|38.479564, -109.602408|17.0|是|停车带向东找小径，北侧石块沿路另找。|
|hurrah-junction · Hurrah Pass Junction access|38.4637627, -109.6032513|18.9|是|岔口向南找第一处停车带，整组石块沿公路分散，逐条核对。|
|trough · Trough Springs access|38.436885, -109.5619316|24.0|是|此点对应 Kane Creek 下方入口，核实高底盘车辆要求，勿与上方步道口混用。|

## 需要越野接近或核对步道缺口的岩壁

离路超过 400 米的有 1 处。离路数值是图上直线距离，可能源自缺失的小径、分散的起点或错误的步道连接。先核实真实入口并写完中英走法，只有在离路超过 400 米且确认确实需离开步道时才能加 `offOk`。入口或坐标有误时先纠正，不用该字段跳过问题。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|trough-springs-wall|trough|0|718|**明确提及越野或无路**。有。图钉在下方，区域页称需过溪再上无路的碎石坡。上方另有步道口。|

### 较短的接近段

以下列出离路 100–400 米的点和更短但需特别核实的路段，供查找短途越野、攀爬和缺失的小径。无需为这一距离添加 `offOk`。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|kane-springs-campground|pritchett|43|140|仅公路定位|
|the-power-line-buttress|jackson-trail|268|89|有。核实涉水点及上碎石坡的走法。|
|the-cirque-of-the-climbables|amasa|130|132|有。|
|oh-chute|amasa|53|224|有。|
|abraxas-wall|amasa|53|314|有。|
|kyles-tower|amasa|747|289|**明确提及越野或无路**。有。区域页称离开 Amasa Back 步道后上坡约 100 米，和图距有差异。|
|isolated-climbs|amasa|747|297|无统一走法，逐线查|
|grave-wall|hunter|23|234|有。核实台阶和短攀爬段。|
|stimulants-wall|hunter|44|323|只有路边方位，不能直接按图上直线走。|
|space-tower-area|ice-cream|0|135|有。|
|bakery|ice-cream|0|222|有。|
|bakery-boulders|ice-cream|0|254|有。|
|scorched-earth-crag|kiosk|0|197|有。过溪后找浅沟。|
|camalot-wall|kiosk|0|319|有。先沿沟再横切。|
|windy-ridge|kiosk|233|268|有。核实过溪和横切段，步道起点与停车点相距 244 米|
|dog-wall|kiosk|1063|163|有。核实旧矿路及松散沟槽，步道起点与停车点相距 244 米|
|pensive-putterman|ledge-c|41|163|有。，步道起点与停车点相距 128 米|
|ledge-c-boulders|ledge-c|68|193|有。，步道起点与停车点相距 128 米|
|happy-turk-hoodoo|ledge-c|100|200|有。，步道起点与停车点相距 128 米|

## 写作范围

- 对照 `areas/README.md`，在 `text/4-kane-springs.json` 中按 `crags` 的 key 和 `routes`、`sectors` 的编号分别写中英文。先查区域页、上级页和准入资料。区域页缓存见 `census/cache/<编号>-*.html`，线路页见本区 `data-src/cache/route-<编号>.html`。
- 岩壁写步行时间 `walk`、日照与岩质 `sun`、到墙脚的走法 `way`。有依据的风险写 `warn`。步道为 0 表示没有生成步道段。勿把自动估时、直线或图钉当作实地走法。
- 线路写特点 `sum` 和起点 `loc`。传统攀和多段线另查 `gear`、`descent`、`time`、`pitches`。记录来源，按资料约定标明核实状态，缺依据的字段留空。保护评级中的“—”表示资料未列。
- 列出 3.0 星及以上的线路，另含 5.10d／5.10+ 及以下的多段线，以及 5.9 及以下且至少 2.5 星的运动攀和传统攀。器械攀登仅列 3.5 星及以上的线路。每条只列一次。

## pritchett · Pritchett Canyon parking

- **pritchett-canyon** · [Pritchett Canyon](https://www.mountainproject.com/area/120893013/pritchett-canyon) · MP 120893013 · 6 条（Trad × 4、Trad, Aid × 2） · 步道 14 米 / 离路 7 米 · walk / sun / way / warn（按需）
  - 200878290 · [Irritable Bedrock Squeeze](https://www.mountainproject.com/route/200878290/irritable-bedrock-squeeze) · 5.8 · 保护 — · Trad · 1 段 · 60 英尺 · 3.5 星 · 已缓存
  - 120893250 · [Bishop, The](https://www.mountainproject.com/route/120893250/the-bishop) · 5.8 · 保护 — · Trad · 2 段 · 100 英尺 · 1.0 星 · 已缓存
  - 120893401 · [Snail, The](https://www.mountainproject.com/route/120893401/the-snail) · 5.11- · 保护 X · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 110271158 · [Palm Sunday](https://www.mountainproject.com/route/110271158/palm-sunday) · 5.11- · 保护 — · Trad · 1 段 · 95 英尺 · 3.0 星 · 已缓存

- **kane-springs-campground** · [Kane Springs Campground](https://www.mountainproject.com/area/108381689/kane-springs-campground) · MP 108381689 · 1 条（Trad, Sport × 1） · 步道 43 米 / 离路 140 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 按 Kane Creek 铺装路面尽头。
  - 本墙只写岩壁说明。


## jackson-trail · Jackson Trail parking

- **the-power-line-buttress** · [The Power Line Buttress](https://www.mountainproject.com/area/106341795/the-power-line-buttress) · MP 106341795 · 3 条（Trad, Grade III × 3） · 步道 268 米 / 离路 89 米 · walk / sun / way / warn（按需）
  - 106341840 · [Fuzzy Bunny Crack, The](https://www.mountainproject.com/route/106341840/the-fuzzy-bunny-crack) · 5.10+ · 保护 — · Trad, Grade III · 4 段 · 400 英尺 · 3.0 星 · 已缓存
  - 106341873 · [Little Bunny Fu Fu](https://www.mountainproject.com/route/106341873/little-bunny-fu-fu) · 5.10+ · 保护 — · Trad, Grade III · 5 段 · 400 英尺 · 3.0 星 · 已缓存
  - 106341805 · [Screamin Demon, The](https://www.mountainproject.com/route/106341805/the-screamin-demon) · 5.10+ · 保护 — · Trad, Grade III · 3 段 · 400 英尺 · 4.0 星 · 已缓存


## amasa · Amasa Back access

- **the-cirque-of-the-climbables** · [The Cirque of the Climbables](https://www.mountainproject.com/area/105717036/the-cirque-of-the-climbables) · MP 105717036 · 6 条（Trad, Aid, Grade II × 1、Trad, Aid, Grade V × 1、Trad, Grade III × 2、Aid, Grade IV × 1、Trad × 1） · 步道 130 米 / 离路 132 米 · walk / sun / way / warn（按需）
  - 105717799 · [Corner Route](https://www.mountainproject.com/route/105717799/corner-route) · 5.12- · 保护 — · Trad, Grade III · 5 段 · 400 英尺 · 3.4 星 · 已缓存
  - 105906545 · [Playing Hooky](https://www.mountainproject.com/route/105906545/playing-hooky) · 5.10d C2 · 保护 — · Aid, Grade IV · 4 段 · 375 英尺 · 3.8 星 · 已缓存
  - 120475403 · [Epitaph](https://www.mountainproject.com/route/120475403/epitaph) · 5.13 · 保护 — · Trad · 3 段 · 375 英尺 · 4.0 星 · 已缓存
  - 105873622 · [For Desert Rats Only](https://www.mountainproject.com/route/105873622/for-desert-rats-only) · 5.11 · 保护 R · Trad, Grade III · 5 段 · 600 英尺 · 3.0 星 · 已缓存

- **oh-chute** · [Oh Chute](https://www.mountainproject.com/area/123669245/oh-chute) · MP 123669245 · 1 条（Trad × 1） · 步道 53 米 / 离路 224 米 · walk / sun / way / warn（按需）
  - 123669258 · [Lifeline](https://www.mountainproject.com/route/123669258/lifeline) · 5.10+ · 保护 — · Trad · 1 段 · 60 英尺 · 3.0 星 · 已缓存

- **abraxas-wall** · [Abraxas Wall](https://www.mountainproject.com/area/106343968/abraxas-wall) · MP 106343968 · 11 条（Trad × 10、Trad, Grade II × 1） · 步道 53 米 / 离路 314 米 · walk / sun / way / warn（按需）
  - 108452971 · [Navajo Warrior](https://www.mountainproject.com/route/108452971/navajo-warrior) · 5.11c/d · 保护 — · Trad · 1 段 · 140 英尺 · 4.0 星 · 已缓存
  - 108452960 · [Krack Kokane](https://www.mountainproject.com/route/108452960/krack-kokane) · 5.11- · 保护 — · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 106589450 · [Xylokane](https://www.mountainproject.com/route/106589450/xylokane) · 5.11+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.8 星 · 已缓存
  - 106651372 · [Abraxas Left](https://www.mountainproject.com/route/106651372/abraxas-left) · 5.10 · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 106651376 · [Abraxas Right](https://www.mountainproject.com/route/106651376/abraxas-right) · 5.10+ · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 106343976 · [Abraxas Tower](https://www.mountainproject.com/route/106343976/abraxas-tower) · 5.10- · 保护 — · Trad, Grade II · 2 段 · 200 英尺 · 3.0 星 · 已缓存

- **kyles-tower** · [Kyle's Tower](https://www.mountainproject.com/area/105896476/kyles-tower) · MP 105896476 · 1 条（Trad × 1） · 步道 747 米 / 离路 289 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 按 Amasa Back 步道上段。
  - **明确提及越野或无路**。有。区域页称离开 Amasa Back 步道后上坡约 100 米，和图距有差异。
  - 本墙只写岩壁说明。

- **isolated-climbs** · [Isolated Climbs](https://www.mountainproject.com/area/105717227/isolated-climbs) · MP 105717227 · 5 条（Trad, Grade III × 1、Trad × 4） · 步道 747 米 / 离路 297 米 · walk / sun / way / warn（按需）
  - 105717556 · [Bounce Test](https://www.mountainproject.com/route/105717556/bounce-test) · 5.9 · 保护 — · Trad, Grade III · 6 段 · 900 英尺 · 1.6 星 · 已缓存
  - 107783578 · [Farm](https://www.mountainproject.com/route/107783578/farm) · 5.11a · 保护 — · Trad · 1 段 · 80 英尺 · 3.3 星 · 已缓存
  - 105718417 · [Kind, The](https://www.mountainproject.com/route/105718417/the-kind) · 5.10a · 保护 — · Trad · 1 段 · 80 英尺 · 3.7 星 · 已缓存


## hunter · Hunter Canyon parking

- **hunter-campground** · [Campground Area](https://www.mountainproject.com/area/116171044/campground-area) · MP 116171044 · 3 条（Trad, Grade II × 1、Sport × 1、Boulder × 1） · 步道 23 米 / 离路 2 米 · walk / sun / way / warn（按需）
  - 116171082 · [Navajo Arete](https://www.mountainproject.com/route/116171082/navajo-arete) · 5.10 · 保护 — · Trad, Grade II · 3 段 · 250 英尺 · 2.7 星 · 已缓存

- **grave-wall** · [Grave Wall](https://www.mountainproject.com/area/110598590/grave-wall) · MP 110598590 · 2 条（Trad × 2） · 步道 23 米 / 离路 234 米 · walk / sun / way / warn（按需）
  - 110598594 · [Grave](https://www.mountainproject.com/route/110598594/grave) · 5.12- · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 110598759 · [Unleashed](https://www.mountainproject.com/route/110598759/unleashed) · 5.11+ · 保护 PG13 · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存

- **stimulants-wall** · [Stimulants Wall](https://www.mountainproject.com/area/105978087/stimulants-wall) · MP 105978087 · 2 条（Trad × 1、Sport × 1） · 步道 44 米 / 离路 323 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **three-towers** · [Three towers](https://www.mountainproject.com/area/111933398/three-towers) · MP 111933398 · 4 条（Trad × 1、Aid × 1、Trad, Aid × 2） · 步道 1597 米 / 离路 29 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。


## ice-cream · Ice Cream Parlor parking

- **fall-guys-boulder** · [Fall Guys Boulder](https://www.mountainproject.com/area/120006657/fall-guys-boulder) · MP 120006657 · 3 条（Boulder × 3） · 步道 0 米 / 离路 74 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **ice-cream-parlor** · [Ice Cream Parlor](https://www.mountainproject.com/area/105716967/ice-cream-parlor) · MP 105716967 · 47 条（Trad × 25、Trad, Grade II × 2、Sport × 14、Trad, Sport × 4、Sport, TR × 1、Trad, Sport, Grade III × 1） · 步道 0 米 / 离路 77 米 · walk / sun / way / warn（按需）
  - 118613547 · [Cherry Garcia Tower](https://www.mountainproject.com/route/118613547/cherry-garcia-tower) · 5.8+ · 保护 — · Trad · 1 段 · 50 英尺 · 2.6 星 · 已缓存
  - 119815523 · [Climate Refugee](https://www.mountainproject.com/route/119815523/climate-refugee) · 5.10d · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 105884209 · [Pandemic](https://www.mountainproject.com/route/105884209/pandemic) · 5.10+ · 保护 — · Trad, Grade II · 4 段 · 220 英尺 · 2.2 星 · 已缓存
  - 108491462 · [Epidemic](https://www.mountainproject.com/route/108491462/epidemic) · 5.11a · 保护 — · Trad · 2 段 · 200 英尺 · 3.0 星 · 已缓存
  - 106136658 · [Critical Mass](https://www.mountainproject.com/route/106136658/critical-mass) · 5.8 · 保护 — · Trad · 1 段 · 60 英尺 · 2.6 星 · 已缓存
  - 111381997 · [Plush](https://www.mountainproject.com/route/111381997/plush) · 5.10 · 保护 — · Trad · 1 段 · 70 英尺 · 3.1 星 · 已缓存
  - 107835785 · [Space Ghost](https://www.mountainproject.com/route/107835785/space-ghost) · 5.10 · 保护 — · Trad, Grade II · 3 段 · 230 英尺 · 3.1 星 · 已缓存
  - 105717451 · [Crack 1](https://www.mountainproject.com/route/105717451/crack-1) · 5.8 · 保护 — · Trad · 1 段 · 长度未载 · 2.6 星 · 已缓存
  - 125386717 · [Wasteland](https://www.mountainproject.com/route/125386717/wasteland) · 5.10 · 保护 — · Trad · 1 段 · 95 英尺 · 3.3 星 · 已缓存
  - 106096516 · [RP City](https://www.mountainproject.com/route/106096516/rp-city) · 5.10d · 保护 PG13 · Trad · 1 段 · 80 英尺 · 3.1 星 · 已缓存
  - 107606557 · [Pork Soda](https://www.mountainproject.com/route/107606557/pork-soda) · 5.10a · 保护 PG13 · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 105718471 · [A Good Day to Die](https://www.mountainproject.com/route/105718471/a-good-day-to-die) · 5.9 · 保护 — · Trad · 1 段 · 80 英尺 · 2.6 星 · 已缓存
  - 105718264 · [Ice Cream Parlor Crack](https://www.mountainproject.com/route/105718264/ice-cream-parlor-crack) · 5.11- · 保护 — · Trad · 1 段 · 70 英尺 · 3.6 星 · 已缓存
  - 126921844 · [In Bloom](https://www.mountainproject.com/route/126921844/in-bloom) · 5.11+ · 保护 — · Sport · 1 段 · 90 英尺 · 3.0 星 · 已缓存
  - 108207425 · [Jumbletron, The](https://www.mountainproject.com/route/108207425/the-jumbletron) · 5.8- · 保护 PG13 · Trad · 2 段 · 225 英尺 · 2.0 星 · 已缓存
  - 106596078 · [T-Rex](https://www.mountainproject.com/route/106596078/t-rex) · 5.12- · 保护 PG13 · Trad, Sport, Grade III · 4 段 · 350 英尺 · 3.4 星 · 已缓存

- **space-tower-area** · [Space Tower Area](https://www.mountainproject.com/area/105717018/space-tower-area) · MP 105717018 · 3 条（Trad, Grade II × 3） · 步道 0 米 / 离路 135 米 · walk / sun / way / warn（按需）
  - 108711431 · [Bonafide](https://www.mountainproject.com/route/108711431/bonafide) · 5.10 · 保护 — · Trad, Grade II · 3 段 · 300 英尺 · 2.0 星 · 已缓存
  - 105717586 · [Hallow Souls](https://www.mountainproject.com/route/105717586/hallow-souls) · 5.9 · 保护 — · Trad, Grade II · 2 段 · 长度未载 · 3.4 星 · 已缓存
  - 105938866 · [Skinny Puppy](https://www.mountainproject.com/route/105938866/skinny-puppy) · 5.11a/b · 保护 — · Trad, Grade II · 3 段 · 180 英尺 · 3.0 星 · 已缓存

- **bakery** · [Bakery](https://www.mountainproject.com/area/106101682/bakery) · MP 106101682 · 4 条（Trad × 3、Trad, Grade II × 1） · 步道 0 米 / 离路 222 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 按同名 Bakery 石群。
  - 106101686 · [Cherry On Top](https://www.mountainproject.com/route/106101686/cherry-on-top) · 5.10 · 保护 — · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 109646882 · [Edibles, The](https://www.mountainproject.com/route/109646882/the-edibles) · 5.11b · 保护 — · Trad · 1 段 · 100 英尺 · 3.7 星 · 已缓存
  - 106101699 · [Flour Power](https://www.mountainproject.com/route/106101699/flour-power) · 5.10c/d · 保护 — · Trad · 1 段 · 90 英尺 · 3.1 星 · 已缓存

- **bakery-boulders** · [Bakery Boulders](https://www.mountainproject.com/area/200442262/bakery-boulders) · MP 200442262 · 2 条（Boulder × 2） · 步道 0 米 / 离路 254 米 · walk / sun / way / warn（按需）
  - 200442286 · [Sourdough Starter](https://www.mountainproject.com/route/200442286/sourdough-starter) · V3-4 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.0 星 · 已缓存


## kiosk · Kane Creek / Cattle Guard access

- **scorched-earth-crag** · [Scorched Earth Crag](https://www.mountainproject.com/area/106704660/scorched-earth-crag) · MP 106704660 · 6 条（Trad × 5、Trad, Sport × 1） · 步道 0 米 / 离路 197 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 按栅格附近过溪后沟坡。
  - 106704671 · [Stiletto](https://www.mountainproject.com/route/106704671/stiletto) · 5.11+ · 保护 — · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 107086593 · [Split Personality](https://www.mountainproject.com/route/107086593/split-personality) · 5.11- · 保护 — · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 106715089 · [Dark Path](https://www.mountainproject.com/route/106715089/dark-path) · 5.11b · 保护 — · Trad, Sport · 1 段 · 80 英尺 · 3.3 星 · 已缓存

- **camalot-wall** · [Camalot Wall](https://www.mountainproject.com/area/111710945/camalot-wall) · MP 111710945 · 4 条（Sport × 1、Trad × 3） · 步道 0 米 / 离路 319 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **windy-ridge** · [Windy Ridge](https://www.mountainproject.com/area/109578886/windy-ridge) · MP 109578886 · 5 条（Trad × 5） · 步道 233 米 / 离路 268 米 · walk / sun / way / warn（按需）
  - 109578912 · [Boy Howdy](https://www.mountainproject.com/route/109578912/boy-howdy) · 5.11+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存

- **dog-wall** · [Dog Wall](https://www.mountainproject.com/area/120217540/dog-wall) · MP 120217540 · 6 条（Trad × 6） · 步道 1063 米 / 离路 163 米 · walk / sun / way / warn（按需）
  - 122031714 · [Dogmatic](https://www.mountainproject.com/route/122031714/dogmatic) · 5.11 · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 120218647 · [Best In Show](https://www.mountainproject.com/route/120218647/best-in-show) · 5.11+ · 保护 — · Trad · 3 段 · 300 英尺 · 3.8 星 · 已缓存


## ledge-c · Ledge C access

- **big-brain** · [Big Brain](https://www.mountainproject.com/area/107150313/big-brain) · MP 107150313 · 6 条（Boulder × 6） · 步道 0 米 / 离路 54 米 · walk / sun / way / warn（按需）
  - 107150359 · [Dominator](https://www.mountainproject.com/route/107150359/dominator) · V4-5 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.7 星 · 已缓存
  - 107150531 · [Edge Of Darkness](https://www.mountainproject.com/route/107150531/edge-of-darkness) · V5+ · 保护 — · Boulder · 1 段 · 11 英尺 · 3.0 星 · 已缓存
  - 107150504 · [Moon Walk](https://www.mountainproject.com/route/107150504/moon-walk) · V3+ · 保护 — · Boulder · 1 段 · 8 英尺 · 3.0 星 · 已缓存
  - 107150475 · [Rocketman](https://www.mountainproject.com/route/107150475/rocketman) · V6- · 保护 — · Boulder · 1 段 · 10 英尺 · 3.0 星 · 已缓存
  - 107150341 · [Romeo](https://www.mountainproject.com/route/107150341/romeo) · V6 · 保护 — · Boulder · 1 段 · 8 英尺 · 3.0 星 · 已缓存

- **pensive-putterman** · [Pensive Putterman](https://www.mountainproject.com/area/105873542/pensive-putterman) · MP 105873542 · 1 条（Trad, Aid × 1） · 步道 41 米 / 离路 163 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **ledge-c-boulders** · [Ledge C Boulders](https://www.mountainproject.com/area/114082853/ledge-c-boulders) · MP 114082853 · 7 条（Boulder × 7） · 步道 68 米 / 离路 193 米 · walk / sun / way / warn（按需）
  - 114192707 · [Cimmerian Dreams](https://www.mountainproject.com/route/114192707/cimmerian-dreams) · V3 · 保护 — · Boulder · 1 段 · 9 英尺 · 3.0 星 · 已缓存

- **happy-turk-hoodoo** · [Happy Turk Hoodoo](https://www.mountainproject.com/area/105716907/happy-turk-hoodoo) · MP 105716907 · 1 条（Aid × 1） · 步道 100 米 / 离路 200 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。


## hurrah-junction · Hurrah Pass Junction access

- **invert-offwidth-boulder-circuit** · [Invert Offwidth Boulder Circuit](https://www.mountainproject.com/area/116221535/invert-offwidth-boulder-circuit) · MP 116221535 · 12 条（Boulder × 12） · 步道 0 米 / 离路 20 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 区域页所列第一处停车坐标，仅代表分散线路起点。
  - 116221575 · [Plan B](https://www.mountainproject.com/route/116221575/plan-b) · V4 · 保护 — · Boulder · 1 段 · 10 英尺 · 3.7 星 · 已缓存
  - 120286480 · [Luciferin](https://www.mountainproject.com/route/120286480/luciferin) · V2 · 保护 — · Boulder · 1 段 · 20 英尺 · 3.7 星 · 已缓存
  - 120286399 · [Mighty Mouse](https://www.mountainproject.com/route/120286399/mighty-mouse) · V0 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.0 星 · 已缓存
  - 116221629 · [Spite Club](https://www.mountainproject.com/route/116221629/spite-club) · V4 · 保护 — · Boulder · 1 段 · 20 英尺 · 4.0 星 · 已缓存
  - 116221734 · [Anal Flare](https://www.mountainproject.com/route/116221734/anal-flare) · V1 · 保护 — · Boulder · 1 段 · 5 英尺 · 3.2 星 · 已缓存
  - 116221788 · [Lick My Split](https://www.mountainproject.com/route/116221788/lick-my-split) · V2 · 保护 R · Boulder · 1 段 · 15 英尺 · 3.7 星 · 已缓存


## trough · Trough Springs access

- **trough-springs-wall** · [Trough Springs Wall](https://www.mountainproject.com/area/119750230/trough-springs-wall) · MP 119750230 · 4 条（Trad × 3、Trad, Aid × 1） · 步道 0 米 / 离路 718 米 · walk / sun / way / warn（按需）
  - **明确提及越野或无路**。有。图钉在下方，区域页称需过溪再上无路的碎石坡。上方另有步道口。
  - 119775171 · [Slaughterhouse, The](https://www.mountainproject.com/route/119775171/the-slaughterhouse) · 5.12 · 保护 — · Trad · 1 段 · 80 英尺 · 4.0 星 · 已缓存
  - 119775335 · [Saint DeBeque](https://www.mountainproject.com/route/119775335/saint-debeque) · 5.10+ · 保护 — · Trad · 1 段 · 100 英尺 · 4.0 星 · 已缓存
  - 119751163 · [Ringlock Ranch](https://www.mountainproject.com/route/119751163/ringlock-ranch) · 5.13 · 保护 — · Trad · 2 段 · 长度未载 · 4.0 星 · 已缓存

本份共 27 面岩壁或石群、156 条线路，需写 68 条线路说明。
