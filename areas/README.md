# 区域数据约定

这个仓库是一个系列：一套共用的页面（`engine/`），每个攀岩区域一份数据（`areas/<id>/`），发布成各自独立、可以单独装到手机主屏幕的离线地图，外加一个选区域的首页。

区域 id：`redrock`、`zion`（先只做 Kolob Canyons 的 Namaste Wall 一带）、`moab`、`moes-valley`。

## 目录

```
engine/                 共用页面源文件：index.html、app.js、style.css、sw.js、vendor/
areas/<id>/
  area.json             区域配置：名字、主题色、地图范围、停车点、开车路线、须知、离线瓦片计划
  crags.json            岩壁 / 石头的结构配置
  text/*.json           岩壁、分区和线路的手写文字
  notes.json            旧版说明，可省略，先于 text 读取
  info.json             审定的首页提醒和须知，可省略
  data-src/             抓来的事实数据和 OpenStreetMap 摘录；data-src/cache/ 是页面缓存，不入库
  data.js               生成物：window.DATA=…（tools/build_area.py 生成）
  icon-180.png icon-512.png
home/                   系列首页源文件
tools/                  build_area.py（按岩壁配置校正线路次序，生成数据）、shots/（截图）
scripts/build-shell.mjs 把 engine + areas/<id>/data.js 打成 site/<id>/，把 home 打成 site/index.html
site/                   发布目录
tests/
```

`engine/` 里不能出现任何区域专有的名字、坐标或文案；这些都从 `window.DATA` 读。

## 内容来源的规矩

- Mountain Project：只入库**事实**（名字、难度、保护评级、类型、长度、段数、星级、票数、首攀、坐标、网址、照片网址）。页面上的英文描述只留在本机缓存里供写说明时参考，不入库、不进页面，四个区都一样。只有 `research/` 里的准入调研带短摘录和出处，供核对须知用，不进数据和页面。生成器拒收带正文的数据，`tests/check.mjs` 再查一遍：`data-src/` 里不能有 `sections`，`data.js` 的岩壁、分区和线路不能有 `desc, get, loc, pro`。
- `data-src/` 里只许有生成器会读的 JSON：`mp.json`、`osm.json`、`roads.json`，以及 `area.json` 的 `legacy.extra` 和 `legacy.photos` 列出的文件。多出来的由 `tests/check.mjs` 拦下。它只看 git 跟踪的文件，被忽略的缓存不算。
- 走法、日照、注意事项、线路说明一律自己用中文写，写的是“到了现场怎么做”，不是翻译原文；每条线路在页面上链接回它的 Mountain Project 页面。
- 照片只存网址，不存副本和图注。
- 准入、许可、封闭、费用、开放时间这类会让人白跑或有危险的信息，必须带来源网址和查证日期；查不到权威来源的写 `"status": "unverified"`，页面上会显示“未核实”，不要编。

## crags.json

一个数组，每项是一个岩壁（`kind: "rope"`）或一块石头 / 一个石头群（`kind: "boulder"`）：

```json
{
  "key": "black-corridor",
  "mp": "105732030",
  "zone": "p2",
  "kind": "rope",
  "zh": "Black Corridor",
  "group": "",
  "at": [36.1532, -115.4361],
  "famous": true,
  "anchor": "bottom"
}
```

- `key`：区域内唯一，小写加连字符。`mp`：Mountain Project 的区域 id，它下面所有带线路的子区域成为这个岩壁的分区（sector）；同一个子区域只归先声明的那个岩壁。
- `zone`：`area.json` 里某个停车点的 `key`。
- 两种语言统一用 `crags.json` 的 `zh` 显示名，英文界面只去掉末尾的中文括注。可选的 `group` 将相同组名的岩壁或石头排在一起，编号仍按步行距离确定。
- `walk` 以“约 N 分钟”“N–M 分钟”“about N min”或“N–M min”这样的时间开头。省略时按进山路线估算。
- `sun`：朝向、日照、挡风、岩质这类一两句话。`way`：从停车点走到墙脚的走法。`warn`：可选，要紧的提醒（落石、易迷路、需要攀爬的路段）。
- `at`：可选，`[纬度, 经度]`，Mountain Project 的坐标不准时用它覆盖。
- `famous`：地图上空间足够且不遮挡其他标记时可以显示名字的岩壁，每个停车点至少一个。选中后只显示放大的编号。

