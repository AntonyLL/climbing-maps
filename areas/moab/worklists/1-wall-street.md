# Moab 中英说明清单 1 · Wall Street 和 Potash Road 路边岩区

5 个停车点，14 面岩壁或石群，共 222 条线路，其中 76 条待写。

## 停车点和走法核对提示

车程从 Moab 市中心算起。未核实的图钉按道路估计。即使有 OpenStreetMap 停车场记录，仍需核实实际入口和停车限制。

|停车点 key · 名称|纬度，经度|车程（公里）|未核实|走法提示|
|---|---|---:|---|---|
|wall-street · Wall Street access|38.5462944, -109.5992784|14.4|是|279 号路沿岩壁分布多个停车带，按线路找就近空位，图钉仅标中段。|
|scar · The Scar / Mars access|38.5699994, -109.5805036|11.3|是|从 The Scar 下方沿坡上行，Mars 在右侧。|
|jaycee · JayCee Park parking|38.5565591, -109.5903293|13.1|否|去 Point of Moab 接 Portal Trail，营地对面辨认 King's Hand，循坡到塔底。|
|middle-earth · Middle Earth access|38.5556668, -109.6312965|20.4|是|到路边宽处，沿岩壁找烟囱和坡道。|
|jeep-arch · Jeep Arch parking|38.5785232, -109.6360994|23.1|否|过 Corona Arch 后从涵洞进沟，石块在沟内，塔峰在峡谷上缘。|

## 需要越野接近或核对步道缺口的岩壁

离路超过 400 米的有 0 处。离路数值是图上直线距离，可能源自缺失的小径、分散的起点或错误的步道连接。先核实真实入口并写完中英走法，只有在离路超过 400 米且确认确实需离开步道时才能加 `offOk`。入口或坐标有误时先纠正，不用该字段跳过问题。

### 较短的接近段

以下列出离路 100–400 米的点和更短但需特别核实的路段，供查找短途越野、攀爬和缺失的小径。无需为这一距离添加 `offOk`。

|岩壁 key|停车点|步道（米）|离路（米）|区域页是否有走法及核对要点|
|---|---|---:|---:|---|
|mars|scar|0|178|有。|
|kings-hand|jaycee|13|75|有。核实爬上平台后向右横切的位置。|
|point-of-moab|jaycee|2259|101|有。|
|chimneys-are-beautiful|middle-earth|0|41|有。区域页提及上攀及落石风险，查清公路位置。|
|block-tower-area|jeep-arch|88|140|有。|
|culvert-canyon-block-tower|jeep-arch|88|157|有。|
|zen-garden|jeep-arch|145|219|有。|

## 写作范围

- 对照 `areas/README.md`，在 `text/1-wall-street.json` 中按 `crags` 的 key 和 `routes`、`sectors` 的编号分别写中英文。先查区域页、上级页和准入资料。区域页缓存见 `census/cache/<编号>-*.html`，线路页见本区 `data-src/cache/route-<编号>.html`。
- 岩壁写步行时间 `walk`、日照与岩质 `sun`、到墙脚的走法 `way`。有依据的风险写 `warn`。步道为 0 表示没有生成步道段。勿把自动估时、直线或图钉当作实地走法。
- 线路写特点 `sum` 和起点 `loc`。传统攀和多段线另查 `gear`、`descent`、`time`、`pitches`。记录来源，按资料约定标明核实状态，缺依据的字段留空。保护评级中的“—”表示资料未列。
- 列出 3.0 星及以上的线路，另含 5.10d／5.10+ 及以下的多段线，以及 5.9 及以下且至少 2.5 星的运动攀和传统攀。器械攀登仅列 3.5 星及以上的线路。每条只列一次。

## wall-street · Wall Street access

