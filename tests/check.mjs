// Data and syntax checks run before every deploy.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cpSync, symlinkSync, mkdirSync, mkdtempSync, rmSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync, gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { areaIds, buildHome, buildShell, inspectShell, legacyDirectory, packedPage, writeSite } from '../scripts/build-shell.mjs';
import { checkWorker } from './shell-worker.mjs';
import { checkLayout } from './layout.mjs';
import { checkMoabParking } from './moab.mjs';
import { checkMapInteractions, checkMoabInteractions, checkOfflineStorage, mount } from './interactions.mjs';
import { withFixture } from './fixture.mjs';

function checkNames(dir) {
  for (const name of readdirSync(dir)) {
    const file = dir + '/' + name;
    if (statSync(file).isDirectory()) checkNames(file);
    else {
      // MapLibre has identifiers like verticalIconBox. Match actual names there.
      const pattern = file.startsWith('engine/vendor/') ? /Red Rock|Calico|Kraft|Scenic|pullout/ : /red rock|calico|kraft|scenic|pullout/i;
      assert.ok(!pattern.test(readFileSync(file, 'utf8')), '引擎中不能写入区域信息 ' + file);
    }
  }
}
checkNames('engine');
execFileSync('python3', ['tests/scrape.py'], {stdio:'inherit'});