需要校正左右次序、补线路类型、改难度或撤掉照片时，按需添加以下字段。重新抓取会覆盖 `data-src/`，所以改动都记在 `crags.json` 里。

- `"lr": {"120580111": 7, "105733115": 8}` 按本岩壁的线路编号改次序，次序用 0 到 999998 的整数。只要列出分区里的一条线，校正后该分区的所有线路就都要有次序，且不能重号。已有正确次序的线路不用列。缺号时生成器会报出岩壁、分区和缺号线路的编号与名字，请在 `lr` 中补齐。生成器不检查其他分区的重号。
- 岩壁分在几处、排不成一排时写 `"ordered": false`，整面墙都不提示左右邻线，次序齐全的分区仍按 `lr` 排。要显示时省略这个字段。
- 只有个别线路从别处起步时写 `"alone": ["125521617"]`，每条线只列一次。这些线自己不显示左右邻线，别的线找左右邻线时也跳过它们。名单编号照旧。
- 抓来的线路类型为空时，用 `"type": {"105732869": "Trad"}` 按本岩壁的线路编号补上类型，原有长度、段数和等级保留。每条线只能填 `Trad`、`Sport`、`TR`、`Boulder`、`Aid` 中的一种。重新抓取后已有类型时，生成器会报错，请删掉对应条目。
- 抓来的难度有误时，用 `"grade": {"111574669": "5.8 A6"}` 按本岩壁的线路编号校正难度。难度要写成能识别的非空字符串，分类、难度数值和筛选都按新难度走。重新抓取后难度已相同时，请删掉对应条目。
- 用 `"nophoto": ["127351606"]` 撤掉这面墙的岩壁、分区和线路照片中同一编号的所有图片。编号取自 Mountain Project 照片网址中 `/climb/<编号>_` 的数字，用字符串，每张只列一次。重新抓取后已经没有这张照片时，请删掉对应条目。

区域、停车点、须知、走法、日照、提醒、分组、线路说明和逐段说明的手写文字都可用 `{"zh":"中文","en":"English"}`。只有一种时另一种界面也显示这份文字。单个字符串按中文处理。地图里从首页名单下方或须知页切换语言，首次打开跟随手机语言。浏览器标签的标题跟随界面语言。安装名称和 `index.html` 里写死的标题固定取中文，缺中文时取英文。

### 把一个长分区切成几段

抓来的岩壁只有一个带线路的分区，且面向岩壁能从左到右排好所有线路时，可在岩壁上写 `split`。请把示例中的两个 `first` 换成实际起点的线路编号。

```json
{
  "split": [
    {"name":{"zh":"左段","en":"Left"},"first":"101","note":{"zh":"从左端到石柱前。","en":"From the left end to just before the pillar."}},
    {"name":{"zh":"石柱","en":"Pillar"},"first":"108","note":{"zh":"从石柱到右端。","en":"From the pillar to the right end."}}
  ]
}
```

- 至少写两段，每段的 `name` 和 `note` 都要写非空的 `zh` 和 `en`。不分段时省略 `split`。
- 生成器先处理 `lr`、`alone`、`type`、`grade` 并排好线路，再切段。每条线都要有唯一的左右次序，缺号或重号先用 `lr` 校正。写了 `"ordered": false` 的岩壁不能切段。
- `first` 用本岩壁的线路编号字符串。第一段从排序后的第一条线开始，各段起点沿次序严格递增。每段包含起点，止于下一段起点的前一条线，最后一段收至末尾。
- 每段生成一个普通分区，沿用原分区的 Mountain Project 编号、网址、坐标、来源和 `ordered`。各段名称和说明分别写入 `name` 和 `note.note`。原分区的照片归入岩壁相册，线路照片仍跟随线路。