- **wall-street** · [Wall Street](https://www.mountainproject.com/area/105716961/wall-street) · MP 105716961 · 155 条（Trad × 82、Sport × 50、类型未载 × 1、TR × 4、Trad, Sport × 2、Sport, TR × 8、Trad, TR × 4、Aid, Grade II × 1、Trad, Grade III × 1、Trad, Aid × 2） · 步道 0 米 / 离路 51 米 · walk / sun / way / warn（按需）
  - 106402021 · [Enigma Campground Route](https://www.mountainproject.com/route/106402021/enigma-campground-route) · 5.10c · 保护 PG13 · Trad · 1 段 · 160 英尺 · 3.0 星 · 已缓存
  - 105894776 · [Potstash](https://www.mountainproject.com/route/105894776/potstash) · 5.9 · 保护 — · Sport · 1 段 · 60 英尺 · 2.6 星 · 已缓存
  - 112857157 · [Unknown](https://www.mountainproject.com/route/112857157/unknown) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 3.0 星 · 已缓存
  - 112557529 · [Armageddon](https://www.mountainproject.com/route/112557529/armageddon) · 5.12+ · 保护 — · Sport · 1 段 · 60 英尺 · 3.0 星 · 已缓存
  - 204331413 · [Big Short, The](https://www.mountainproject.com/route/204331413/the-big-short) · 5.12d · 保护 — · Sport · 1 段 · 110 英尺 · 3.0 星 · 已缓存
  - 204331376 · [Margin Call](https://www.mountainproject.com/route/204331376/margin-call) · 5.11c/d · 保护 — · Sport · 1 段 · 98 英尺 · 3.0 星 · 已缓存
  - 110130825 · [Neopolitan](https://www.mountainproject.com/route/110130825/neopolitan) · 5.7 · 保护 — · Sport, TR · 1 段 · 90 英尺 · 2.5 星 · 已缓存
  - 108945216 · [Broken Engagements](https://www.mountainproject.com/route/108945216/broken-engagements) · 5.10 A3 · 保护 — · Aid, Grade II · 3 段 · 长度未载 · 3.7 星 · 已缓存
  - 105945424 · [Skeletonic](https://www.mountainproject.com/route/105945424/skeletonic) · 5.11+ · 保护 PG13 · Trad · 1 段 · 75 英尺 · 3.4 星 · 已缓存
  - 106104201 · [Potash Bong Hit](https://www.mountainproject.com/route/106104201/potash-bong-hit) · 5.9+ · 保护 — · Trad · 1 段 · 70 英尺 · 3.0 星 · 已缓存
  - 105939455 · [Static Cling](https://www.mountainproject.com/route/105939455/static-cling) · 5.11- · 保护 — · Trad · 1 段 · 70 英尺 · 3.6 星 · 已缓存
  - 106389546 · [Tired of Talus](https://www.mountainproject.com/route/106389546/tired-of-talus) · 5.11b · 保护 — · Trad · 3 段 · 长度未载 · 3.0 星 · 已缓存
  - 108353525 · [Desp-Arete](https://www.mountainproject.com/route/108353525/desp-arete) · 5.12b · 保护 PG13 · Sport · 1 段 · 50 英尺 · 3.2 星 · 已缓存
  - 106353365 · [Man After Midnight](https://www.mountainproject.com/route/106353365/man-after-midnight) · 5.11c · 保护 — · Sport · 1 段 · 65 英尺 · 3.2 星 · 已缓存
  - 105717559 · [Baby Blue](https://www.mountainproject.com/route/105717559/baby-blue) · 5.11a · 保护 — · Trad · 1 段 · 长度未载 · 3.4 星 · 已缓存
  - 106353378 · [Fernando](https://www.mountainproject.com/route/106353378/fernando) · 5.11b/c · 保护 — · Sport · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 110190724 · [Something Nasty](https://www.mountainproject.com/route/110190724/something-nasty) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 3.5 星 · 已缓存
  - 107892079 · [Under the Boardwalk](https://www.mountainproject.com/route/107892079/under-the-boardwalk) · 5.12c · 保护 — · Sport · 1 段 · 60 英尺 · 3.8 星 · 已缓存
  - 105717502 · [Nervous in Suburbia](https://www.mountainproject.com/route/105717502/nervous-in-suburbia) · 5.10- · 保护 — · Sport · 1 段 · 50 英尺 · 3.1 星 · 已缓存
  - 105717463 · [30 Seconds Over Potash](https://www.mountainproject.com/route/105717463/30-seconds-over-potash) · 5.8+ · 保护 — · Trad · 1 段 · 80 英尺 · 3.1 星 · 已缓存
  - 120344782 · [Treasure Trove Cove](https://www.mountainproject.com/route/120344782/treasure-trove-cove) · 5.11c/d · 保护 — · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 110130879 · [Sand and Steel](https://www.mountainproject.com/route/110130879/sand-and-steel) · 5.11 · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 204149189 · [Full Spectrum](https://www.mountainproject.com/route/204149189/full-spectrum) · 5.11+ · 保护 — · Sport · 1 段 · 55 英尺 · 3.5 星 · 已缓存
  - 105718330 · [Dark Horse](https://www.mountainproject.com/route/105718330/dark-horse) · 5.12a/b · 保护 — · Sport · 1 段 · 70 英尺 · 3.2 星 · 已缓存
  - 105813163 · [Summit Chimney](https://www.mountainproject.com/route/105813163/summit-chimney) · 5.9 · 保护 — · Trad, Grade III · 4 段 · 410 英尺 · 2.7 星 · 已缓存
  - 112557500 · [Jingus Launch](https://www.mountainproject.com/route/112557500/jingus-launch) · 5.12 · 保护 X · Trad · 1 段 · 100 英尺 · 4.0 星 · 已缓存
  - 111851144 · [Bolts to Bumpy Land](https://www.mountainproject.com/route/111851144/bolts-to-bumpy-land) · 5.11+ · 保护 — · Sport · 1 段 · 120 英尺 · 3.4 星 · 已缓存
  - 109814347 · [Best Route Ever](https://www.mountainproject.com/route/109814347/best-route-ever) · 5.11c · 保护 PG13 · Trad · 1 段 · 100 英尺 · 3.0 星 · 已缓存
  - 112487526 · [High Over Datura](https://www.mountainproject.com/route/112487526/high-over-datura) · 5.11+ · 保护 PG13 · Sport · 1 段 · 45 英尺 · 3.2 星 · 已缓存
  - 118083512 · [Shoot Up or Shut Up Corner](https://www.mountainproject.com/route/118083512/shoot-up-or-shut-up-corner) · 5.11a · 保护 — · Trad · 1 段 · 80 英尺 · 3.2 星 · 已缓存
  - 105966226 · [Shoot Up or Shut Up](https://www.mountainproject.com/route/105966226/shoot-up-or-shut-up) · 5.11a · 保护 — · Trad · 1 段 · 80 英尺 · 3.1 星 · 已缓存
  - 106146660 · [Frogs of a Feather](https://www.mountainproject.com/route/106146660/frogs-of-a-feather) · 5.10c · 保护 — · Trad · 1 段 · 长度未载 · 3.1 星 · 已缓存
  - 106412192 · [Mississippi High Step](https://www.mountainproject.com/route/106412192/mississippi-high-step) · 5.12a · 保护 — · Sport · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 106927403 · [Flakes of Wrath Direct](https://www.mountainproject.com/route/106927403/flakes-of-wrath-direct) · 5.11 · 保护 R · Trad · 1 段 · 长度未载 · 3.2 星 · 已缓存
  - 105717511 · [Flakes of Wrath](https://www.mountainproject.com/route/105717511/flakes-of-wrath) · 5.9+ · 保护 — · Trad, TR · 1 段 · 70 英尺 · 3.5 星 · 已缓存
  - 106145161 · [East Of Wrath](https://www.mountainproject.com/route/106145161/east-of-wrath) · 5.9 · 保护 — · Trad · 1 段 · 80 英尺 · 3.0 星 · 已缓存
  - 107304086 · [Horizontal Mambo](https://www.mountainproject.com/route/107304086/horizontal-mambo) · 5.12d · 保护 — · Trad, Sport · 1 段 · 80 英尺 · 3.5 星 · 已缓存
  - 112285312 · [Welcome to Anexia](https://www.mountainproject.com/route/112285312/welcome-to-anexia) · 5.12 · 保护 — · Trad · 1 段 · 60 英尺 · 3.7 星 · 已缓存
  - 107120893 · [Half Pipe](https://www.mountainproject.com/route/107120893/half-pipe) · 5.11- · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 107557785 · [Room With A View (free)](https://www.mountainproject.com/route/107557785/room-with-a-view-free) · 5.12b · 保护 PG13 · Sport · 1 段 · 70 英尺 · 3.2 星 · 已缓存
  - 105828966 · [Knapping With The Alien](https://www.mountainproject.com/route/105828966/knapping-with-the-alien) · 5.12a · 保护 — · Sport · 1 段 · 60 英尺 · 3.4 星 · 已缓存
  - 106440671 · [Mother Trucker](https://www.mountainproject.com/route/106440671/mother-trucker) · 5.11c · 保护 — · Trad · 1 段 · 50 英尺 · 3.3 星 · 已缓存
  - 112797882 · [Take A Chance On Me](https://www.mountainproject.com/route/112797882/take-a-chance-on-me) · 5.12b · 保护 — · Sport · 1 段 · 35 英尺 · 3.0 星 · 已缓存
  - 106274763 · [Chemistry](https://www.mountainproject.com/route/106274763/chemistry) · 5.12 · 保护 — · Trad · 1 段 · 85 英尺 · 3.6 星 · 已缓存
  - 105717901 · [Astro Lad](https://www.mountainproject.com/route/105717901/astro-lad) · 5.11a · 保护 — · Trad, TR · 1 段 · 60 英尺 · 3.6 星 · 已缓存
  - 111857451 · [Astro Dad](https://www.mountainproject.com/route/111857451/astro-dad) · 5.11c · 保护 — · Trad · 1 段 · 80 英尺 · 3.7 星 · 已缓存
  - 105964117 · [Potash Sanction](https://www.mountainproject.com/route/105964117/potash-sanction) · 5.11a · 保护 — · Trad · 1 段 · 65 英尺 · 3.0 星 · 已缓存
  - 106151932 · [Last Tango in Potash](https://www.mountainproject.com/route/106151932/last-tango-in-potash) · 5.11 · 保护 — · Trad · 1 段 · 85 英尺 · 3.1 星 · 已缓存
  - 123574384 · [Reflektor](https://www.mountainproject.com/route/123574384/reflektor) · 5.11+ · 保护 — · Trad · 1 段 · 50 英尺 · 3.0 星 · 已缓存
  - 112153499 · [Coup D'etat](https://www.mountainproject.com/route/112153499/coup-detat) · 5.11+ · 保护 — · Trad · 1 段 · 40 英尺 · 3.0 星 · 已缓存
  - 112861489 · [Faith Flake](https://www.mountainproject.com/route/112861489/faith-flake) · 5.11 · 保护 PG13 · Trad · 1 段 · 40 英尺 · 3.0 星 · 已缓存
  - 114347229 · [Rain Catcher](https://www.mountainproject.com/route/114347229/rain-catcher) · 5.11 · 保护 — · Trad · 1 段 · 90 英尺 · 3.0 星 · 已缓存
  - 106009284 · [Unemployment Line](https://www.mountainproject.com/route/106009284/unemployment-line) · 5.10+ · 保护 — · Trad · 2 段 · 120 英尺 · 2.0 星 · 已缓存
  - 203970906 · [Small Dog](https://www.mountainproject.com/route/203970906/small-dog) · 5.10+ · 保护 — · Sport · 1 段 · 长度未载 · 4.0 星 · 已缓存


## scar · The Scar / Mars access

- **the-scar** · [The Scar](https://www.mountainproject.com/area/106427928/the-scar) · MP 106427928 · 12 条（Sport × 12） · 步道 0 米 / 离路 52 米 · walk / sun / way / warn（按需）
  - 111747969 · [Knee Scar](https://www.mountainproject.com/route/111747969/knee-scar) · 5.13a · 保护 — · Sport · 1 段 · 45 英尺 · 3.5 星 · 已缓存
  - 106427953 · [Butterfly, The](https://www.mountainproject.com/route/106427953/the-butterfly) · 5.13a · 保护 — · Sport · 1 段 · 70 英尺 · 3.3 星 · 已缓存
  - 106427959 · [Extended Care](https://www.mountainproject.com/route/106427959/extended-care) · 5.13a · 保护 — · Sport · 1 段 · 70 英尺 · 3.3 星 · 已缓存
  - 118702372 · [Hot Popsicle](https://www.mountainproject.com/route/118702372/hot-popsicle) · 5.13a/b · 保护 — · Sport · 1 段 · 70 英尺 · 3.5 星 · 已缓存

- **mars** · [Mars](https://www.mountainproject.com/area/106466022/mars) · MP 106466022 · 17 条（Trad × 2、Sport × 14、Trad, Sport × 1） · 步道 0 米 / 离路 178 米 · walk / sun / way / warn（按需）
  - 111800709 · [Propulsion](https://www.mountainproject.com/route/111800709/propulsion) · 5.12a/b · 保护 — · Sport · 1 段 · 65 英尺 · 3.5 星 · 已缓存
  - 106466053 · [Hubble](https://www.mountainproject.com/route/106466053/hubble) · 5.11+ · 保护 — · Sport · 1 段 · 95 英尺 · 3.3 星 · 已缓存
  - 106466062 · [Tax Free $](https://www.mountainproject.com/route/106466062/tax-free) · 5.10c · 保护 — · Sport · 1 段 · 95 英尺 · 3.2 星 · 已缓存


## jaycee · JayCee Park parking

- **kings-hand** · [King's Hand](https://www.mountainproject.com/area/105938658/kings-hand) · MP 105938658 · 9 条（Trad × 5、Trad, Sport × 1、Trad, Grade II × 3） · 步道 13 米 / 离路 75 米 · walk / sun / way / warn（按需）
  - 108154588 · [Sic Fun Ramp](https://www.mountainproject.com/route/108154588/sic-fun-ramp) · 5.10+ · 保护 PG13 · Trad, Grade II · 1 段 · 215 英尺 · 4.0 星 · 已缓存
  - 127084470 · [Turtle on a Trampoline](https://www.mountainproject.com/route/127084470/turtle-on-a-trampoline) · 5.12 · 保护 — · Trad · 1 段 · 80 英尺 · 4.0 星 · 已缓存
  - 105938664 · [King's Hand Left](https://www.mountainproject.com/route/105938664/kings-hand-left) · 5.9 · 保护 X · Trad, Grade II · 3 段 · 300 英尺 · 1.3 星 · 已缓存
  - 106120323 · [King's Hand Right](https://www.mountainproject.com/route/106120323/kings-hand-right) · 5.10a · 保护 PG13 · Trad, Grade II · 4 段 · 400 英尺 · 1.7 星 · 已缓存

- **point-of-moab** · [Point of Moab](https://www.mountainproject.com/area/105938618/point-of-moab) · MP 105938618 · 2 条（Trad, Aid, Grade III × 1、Trad, Aid, Grade II × 1） · 步道 2259 米 / 离路 101 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。


## middle-earth · Middle Earth access

- **chimneys-are-beautiful** · [Chimneys Are Beautiful](https://www.mountainproject.com/area/200806733/chimneys-are-beautiful) · MP 200806733 · 3 条（Trad, Aid × 1、Trad × 1、Sport × 1） · 步道 0 米 / 离路 41 米 · walk / sun / way / warn（按需）
  - 图钉说明 · 区域页明确坐标。
  - 200517505 · [Chimneys Are Beautiful](https://www.mountainproject.com/route/200517505/chimneys-are-beautiful) · 5.9 A0 · 保护 — · Trad, Aid · 3 段 · 275 英尺 · 3.7 星 · 已缓存
  - 200520112 · [Chimneys Are Easy](https://www.mountainproject.com/route/200520112/chimneys-are-easy) · 5.11- · 保护 PG13 · Trad · 2 段 · 275 英尺 · 3.0 星 · 已缓存
  - 200806640 · [Hot Dog In A Hallway](https://www.mountainproject.com/route/200806640/hot-dog-in-a-hallway) · 5.12 · 保护 — · Sport · 1 段 · 95 英尺 · 4.0 星 · 已缓存

- **middle-earth** · [Middle Earth](https://www.mountainproject.com/area/107521602/middle-earth) · MP 107521602 · 7 条（Trad × 5、Sport × 1、Sport, Aid × 1） · 步道 0 米 / 离路 89 米 · walk / sun / way / warn（按需）
  - 113623959 · [Spur of the Moment Tower; The Loveridge](https://www.mountainproject.com/route/113623959/spur-of-the-moment-tower-the-loveridge) · 5.11+ · 保护 R · Trad · 4 段 · 400 英尺 · 3.5 星 · 已缓存
  - 107521613 · [Taste of Venom](https://www.mountainproject.com/route/107521613/taste-of-venom) · 5.11 · 保护 — · Trad · 1 段 · 85 英尺 · 3.0 星 · 已缓存


## jeep-arch · Jeep Arch parking

- **mojab** · [Mouth of Jeep Arch Boulders (MOJAB)](https://www.mountainproject.com/area/120430997/mouth-of-jeep-arch-boulders-mojab) · MP 120430997 · 3 条（Boulder × 3） · 步道 139 米 / 离路 83 米 · walk / sun / way / warn（按需）
  - 120431020 · [Pinch it Off(width)](https://www.mountainproject.com/route/120431020/pinch-it-offwidth) · V2+ · 保护 — · Boulder · 1 段 · 15 英尺 · 3.0 星 · 已缓存

- **block-tower-area** · [Block Tower Area](https://www.mountainproject.com/area/115328141/block-tower-area) · MP 115328141 · 3 条（Trad × 3） · 步道 88 米 / 离路 140 米 · walk / sun / way / warn（按需）
  - 115328232 · [LK & KC](https://www.mountainproject.com/route/115328232/lk-kc) · 5.9+ · 保护 — · Trad · 3 段 · 340 英尺 · 1.8 星 · 已缓存
  - 115328329 · [FINGER FOOD](https://www.mountainproject.com/route/115328329/finger-food) · 5.9 · 保护 — · Trad · 1 段 · 70 英尺 · 2.5 星 · 已缓存

- **culvert-canyon-block-tower** · [Culvert Canyon Block Tower](https://www.mountainproject.com/area/105717262/culvert-canyon-block-tower) · MP 105717262 · 1 条（Trad × 1） · 步道 88 米 / 离路 157 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **zen-garden** · [Zen Garden aka Ninja Training Cave](https://www.mountainproject.com/area/110118471/zen-garden-aka-ninja-training-cave) · MP 110118471 · 3 条（Boulder × 3） · 步道 145 米 / 离路 219 米 · walk / sun / way / warn（按需）
  - 117994098 · [China Buffet](https://www.mountainproject.com/route/117994098/china-buffet) · V6 · 保护 — · Boulder · 1 段 · 15 英尺 · 3.7 星 · 已缓存
  - 110119236 · [Shaolin Finger Jab, The](https://www.mountainproject.com/route/110119236/the-shaolin-finger-jab) · V8 · 保护 PG13 · Boulder · 1 段 · 40 英尺 · 3.8 星 · 已缓存
  - 110118477 · [Zen Garden](https://www.mountainproject.com/route/110118477/zen-garden) · V10 · 保护 PG13 · Boulder · 1 段 · 45 英尺 · 4.0 星 · 已缓存

- **wash-boulders** · [Wash Boulders](https://www.mountainproject.com/area/125338106/wash-boulders) · MP 125338106 · 2 条（Boulder × 2） · 步道 470 米 / 离路 77 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **pyrite-tower** · [Pyrite Tower](https://www.mountainproject.com/area/106091202/pyrite-tower) · MP 106091202 · 2 条（Trad, Grade II × 1、Trad × 1） · 步道 1690 米 / 离路 78 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

- **gold-bar-tower** · [Gold Bar Tower](https://www.mountainproject.com/area/106091102/gold-bar-tower) · MP 106091102 · 3 条（Trad, Aid, Grade II × 1、Trad × 2） · 步道 2093 米 / 离路 26 米 · walk / sun / way / warn（按需）
  - 本墙只写岩壁说明。

本份共 14 面岩壁或石群、222 条线路，需写 76 条线路说明。