function checkHome(page,areas,root) {
  assert.equal(page,buildHome(areas,root));
  assert.doesNotMatch(page,/\b(?:srcset|poster)=|<link\b|@import|url\(|serviceWorker|fetch\(|https?:\/\//i);
  const cards = [...page.matchAll(/<a href="\.\/([\w-]+)\/"[^>]*>(.*?)<\/a>/gs)];
  areas = [...areas].sort((a,b)=>(a.order??Infinity)-(b.order??Infinity) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  assert.deepEqual(cards.map(m=>m[1]),areas.map(a=>a.id));
  assert.equal([...page.matchAll(/\bhref=/g)].length,areas.length);
  assert.equal([...page.matchAll(/\bsrc=/g)].length,areas.length);
  const types = {sport:['运动','Sport'],trad:['传统','Trad'],mixed:['混合保护','Mixed'],tr:['顶绳','Top-rope'],
    boulder:['抱石','Boulder'],aid:['器械','Aid'],other:['其他','Other']};
  for (const [i,a] of areas.entries()) {
    const card = cards[i][2], icon = readFileSync(join(root,a.id,'icon-180.png')).toString('base64');
    assert.ok(card.includes('src="data:image/png;base64,'+icon+'"'));
    const routes = a.crags.flatMap(c=>c.sectors.flatMap(s=>s.routes));
    for (const [j,lang] of ['zh','en'].entries()) {
      const part = card.split('<span lang="'+lang+'">')[1].split('<span lang=')[0];
      const label = v => (typeof v==='string' ? v : v[lang] || v.zh || v.en).replaceAll('&','&amp;');
      assert.ok(part.includes('<strong>'+label(a.name)+'</strong>'));
      assert.ok(a.place[lang]?.trim() && part.includes('<small>'+label(a.place)+'</small>'),a.id+' 缺地点 '+lang);
      const expected = [];
      for (const [key,labels] of Object.entries(types)) {
        const n = routes.filter(r=>r.k===key).length;
        if (n) expected.push(labels[j]+' '+n);
      }
      assert.deepEqual([...part.matchAll(/class="count">([^<]+)/g)].map(m=>m[1]),expected);
    }
  }
  for (const term of ['攀岩地图','Climbing Maps','离线可用','Offline climbing maps','添加到主屏幕','Add to Home Screen',
    '须知与离线','Info &amp; offline','分别下载','Download each area separately','仅供参考','for reference only'])
    assert.ok(page.includes(term),term);
  for (const term of ['Safari','Esri','USGS','OpenStreetMap','Mountain Project']) assert.equal(page.split(term).length,3);
  const run = new Function('document','navigator','localStorage','window',page.match(/<script>(.*?)<\/script>/s)[1]);
  const buttons = ['zh','en'].map(value=>({value,setAttribute(k,v){this[k]=v;}}));
  const doc = {documentElement:{},querySelectorAll:()=>buttons,querySelector:()=>({textContent:''})};
  const saved = new Map();
  for (const language of ['en-US','zh-CN']) {
    run(doc,{language},{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},{addEventListener(){}});
    assert.equal(doc.documentElement.lang,language.slice(0,2));
  }
  buttons[1].onclick();
  assert.equal(saved.get('cm-lang'),'en');
  assert.equal(doc.documentElement.lang,'en');
  assert.deepEqual(buttons.map(b=>b['aria-pressed']),[false,true]);
}
function checkMissingGrades(missing,count) {
  assert.ok(missing*50<=count,`抱石线难度缺失 ${missing}/${count}，超过 2%，请检查原始数据和解析`);
}
assert.throws(()=>checkMissingGrades(1,49),/超过 2%/);
checkMissingGrades(1,50);
// An incognito window in desktop Chrome cannot store a larger script, so the worker never registers.
function checkWorkerSize(file,size = statSync(file).size) {
  const limit = 6553600;
  assert.ok(size<=limit,`${file} 有 ${size} 字节，超过 ${limit}。电脑 Chrome 的无痕窗口存不下更大的脚本，离线功能会装不上。请先确认 scripts/build-shell.mjs 仍把 index.html 压缩后再放进脚本；还是超，就精简这个区的说明和步道，或把它拆成两个区，再重新生成`);
}
assert.throws(()=>checkWorkerSize('sw.js',6553601),/无痕窗口存不下.*拆成两个区/);
checkWorkerSize('sw.js',6553600);

// Text copied from other sites stays out of the repo and the app. Our own notes sit under `note`.
const copiedFields = ['desc','loc','pro','get'];
function checkCopiedText(id,data,sources) {
  const fix = `。这是照搬来的整段原文，不入库也不进页面。请从来源里删掉这个字段，只留事实，说明用自己的话写进 areas/${id}/text/，再运行 python3 tools/build_area.py ${id}`;
  const label = value => typeof value === 'string' ? value : value?.zh || value?.en || '';
  for (const c of data.crags) for (const item of [c,...c.sectors,...c.sectors.flatMap(s=>s.routes)]) {
    const field = copiedFields.find(key=>key in item);
    if (field) assert.fail(`areas/${id}/data.js 中 ${item.id ?? c.key} ${label(item.name ?? item.n)} 带有 ${field}${fix}`);
  }
  for (const [file,text] of sources) {
    const at = text.search(/"sections"\s*:/);
    if (at >= 0) assert.fail(`areas/${id}/data-src/${file} 第 ${text.slice(0,at).split('\n').length} 行带有 sections${fix}`);
  }
}
function checkCopiedTextGuard() {
  const sample = () => ({crags:[{key:'wall',name:'Wall',sectors:[{id:'1',name:'Left',note:{note:'自写'},
    routes:[{id:'2',n:'Route',note:{loc:'自写'}}]}]}]});
  checkCopiedText('test',sample(),[['mp.json','{"name":"sections"}']]);
  for (const key of copiedFields) for (const [name,pick] of [['wall Wall',d=>d.crags[0]],
    ['1 Left',d=>d.crags[0].sectors[0]],['2 Route',d=>d.crags[0].sectors[0].routes[0]]]) {
    const data = sample();
    pick(data)[key] = '';
    assert.throws(()=>checkCopiedText('test',data,[]),new RegExp(`data.js 中 ${name} 带有 ${key}。.*areas/test/text/`));
  }
  for (const [sectorName,expected] of [[{zh:'左段',en:'Left'},'左段'],[{en:'Right Only'},'Right Only']]) {
    const data = sample();
    data.crags[0].sectors[0].name = sectorName;
    data.crags[0].sectors[0].desc = '';
    assert.throws(()=>checkCopiedText('test',data,[]),error=>
      error.message.includes(`data.js 中 1 ${expected} 带有 desc。`) &&
      !error.message.includes('[object Object]') &&
      error.message.includes('areas/test/text/'));
  }
  assert.throws(()=>checkCopiedText('test',sample(),[['mp.json','{\n "sections" : {}}']]),/mp\.json 第 2 行带有 sections。/);
}
checkCopiedTextGuard();

// Nothing checks a file the generator never reads, so copied text could sit in it unnoticed.
function checkSourceFiles(id,files,legacy = {}) {
  const known = ['mp.json',...legacy.extra ?? [],...legacy.photos ? [legacy.photos] : [],'osm.json','roads.json'];
  const extra = files.filter(file=>!known.includes(file)).map(file=>`areas/${id}/data-src/${file}`);
  assert.ok(!extra.length,`仓库里多出 ${extra.join('、')}。data-src/ 只放生成器会读的 JSON（${known.join('、')}），别的文件没有检查会看，照搬来的原文会混进来。请运行 git rm --cached ${extra.join(' ')} 移出仓库，事实并进 mp.json，说明用自己的话写进 areas/${id}/text/`);
}
const needsWorktree = '检查只看 git 跟踪的文件，要在仓库的工作树里运行。可用 git clone <仓库> <新目录>，或在仓库里用 git worktree add <新目录> <分支> 得到一份，再到新目录里运行';
// A working checkout also holds page caches and access notes that git ignores.
function trackedSources(id,root = '.') {
  try {
    return execFileSync('git',['ls-files','-z'],{cwd:join(root,'areas',id,'data-src'),encoding:'utf8',stdio:'pipe',
      env:{...process.env,LC_ALL:'C'}}).split('\0').filter(Boolean);
  } catch (error) {
    if (!/not a git repository/.test(error.stderr)) throw error;
    throw Error(needsWorktree);
  }
}
const copiedSources = (id,root = '.') => trackedSources(id,root).filter(file=>file.endsWith('.json'))
  .map(file=>[file,readFileSync(join(root,'areas',id,'data-src',file),'utf8')]);
function checkSourceFilesGuard() {
  const legacy = {extra:['mp_more.json'],photos:'photos.json'}, base = ['mp.json','osm.json','roads.json'];
  checkSourceFiles('test',base);
  checkSourceFiles('test',[...base,'mp_more.json','photos.json'],legacy);
  for (const [file,config] of [['openbeta.json',legacy],['access.json',legacy],['notes.txt',legacy],['old/mp.json',legacy],
    ['mp_more.json',{photos:'photos.json'}],['photos.json',{extra:['mp_more.json']}],['photos.json',undefined]]) {
    assert.throws(()=>checkSourceFiles('test',[...base,file],config),error=>
      error.message.startsWith(`仓库里多出 areas/test/data-src/${file}。`) && error.message.includes('没有检查会看') &&
      error.message.includes(`git rm --cached areas/test/data-src/${file} `),file);
  }
  const repo = mkdtempSync(join(tmpdir(),'data-src-')), dir = join(repo,'areas/test/data-src');
  try {
    mkdirSync(join(dir,'cache'),{recursive:true});
    cpSync('.gitignore',join(repo,'.gitignore'));
    for (const file of ['mp.json','openbeta.json','access.json','cache/1.html']) writeFileSync(join(dir,file),'{}');
    assert.throws(()=>trackedSources('test',repo),{message:needsWorktree});
    execFileSync('git',['init','-q'],{cwd:repo});
    execFileSync('git',['add','.'],{cwd:repo});
    writeFileSync(join(dir,'draft.json'),'{"sections":{}}');
    assert.deepEqual(trackedSources('test',repo),['mp.json','openbeta.json'],'只看 git 跟踪的文件');
    assert.deepEqual(copiedSources('test',repo),[['mp.json','{}'],['openbeta.json','{}']],'没入库的本地文件不算');
  } finally { rmSync(repo,{recursive:true,force:true}); }
}
checkSourceFilesGuard();

// The page starts a new line at every circled number, so one inside a sentence cuts it in two.
function inlineSteps(id,{crags,zones,info,reminder,drive}) {
  const found = [];
  const scan = (where,value,lang = '中文') => {
    if (typeof value === 'string') {
      const steps = value.match(/(?<=.)[①-⑳]/g);
      if (steps) found.push(`${where}（${lang}）${steps.join('')}`);
    } else for (const [key,item] of Object.entries(value ?? {}))
      scan(key==='zh' || key==='en' ? where : where+' '+(Array.isArray(value) ? `第 ${+key+1} 项` : key),item,key==='en' ? '英文' : lang);
  };
  scan(id+' 出行说明',{zones,info,reminder,drive});
  for (const {sectors,...crag} of crags) {
    scan(`${id} 岩壁 ${crag.key} ${crag.name}`,crag);
    for (const {routes,...sector} of sectors) {
      const sectorName = typeof sector.name === 'string' ? sector.name : sector.name?.zh || sector.name?.en || '';
      scan(`${id} 分区 ${sector.id} ${sectorName}`,sector.note);
      for (const r of routes) scan(`${id} 线路 ${r.id} ${r.n}`,r.note);
    }
  }
  return found;
}
function checkStepNumbers(found) {
  assert.ok(!found.length,`圈号不在行首：${found.join('、')}。页面会在每个圈号前自动换行，写在句子中间会把句子切断。请把引用改成“第 3 步”／“step 3”，步骤编号另起一行，再重新生成`);
}
function checkStepNumbersGuard() {
  const text = () => ({zh:'先到崖顶。\n① 往左走\n② 照第 1 步退回',en:'① Go left\n② Back off as in step 1'});
  const sample = () => ({zones:[{key:'lot',note:text()}],info:{sections:[{items:[{t:text()}]}]},reminder:text(),drive:{card:[]},
    crags:[{key:'wall',name:'Wall',zh:'墙',way:text(),sectors:[{id:'1',name:'Left',note:{note:text()},
      routes:[{id:'2',n:'Route',note:{descent:text(),pitches:[{t:text()}]}}]}]}]});
  checkStepNumbers(inlineSteps('test',sample()));
  for (const [where,pick] of [['出行说明 zones 第 1 项 note',d=>d.zones[0].note],['出行说明 reminder',d=>d.reminder],
    ['出行说明 info sections 第 1 项 items 第 1 项 t',d=>d.info.sections[0].items[0].t],['岩壁 wall Wall way',d=>d.crags[0].way],
    ['分区 1 Left note',d=>d.crags[0].sectors[0].note.note],['线路 2 Route descent',d=>d.crags[0].sectors[0].routes[0].note.descent],
    ['线路 2 Route pitches 第 1 项 t',d=>d.crags[0].sectors[0].routes[0].note.pitches[0].t]])
    for (const [lang,label,line] of [['zh','中文','\n照③走'],['en','英文','\nThen as in ③.']]) {
      const data = sample();
      pick(data)[lang] += line;
      assert.throws(()=>checkStepNumbers(inlineSteps('test',data)),error=>
        error.message.includes(`test ${where}（${label}）③。`) && /“第 3 步”／“step 3”/.test(error.message),where);
    }
}
checkStepNumbersGuard();

// Every entry in src must be a non-empty HTTPS URL so route, crag, zone, info, and drive references never break.
function badSourceUrls(id,data) {
  const found = [], checked = new Set();
  const valid = value => {
    if (typeof value !== 'string' || !value.startsWith('https://') || /\s/.test(value)) return false;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && Boolean(url.hostname);
    } catch { return false; }
  };
  const label = value => typeof value === 'string' ? value : value?.zh || value?.en || '';
  const list = value => Array.isArray(value) ? value : [];
  const scan = (where,obj,path) => {
    if (!obj || typeof obj !== 'object' || !Object.hasOwn(obj,'src')) return;
    checked.add(path);
    if (!Array.isArray(obj.src)) { found.push({kind:'invalid',text:`${where} src 不是数组（${JSON.stringify(obj.src)}）`}); return; }
    for (const [i,item] of obj.src.entries())
      if (!valid(item)) found.push({kind:'invalid',text:`${where} src 第 ${i+1} 项（${JSON.stringify(item)}）`});
  };
  for (const [i,crag] of list(data?.crags).entries()) {
    scan(`${id} 岩壁 ${crag?.key} ${crag?.name}`,crag,`crags[${i}].src`);
    for (const [j,sector] of list(crag?.sectors).entries()) {
      scan(`${id} 分区 ${sector?.id} ${label(sector?.name)}`,sector?.note,`crags[${i}].sectors[${j}].note.src`);
      for (const [k,r] of list(sector?.routes).entries())
        scan(`${id} 线路 ${r?.id} ${r?.n}`,r?.note,`crags[${i}].sectors[${j}].routes[${k}].note.src`);
    }
  }
  for (const [i,zone] of list(data?.zones).entries()) {
    const name = label(zone?.name);
    scan(`${id} 停车点 ${zone?.key ?? zone?.id}${name ? ' ' + name : ''}`,zone,`zones[${i}].src`);
  }
  for (const [i,section] of list(data?.info?.sections).entries()) {
    scan(`${id} 须知 第 ${i+1} 节`,section,`info.sections[${i}].src`);
    for (const [j,item] of list(section?.items).entries())
      scan(`${id} 须知 第 ${i+1} 节 第 ${j+1} 项`,item,`info.sections[${i}].items[${j}].src`);
  }
  for (const [i,card] of list(data?.drive?.card).entries())
    scan(`${id} 行车卡片 第 ${i+1} 项`,card,`drive.card[${i}].src`);
  // Every src field in data.js holds source URLs (photos use u, tile sources use url), so any unvisited src is a missed category.
  const walk = (value,path) => {
    if (Array.isArray(value)) {
      for (const [i,item] of value.entries()) walk(item,`${path}[${i}]`);
    } else if (value && typeof value === 'object') {
      for (const [key,item] of Object.entries(value)) {
        const next = path ? `${path}.${key}` : key;
        if (key === 'src' && !checked.has(next))
          found.push({kind:'unchecked',text:`${id} ${next}`});
        walk(item,next);
      }
    }
  };
  walk(data,'');
  return found;
}
function checkSourceUrls(found) {
  const invalid = found.filter(item=>item.kind==='invalid').map(item=>item.text);
  const unchecked = found.filter(item=>item.kind==='unchecked').map(item=>item.text);
  const lines = [];
  if (invalid.length)
    lines.push(`来源网址无效：${invalid.join('、')}。src 每一项都必须是 https:// 开头的非空网址，请修改后重新生成`);
  if (unchecked.length)
    lines.push(`来源网址位置未被检查：${unchecked.join('、')}。请把这一类加进 badSourceUrls`);
  assert.ok(!lines.length,lines.join('\n'));
}
function checkSourceUrlsGuard() {
  const sample = () => ({
    crags:[{key:'wall',name:'Wall',src:['https://example.org/wall'],
      sectors:[{id:'1',name:'Left',note:{src:['https://example.org/sector']},
        routes:[{id:'2',n:'Route',note:{src:['https://example.org/route']}}]}]}],
    zones:[
      {key:'lot',name:{zh:'峡谷停车点',en:'Canyon lot'},src:['https://example.org/zone']},
      {key:'plain',name:'Plain lot',src:['https://example.org/plain']},
      {id:'z1',name:{en:'North lot'},src:['https://example.org/z1']},
      {key:'empty',name:{zh:'空来源停车点',en:'Empty lot'},src:[]},
      {key:'none',name:{zh:'无来源停车点',en:'No source lot'}},
    ],
    info:{sections:[{title:'须知',src:['https://example.org/section'],
      items:[{t:'条目',src:['https://example.org/item']},'纯文本',{t:'无来源',src:[]}]}]},
    drive:{card:[{style:'way',text:'路线',src:['https://example.org/card']},{style:'warn',text:'无来源',src:[]}]},
  });
  checkSourceUrls(badSourceUrls('test',sample()));
  for (const [where,pick] of [['岩壁 wall Wall',d=>d.crags[0]],['分区 1 Left',d=>d.crags[0].sectors[0].note],
    ['线路 2 Route',d=>d.crags[0].sectors[0].routes[0].note],['停车点 lot 峡谷停车点',d=>d.zones[0]],
    ['停车点 plain Plain lot',d=>d.zones[1]],['停车点 z1 North lot',d=>d.zones[2]],
    ['须知 第 1 节',d=>d.info.sections[0]],['须知 第 1 节 第 1 项',d=>d.info.sections[0].items[0]],
    ['行车卡片 第 1 项',d=>d.drive.card[0]]]) {
    const empty = sample();
    pick(empty).src = [];
    checkSourceUrls(badSourceUrls('test',empty));
    for (const bad of ['','   ','http://example.org/','https://','example.org',null]) {
      const data = sample();
      pick(data).src.push(bad);
      assert.throws(()=>checkSourceUrls(badSourceUrls('test',data)),error=>
        error.message.includes(`test ${where} src 第 2 项（${JSON.stringify(bad)}）`) &&
        error.message.includes('src 每一项都必须是 https:// 开头的非空网址，请修改后重新生成') &&
        !error.message.includes('请把这一类加进 badSourceUrls') &&
        !error.message.includes('说明文件'),`${where} ${bad}`);
    }
    const nonArray = sample();
    pick(nonArray).src = 'https://example.org/';
    assert.throws(()=>checkSourceUrls(badSourceUrls('test',nonArray)),error=>
      error.message.includes(`test ${where} src 不是数组`) &&
      error.message.includes('src 每一项都必须是 https:// 开头的非空网址，请修改后重新生成') &&
      !error.message.includes('请把这一类加进 badSourceUrls') &&
      !error.message.includes('说明文件'),where);
  }
  for (const [path,inject] of [
    ['marks[0].src',d=>{ d.marks = [{key:'gate',src:['https://example.org/mark']}]; }],
    ['zones[0].note.src',d=>{ d.zones[0].note = {src:['https://example.org/zone-note']}; }],
    ['crags[0].sectors[0].src',d=>{ d.crags[0].sectors[0].src = ['https://example.org/sector-direct']; }],
    ['extra.src',d=>{ d.extra = {src:[]}; }],
    ['src',d=>{ d.src = ['https://example.org/root']; }],
  ]) {
    const data = sample();
    inject(data);
    assert.throws(()=>checkSourceUrls(badSourceUrls('test',data)),error=>
      error.message.includes(`test ${path}`) &&
      error.message.includes('请把这一类加进 badSourceUrls') &&
      !error.message.includes('https://') &&
      !error.message.includes('请修改后重新生成') &&
      !error.message.includes('说明文件'),path);
  }
  const both = sample();
  both.zones[0].src.push('http://example.org/');
  both.marks = [{key:'gate',src:['https://example.org/mark']}];
  assert.throws(()=>checkSourceUrls(badSourceUrls('test',both)),error=>{
    const parts = error.message.split('\n');
    return parts.length === 2 &&
      parts[0].includes('test 停车点 lot 峡谷停车点 src 第 2 项（"http://example.org/"）') &&
      parts[0].includes('src 每一项都必须是 https:// 开头的非空网址，请修改后重新生成') &&
      !parts[0].includes('请把这一类加进 badSourceUrls') &&
      !parts[0].includes('说明文件') &&
      parts[1].includes('test marks[0].src') &&
      parts[1].includes('请把这一类加进 badSourceUrls') &&
      !parts[1].includes('https://') &&
      !parts[1].includes('请修改后重新生成') &&
      !parts[1].includes('说明文件');
  },'both invalid and unchecked');
}
checkSourceUrlsGuard();

const ids = areaIds();
assert.ok(ids.includes('redrock'));
assert.ok(trackedSources('redrock').includes('mp.json'),'git 没有列出 data-src/ 里的文件。'+needsWorktree);
const steps = [], badSources = [];
for (const id of ids) {
  const data = JSON.parse(readFileSync(join('areas',id,'data.js'),'utf8').slice(12,-1));
  checkSourceFiles(id,trackedSources(id),JSON.parse(readFileSync(join('areas',id,'area.json'),'utf8')).legacy);
  checkCopiedText(id,data,copiedSources(id));
  steps.push(...inlineSteps(id,data));
  badSources.push(...badSourceUrls(id,data));
}
checkStepNumbers(steps);
checkSourceUrls(badSources);
const prefixes = ids.map(id => JSON.parse(readFileSync(join('areas',id,'data.js'),'utf8').slice(12,-1)).cachePrefix);
for (const path of ['site','site/redrock','site/new/child','site/../site/other']) assert.throws(()=>legacyDirectory(path),/--legacy/);
assert.equal(new Set(prefixes).size, ids.length);
const areas = [];
for (const id of ids) areas.push(await checkArea(id, 'areas', 'site'));
const homePage = readFileSync('site/index.html','utf8');
checkHome(homePage,areas,'areas');
const series = ['redrock','zion','moab','moes-valley'].map(id=>areas.find(a=>a.id===id));
assert.deepEqual(series.map(a=>a.order),[1,2,3,4]);
const unsorted = series.map((a,i)=>({...a,order:[undefined,0,0,undefined][i]}));
checkHome(buildHome(unsorted,'areas'),unsorted,'areas');
function checkHomeOrder() {
  const dir = mkdtempSync(join(tmpdir(),'home-order-'));
  const compare = String.prototype.localeCompare;
  try {
    const tie = ['aa','a-b'].map(id=>({...series[0],id,order:0}));
    for (const {id} of tie) symlinkSync(join(process.cwd(),'areas','zion'),join(dir,id));
    String.prototype.localeCompare = function(other) { return compare.call(this,other,'th'); };
    const page = buildHome(tie,dir);
    assert.ok(page.indexOf('href="./a-b/"') < page.indexOf('href="./aa/"'));
    checkHome(page,tie,dir);
    for (const order of [0.5,-1000001,1000001,null])
      assert.throws(()=>buildHome([{...tie[0],order}],dir),/order/);
  } finally {
    String.prototype.localeCompare = compare;
    rmSync(dir,{recursive:true,force:true});
  }
}
checkHomeOrder();
// CI rebuilds on another machine, where gzip turns the same page into other bytes.
function checkPackedPage() {
  const tmp = mkdtempSync(join(tmpdir(),'packed-page-')), root = join(tmp,'areas'), site = join(tmp,'site');
  const file = join(site,'zion','sw.js'), data = join(root,'zion','data.js');
  const build = () => {
    writeSite(root,site);
    const worker = readFileSync(file,'utf8');
    assert.ok(gunzipSync(Buffer.from(packedPage(worker),'base64')).equals(readFileSync(join(site,'zion','index.html'))),
      '离线脚本里的启动页解压后要和 index.html 相同');
    return worker;
  };
  try {
    for (const name of ['data.js','icon-180.png','icon-512.png']) cpSync(join('areas','zion',name),join(root,'zion',name));
    const first = build(), packed = packedPage(first);
    const other = first.replace(packed,gzipSync(gunzipSync(Buffer.from(packed,'base64')),{level:1}).toString('base64'));
    assert.ok(other!==first);
    writeFileSync(file,other);
    assert.ok(build()===other,'页面没变，重新生成却换了离线脚本里的压缩数据。持续集成在另一台机器上重新生成会对不上，请检查 scripts/build-shell.mjs 的 packPage()');
    writeFileSync(data,readFileSync(data,'utf8').replace(/"built":"[^"]+"/,'"built":"2000-01-01"'));
    assert.ok(build()!==other,'页面变了，离线脚本要跟着变');
    writeFileSync(file,other.replace(packedPage(other),'AAAA'));
    build();
  } finally { rmSync(tmp,{recursive:true,force:true}); }
}
checkPackedPage();
await withFixture(async (id,root,site)=>{
  const data = await checkArea(id,root,site);
  checkHome(readFileSync(join(site,'index.html'),'utf8'),[data],root);
});

const legacyDir = mkdtempSync(join(tmpdir(),'legacy-map-'));
try {
  execFileSync(process.execPath,['scripts/build-shell.mjs','--legacy','redrock','--out',legacyDir]);
  const { output, data } = buildShell('redrock',undefined,true);
  assert.deepEqual(readdirSync(legacyDir).sort(), ['icon-180.png','icon-512.png','index.html','manifest.json','sw.js']);
  for (const [name,bytes] of Object.entries(output)) assert.ok(bytes.equals(readFileSync(join(legacyDir,name))));
  checkWorkerSize(join(legacyDir,'sw.js'));
  const page = output['index.html'];
  const {body,close} = inspectShell(page,true).assets.get('data.js');
  const win = {};
  new Function('window',page.subarray(body,close).toString())(win);
  assert.deepEqual(win.DATA,{...areas.find(d => d.id === 'redrock'),cachePrefix:'rr',v5:'rr-shell-v5'});
  await checkWorker(legacyDir+'/',data,prefixes);
  console.log('legacy redrock ok');
} finally { rmSync(legacyDir,{recursive:true,force:true}); }

await checkMoabParking();
await checkLayout();

function checkGeneratedUrls(value, key = '') {
  if (Array.isArray(value)) {
    for (const item of value) checkGeneratedUrls(item, key);
  } else if (value && typeof value === 'object') {
    for (const [name, item] of Object.entries(value)) checkGeneratedUrls(item, name);
  } else if (key === 'url' || key === 'u' || (key === 'src' && value) ||
             (typeof value === 'string' && /^(?:https?:)?\/\//i.test(value))) {
    const url = new URL(value);
    assert.equal(url.protocol, 'https:', value);
  }
}

async function checkArea(id, root, site) {
  const dir = site + '/' + id + '/';
  const cfg = JSON.parse(readFileSync(root + '/' + id + '/area.json'));
  const checks = cfg.checks ?? {};
  if (id === 'redrock') {
    for (const k of ['rope', 'boulder', 'zones', 'minRoutes', 'minProblems', 'maxApproach', 'minDrivePoints'])
      assert.ok(Number.isInteger(checks[k]), '请保留原区域的数量和距离检查 ' + k);
    assert.ok(cfg.zones.every(z => z.bounds), '请保留每个停车点的坐标范围检查');
  }
  execFileSync(process.execPath, ['--check', dir + 'sw.js']);
  const published = readFileSync(dir + 'index.html');
  const { assets, parents } = inspectShell(published, true);
  const content = file => {
    const el = assets.get(file);
    return published.subarray(el.body, el.close).toString();
  };
  const app = content('app.js'), css = content('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const { output, data } = buildShell(id, root, false, site);
  for (const [file, bytes] of Object.entries(output))
    assert.ok(bytes.equals(readFileSync(dir + file)), dir + file + ' 与源文件不一致。请运行 node scripts/build-shell.mjs');
  checkWorkerSize(dir + 'sw.js');
  const sw = readFileSync(dir + 'sw.js', 'utf8');
  const window = {};
  new Function('window', content('data.js'))(window);
  const D = window.DATA;
  assert.deepEqual(D, data);
  checkGeneratedUrls(D);
  assert.equal(D.id, id);
  const cragConfigs = new Map(JSON.parse(readFileSync(root + '/' + id + '/crags.json')).map(c => [c.key, c]));
  assert.equal(D.crags.length, cragConfigs.size);
  assert.deepEqual(D.name, cfg.name);
  assert.equal(D.order,cfg.order);
  assert.deepEqual(D.place,cfg.place);
  assert.ok(!("size" in D.info));
  assert.equal(D.built, cfg.built);
  assert.equal(parents.place,'top');
  assert.equal(parents.openInfo,'top');
  assert.ok(!('tabs' in parents) && !('chips' in parents) && !published.includes('data-view="'));
  assert.deepEqual(D.zones.map(z => z.key), cfg.zones.map(z => z.key));
  for (const k of ['rope', 'boulder']) {
    const count = D.crags.filter(c => c.kind === k).length;
    if (checks[k] != null) assert.equal(count, checks[k], k + ' 数量不对');
  }
  assert.equal(new Set(D.crags.map(c => c.key)).size, D.crags.length, '岩壁 key 重复');
  const cragSecIds = D.crags.flatMap(c => {
    const ids = c.sectors.map(s => s.id), unique = [...new Set(ids)];
    const split = cragConfigs.get(c.key)?.split;
    assert.ok(!('split' in c), c.key + ' 生成数据不应保留 split');
    if (split) {
      assert.equal(ids.length, split.length, c.key + ' 切段数与 split 不一致');
      assert.equal(unique.length, 1, c.key + ' 切段后各段应共用原分区编号');
    } else {
      assert.equal(unique.length, ids.length, c.key + ' 同一岩壁下分区编号重复');
    }
    return unique;
  });
  assert.equal(new Set(cragSecIds).size, cragSecIds.length, '同一个分区出现在两个岩壁下（比如 The Rift 和 Upper Rift）');
  assert.equal(D.zones.length, checks.zones ?? cfg.zones.length);
  const zones = new Map(D.zones.map(z => [z.key, z]));
  assert.equal(zones.size, D.zones.length);
  for (const zone of zones.values()) {
    const kinds = new Set(D.crags.filter(c => c.zone === zone.key).map(c => c.kind));
    assert.equal(zone.kind, kinds.size === 2 ? 'mixed' : [...kinds][0],zone.key);
  }
  const legs = cfg.drive.legs ?? cfg.zones;
  assert.equal(Object.keys(D.drive.legs).length, legs.length);
  for (const { key } of legs) assert.ok(D.drive.legs[key]?.line.length >= (checks.minDrivePoints ?? 2), '缺开车路线 ' + key);
  for (const group of D.drive.arrows) {
    assert.ok(group.spacing > 0);
    for (const k of group.legs) assert.ok(D.drive.legs[k]);
  }
  assert.deepEqual(D.offline.boxes.big, cfg.map.bounds);
  if (cfg.offline?.plan) assert.deepEqual(D.offline.plan, cfg.offline.plan);
  assert.equal(D.map.minZoom, cfg.map.minZoom ?? 10);
  assert.ok(D.map.minZoom >= 0 && D.map.minZoom <= 10);
  const manifest = JSON.parse(readFileSync(dir + 'manifest.json'));
  const plain = value => typeof value === "string" ? value : value.zh || value.en;
  assert.equal(manifest.name, plain(D.title));
  assert.equal(manifest.short_name, plain(D.name));
  assert.equal(manifest.theme_color, D.theme);
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.ok(D.offline.plan.length);
  for (const [src, box, first, last] of D.offline.plan) {
    const [s, w, n, e] = D.offline.boxes[box];
    assert.ok([s, w, n, e].every(Number.isFinite) && s < n && w < e);
    assert.ok(first >= D.map.minZoom && first <= last && last <= D.sources[src].maxZoom);
  }
  const gradeNum = g => { const m = /^5\.(\d+)([a-d])?(?:\/([a-d]))?([+-])?/.exec(g || ''); if (!m) return null; const n = +m[1]; if (n < 10) return n + (m[4] === '+' ? 0.5 : 0); const l = m[3] || m[2]; return n + (l ? 'abcd'.indexOf(l) : m[4] === '+' ? 3 : m[4] === '-' ? 0 : 1) / 4; };
  let total = 0, btotal = 0, problems = 0, missing = 0;
  for (const c of D.crags) {
    const boulder = c.kind === 'boulder';
    const zone = zones.get(c.zone);
    assert.ok(zone && (zone.kind === 'mixed' || zone.kind === c.kind), c.key + ' 停车点不对');
    assert.ok(plain(c.way) && plain(c.walk) && (boulder || plain(c.sun)), c.key + ' 缺走法');
    for (const walk of typeof c.walk === 'string' ? [c.walk] : Object.values(c.walk).filter(Boolean))
      assert.match(walk,/^(?:(?:约 )?\d+(?:–\d+)? 分钟|(?:about )?\d+(?:–\d+)? min\b)/,c.key + ' 步行时间格式错误');
    const {trail,trail_m,off,off_m} = c.approach;
    if (trail.length) {
      assert.deepEqual(c.approach.start,[[zone.lng,zone.lat],trail[0]]);
      assert.equal(c.approach.start_m+c.approach.end_m,off_m);
      assert.deepEqual(off[0],trail.at(-1));
    }
    assert.ok(trail.length >= 2 || (!trail.length && trail_m === 0 && off.length === 2), c.key + ' 缺进山路线');
    assert.ok(c.offOk === true || off_m <= (zone.maxOff ?? checks.maxOff ?? 400), c.key + ' 离路过远');
    const [south, west, north, east] = zone.bounds ?? cfg.map.bounds;
    assert.ok(c.lat > south && c.lat < north && c.lng > west && c.lng < east, c.key + ' 坐标不在停车点范围');
    assert.ok(c.approach.trail_m + c.approach.off_m < (zone.maxApproach ?? checks.maxApproach ?? 10000), c.key + ' 进山路线长得不合理，多半是停车点配错了');
    for (const s of c.sectors) for (const r of s.routes) {
      assert.ok(['sport', 'trad', 'mixed', 'tr', 'boulder', 'aid', 'other'].includes(r.k));
      assert.ok(['', 'PG13', 'R', 'X'].includes(r.x));
      if (boulder) assert.equal(r.k, 'boulder');
      if (r.k === 'boulder') {
        problems++;
        if (boulder) btotal++; else total++; // minRoutes counts every entry on a rope crag.
        assert.ok(/^Boulder/.test(r.type || ''), `${r.n} 不是抱石线`);
        if (r.g === '') {
          missing++;
          assert.equal(r.vn,null);
        } else assert.ok(Number.isInteger(r.vn) && r.vn >= 0 && r.vn <= 17, `${r.n} ${r.g} 读不出 V 级`);
        const m = /^V(\d+)(?:-(\d+))?/.exec(r.g); if (m) assert.equal(r.vn, +(m[2] || m[1]), `${r.n} ${r.g} 的 V 级要取较难的一端`);
        assert.equal(r.tier, null, '抱石线不在数据里定高亮');
        continue;
      }
      total++;
      // 运动攀的高亮也由页面按“我的运动攀上限”现算；数据里只标不是纯运动攀的原因（ns），纯运动攀 ns 为空
      assert.equal(r.tier, null, '运动攀线不在数据里定高亮');
      const pure = /\bSport\b/.test(r.type || '') && !/Trad/.test(r.type || '');
      assert.equal(r.ns === '', pure, `${r.n}（${r.type}）的 ns 和线路类型对不上`);
      if (pure && gradeNum(r.g) !== null) assert.equal(r.gn, gradeNum(r.g), `${r.n} ${r.g} 的难度数字不对`);
    }
  }
  checkMissingGrades(missing,problems);
  assert.ok(total >= (checks.minRoutes ?? (D.crags.some(c => c.kind === 'rope') ? 1 : 0)), '线路数量异常：' + total);
  assert.ok(btotal >= (checks.minProblems ?? (D.crags.some(c => c.kind === 'boulder') ? 1 : 0)), '抱石线数量异常：' + btotal);
  const workerLogic = sw.split('\nfunction bundledFiles()')[0];
  assert.doesNotMatch(workerLogic, /\bV5\b|rr-(?:shell|data)-/, '系列离线脚本不能带旧网址迁移代码');
  const hosts = {sat:'server.arcgisonline.com',topo:'basemap.nationalmap.gov',dem:'s3.amazonaws.com'};
  for (const k in hosts) {
    if (cfg.sources?.[k]?.url) hosts[k] = new URL(cfg.sources[k].url).hostname;
    assert.equal(new URL(D.sources[k].url).hostname,hosts[k]);
  }
  const photoHosts = D.crags.flatMap(c => {
    const photos = [c,...c.sectors,...c.sectors.flatMap(s=>s.routes)].flatMap(item=>item.ph);
    for (const photo of photos) assert.deepEqual(Object.keys(photo),['u'],c.key+' 照片只输出网址');
    return photos.map(p=>new URL(p.u).hostname);
  });
  assert.deepEqual(new Set(JSON.parse(workerLogic.match(/^const DATA_HOSTS = (.*);$/m)[1])),
    new Set([...Object.values(hosts),...photoHosts]));
  assert.equal(D.cachePrefix,'cm-' + id);
  assert.equal(D.v5,null);
  assert.ok(app.includes("TILE_CACHE = D.cachePrefix + '-data-v1'") &&
    workerLogic.includes('const PREFIX = ' + JSON.stringify(D.cachePrefix)) &&
    workerLogic.includes("DATA = PREFIX + '-data-v1'"), '页面和离线脚本的缓存名必须一致');
  for (const key of ['cm-cap-sport', 'cm-cap-trad', 'cm-cap-boulder', 'cm-cf', 'cm-mp', 'rr-scap', 'rr-vcap', 'rr-mp', 'rr-cf'])
    assert.ok(app.includes("'" + key + "'"), '缺少偏好存储键 ' + key);
  // Run the actual pre-map model and home renderer, without duplicating filter logic.
  const model = new Function('window','localStorage','document',
    app.slice(0,app.indexOf('/* ---------------- map ----------------')) +
    app.slice(app.indexOf('const NUM ='),app.indexOf('// A tapped dot')) +
    app.slice(app.indexOf('const GROUP_AFTER ='),app.indexOf('const lots =')) +
    app.slice(app.indexOf('const button ='),app.indexOf('function renderCard(')) +
    app.slice(app.indexOf('let draft;'),app.indexOf('function changeFilters(')) +
    app.slice(app.indexOf('const choices ='),app.indexOf("$('#apply').onclick")) +
    app.slice(app.indexOf('const photos = list'),app.indexOf('function showRoute(')) +
    app.slice(app.indexOf('function progress('),app.indexOf('async function checkOffline(')) +
    app.slice(app.indexOf('function category('),app.indexOf('function showPage(')) +
    'window.result = { D, progress, category, matchCount, grouped, filters, defaults, classify, shown, visible, applyCap, S, I18N, home, openGroups, moreRoutes, tileUrls, offlineSize, photoUrls, parking, crag, routeCard, routeBody, filterNotice, displayChoices, options() { draft = filters; renderOptions(); return $(\'#options\').innerHTML; } }; })();');
  function load(values = {}, data = D) {
    const win = { DATA:structuredClone(data), navigator:{language:'zh-CN'} };
    const nodes = new Map();
    const document = {querySelector(key) {
      if (!nodes.has(key)) nodes.set(key,{hidden:true,querySelector:this.querySelector});
      return nodes.get(key);
    }};
    model(win, { getItem: key => values[key] ?? null },document);
    return win.result;
  }
  const preferences = values => {
    const {s,t,b,show,mp} = load(values).filters;
    return [s,t,b,show,mp];
  };
  const old = { 'rr-scap':'8','rr-vcap':'2','rr-cf':'all','rr-mp':'off' };
  assert.deepEqual(preferences(old),[8,-1,2,'all','off']);
  assert.deepEqual(preferences({...old,'cm-cap-sport':'0','cm-cap-trad':'3',
    'cm-cap-boulder':'5','cm-cf':'can','cm-mp':'only'}),[0,3,5,'can','only']);
  for (const bad of ['1.5','',' ','NaN','99','-2','0x1','1e0']) {
    const invalid = {'cm-cap-sport':bad,'cm-cap-trad':bad,'cm-cap-boulder':bad,'cm-cf':bad,'cm-mp':bad,'cm-types':bad};
    assert.deepEqual(preferences({...old,...invalid}),[8,-1,2,'all','off']);
    assert.deepEqual(preferences({...invalid,...Object.fromEntries(Object.keys(old).map(k=>[k,bad]))}),[6,-1,4,'pick','on']);
    assert.deepEqual(load(invalid).filters.types,['sport','trad']);
  }
  assert.deepEqual(load({'cm-types':'none'}).filters.types,[]);
  assert.deepEqual(load({'cm-types':'tr,sport'}).filters.types,['tr','sport']);
  const { classify, defaults, shown, visible, S, I18N, home } = load();
  const { zh,en } = I18N;
  assert.equal(load({'cm-boulder':'invalid'}).filters.boulder,'on');
  const off=load({'cm-boulder':'off'});
  assert.equal(off.filters.boulder,'off');
  for(const c of off.D.crags) for(const r of c.sectors.flatMap(s=>s.routes).filter(r=>r.k==='boulder')) {
    const pure=off.D.zones.find(z=>z.key===c.zone).kind==='boulder';
    assert.equal(r.why==='类型没选',!pure,c.key);
  }
  assert.equal(en.unsetSummary,'Trad not set');
  assert.doesNotMatch(JSON.stringify(I18N),/其它|） · |\. · /);
  assert.equal(zh.wallLink,'在 Mountain Project 上看这面岩壁 ↗（需联网）');
  assert.equal(zh.photoRule,'预存全部照片。');
  assert.equal(en.photoRule,'Includes all photos.');
  assert.ok(!('bPhotos' in zh) && !('rPhotos' in zh) && !('bPhotos' in en) && !('rPhotos' in en));
  for (const k of ['sport','boulder']) {
    const rs=Array.from({length:7},()=>({k,tier:'out'}));
    assert.ok(load({'cm-lang':'en'}).moreRoutes(rs).includes('Show all 7 '+(k==='sport'?'routes':'problems')));
  }
  assert.deepEqual(Object.keys(zh).sort(),Object.keys(en).sort());
  for (const [key,value] of Object.entries(zh)) {
    assert.ok(value.trim() && en[key].trim(),key);
    if (key !== "meters") assert.deepEqual((value.match(/\{\d+\}/g)||[]).sort(),(en[key].match(/\{\d+\}/g)||[]).sort(),key);
  }
  assert.doesNotMatch(app.replace(/const I18N = [\s\S]*?\n};/,''),/\p{Script=Han}/u);
  const base = {k:'sport',gn:8,p:1,s:2.75,v:5,x:''};
  const grade = (r,f={}) => classify({...base,...r},{...defaults(),...f});
  assert.deepEqual(defaults(),{s:6,t:-1,b:4,types:['sport','trad'],boulder:'on',mp:'on',show:'pick'});
  assert.equal(grade({}).tier,'pick');
  assert.equal(grade({s:2.74}).tier,'warm');
  assert.equal(grade({gn:10,v:4}).tier,'good');
  assert.equal(grade({s:null,v:0,note:{pick:true}}).tier,'pick');
  for (const x of ['R','X']) for (const pick of [true,false])
    assert.equal(grade({x,note:{pick}}).tier,'warm');
  for (const k of ['trad','mixed']) {
    const unset = grade({k,note:{pick:true}});
    assert.deepEqual(unset,{tier:'out',why:'传统上限未设'});
    for (const show of ['all','can','pick']) assert.equal(visible(unset,{show}),show==='all');
    assert.equal(grade({k},{t:1,s:0}).tier,'pick');
    assert.equal(grade({k,gn:9},{t:1}).why,'超出 5.8');
    assert.equal(grade({k},{types:['sport'],t:1}).why,'类型没选');
  }
  assert.equal(grade({k:'tr'}).why,'类型没选');
  assert.equal(grade({k:'tr'},{types:['tr','trad']}).tier,'pick');
  assert.equal(grade({k:'tr'},{types:['tr'],s:0,t:4}).why,'超出 5.7');
  assert.equal(grade({},{types:[]}).why,'类型没选');
  assert.equal(grade({gn:null}).why,'难度不明');
  assert.equal(grade({gn:11,note:{pick:true}}).why,'超出 5.10d');
  assert.equal(grade({p:3},{mp:'off'}).why,'只看单段');
  assert.equal(grade({p:1},{mp:'only'}).why,'只看多段');
  assert.equal(grade({p:3},{mp:'only'}).tier,'pick');
  assert.equal(grade({k:'aid',note:{pick:true}}).why,'器械攀登');
  assert.equal(grade({k:'other'}).why,'其他攀登类型');
  assert.deepEqual(grade({k:'boulder',vn:null}),{tier:'out',why:'难度不明'});
  assert.equal(grade({k:'boulder',vn:5}).why,'超出 V4');
  assert.equal(grade({k:'boulder',vn:4},{mp:'only',types:[]}).tier,'pick');
  const hidden = {key:'selected',count:{visible:0}};
  assert.equal(shown(hidden),false);
  S.crag = hidden.key;
  assert.equal(shown(hidden),true);
  const html = home();
  for (const p of D.zones) assert.ok(html.includes('data-action="zone:'+p.key+'"'),'首页缺少停车点 '+p.key);
  assert.doesNotMatch(html,/\[object Object\]/);
  for (const [language,warning] of [['zh','测试提醒'],['en','Test warning']]) {
    const ui = load({'cm-lang':language});
    for (const expanded of [true,false]) {
      ui.S.expanded = expanded;
      const rendered = ui.crag({...ui.D.crags[0],desc:'Copied',get:'Copied',warn:{zh:'测试提醒',en:'Test warning'}});
      assert.equal(rendered.split('<div class="warn">'+warning+'</div>').length,2);
      assert.doesNotMatch(rendered,/Copied|<details/);
    }
  }
  const ui = load();
  checkPlaceCounts(load);
  checkTradLimit(load,base);
  checkPitchLayout(load,base);
  checkLongRoute(load,base);
  const counts = D.offline.counts;
  for (const src of ['sat','topo','dem']) {
    const plan = D.offline.plan.filter(([key])=>key===src);
    const bySource = load({}, {...D,offline:{...D.offline,plan}});
    assert.equal(counts[src],bySource.tileUrls().length,src+' 离线数量与实际下载不符');
  }
  const allPhotoUrls = ui.photoUrls();
  assert.equal(counts.photos,allPhotoUrls.length);
  assert.deepEqual(load({'cm-types':'none','cm-boulder':'off','cm-cap-sport':'0','cm-cap-trad':'-1','cm-cap-boulder':'0','cm-mp':'only','cm-cf':'pick'}).photoUrls(),allPhotoUrls);
  const kb = counts.sat*25+counts.topo*30+counts.dem*60+allPhotoUrls.length*35;
  assert.equal(ui.offlineSize(),'约 '+Math.round(kb/10000)*10+' MB');
  assert.equal(load({'cm-types':'none','cm-cf':'all'}).offlineSize(),ui.offlineSize());
  if (id==='tiny-area' && D.zones.length===11) {
    assert.equal(missing,1);
    assert.equal(problems,50);
    const {home,openGroups} = ui;
    assert.equal((home().match(/aria-expanded="false"/g)||[]).length,3);
    assert.match(home().replaceAll('</span><span>',' · '),/2 个停车点 · 运动 · 传统 · 顶绳 · 器械 · 抱石/);
    assert.match(home(),/id="lots-lot" hidden/);
    openGroups.add('lot');
    openGroups.add('lot-0');
    assert.equal((home().match(/aria-expanded="true"/g)||[]).length,2);
    assert.doesNotMatch(home(),/id="lots-lot" hidden/);
    assert.equal(home().split(zh.parkingWarning).length,2);
    ui.S.view = 'lot';
    assert.ok(ui.parking(ui.D.zones[0]).includes(zh.parkingWarning));
    const wall = ui.D.crags[0];
    assert.ok(ui.crag(wall).includes(zh.parkingWarning));
    assert.match(ui.crag(wall),/无步道记录，按文字走法 · 直线约 620 米/);
    assert.deepEqual(wall.approach.off,[[-110,37],[-110,36.99442]]);
    const flat = load({}, {...D,zones:D.zones.slice(0,10)});
    assert.doesNotMatch(flat.home(),/data-action="group:/);
    assert.equal((flat.home().match(/data-action="zone:/g)||[]).length,10);
    const unknown = ui.D.crags.find(c=>c.key==='east').sectors[0].routes[0];
    assert.equal(unknown.tier,'out');
    assert.ok(ui.routeCard(unknown,0).includes(zh.unknown));
  }
  for (const off_m of [0,33,50,51]) {
    for (const start_m of [0,50,51,340]) {
      const approach = {trail:[[0,0],[0,1]],trail_m:10,off_m:off_m+start_m,start_m,end_m:off_m};
      const card = ui.crag({...ui.D.crags[0],approach});
      assert.equal(card.includes('末段 '+off_m+' 米无路'),off_m>50);
      assert.equal(card.includes('起步 '+start_m+' 米无路'),start_m>50);
    }
  }
  const pick = {tier:'pick'}, out = {tier:'out'};
  for (const show of ['pick','can','all']) {
    const {moreRoutes} = load({'cm-cf':show});
    assert.equal(moreRoutes([pick,out]).includes('另有 1 条在当前筛选之外'),show!=='all');
    assert.equal(moreRoutes([pick,out],true).includes('本分区另有 1 条在当前筛选之外'),show!=='all');
    assert.equal(moreRoutes([]),'');
    assert.equal(moreRoutes([out]).includes('show:all'),show!=='all');
    assert.equal(moreRoutes([pick,out,out]).includes('另有 2 条在当前筛选之外</span><b>查看全部 ›'),show!=='all');
    assert.equal(moreRoutes([pick,out,out],true).includes('本分区另有 2 条在当前筛选之外</span><b>查看全部 ›'),show!=='all');
    for (const k of ['sport','boulder']) {
      const empty = moreRoutes([{k,tier:'out'}]);
      assert.equal(empty.includes('primary routeMore'),show!=='all');
      assert.equal(empty.includes('查看全部 1 条'),show!=='all');
    }
  }
  assert.ok(load({'cm-lang':'en','cm-cf':'pick'}).moreRoutes([pick,out],true).includes('1 more route in this sector outside your filters'));
  assert.ok(load({'cm-lang':'en','cm-cf':'pick'}).moreRoutes([pick,out,out],true).includes('2 more routes in this sector outside your filters'));
  ui.S.crag = D.crags[0].key;
  const sample = {...base,id:'1',n:'test',k:'trad',why:zh.tradUnset,desc:'Copied',loc:'Copied',pro:'Copied',
    ph:[{u:'https://example.org/p.jpg',c:'Copied'}],note:{status:'unverified'}};
  const sec = {ordered:false,routes:[sample,{...sample,n:'Neighbor'}]};
  const single = ui.routeCard(sample,0);
  assert.ok(!single.includes(zh.tradUnset) && !single.includes(zh.noDescent) && single.includes(zh.unverifiedNotes));
  assert.ok(ui.routeCard({...sample,p:2},0).includes(zh.noDescent));
  assert.match(ui.filterNotice(sec.routes), /data-action="trad"/);
  assert.equal(ui.filterNotice(sec.routes).split(zh.browseTrad).length,2);
  const body = ui.routeBody(sec,0);
  assert.doesNotMatch(body,/Copied|<details|Neighbor/);
  assert.ok(body.includes('src="https://example.org/p.jpg"'));
  checkNeighbors(load,base);
  const unverified = r => [...ui.routeBody({routes:[{...sample,note:undefined,...r}]},0)
    .matchAll(/<b>([^<]*)<\/b><span><span class="alert">未核实<\/span>/g)].map(m=>m[1]);
  for (const r of [{},{k:'mixed'},{k:'sport',p:2}]) assert.deepEqual(unverified(r),['器材','下撤']);
  assert.deepEqual(unverified({note:{gear:'一套岩塞'}}),['下撤']);
  assert.deepEqual(unverified({k:'sport'}),[]);
  for (const [k,p,prominent] of [['sport',1,false],['boulder',1,false],['tr',1,false],['sport',2,true],
    ['trad',1,true],['mixed',1,true],['aid',1,true]]) {
    const r = {...sample,k,p,url:'https://example.org/route',fa:'First team',
      note:{...sample.note,src:['https://example.org/route','https://example.org/a','https://example.org/b']}};
    assert.equal(ui.routeCard(r,0).includes(zh.unverifiedNotes),prominent);
    const expanded = ui.routeBody({routes:[r]},0);
    assert.ok(expanded.includes(zh.uncertain) && !expanded.includes(zh.oneSource));
    const singleRef = {...r,note:{...r.note,src:[r.url]}};
    assert.ok(ui.routeBody({routes:[singleRef]},0).includes(zh.oneSource));
    assert.match(expanded,/<div class="sources"><a [^>]*><span><u>在 Mountain Project 上看 ↗<\/u>（需联网）<\/span><\/a>\s*<small>依据：<a [^>]*>来源 1 ↗<\/a> · <a [^>]*>来源 2 ↗<\/a><\/small>\s*<small>首攀：First team<\/small>/);
  }
  assert.doesNotMatch(body,/依据：|首攀：/);
  const drive = {markers:[],legs:{one:{line:[[1,2],[3,4]]},two:{line:[[5,6],[7,8]]}}};
  const frame = new Function('D','fit','const S={}, mapReady=true;'+app.slice(app.indexOf('function frameDrive()'),app.indexOf('function fitZone()'))+'frameDrive();');
  const calls = [];
  frame({drive,zones:[]},(...args)=>calls.push(args));
  assert.deepEqual(calls,[[[[1,2],[3,4],[5,6],[7,8]],15]]);
  for (const zone of D.zones.filter(z => z.kind === 'mixed')) {
    const mixed = load({'cm-cf':'all'});
    mixed.S.view = zone.key;
    const html = mixed.parking(zone), options = mixed.options();
    for (const name of [zh.rope,zh.boulder]) assert.ok(html.includes('<h3>'+name+'</h3>'));
    assert.ok(html.includes('≤V4') && options.includes('id="cap-b"'));
    const entries = D.crags.filter(c => c.zone === zone.key);
    const kinds = entries.flatMap(c => c.sectors.flatMap(s => s.routes.map(r => r.k)));
    assert.equal(options.includes('id="cap-s"'),kinds.includes('sport'));
    assert.equal(options.includes('id="cap-t"'),kinds.some(k => k === 'trad' || k === 'mixed'));
    for (const [i,c] of entries.entries()) {
      const row = html.split('data-action="crag:'+c.key+'"')[1].split('</button>')[0];
      assert.ok(row.includes('<i class="no">'+(i+1)+'</i>'));
      if (c.group) assert.ok(html.includes('<h4>'+plain(c.group)+'</h4>'));
    }
    if (id === 'tiny-area') {
      assert.ok(mixed.home().includes('山谷') && mixed.home().includes('车程 0.9 公里'));
      assert.ok(html.includes('≤5.10d') && options.includes('id="cap-s"') && options.includes('id="cap-t"'));
    }
  }
  const urls = names => names.map(u=>'https://example.org/'+u);
  const ph = (...names) => urls(names).map(u=>({u}));
  const wall = (kind,routes,wallPh = [],secPh = []) => ({kind,ph:wallPh,sectors:[{ph:secPh,routes}]});
  const photos = {...D,crags:[
    wall('rope',[
      {...base,ph:[...ph('a','b','c','c2','c3'),{u:'https://EXAMPLE.ORG:443/a#dup'},{u:'https://%zz/bad'},{u:'file:///local.jpg'}]},
      {...base,k:'trad',ph:ph('d','b')},
      {...base,gn:11,ph:ph('e')},
      {...base,p:2,v:0,ph:ph('f')},
      {...base,k:'tr',ph:ph('g')},
      {...base,k:'aid',ph:ph('h')},
    ],ph('w1','a'),ph('s1','s1')),
    wall('boulder',[{k:'boulder',vn:9,ph:ph('x','y','z','s1')}]),
  ]};
  const expectedPhotos = urls(['w1','a','s1','b','c','c2','c3','d','e','f','g','h','x','y','z']);
  for (const prefs of [
    {},
    {'cm-cf':'all','cm-cap-trad':'1'},
    {'cm-cf':'can','cm-mp':'only'},
    {'cm-cf':'pick','cm-types':'none','cm-boulder':'off','cm-cap-sport':'0','cm-cap-trad':'-1','cm-cap-boulder':'0','cm-mp':'off'},
    {'cm-cf':'pick','cm-types':'sport,trad,tr','cm-cap-sport':'14','cm-cap-trad':'12','cm-cap-boulder':'10'},
  ]) {
    const page = load(prefs,photos);
    assert.deepEqual(page.photoUrls(),expectedPhotos,'换筛选或难度上限不应改变预存照片清单 '+JSON.stringify(prefs));
  }
  const photoModel = load({},photos);
  const cachedTiles = photoModel.tileUrls();
  const cachedFirstTwo = urls(['a','b']);
  const partialProgress = photoModel.progress(new Set([...cachedTiles,...cachedFirstTwo]));
  assert.deepEqual(partialProgress.counts.photos,[2,expectedPhotos.length]);
  assert.equal(partialProgress.missing,expectedPhotos.length - 2);
  const todoPhotos = partialProgress.todo.filter(([k])=>k==='photos').map(([,u])=>u);
  assert.equal(todoPhotos.length,expectedPhotos.length - 2);
  for (const u of cachedFirstTwo) assert.ok(!todoPhotos.includes(u),'已存照片不应出现在待下载里 '+u);
  for (const u of urls(['c','c2','c3','d','e','f','g','h','x','y','z'])) assert.ok(todoPhotos.includes(u),'缺少照片应在待下载里 '+u);
  const sized = load({},{...photos,offline:{...D.offline,plan:[]},
    crags:[wall('rope',[{...base,ph:Array.from({length:1000},(_,i)=>({u:`https://example.org/p${i}.jpg`}))}])]});
  assert.equal(sized.photoUrls().length,1000);
  assert.equal(sized.offlineSize(),'约 40 MB','照片估算大小应按每张 35 KB 计算');
  const noncanonical = load({}, {...photos,offline:{...D.offline,plan:[['sat','big',10,10]]},
    sources:{...D.sources,sat:{url:'https://EXAMPLE.org:443/a b#1'}},
    crags:[wall('boulder',[{k:'boulder',vn:2,ph:['a%20b','c d','c%20d#1'].map(path=>({u:'https://EXAMPLE.ORG:443/'+path}))}])]});
  assert.deepEqual(noncanonical.tileUrls(),urls(['a%20b']));
  assert.deepEqual(noncanonical.photoUrls(),urls(['c%20d']));
  assert.deepEqual(noncanonical.progress(new Set(urls(['a%20b','c%20d']))).todo,[]);
  assert.deepEqual(noncanonical.progress(new Set()).todo,[['tiles','https://example.org/a%20b'],['photos','https://example.org/c%20d']]);
  assert.equal(noncanonical.offlineSize(),'约 0 MB');
  for (const k of ['aid','other','tr']) assert.equal(ui.category({k,p:2}),null);
  assert.equal(ui.category({k:'tr',p:2},{types:['tr']}),'sport');
  const malicious = {...sample,p:'<img>',ft:'<img>',x:'<img>',v:'<img>',why:'<img>'};
  assert.doesNotMatch(ui.routeCard(malicious,0),/<img>/);
  const paragraphs = ui.routeBody({routes:[{...sample,note:{sum:'① A② B\n③ C',pitches:[{ft:'<img>'}]}}]},0);
  assert.doesNotMatch(paragraphs,/<img>/);
  assert.ok(paragraphs.includes('① A<br>② B<br>③ C'));
  for (const [loc,shown] of [['① A\n② B','<br>① A<br>② B'],['A\n① B',' A<br>① B']])
    assert.ok(ui.routeBody({routes:[{...sample,note:{loc}}]},0).includes(`<p><b>${zh.loc}</b>${shown}</p>`),
      '标签后面的内容以圈号开头时要另起一行，其他情况只空一格，请检查 engine/app.js 的 textBlock()');
  assert.equal(ui.grouped([{name:'A',group:'A'},{name:'B',group:'B'}],r=>r.name),'<h4>其他</h4>AB');
  assert.equal(ui.grouped([{name:'A',group:'A'}],r=>r.name),'A');
  assert.ok(!ui.home().includes('★ 0 条'));
  // 用 hidden 属性收起的面板不能被样式里的 display 盖掉，否则会挡住整页
  assert.ok(css.includes('[hidden]{display:none!important}'), '样式里必须保留 [hidden]{display:none!important}');
  // Execute the real map initialization. Comments, whitespace and string delimiters
  // cannot create a control, change its corner, or close the attribution on this map.
  const controls = [], classes = new Set(['maplibregl-compact-show']);
  const details = { open: true, classList: { add: c => classes.add(c), remove: c => classes.delete(c) } };
  const library = {
    Map: class {
      constructor(opts) {
        assert.equal(opts.attributionControl, false, '关闭地图自带的署名');
        assert.deepEqual(opts.center, cfg.map.center);
        assert.equal(opts.zoom, cfg.map.zoom);
        const [s, w, n, e] = cfg.map.bounds;
        assert.deepEqual(opts.maxBounds, [[w, s], [e, n]]);
      }
      addControl(control, corner) { controls.push([control, corner]); }
    },
    NavigationControl: class {}, ScaleControl: class {}, AttributionControl: class {
      constructor(opts) { assert.equal(opts.compact, true, '署名控件使用 compact 模式'); }
    },
  };
  const document = {
    querySelector: selector => selector === '#map .maplibregl-ctrl-attrib' ? details : null,
  };
  new Function('window', 'document', 'maplibregl', 'localStorage',
    app.slice(0,app.indexOf('const errs ='))+'createMap();})();')(
    { DATA: structuredClone(D) }, document, library, { getItem: () => null });
  assert.ok([library.NavigationControl, library.ScaleControl, library.AttributionControl].every(
    Type => controls.some(([control]) => control instanceof Type)) && controls.every(([, corner]) => corner === 'top-left'),
    '指北针、比例尺、署名和其他地图控件都要添加到 top-left');
  assert.ok(classes.has('maplibregl-compact') && !classes.has('maplibregl-compact-show') && !details.open,
    '首次加载时署名必须收起，只显示 ⓘ');

  function rule(selector) {
    const props = {};
    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!selectors.split(',').some(s => s.trim() === selector)) continue;
      for (const decl of body.split(';')) {
        const i = decl.indexOf(':');
        if (i < 1) continue;
        const key = decl.slice(0, i).trim(), value = decl.slice(i + 1).trim();
        props[key] = value;
        if (key === 'flex-flow') {
          const tokens = value.split(/\s+/);
          props['flex-direction'] = tokens.find(t => /^(row|column)(-reverse)?$/.test(t)) || 'row';
          props['flex-wrap'] = tokens.find(t => /^(nowrap|wrap|wrap-reverse)$/.test(t)) || 'nowrap';
        }
      }
    }
    return props;
  }
  const overlay = rule('#mapOverlay'), tools = rule('#tools');
  assert.ok(parents.tools === 'mapOverlay' && parents.card === 'mapOverlay',
    'mapOverlay 必须同时包含右侧按钮和底部卡片');
  assert.ok(overlay.position === 'fixed' && overlay.inset?.startsWith('var(--tools-top)') &&
    tools.position === 'absolute' && tools.top === '0' && tools.right === '0' &&
    tools.display === 'flex' && tools['flex-direction'] === 'column' && tools['flex-wrap'] === 'nowrap' &&
    tools.gap === '8px' && tools['align-items'] === 'stretch' && rule('#tools button')['min-width'] === '54px' && !rule('#tools button').width && rule('#tools button')['min-height'] === '54px',
    '三个工具在右上固定单列，不能随卡片高度换列或移动');
  assert.deepEqual(Object.keys(parents).filter(id=>parents[id]==='tools'),['btn3d','btnBase','btnMe']);
  assert.equal(parents.handle,'card');
  assert.equal(rule('#handle')['min-height'],'44px');
  for (const tag of ['button','a','summary','.mk:not(.ref)']) {
    assert.equal(rule(tag)['min-height'],'44px',tag);
    assert.equal(rule(tag)['min-width'],'44px',tag);
  }
  const palette = {bg:'fffaf2',card:'ffffff',ink:'1d1a17',mute:'5f574f',line:'e3d9cb',soft:'f1e9dd',
    pick:'f2a100','pick-ink':'3a2600',good:'0a67a3',warm:'35734a',out:'8d867e',warn:'fff1dc',
    notice:'8a3b00',alert:'ffe1d6',danger:'9c2b00',parking:'1f4fbf',me:'1f6fff'};
  for (const [key,value] of Object.entries(palette)) assert.equal(rule(':root')['--'+key],'#'+value,key);
  const accents = {redrock:'#b8432a',zion:'#8e2c48',moab:'#8a4a1c','moes-valley':'#5a4a8c'};
  if (id in accents || cfg.accent) assert.equal(D.accent,cfg.accent ?? accents[id]);
  assert.equal(rule('.badge').color,'var(--pick-ink)');
  assert.doesNotMatch(css,/\bcolor\s*:\s*(var\(--pick\)|#f2a100)|\.rt[^{}]*\{[^{}]*opacity/i);
  const sizes = new Set();
  for (const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const [,font] of body.matchAll(/(?:^|;)\s*font(?:-size)?\s*:\s*([^;]+)/g)) {
      if (font === 'inherit') continue;
      const size = font.match(/\b\d+(?:\.\d+)?px\b/)?.[0];
      if (size === '12px' && /^\.mk\.(gate span|ref)$|^\.maplibregl-ctrl-top-left \.maplibregl-ctrl-(scale|attrib)$/.test(selector.trim())) continue;
      assert.ok(['14px','16px','17px','20px'].includes(size),selector+' '+font);
      sizes.add(size);
    }
  }
  assert.equal(sizes.size,4);
  assert.ok(rule('.maplibregl-ctrl-top-left').top === 'var(--tools-top)' &&
    rule('.maplibregl-ctrl-top-left .maplibregl-ctrl-scale')['pointer-events'] === 'none',
    '左上角控件必须避开顶栏，比例尺必须让点击穿透到地图');

  for (const file of ['app.js', 'style.css', 'data.js', 'vendor/maplibre-gl.css', 'vendor/maplibre-gl.js'])
    assert.ok(!existsSync(dir + file), '旧版网址必须留给 v5 缓存：' + file);
  // 三维下换地方必须走 fit()/tiltUp()：先平着跳过去、等高程到位再倾斜。带地形直接做动画会让镜头掉到地面以下。
  assert.ok(!/fitBounds\([^)]*pitch: S\.d3/.test(app) && /function tiltUp/.test(app), '三维下不要直接 fitBounds 带倾角，改用 fit()');
  assert.match(app,/function applyCap\(\)[\s\S]*?const f = effectiveFilters\(\)[\s\S]*?Object\.assign\(r, classify\(r, f\)\)/);
  assert.ok(/zone === S\.view && shown\(CRAG\[k\]\)/.test(app) && /all\.filter\(shown\)/.test(app) &&
    /r = scopedRoute\(r,f\);\s*if \(!visible\(r,f\)\)/.test(app) && /rs\.map\(\(r,i\) => visible\(r\)/.test(app),
    '地图标记和名单使用 shown()，推荐和找线页按有效条件筛选线路');
  assert.ok(css.includes('.mk.c.dot .l{display:none}') && app.includes('if (!c.famous) continue;'),
    '只有著名岩壁可以显示名字');
  for (const p of D.zones) assert.ok(D.crags.some(c => c.zone === p.key && c.famous === true), p.key + ' 至少要有一个拉远也显示名字的著名岩壁（crags.json 的 famous）');
  // 多段线筛选（都显示/不要/只看）要算进分档，岩壁的★数和显示与否才会跟着变
  assert.match(app,/if \(visible\(r\)\) c\.count\.visible\+\+/);
  assert.match(app,/choices\('pitch',\['on','off','only'\]/);
  if (id==='moab') {
    const titan = D.crags.find(c=>c.key==='the-titan');
    assert.ok(titan,'moab 缺少 the-titan');
    assert.ok(!('grade' in titan),'the-titan 生成数据不应保留 grade');
    const loneWolf = titan.sectors.flatMap(s=>s.routes).find(r=>r.id==='111574669');
    assert.ok(loneWolf,'moab 缺少 Lone Wolf（111574669）');
    assert.deepEqual([loneWolf.g,loneWolf.k,loneWolf.gn,loneWolf.vn],['5.8 A6','aid',8,null]);
    assert.deepEqual(classify(loneWolf,{...defaults(),t:6}),{tier:'out',why:'器械攀登'});
    const dockRock = D.crags.find(c=>c.key==='dock-rock');
    assert.ok(dockRock,'moab 缺少 dock-rock');
    assert.ok(!('nophoto' in dockRock),'dock-rock 生成数据不应保留 nophoto');
    const dockPhotos = [dockRock,...dockRock.sectors,...dockRock.sectors.flatMap(s=>s.routes)]
      .flatMap(item=>item.ph).map(p=>p.u);
    assert.ok(dockPhotos.length > 0,'dock-rock 应保留其余照片');
    assert.ok(dockPhotos.every(u=>!/\/climb\/127351606_/.test(u) && !u.includes('127351606')),
      'dock-rock 的岩壁、分区和各条线都不应出现照片 127351606');
    checkMoabInteractions(app,D,css);
    await checkOfflineStorage(app,D,css);
  }
  if (id==='tiny-area' && D.zones.length===40) checkMapInteractions(app,D,css);
  if (root==='areas') checkTitle(app,D,css);
  checkReadingState(app);
  const labels = new Function('S', '$', 't', 'map',
    app.slice(app.indexOf('function toolLabels()'), app.indexOf('new MutationObserver')) + 'toolLabels();');
  for (const [d3, busy, expected] of [[true, true, 'loading'], [true, false, 'two'], [false, false, 'three']]) {
    const tilt = { classList: { contains: key => key === 'busy' && busy } };
    labels({ d3 }, id => id === '#btn3d' ? tilt : { classList: { toggle() {} } }, k => k, { getPitch: () => 15 });
    assert.equal(tilt.textContent, expected, '三维按钮只跟加载状态走，手动降低俯仰角后重绘也不显示加载');
  }
  // 关地形只能走 flatThenTilt()/flat3dOff()：别处直接 setTerrain(null) 会让地图库的镜头高度卡在 0，再开三维就是空白
  assert.equal((app.match(/setTerrain\(null\)/g) || []).length, 3, 'setTerrain(null) 只应出现在 flatThenTilt、tiltUp 的重试和 flat3dOff 里');
  assert.ok(!/easeTo\(\{[^}]*pitch/.test(app), '不要用动画改俯仰角，按 tiltUp() 的做法用 jumpTo');
  assert.ok(/function flatThenTilt\(center, zoom\) \{\n  center = maplibregl\.LngLat\.convert\(center\)\.toArray\(\)/.test(app), 'flatThenTilt 要先把 center 统一成 [lng, lat]，否则高程图的网址会算成 NaN');
  const template = readFileSync('engine/index.html');
  const appStart = inspectShell(template, false).assets.get('app.js').start;
  for (const tag of ['<textarea/>', '<title>', '<xmp>', '<plaintext>', '<noscript>', '<iframe>',
    '<noembed>', '<noframes>', '<script>', '<style>', '<!--', '<template>', '<svg>', '<select>']) {
    const broken = Buffer.concat([template.subarray(0, appStart), Buffer.from(tag), template.subarray(appStart)]);
    assert.throws(() => inspectShell(broken, false),
      error => error.message.includes(tag) && error.message.includes('请'), tag);
  }
  await checkWorker(dir, D, prefixes);
  console.log(id, 'ok', D.crags.length, 'crags', total, 'routes', btotal, 'boulder problems');
  return D;
}

// The tab title follows the interface language, at startup and after every switch.
function checkTitle(app,D,css) {
  const {zh,en} = D.title;
  assert.ok(zh?.trim() && en?.trim() && !/\p{Script=Han}/u.test(en),
    `areas/${D.id}/area.json 的 title 要有中英两份。请写成 {"zh":"…","en":"…"}，再运行 python3 tools/build_area.py ${D.id}`);
  const fix = '，请在 engine/app.js 的 changeLanguage() 里把 document.title 设成当前语言的标题';
  for (const [lang,other] of [['zh','en'],['en','zh']]) {
    const {startTitle,document,action} = mount(app,D,css,lang);
    assert.equal(startTitle,D.title[lang],`${D.id} 用 ${lang} 打开时浏览器标签的标题不对`+fix);
    action('lang:'+other);
    assert.equal(document.title,D.title[other],`${D.id} 切换到 ${other} 后浏览器标签的标题没有跟着变`+fix);
  }
}

function checkReadingState(app) {
  const slice = (a,b) => app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
  const card = {scrollTop:51}, info = {scrollTop:192, sections:[{open:false},{open:true}],
    querySelectorAll:()=>info.sections};
  const detail = {dataset:{index:'0'},open:false,insertAdjacentHTML(where,html){ this.body=html; }};
  const panel = {scrollTop:407,querySelectorAll:()=>[{id:'kept'},{id:'removed'}]};
  const nodes = {'#cardBody':card,'#panelBody':panel,'#infoBody':info,'#info':{hidden:true},'#panel':{hidden:false},
    '#toast':{hidden:false},'.topo':{clientWidth:120,firstElementChild:{offsetWidth:44},scrollLeft:0},
    'button.on':{scrollIntoView(){}}};
  const S = {view:'drive',expanded:false};
  const ui = new Function('S','$','document',`
    let filters,lang;
    const noop=()=>{}, t=k=>k, toast=noop, applyCap=noop, save=noop, syncMap=noop, fitCrag=noop,
      paintMapNotice=noop, effectiveFilters=f=>f, setViewBounds=noop, toolLabels=noop, localizeMap=noop, checkOffline=noop, local=noop, CAP_KEYS={}, inPicks=()=>false;
    const renderCard=()=>{ $('#cardBody').scrollTop=0; };
    const openInfo=()=>{ $('#infoBody').sections=[{open:false},{open:false}]; $('#infoBody').scrollTop=0; };
    const CRAG={wall:{zone:'lot',sectors:[{routes:[{}],ph:[]}],ph:[]}}, D={};
    const isB=()=>false, scopedRoute=r=>r, validPhotos=list=>list, layoutOrder=noop, nameOf=noop, choices=noop, displayChoices=noop, button=noop, sequence=noop, textBlock=noop,
      filterNotice=noop, visible=()=>true, routeCard=noop, moreRoutes=noop, esc=noop, source=noop, routeBody=(_,i)=>'body '+i;
    ${slice('const cardStates =','function frameDrive()')}
    ${slice('function selectCrag(', 'function fitCrag(')}
    ${slice('function openPanel(', "$('#panelBack').onclick")}
    ${slice('function changeFilters(', 'function openFilters(')}
    ${slice('function changeLanguage(', '/* ---------------- 2D')}
    return {setView,selectCrag,changeLanguage,changeFilters};
  `)(S,k=>nodes[k] || {},{documentElement:{},getElementById:id=>id==='kept'?detail:null});
  ui.setView('lot');
  card.scrollTop=87;
  ui.selectCrag('wall');
  ui.changeFilters({types:['trad']});
  assert.deepEqual([detail.open,detail.body,panel.scrollTop],[true,'body 0',407]);
  nodes['#panel'].hidden=true;
  nodes['#info'].hidden=false;
  ui.changeLanguage('en');
  assert.deepEqual([info.sections.map(s=>s.open),info.scrollTop,nodes['#toast'].hidden],[[false,true],192,true]);
  ui.setView('lot',true);
  assert.deepEqual([S.expanded,card.scrollTop],[true,87]);
  ui.setView('drive',true);
  assert.deepEqual([S.expanded,card.scrollTop],[false,51]);
}

function checkPlaceCounts(load) {
  for (const show of ['pick','can','all']) {
    const page = load({'cm-cf':show});
    for (const lot of page.D.zones) {
      page.S.view = lot.key;
      const html = page.parking(lot), title = html.split('</small>')[0];
      const walls = page.D.crags.filter(c=>c.zone===lot.key);
      let visible = 0;
      for (const wall of walls) {
        const tiers = wall.sectors.flatMap(s=>s.routes.map(r=>page.classify(r,page.filters).tier));
        const picks = tiers.filter(t=>t==='pick').length, within = tiers.filter(t=>t!=='out').length;
        const seen = show==='all' ? tiers.length : show==='can' ? within : picks;
        const row = html.split('data-action="crag:'+wall.key+'"')[1]?.split('</button>')[0];
        assert.equal(Boolean(row),seen>0,wall.key);
        if (!seen) continue;
        visible++;
        assert.equal(row.match(/class="badge">([^<]+)/)?.[1],picks ? '★ '+picks+' 条' : undefined,wall.key);
        const card = page.crag(wall).replace(/<[^>]*>/g,'');
        if (within) {
          assert.ok(row.includes('上限内 '+within+' 条'),wall.key);
          assert.ok(card.includes((picks ? '★ 高评分 '+picks+' · ' : '')+'上限内 '+within+' · 共 '+tiers.length+' 条'),wall.key);
        }
      }
      const unit = lot.kind==='mixed' ? '' : lot.kind==='boulder' ? '石头' : '岩壁';
      const expected = visible<walls.length ? '显示 '+visible+' 处 · 共 '+walls.length+' 处' : visible+' 处'+unit;
      assert.ok(title.includes(expected),lot.key+' '+expected);
      if (lot.kind==='boulder') assert.doesNotMatch(page.options(),/类型|段数|绳攀线/);
    }
  }
  for (const lang of ['zh','en']) {
    const ui = load({'cm-lang':lang});
    const [top,limit,all] = lang==='zh' ? ['仅高评分','上限内','全部'] : ['Top rated','Within limit','All'];
    assert.deepEqual(ui.displayChoices(false).map(a=>a[1]),[top,limit,all]);
    assert.deepEqual(ui.displayChoices(true).map(a=>a[1]),[all,limit,lang==='zh'?'★ 高评分':'★ Top rated']);
    if (lang==='en') {
      const badges = [ui.home(),...ui.D.zones.map(lot=>{
        ui.S.view=lot.key;
        return ui.parking(lot);
      })].flatMap(html=>[...html.matchAll(/class="badge">([^<]+)/g)]);
      if (ui.D.id==='moab') assert.ok(badges.length);
      for (const badge of badges) assert.match(badge[1],/^★ [1-9]\d* top rated$/);
      const c = ui.D.crags.find(c=>c.count.matches);
      if (c) assert.equal(ui.matchCount(c),c.count.matches+' within your limit');
    }
  }
}

function checkTradLimit(load,base) {
  for (const [gn,p,values,canSet] of [[null,1,{},false],[13.25,1,{},false],[13,1,{},true],
    [8,1,{'cm-types':'sport'},false],[8,2,{'cm-mp':'off'},false],[8,1,{'cm-cap-trad':'0'},false]]) {
    const page = load(values), wall = page.D.crags[0];
    wall.sectors = [{routes:[{...base,k:'trad',gn,p}]}];
    page.applyCap();
    assert.equal(page.matchCount(wall),canSet ? '传统 1 条 · 上限未设' : '当前筛选下 0 条 · 共 1 条',JSON.stringify([gn,p,values]));
  }
}

// A 60 m rope doubled reaches 30 m (98.4 ft), so a 100 ft pitch is already too long for it.
function checkLongRoute(load,base) {
  const ui = load(), hint = ui.I18N.zh.long;
  for (const [k,p,ft,shown] of [['sport',1,99,false],['sport',1,100,true],['sport',1,101,true],['trad',1,100,true],
    ['sport',2,100,false],['boulder',1,100,false],['sport',1,null,false]])
    assert.equal(ui.routeCard({...base,id:'1',n:'test',k,p,ft},0).includes(hint),shown,
      `${k} ${p} 段 ${ft} 英尺的线${shown ? '要' : '不'}提示“${hint}”，请检查 engine/app.js 的 routeCard()`);
}

function checkPitchLayout(load,base) {
  for (const [lang,titles] of [
    ['zh',['第 1 段 · 5.6 · 34 米','第 2 段','第 3 段 · 5.7','第 4 段 · 34 米','第 5 段','第 6 段 · 5.8']],
    ['en',['Pitch 1 · 5.6 · 34 m (110 ft)','Pitch 2','Pitch 3 · 5.7','Pitch 4 · 34 m (110 ft)','Pitch 5','Pitch 6 · 5.8']]
  ]) {
    const pitches = [{g:'5.6',ft:110,t:'First'},{t:'Second'},{g:'5.7',t:'Third'},{ft:110,t:'Fourth'},
      {g:'   ',t:'Fifth'},{g:' 5.8  ',t:'Sixth'}];
    const html = load({'cm-lang':lang}).routeBody({routes:[{...base,note:{pitches},ph:[]}]},0);
    assert.doesNotMatch(html,/<table/);
    for (const [i,title] of titles.entries())
      assert.ok(html.includes('<div class="detail pitch"><b>'+title+'</b><span>'+pitches[i].t+'</span></div>'),title);
  }
}

function checkNeighbors(load,base) {
  const ui = load();
  const crag = ui.D.crags[0];
  crag.kind = 'rope';
  ui.S.crag = crag.key;
  const line = (id,n,alone) => ({...base,id,n,ph:[],url:'https://example.org/route/'+id,...(alone ? {alone:true} : {})});
  const routes = [
    line('1','头单独',true), line('2','左二'), line('3','中单',true), line('4','中四'),
    line('5','中五'), line('6','连单一',true), line('7','连单二',true), line('8','右八'), line('9','尾单独',true),
  ];
  const shown = (sec,i) => [...ui.routeBody(sec,i).matchAll(/<small>(.*?)<\/small>/g)].map(m=>m[1]);
  const ordered = {ordered:true,routes};
  const expected = [
    '', '右边 #4 中四', '', '左边 #2 左二 · 右边 #5 中五',
    '左边 #4 中四 · 右边 #8 右八', '', '', '左边 #5 中五', '',
  ];
  for (const [i,want] of expected.entries())
    assert.deepEqual(shown(ordered,i),want ? [want] : [],
      `第 ${i+1} 条线（${routes[i].n}）的左右邻线不对，请检查 engine/app.js 的 routeBody()`);
  const lone = {ordered:true,routes:[line('1','头单独',true),line('2','独线'),line('3','尾单独',true)]};
  assert.deepEqual(shown(lone,1),[],'排头和排尾都是 alone 时两边都不应显示，请检查 engine/app.js 的 routeBody()');
  const unordered = {ordered:false,routes};
  for (const [i,r] of routes.entries())
    assert.deepEqual(shown(unordered,i),[],
      `ordered 为 false 时第 ${i+1} 条线（${r.n}）不应显示左右邻线，请检查 engine/app.js 的 routeBody()`);
}