## text 叠加文件和 notes.json

新写的说明放在 `text/*.json`。先读 `crags.json` 已有的字段，再读可选的 `notes.json`，最后按文件名升序读叠加文件。`crags` 按岩壁 key、`routes` 和 `sectors` 按 Mountain Project id 合并。只覆盖提供的字段，中英文分别覆盖，纯字符串作为中文保留。逐段说明按段号合并，最后统一校验步行时间。中英都明确写成空字符串时删除这个字段。生成器逐条提示不存在的岩壁、线路和分区。

```json
{
  "crags": {
    "black-corridor": {
      "walk": {"zh":"5–10 分钟","en":"5–10 min"},
      "way": {"zh":"沿步道直行。","en":"Follow the trail."},
      "sun": {"zh":"上午阴凉。","en":"Morning shade."}
    }
  },
  "routes": {"105732279":{"sum":{"en":"Example"}}},
  "sectors": {"105732030":{"note":{"zh":"从入口数起。"}}}
}
```

线路和分区说明也可沿用下面的格式。

```json
{
  "routes": {
    "105732279": {
      "sum": "Red Rock 最适合当第一条多段传统线的经典，裂缝好放保护。",
      "gear": "一套机械塞到 3 号，1–2 号各加一个；一套岩塞；8 根以上长扁带。",
      "descent": "原路绳降：单绳 70 米共 4–5 次，绳尾打结。",
      "time": "进山约 45 分钟，攀爬 3–4 小时，下撤约 1.5 小时。",
      "sun": "朝南，冬天全天晒。",
      "warn": "周末排队严重；第 5 段有一步无保护的横移。",
      "loc": "Mescalito 南侧，从 Pine Creek 主沟左岔进去。",
      "pitches": [
        { "g": "5.5", "ft": 100, "t": "烟囱和宽缝到大平台。" },
        { "g": "5.6", "ft": 150, "t": "手缝到挂片保护站。" }
      ],
      "src": ["https://www.mountainproject.com/route/105732279/"],
      "status": "verified"
    }
  },
  "sectors": { "105732030": { "note": "下层走廊左墙从入口数起。" } }
}
```

- `routes.<编号>.fa` 可用不超过 200 字符的单行字符串覆盖首攀，空字符串表示不显示。生成器会列出未覆盖、看起来不像人名和年月的首攀供核对。单独的 unknown、unk、unlisted 和 n/a 不列出，带问号的都列出。
- `pick: true` 表示编辑推荐，可以替代评分和票数。类型、段数、难度上限和 R、X 限制仍生效。
- 所有字段可选，没有的不写。`sum` 一句话说清这条线的特点；传统攀和多段线尽量写全 `gear`、`descent`、`time`、`pitches`。
- 线路描述的分段与列表不一致时，可在该线路的说明里写 `"p": 3`，表示段数以线路描述为准。它必须是正整数，页面显示和段数筛选都用这个值。`pitches` 条数不能超过 `p`，未写 `p` 时不能超过事实数据的段数。逐段长度 `ft` 用正整数。
- 文字保留换行。下撤和走法可以用 ①②③ 分步，每步另起一行，圈号只放行首。页面会在圈号前自动换行，写在句子中间会把句子切断，引用时写“第 3 步”或“step 3”。`tests/check.mjs` 会拦下不在行首的圈号。
- 器材、下撤方式、绳长这些关系到安全，`src` 里列出依据的页面；没有两个以上来源互相印证的，`status` 写 `"unverified"`。
- 值得爬的线（约三星以上且票数不少于 5）都要有 `sum`；其余可以只有事实数据。

## data-src/mp.json（事实数据）

按岩壁的 key 建索引，结构是 `{ "<crag key>": 区域 }`：

