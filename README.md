# 离线攀岩地图

一套共用页面，每个区域独立安装、下载和更新。首页列出已生成的区域。目前可从首页进入 Red Rock、Zion、Moab 和 Moe’s Valley，查看开车和进山路线、二维和三维地图、线路清单与照片。

## 两种构建

默认构建用于系列站点。根目录是选区首页，每个区域独立安装，包括 Red Rock 在内都使用 `cm-<id>` 缓存。打包发现 `site/` 下有不在有效区域清单中的目录时会列出路径并停止，请核对后手动处理。每区的离线脚本都带一份压缩过的启动页，解压并校验后使用，断网冷启动时可修复缺失或损坏的缓存。解压靠浏览器自带的功能，iPhone 需 iOS 16.4 或更新，更旧的系统缓存坏了要连网才能修好，从旧版迁移也要连网。

旧仓库 `redrock-map` 的工作流仍跑测试，跳过系列站点部署。旧网址从根路径启动，不能用系列首页或系列版的 Red Rock 覆盖。需要给原来装在手机上的地图升级时，先生成 Red Rock 数据，再单独打包到一个空目录。

```sh
/usr/bin/node scripts/build-shell.mjs --legacy redrock --out /tmp/redrock-legacy
```

将输出的 `index.html`、`sw.js`、`manifest.json` 和两个图标直接放在旧仓库的 `site/` 根目录。这一版沿用 `rr-data-v1`、`rr-shell-<哈希>`，支持从 `rr-shell-v5` 离线迁移。默认命令不产生旧网址构建。两种构建可在同一域名下共存，下载的地图和照片各自保存。

## 本地生成与检查

在仓库根目录使用 Python 3.12 和 Node.js 20 或 22。工作站用 `/usr/bin/node`，默认的 Node.js 16 不能跑测试。生成地图只读本地资料。真实浏览器测试使用 Linux 上的 `/usr/bin/google-chrome`。首次运行检查前，在仓库根目录执行 `npm ci --prefix tools/shots` 安装截图工具已锁定的依赖。

```sh
python3 tools/build_area.py redrock
/usr/bin/node scripts/build-shell.mjs
/usr/bin/node tests/check.mjs
```

第一步生成单区的 `areas/redrock/data.js`。第二步把每个有 `data.js` 的区域和 `engine/` 打成 `site/<id>/index.html`，同目录还有 `sw.js`、`manifest.json` 和两个图标。系列首页从 `home/` 生成到 `site/index.html`。只改页面时从第二步开始。数据整理日期用配置中的 `built`，更新资料时手动调整。

每次发布前，在仓库根目录联网运行一次 `python3 tools/check_photo_urls.py`，检查各区的全部照片地址。按提示撤下原网站已删除的照片后，重新生成对应区域并打包，没查成的地址请联网复查。

检查覆盖所有已生成区域、首页和一个临时小区域，包含外壳完整性、缓存隔离、旧版恢复、分档筛选、控件、标记和三维镜头规则，也会拦下照搬 Mountain Project 正文的字段，以及 `data-src/` 里生成器不读的文件。浏览器测试在 375×667 和 390×844 下使用 Moab 成品和 MapLibre，从首页自动取景逐个选中 41 个停车点，底图瓦片由本地图片替代。持续集成会从全部 `area.json` 重建并核对生成物。交付时带上对应的 `data.js` 和 `site/` 文件。

抓取器回归测试使用现有抓取工具的 Python 依赖 `requests`、`beautifulsoup4` 和 `lxml`，用本地样本检查失败后是否保留原文件。运行 `/usr/bin/node tests/fixture.mjs --dense` 可生成含 40 个停车点的临时演示区。

### 抓取和普查

事实抓取和普查共用 `census/cache/mp.time` 请求时钟。区域页和线路页跳转时核对页面种类和去掉前导零的编号。改名可以继续，种类或编号改变时会报告两个网址并停止发布。同一次运行会复用跳转目标的请求结果。

普查遇到坏缓存或跨页冲突时，每次运行对每个涉及的缓存页最多重取一次。子页重新请求后仍取不到或解析失败，会再核对引用它的缓存父页。整棵树核对通过后才写入新页面。用 `python3 tools/mp_census.py --offline` 只读缓存，缺页、坏页和冲突各方都会列出网址和缓存路径。子页缺失或损坏时也会列出父页的缓存路径。失败详情见 `census/errors.json`。