```json
{
  "id": "105732030", "name": "Black Corridor", "url": "https://www.mountainproject.com/area/105732030",
  "lat": 36.1532, "lng": -115.4361,
  "photos": [{ "id": "…", "page": "…", "img": "…" }],
  "routes": [{
    "id": "105732279", "name": "…", "url": "…", "lr": 3,
    "grade": "5.10a", "safety": "PG13", "type": "Sport, 60 ft (18 m)",
    "stars": 3.2, "votes": 140, "fa": "…", "photos": []
  }],
  "children": []
}
```

- `grade` 保留自由攀和器械难度，例如 `5.10a A0`、`C1`、`5.9 A3+`。器械难度不计入自由攀数值。
- `lr` 是面向岩壁从左到右的顺序号。字段缺失、值为 `null` 或大于等于 999999 都算缺号。分区里有线路缺号时，若没有写 `split` 且 `crags.json` 的 `lr` 未列出该分区的任何线路，就保留资料顺序，隐藏左右邻线提示。若写了 `split` 或列出了该分区的线路，校正后仍缺号就会报错。
- `safety` 是保护评级（空、`PG13`、`R`、`X`）。`type` 保留 Mountain Project 的原样字符串（类型、长度、段数从它解析）。
- 抓取器和生成器逐层检查事实字段及值，名字和类型最多 150 字符，难度最多 40 字符，首攀最多 200 字符。文字均限单行，禁用标签和网址，包括 `//host.dev`、`host.dev/path`。历史记录中未抓详情（`page: false`）的空首攀允许为 `null`。照片说明和 `sections`、`comments` 等正文一律拒收，Red Rock 的旧文件也不例外。只有该区最早的 `mp.json`、`mp_more.json` 和 `mp_boulders.json` 可以多带两个不超过 40 字符的线路字段：`cls` 是页面上的类型，`gradeline` 是带保护评级的难度。普查中的准入提示只记 `access.present` 和 `access.links`，链接只存网址。

每个区域节点都提供 `id`、`name`、`lat`、`lng`、`routes`、`children`。空列表写 `[]`。子节点与根节点结构相同，根节点的 id 必须匹配 `crags.json` 的 `mp`。所有 Mountain Project id 统一用字符串。线路至少写 `id`、`name`、`grade`、`type` 和 `url`。区域和线路的 `photos` 都可以省略，每张照片直接写图片网址，或用 `img` 和可选的 `id`、`page`，不保存 `alt`。生成器不会抓网页。

## area.json

目录名就是区域 id。id、停车点和岩壁的 key 用小写字母、数字，可在中间用单个连字符分词。各类 key 各自唯一。每区放入正方形的 `icon-180.png` 和 `icon-512.png`，边长分别是 180 和 512 像素。`notes.json` 可省略。

可选字段 `order` 控制系列首页的卡片顺序，须为 -1000000 到 1000000 之间的整数（含两端）。数值小的在前，省略的排在所有带数字的区域之后。同值或都省略时按区域 id 的字符码点升序排列。

以下是最小配置示例。完整的配套输入见 [临时区域测试](../tests/fixture.mjs)，有环线的实例见 [Red Rock](redrock/area.json)。

```json
{
  "name": "Tiny",
  "place": {"zh": "犹他 · 演示区域", "en": "Utah · Demo area"},
  "built": "2026-01-01",
  "map": {
    "center": [-110, 37],
    "zoom": 14,
    "bounds": [36.9, -110.1, 37.1, -109.9]
  },
  "zones": [{ "key": "lot", "name": "Lot", "lat": 37, "lng": -110 }],
  "drive": { "origin": [-110.01, 37] }
}
```

### 名称和范围

- `name` 用于首页、主屏幕短名称和定位提示，使用纯文本，避开双引号、尖括号和 &。可选的 `title` 用中英对象写网页标题和安装名称，两种语言都要有，省略时用区域名加“ 攀岩地图”和“ Climbing Map”。`theme` 默认为 `#fffaf2`，设置浏览器和安装清单的主题色。
- `place` 用中英对象写系列首页卡片的地点，两种语言都要有。卡片按线路实际类型分别计数，数量为零的类型省略。
- `built` 是资料整理日期，写固定的 YYYY-MM-DD。构建不读取当天日期。
- `map.center` 是初始中心，`map.zoom` 是初始缩放级别。`map.minZoom` 默认为 10，取 0 至 10 的整数。范围跨度大时调小。`map.terrainMin` 是判断三维地形加载完成的海拔下限，单位米，默认 0，须低于当地地面海拔。
- `map.bounds` 限制地图可移动范围，同时作为离线大框。所有范围都写成 `[南, 西, 北, 东]`。坐标点和路线都用 `[经度, 纬度]`，只有上文 `crags.json` 的 `at` 沿用 `[纬度, 经度]`。

### 停车点 zones

至少一个，按首页名单顺序排列。每项必填 `key`、`name`、`lat`、`lng`，不能用保留字 `drive` 作 key。

- `short` 是地图和名单的短名，`label` 是停车点标题下的别名，两者默认用 `name`。`group` 是首页分组标题，`note` 是首页要点，均可用中英对象。要点优先于旧字段 `tip`，其中的 `{段名}` 替换为该段车程公里数。`warn` 在停车点页显示。
- 首页总提醒优先用 `home.warn`，旧字段 `reminder` 仍可用。`accent` 设置主操作和选中状态的颜色，省略时采用界面规范中对应区域的主题色。
- 区域有 10 个及以下停车点时平铺。超过 10 个时按 `group` 折叠，未分组的归到“其他停车点”。各组可同时展开，返回名单时保留展开状态。分组标题的两种译文应分别保持唯一。
- 道路附近估计的停车位置若没有对应的停车场要素，设置 `"unverified": true`。停车点名单、停车点标题下和所属岩壁的步行信息旁都会显示“停车位置未核实”。
- 停车点不用填 `kind`。生成器从所有 `zone` 指向它的岩壁和石头推导出 `rope`、`boulder` 或 `mixed`。混合停车点按岩壁和抱石分段，段内按 `group` 分组，按进山距离统一编号，筛选同时提供绳攀和抱石条件。运动攀、传统攀和多段线都属于 `rope`。每个停车点至少有一个岩壁或石头设置 `famous: true`。
- `bounds` 可缩小该停车点的岩壁坐标检查范围，默认用地图范围。`maxApproach` 可单独指定进山距离上限，单位米。
- Kolob 用一两个停车点即可。Moab 从市区向各停车点分别规划车程。Moe's Valley 可让每块石头各占一项岩壁配置，用同一 `group` 归到同一个石头群。地图编号仍按停车点内进山距离从近到远排列，列表按群分组。

### 开车路线 drive

`title` 默认“开车路线”。常规区域只需 `origin`，它是出发点坐标。生成器从这里到每个停车点各算一段，段名等于停车点 key。单行环线等特殊情况可改用 `legs` 明列全部路段，这时可省略 `origin`。下例展示可选字段。

```json
{
  "title": "开车路线",
  "legs": [
    { "key": "in", "from": [-110.01, 37], "to": "lot" },
    { "key": "out", "from": "lot", "to": [-110.01, 37], "exit": true }
  ],
  "markers": [{ "at": [-110.01, 37], "label": "入口", "anchor": "right" }],
  "arrows": [{ "legs": ["in"], "spacing": 380 }],
  "loopNames": ["Loop Road"],
  "card": [
    { "style": "way", "text": "到停车点约 {in} 公里。" },
    { "style": "warn", "text": "返回约 {out:0} 公里。" }
  ]
}
```