区域页必须有名称、坐标、线路总数。每个子区域必须有编号、名称和总数。线路表必须有线路编号、名称和类型，难度可以未知，左右次序可以缺失。编号整段须为数字，去掉前导零后核对。线路类型只接受 Trad、Sport、TR、Boulder、Aid、Ice、Mixed、Alpine、Snow 及其组合，Toprope 归入 TR。普通线路表没填具体类型时，有 Rock 大类的按类型未知收下并列入异常条目，连大类都没有的算页面残缺。经典线路表的类型为空时，只有同一页普通表里带 Rock 大类的同编号线路才允许按类型未知收下。类型统计图和导航路径仅作参考。每棵树的区域编号和线路编号各自唯一，完整展开的子树逐条核对总数。限制深度的分支用目录标注的总数核对，经典线路推荐表允许重复引用。

抓取和普查在输出目录的父目录上取得独占写入锁，写入冲突时退出。同一父目录下的任务请分开运行。普查会切换整个 `census/`，包括缓存和导出表，**不要与抓取、导出、联网读评论或下载路网同时运行**。使用 `osm_fetch.py`、`mp_text.py --fetch` 或其他程序写入同一目录或其子目录时，也请和抓取、恢复、清理分开运行。

每批文件先在同级目录写入并回读，再用 Linux 的 `renameat2(RENAME_EXCHANGE)` 一次交换，系统或文件系统不支持时停止更新。切换前原目录仍可用，切换后旧版留在日志标明的 `.<目录名>.mp-version-*` 中。中断时先核对两边的文件，确认已切换且需要恢复时才执行日志中的整批换回命令。未切换的暂存目录可能不完整。**未更新的文件通过硬链接保留，原地修改也会改动备份**，需要改动时请写入新文件再替换。

清理时指定当前输出目录，例如 `python3 tools/mp_scrape.py cleanup areas/zion/data-src`，也可指定 `census` 或 `census/csv`。默认只列清单，确认后在末尾加 `--confirm` 才删除。工具按目录名记录的时间和原目录编号辨认交换成功的旧版，始终保留最近一次旧版。整批更新 `census` 时，已核实的 CSV 旧版会按新目录编号重命名，恢复前请核对当前路径。未完成交换、已换回或早期没有编号的目录只列出，留待人工核对。

## 新增地图

1. 按[区域数据约定](areas/README.md)建 `areas/<id>/`，填写地图范围、停车点、开车路线、须知、离线计划、岩壁和双语说明。放入本地事实数据、路网与两个图标。新区域省略 `legacy`。
2. 把生成命令中的 `redrock` 换成新区域 id，依次生成、打包、检查。首页自动列出新区域。
3. 本地打开首页进入各区，核对停车点、路线和离线清单。旧版 Red Rock 的照片网址清单已保存在 `areas/redrock/data-src/photos.json`，无需网页缓存。

## 本地查看与截图

在一个终端运行以下命令，再打开 http://127.0.0.1:18847/ 。可以换用其他空闲端口。

```sh
python3 -m http.server 18847 --bind 127.0.0.1 --directory site
```

截图工具使用系统的 `/usr/bin/google-chrome`。首次使用时在另一个终端安装工具自己的依赖，然后从仓库根目录执行。

```sh
npm ci --prefix tools/shots
for size in 390x844 375x667; do
  /usr/bin/node tools/shots/shots.mjs redrock http://127.0.0.1:18847/ /tmp/map-shots "$size"
done
```

参数依次是区域 id、系列首页网址、输出目录、屏幕尺寸，可在最后追加步骤文件。Red Rock 默认走 [14 个步骤](tools/shots/steps-rr.json)，其他区域默认截首屏。在截图命令前设置 `SHOT_LANG=zh` 或 `SHOT_LANG=en` 可指定界面语言。工具报告每屏的布局数据和 `window.__rr.errs`。

运行 `/usr/bin/node tests/fixture.mjs` 会在临时目录构建双语演示区域并打印站点目录。用上面的本地查看命令将 `site` 换成打印的目录。截图时区域填 `tiny-area`，末尾加 `tools/shots/steps-tiny.json`，依次查看三段传统线、R 评级和抱石分组。

使用 `/usr/bin/node tests/fixture.mjs --large` 和 [大区域演示步骤](tools/shots/steps-large.json)，可查看 11 个停车点的折叠与展开、停车位置未核实、无步道记录、单一来源的运动线说明和难度不明的抱石线。