- 每段 `key` 唯一，格式同停车点 key。`from` 和 `to` 可用停车点 key 或坐标。默认黄线，`exit: true` 画灰色虚线。
- `markers` 是地图参照点，`anchor` 默认 `bottom`。开车总览同时框住参照点、起点和各停车点。`arrows` 按列出的相连路段绘制箭头，`spacing` 是间距米数。`loopNames` 按 OpenStreetMap 路名标记环线。
- 旧配置的 `card` 按顺序显示在须知页“出发前”。新内容直接放在须知条目里。文本中的 `{段名}` 替换成一位小数的公里数，`{段名:0}` 取整数。段落和须知条目可用 `<b>…</b>` 加粗，其余标签按文字显示。

### 须知 info

可把审定的内容放在区域目录的 `info.json`，顶层写 `{"home":{"warn":{"zh":"提醒","en":"Notice"}},"sections":[]}`。`area.json` 的 `info.sections` 和 `home.warn` 按字段分别优先，显式空列表、空字符串也会生效。未审定的 `info.draft.json` 不会读取。

整节可省。下载大小按离线计划估算，旧的 `size` 字段会被忽略。`offline` 可补充下载提示，`footer` 写来源，`{built}` 替换为整理日期。`sections` 各节用 `title` 命名，`when` 取 `before`（出发前，默认）或 `onsite`（到了现场）。`items` 里的每条内容可写成字符串、双语文字或下面这样的对象。页面显示来源、查证日期和未核实标记。未查证的内容用 `unverified`，不填虚构的日期。

```json
{"t":{"zh":"示例","en":"Example"},"src":["https://example.org/"],"checked":"2026-12-12","status":"verified"}
```

### 瓦片来源 sources

可在 `area.json` 顶层分别覆盖 `sat`、`topo`、`dem` 的 `url`、`maxZoom` 和 `attribution`。模板使用 `{z}`、`{x}` 和 `{y}`。高程沿用 Terrarium 编码。网址须使用 HTTPS。照片只接受 `mountainproject.com` 及其子域名。Mountain Project 更换图片域名后抓取会报错，核实新域名后请在 [mp_facts.py](../tools/mp_facts.py) 的 `PHOTO_DOMAINS` 里添加。生成器统一照片网址的主机名大小写，去掉默认端口和片段，保留查询参数。打包时把所有照片和底图实际使用的域名交给离线脚本。

### 离线计划 offline

预存岩壁、分区、绳攀线路和抱石线路的全部有效照片。每次加载页面后，瓦片和照片清单各自只算一次。筛选条件和难度上限不影响下载清单。手机会记住原网站已删除的照片（返回 404 或 410），重新检查时也不计入照片总数和缺少项。更新后可在“须知与离线”页补齐缺少的项目。手机存储空间不足时，所有并行下载都会停止，页面提示还缺多少项。清出空间后点“重试”，只下载缺少的项目，已缓存的瓦片和照片会保留。

生成器在 `offline.counts` 中记录每个图源去重后的瓦片数和按网址去重的全部照片数（`photos`）。须知页按规范化后的网址去重，与瓦片同址的照片只计作瓦片。卫星图、地形图、高程和照片每张分别估算为 25、30、60、35 KB。总大小按 1000 KB 为 1 MB 换算，四舍五入到 10 MB。

```json
{
  "boxes": {
    "valley": [36.95, -110.05, 37.05, -109.95],
    "wall": { "zone": "lot", "margin": 0.0006 }
  },
  "plan": [
    ["sat", "big", 10, 15], ["sat", "valley", 16, 17], ["sat", "wall", 18, 19],
    ["topo", "big", 10, 14], ["dem", "big", 10, 14]
  ]
}
```

- `big` 自动取地图范围。其余框用固定范围，或用 `zone` 让生成器包住停车点坐标、起步连接、进山步道、末段连接和全部岩壁坐标。`margin` 是四边外扩的度数，默认 0.0006。页面和测试直接读生成好的范围。
- 每项是 `[图源, 框名, 最低级, 最高级]`，两端都包含。默认卫星图 `sat` 最高 19，地形图 `topo` 最高 16，高程 `dem` 最高 14。省略计划时全区从 `map.minZoom` 开始，分别下载到 15、14、14 级。大范围区域宜在大框下载低级别，在停车点附近的小框补高级别。

### 自检 checks 和旧版兼容 legacy

`checks` 全部可选。`rope`、`boulder`、`zones` 是岩壁、石头和停车点的准确数量。`minRoutes`、`minProblems` 是绳攀线路和抱石问题的数量下限，存在该类型时默认至少一条。`maxApproach` 默认 10000 米，步道和离路距离之和须严格小于上限，停车点上限优先。`maxOff` 单独限制离路米数，默认 400，停车点的 `maxOff` 优先。人工确认确实没有路时，可在对应岩壁写 `"offOk": true`，总距离限制仍生效。`minDrivePoints` 是每段车程的最少坐标点数，默认 2。

所有系列地图的缓存名为 `cm-<id>-data-v1` 和 `cm-<id>-shell-<哈希>`，都能断网修复启动页。只有[旧网址构建](../README.md#两种构建)使用 `rr` 前缀和 v5 迁移。新区域省略 `legacy`。`legacy.extra` 是依次并入 `mp.json` 的旧数据文件名数组。`legacy.photos` 指向从旧版一次性导出的 `photos.json`，其中 `areas` 和 `routes` 按 Mountain Project id 存放照片列表，每张照片只写网址 `u`，多出别的字段生成器就报错停下。文件都在本区的 `data-src/` 下。

## data-src/osm.json 和 roads.json

`osm.json` 必需，另有车道路网可放进可选的 `roads.json`。都使用 OpenStreetMap Overpass 的 `{"elements": [...]}` 格式。每个 way 提供 `type: "way"`、`id`、`tags.highway`、节点编号数组 `nodes` 和逐一对应的 `geometry`（每点含 `lat`、`lon`）。交叉口用相同的节点编号，车道和步道均需有可通行的连接。可用 `tags.name` 命名，单向车道按节点顺序写 `oneway: "yes"`。

- 进山从停车点最近的步道节点开始，选取“步道距离加三倍离路直线距离”最小的终点。步行图使用 path、footway、steps、track、pedestrian、bridleway、service。最优终点就是起点时，步道段为空数组，步道距离为零，从停车点到目标画直线虚线，只表示方向，卡片提示按文字走法。否则步道段至少两个点，停车点到首个步道节点、最后一个节点到岩壁的直线距离都计入离路距离和总距离，分别超过 50 米才提示起步或末段无路。没有手写 `walk` 时按步道每分钟 55 米、离路每分钟 25 米估算。
- 车道按 way id 合并，优先取 `roads.json`，从两端最近的路网节点求最短路。使用 primary、secondary、tertiary、trunk、motorway 及其 link，还有 unclassified、residential、service。请核对车道方向、实际可达性和进山走法。
- 算路使用完整路网。页面保留实际途经的道路和步道、全部干道及其 link、停车点或岩壁 1.5 公里内的其它道路和 2.5 公里内的步道。按点到线段所在短弧的球面距离判断，经度跨过 180° 时连续计算。
- `osm.json` 还可提供标记了 `climbing=crag` 的具名地标和 `amenity=toilets` 的厕所节点。

## 生成的 window.DATA

运行 `python3 tools/build_area.py <id>` 生成 `areas/<id>/data.js`。按下面的结构读数据，改结构时同步更新本约定。

- 顶层 `id, name, place, order, title, theme, accent, reminder, built, map, zones, info, sources` 来自上面的区域配置，填好默认值，`map.maxBounds` 为西南和东北角两个坐标。`cachePrefix` 是缓存前缀，`v5` 在系列地图中为 null。`offline` 包含算好的 `boxes, plan, counts`。
- `drive` 含 `title, origin, markers, arrows, card, legs`。未给起点时 `origin` 为 null。卡片已替换距离。`legs` 按段名索引，每段有坐标数组 `line`、米数 `m`、布尔值 `exit`。
- `trails` 和 `roads` 是 GeoJSON FeatureCollection，线为 LineString，属性有 `name`，道路另有环线标记 `loop` 和单行标记 `ow`。`marks` 是含 `n, lat, lng` 的地标数组，厕所另有 `k: "wc"`。
- `crags[]` 按停车点顺序、进山总距离排列。保留岩壁配置中除 `mp, at, lr, ordered, alone, type, grade, nophoto, split` 之外的字段，补齐 `walk, famous`，另有 `name, lat, lng, url, ph, approach, sectors`。`approach` 含步道 `trail`、步道米数 `trail_m` 和离路总米数 `off_m`。有步道时，起步和末段的方向线分别为 `start`、`off`，对应 `start_m`、`end_m`。无步道时 `off` 直接连接停车点和目标。
- `sectors[]` 含 `id, name, lat, lng, url, ph, routes, ordered`。`name` 可以是单个字符串或中英双语对象。有注释时加 `note`，值为 `notes.sectors[id]` 整个对象。切段时同一岩壁内的各段共用原分区 `id`，按数组下标区分，`note.note` 用本段说明。次序齐全时按校正后的 `lr` 排列。只有未经校正且缺号的分区才保留资料顺序。次序不全或岩壁写了 `"ordered": false` 时，`ordered` 为 false，不显示左右邻线。
- `routes[]` 含 `id, n, g, gn, vn, t, type, k, x, ft, p, s, v, fa, url, ph, ns, tier`。只有岩壁的 `alone` 里列出的线路带 `"alone": true`。有注释时加 `note`，值为 `notes.routes[id]` 整个对象。各层 `ph` 只含 `[{"u":"照片网址"}]`。岩壁、分区和线路的说明只来自 `crags.json`、`notes.json` 和 `text/`。
- `n` 为线路名，`g` 为校正后的难度，未校正时沿用抓来的难度，`gn` 为 YDS 数值（5.10d 为 10.75），`vn` 为 V 级数字，范围取较难端，无法解析或不适用时为 null。`type` 保留原字符串，只有首项为空且岩壁配置指定了类型时才补齐首项。`t` 是补齐后的首项。`k` 取 `sport, trad, mixed, tr, boulder, aid, other`，优先级依次是 Aid 或难度含 A/C 数字、Sport 与 Trad 同时出现的 mixed、Boulder、Sport、Trad、TR、other。`Trad, Aid` 归入 aid。`x` 依次从 `safety`、历史 `gradeline`、`grade` 提取 PG13、R、X，无则为空字符串。`ft` 是总长英尺，`p` 为段数，`s, v` 是星级和票数，`fa` 是首攀记录。
- 抱石线的 `grade` 缺失、只有空白或不能解析为 V 级时，统一生成 `g: ""`、`vn: null`，显示“难度不明”并归为范围外。按区域内所有抱石线计算，缺失比例超过 2% 时检查失败。
- `ns` 沿用旧版非纯运动攀原因，`tier` 初始为 null。页面按 `k`、类型选择、段数和难度上限分档。运动和顶绳共用运动上限，传统和混合保护共用传统上限，抱石单独计算。器械和其他类型始终在范围外。在上限内且保护评级不是 R 或 X 的线路达到 2.75 星和 5 票，或有编辑推荐时，归为高评分。
- 难度上限跨区共用 `cm-cap-sport, cm-cap-trad, cm-cap-boulder`，上限只接受范围内的非空整数，筛选只接受合法选项。缺值或非法时先尝试旧键，仍不合法才用默认值。运动和抱石旧键是 `rr-scap, rr-vcap`，传统默认未设。语言和类型分别存入 `cm-lang, cm-types`。筛选项 `cm-cf, cm-mp` 的旧键为 `rr-cf, rr-mp`。调试入口沿用 `window.__rr`。
