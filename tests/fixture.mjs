import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSite } from '../scripts/build-shell.mjs';

const bi = (zh,en) => ({ zh,en });
const note = {
  sum: bi('三段裂缝，第二段最难。','Three pitches of cracks with a crux on pitch two.'),
  loc: bi('从岩壁左侧的凹角起步。','Start in the corner on the left.'),
  warn: bi('演示数据，请勿用于实际攀登。','Example only. Do not use for climbing.'),
  gear: bi('机械塞和岩塞','Cams and nuts'), descent: bi('背面步行下撤','Walk off the back'),
  time: bi('约两小时','About two hours'), sun: bi('上午晒','Morning sun'),
  pitches: [
    {g:'5.6', ft:70, t:bi('沿裂缝到平台','Crack to a ledge')},
    {g:'5.8', ft:90, t:bi('右侧凹角','Right corner')},
    {g:'5.7', ft:80, t:bi('直上到顶','Straight to the top')},
  ], src:['https://example.org/guide'], status:'unverified', pick:true,
};
function createFixture(tmp) {
  const root = join(tmp,'areas'), site = join(tmp,'site'), id = 'tiny-area', dir = join(root,id);
  mkdirSync(join(dir,'data-src'), { recursive:true });
  for (const n of [180,512]) cpSync('areas/redrock/icon-'+n+'.png',join(dir,'icon-'+n+'.png'));
  const write = (name,obj) => writeFileSync(join(dir,name+'.json'),JSON.stringify(obj));
  const read = () => JSON.parse(readFileSync(join(dir,'data.js'),'utf8').slice(12,-1));
  const build = () => execFileSync('python3',['tools/build_area.py',id,'--areas',root]);
  write('area',{
    name:bi('小岩场','Tiny'), place:bi('演示区域','Demo area'), title:'Tiny', accent:'#5a4a8c', built:'2026-01-01',
    map:{center:[-110,37],zoom:14,bounds:[36.9,-110.1,37.1,-109.9]},
    zones:[
      {key:'lot',name:bi('峡谷停车点','Canyon lot'),lat:37,lng:-110,tip:bi('约 {lot} 公里','About {lot} km')},
      {key:'rocks',name:bi('溪边停车点','Creek lot'),kind:'boulder',lat:37,lng:-110.005},
    ],
    drive:{origin:[-110.01,37]},
    info:{sections:[{when:'before',title:bi('示例','Example'),items:[
      {t:bi('仅供演示','For demonstration only'),src:['https://example.org/'],checked:'2026-12-12',status:'unverified'},
    ]}]},
    sources:{topo:{url:'https://example.org/tiles/{z}/{x}/{y}',maxZoom:13,attribution:'Example'}},
  });
  const config = (key,mp,zh,group) => ({
    key,mp,zone:group?'rocks':'lot',kind:group?'boulder':'rope',zh,group,famous:true,
    way:bi('沿步道直行','Follow the trail.'),sun:bi('朝南','South-facing'),
    walk:group ? bi('5–10 分钟','5–10 min') : bi('约 15 分钟','about 15 min'),
  });
  write('crags',[config('wall','123','West Wall'),config('east','124','Pine',bi('东岸','East bank')),
    config('west','125','Oak',bi('西岸','West bank'))]);
  const points = [[-110.01,37],[-110,37],[-110.005,37],[-110,37.001],[-110.005,37.001],[-110.006,37.002]];
  const way = (id,highway,nodes) => ({ type:'way',id,tags:{highway},nodes,
    geometry:nodes.map(i=>({lon:points[i][0],lat:points[i][1]})) });
  write('data-src/osm',{elements:[way(1,'primary',[0,1]),way(2,'primary',[0,2]),way(3,'path',[1,3]),way(4,'path',[2,4,5])]});
  const photo = {img:'https://mountainproject.com/photo.jpg'};
  const route = (id,name,type,grade,extra={}) => ({id,name,type,grade,stars:3.2,votes:16,
    url:'https://www.mountainproject.com/route/'+id,...extra});
  const area = (id,name,i,routes) => ({id,name,lat:points[i][1],lng:points[i][0],children:[],routes});
  write('data-src/mp',{
    wall:area('123','West Wall',3,[
      route('456','Route','Trad, Sport, 2 pitches, 200 ft (61 m)','5.9',{safety:'PG13',photos:[photo]}),
      route('457','Three Steps','Trad, 3 pitches, 240 ft','5.8',{stars:null,votes:0}),
      route('458','Runout','Trad, 90 ft','5.7',{safety:'R'}),
      route('459','Overhead','TR, 50 ft','5.6'),route('460','Ladder','Aid, 120 ft','C1'),
      route('461','First Light','Sport, 65 ft','5.8'),route('462','Sunset','Sport','5.9'),
      route('463','Horizon','Sport, 80 ft','5.11a'),
    ]),
    east:area('124','Pine',4,[route('464','Cone','Boulder','V2')]),
    west:area('125','Oak',5,[route('465','Acorn','Boulder','V3')]),
  });
  build();
  const [r] = read().crags[0].sectors[0].routes;
  assert.deepEqual([r.k,r.x,r.p,r.ft,r.ph,'note' in r],['mixed','PG13',2,200,[{u:photo.img}],false]);
  write('notes',{routes:{456:{sum:'示例'},457:note}});
  build();
  const data = read();
  assert.deepEqual(data.crags[0].sectors[0].routes[0].note,{sum:'示例'});
  assert.deepEqual(data.crags[0].sectors[0].routes[1].note,note);
  assert.deepEqual(data.zones[0].tip,bi('约 0.9 公里','About 0.9 km'));
  writeSite(root,site);
  assert.ok(readFileSync(join(site,'index.html'),'utf8').includes('href="./tiny-area/"'));
  assert.ok(readFileSync(join(site,id,'sw.js'),'utf8').includes('function bundledFiles()'));
  assert.equal(data.drive.legs.lot.line.length,2);
  return [id,root,site];
}

function largeFixture(tmp,dense = false) {
  const [id,root,site] = createFixture(tmp);
  const file = name => join(root,id,name+'.json');
  const read = name => JSON.parse(readFileSync(file(name)));
  const cfg = read('area'), crags = read('crags'), mp = read('data-src/mp'), notes = read('notes');
  cfg.zones[0].unverified = true;
  for (const lot of cfg.zones) lot.group = bi('峡谷','Canyon');
  cfg.drive.legs = cfg.zones.map(({key})=>({key,from:cfg.drive.origin,to:key}));
  crags[0].offOk = true;
  crags[0].way = bi('演示区域，请勿用于实际导航。','Example only. Do not use for navigation.');
  mp.wall.lat = 36.99442;
  mp.wall.routes.find(r=>r.id==='461').fa = 'Demo team';
  notes.routes['461'] = {sum:bi('沿岩面中间攀爬。','Climb the center of the face.'),
    status:'unverified',src:['https://example.org/guide']};
  // Exactly one missing grade among 50 problems.
  delete mp.east.routes[0].grade;
  for (let i=0;i<(dense ? 38 : 9);i++) {
    const key = 'lot-'+i, j = dense ? i%9 : i;
    const lat = 37.004 + Math.floor(j/3)*0.004 + Math.floor(i/9)*0.00025, lng = -110.006 + j%3*0.006;

    cfg.zones.push({key,lat,lng,name:bi('停车点 '+(i+1),'Lot '+(i+1)),
      group:j<3 ? bi('河岸','Riverbank') : bi('北坡','North slopes')});
    const name = 'Block '+(i+1), number = String(200+i);
    crags.push({...crags[1],key,zone:key,mp:number,zh:name,offOk:true});
    const routes = Array.from({length:i<3 ? 6 : 5},(_,j)=>{
      const id = String(500+i*10+j);
      return {...mp.west.routes[0],id,name:'Problem '+id,url:'https://www.mountainproject.com/route/'+id};
    });
    mp[key] = {id:number,name,lat:lat+0.0005,lng,children:[],routes};
  }
  for (const [name,obj] of Object.entries({area:cfg,crags,'data-src/mp':mp,notes}))
    writeFileSync(file(name),JSON.stringify(obj));
  execFileSync('python3',['tools/build_area.py',id,'--areas',root]);
  writeSite(root,site);
  return [id,root,site];
}

function checkSphericalCrop(config,mp,osm,write,build) {
  const polar = structuredClone(config), walls = structuredClone(mp), ways = structuredClone(osm);
  for (const p of [...polar.zones,...Object.values(walls)]) { p.lat+=43; p.lng+=289.999; }
  polar.drive.origin = [179.989,80];
  polar.map = {center:[179.999,80],zoom:14,bounds:[79.9,179.9,80.1,180]};
  for (const w of ways.elements) for (const p of w.geometry) { p.lat+=43; p.lon+=289.999; }
  // Great-circle arcs bow north. The first crosses the target, the second misses it.
  for (const [i,[lat,a,b]] of [[79.9627,174.999,-175.001],[80,174.999,-175.001],
                              [80,-179.999,-179.998],[80,179.8,-179.8]].entries()) {
    ways.elements.push({type:'way',id:90+i,tags:{highway:i%2?'path':'residential',name:'arc'+i},
      nodes:[100+i,200+i],geometry:[{lat,lon:a},{lat,lon:b}]});
  }
  write('area',polar);
  write('data-src/mp',walls);
  write('data-src/osm',ways);
  const {roads,trails} = build();
  assert.deepEqual([...roads.features,...trails.features].map(f=>f.properties.name).filter(Boolean),
    ['arc0','arc2','arc3'],'高纬度和跨日界线的球面裁剪');
}

function checkRouteOrder(crags,mp,write,build,rejected) {
  const before = build();
  const factual = structuredClone(mp);
  factual.wall.routes.forEach((r,i) => { r.lr = i + 1; });
  write('data-src/mp',factual);
  const plain = build();
  assert.equal(plain.crags[0].key,'wall');
  assert.equal(plain.crags[0].sectors[0].ordered,true);
  assert.deepEqual(plain.crags[0].sectors[0].routes.map(r=>r.id),factual.wall.routes.map(r=>r.id));
  assert.deepEqual(build(),plain,'未写 lr、ordered、alone 时同一份小区域两次生成应一致');

  const withWall = extra => write('crags',[{...crags[0],...extra},...crags.slice(1)]);

  withWall({lr:{456:999998,458:0},alone:['457','461']});
  const sorted = build(), wall = sorted.crags[0], sec = wall.sectors[0];
  assert.equal(sec.ordered,true);
  assert.deepEqual(sec.routes.map(r=>r.id),['458','457','459','460','461','462','463','456']);
  for (const r of sec.routes) {
    if (r.id === '457' || r.id === '461') assert.equal(r.alone,true);
    else assert.ok(!('alone' in r),r.id+' 不应带 alone');
  }
  for (const field of ['lr','ordered','alone']) assert.ok(!(field in wall),'生成的岩壁对象不应保留 '+field);

  withWall({lr:{456:999998,458:0},ordered:false,alone:['457']});
  const unordered = build(), uWall = unordered.crags[0], uSec = uWall.sectors[0];
  assert.equal(uSec.ordered,false);
  assert.deepEqual(uSec.routes.map(r=>r.id),['458','457','459','460','461','462','463','456']);
  for (const r of uSec.routes) {
    if (r.id === '457') assert.equal(r.alone,true);
    else assert.ok(!('alone' in r),r.id+' 不应带 alone');
  }
  for (const field of ['lr','ordered','alone']) assert.ok(!(field in uWall),'生成的岩壁对象不应保留 '+field);

  withWall({lr:{464:1}});
  rejected(/wall.*lr.*464.*不在这面墙/);
  withWall({lr:{456:2}});
  rejected(/wall.*456.*457.*重复/);
  withWall({lr:{456:10,457:10}});
  rejected(/wall.*456.*457.*重复/);
  for (const bad of [[1],'1',null]) {
    withWall({lr:bad});
    rejected(/wall.*lr 请写成线路编号到次序的对象/);
  }
  for (const bad of [1.5,-1,'2',999999,true]) {
    withWall({lr:{456:bad}});
    rejected(/wall.*456.*lr.*0 到 999998 的整数/);
  }
  for (const bad of [true,'false',null]) {
    withWall({ordered:bad});
    rejected(/wall.*ordered 只能写 false/);
  }
  for (const bad of [{457:true},'457']) {
    withWall({alone:bad});
    rejected(/wall.*alone 请写成线路编号数组/);
  }
  withWall({alone:[457]});
  rejected(/wall.*alone.*457.*字符串/);
  withWall({alone:['464']});
  rejected(/wall.*alone.*464.*不在这面墙/);
  withWall({alone:['457','457']});
  rejected(/wall.*alone.*457.*重复/);

  for (const miss of [null,999999]) {
    const partial = structuredClone(factual);
    partial.wall.routes[1].lr = miss;
    write('data-src/mp',partial);
    withWall({lr:{456:10}});
    rejected(/wall.*123.*缺号.*457/);
    withWall({lr:{456:10,457:0}});
    const fixed = build().crags[0].sectors[0];
    assert.equal(fixed.ordered,true);
    assert.deepEqual(fixed.routes.map(r=>r.id),['457','458','459','460','461','462','463','456']);
  }

  const multi = structuredClone(factual);
  const [left,right] = [multi.wall.routes.slice(0,4),multi.wall.routes.slice(4)];
  right.forEach((r,i) => { r.lr = i < 2 ? 1 : i + 1; });
  right[1].type = ', 65 ft';
  multi.wall = {...multi.wall,routes:[],children:[
    {id:'1231',name:'Left Wall',lat:multi.wall.lat,lng:multi.wall.lng,children:[],routes:left},
    {id:'1232',name:'Right Wall',lat:multi.wall.lat,lng:multi.wall.lng,children:[],routes:right},
  ]};
  write('crags',crags);
  write('data-src/mp',multi);
  const multiPlain = build();
  assert.deepEqual(multiPlain.crags[0].sectors.map(s=>s.id),['1231','1232']);
  assert.deepEqual(multiPlain.crags[0].sectors.map(s=>s.ordered),[true,true]);

  withWall({lr:{456:10,458:0}});
  const onlyFirst = build();
  assert.equal(onlyFirst.crags[0].sectors[0].ordered,true);
  assert.deepEqual(onlyFirst.crags[0].sectors[0].routes.map(r=>r.id),['458','457','459','456']);
  assert.deepEqual(onlyFirst.crags[0].sectors[1],multiPlain.crags[0].sectors[1]);

  withWall({lr:{456:10,458:0,460:10,461:0}});
  const sharedLr = build();
  assert.deepEqual(sharedLr.crags[0].sectors.map(s=>s.ordered),[true,true]);
  assert.deepEqual(sharedLr.crags[0].sectors.map(s=>s.routes.map(r=>r.id)),
    [['458','457','459','456'],['461','462','463','460']]);

  withWall({ordered:false});
  assert.deepEqual(build().crags[0].sectors.map(s=>s.ordered),[false,false]);

  withWall({lr:{456:10,458:0,460:10,461:0},ordered:false,alone:['457','461'],type:{461:'Trad'}});
  const combined = build(), cWall = combined.crags[0], [s1,s2] = cWall.sectors;
  assert.deepEqual([s1.ordered,s2.ordered],[false,false]);
  assert.deepEqual([s1.routes.map(r=>r.id),s2.routes.map(r=>r.id)],
    [['458','457','459','456'],['461','462','463','460']]);
  for (const r of [...s1.routes,...s2.routes]) {
    if (r.id === '457' || r.id === '461') assert.equal(r.alone,true);
    else assert.ok(!('alone' in r),r.id+' 不应带 alone');
  }
  const r461 = s2.routes[0];
  assert.deepEqual([r461.id,r461.type,r461.t,r461.k,r461.ft,r461.ns,r461.alone],
    ['461','Trad, 65 ft','Trad','trad',65,'传统攀',true]);
  assert.deepEqual(s2.routes[1],multiPlain.crags[0].sectors[1].routes[2],'未在字段中列出的线路不应受影响');
  for (const field of ['lr','ordered','alone','type']) assert.ok(!(field in cWall),'生成的岩壁对象不应保留 '+field);

  write('data-src/mp',factual);
  write('crags',crags);
  assert.deepEqual(build(),plain,'去掉 lr、ordered、alone 后生成结果应与未写时一致');
  write('data-src/mp',mp);
  assert.deepEqual(build(),before,'恢复原始小区域后生成结果应与最初一致');
}

function checkRouteTypes(crags,mp,write,build,rejected) {
  const before = build();
  const factual = structuredClone(mp);
  factual.wall.routes.find(r=>r.id==='461').type = ', 400 ft (121 m), 4 pitches, Grade II';
  factual.wall.routes.find(r=>r.id==='459').type = '';
  write('data-src/mp',factual);
  const plain = build();
  assert.equal(plain.crags[0].key,'wall');
  const byId = data => Object.fromEntries(data.crags[0].sectors[0].routes.map(r=>[r.id,r]));
  const plainRoutes = byId(plain);
  assert.deepEqual([plainRoutes['461'].type,plainRoutes['461'].p,plainRoutes['461'].ft,plainRoutes['461'].k,plainRoutes['461'].t],
    [', 400 ft (121 m), 4 pitches, Grade II',4,400,'other','']);
  assert.deepEqual([plainRoutes['459'].type,plainRoutes['459'].p,plainRoutes['459'].ft,plainRoutes['459'].k,plainRoutes['459'].t],
    ['',1,null,'other','']);
  assert.deepEqual(build(),plain,'未写 type 时同一份小区域两次生成应一致');

  const withWall = extra => write('crags',[{...crags[0],...extra},...crags.slice(1)]);

  withWall({type:{461:'Trad',459:'Trad'}});
  const filled = build(), wall = filled.crags[0], routes = byId(filled);
  assert.equal(wall.key,'wall');
  assert.ok(!('type' in wall),'生成的岩壁对象不应保留 type');
  assert.deepEqual([routes['461'].type,routes['461'].p,routes['461'].ft,routes['461'].k,routes['461'].t,routes['461'].ns],
    ['Trad, 400 ft (121 m), 4 pitches, Grade II',4,400,'trad','Trad','传统攀']);
  assert.deepEqual([routes['459'].type,routes['459'].p,routes['459'].ft,routes['459'].k,routes['459'].t,routes['459'].ns],
    ['Trad',1,null,'trad','Trad','传统攀']);
  assert.deepEqual(routes['463'],plainRoutes['463'],'未在 type 中列出的线路不应受影响');

  for (const id of ['462','463']) {
    withWall({type:{[id]:'Trad'}});
    rejected(new RegExp(`wall.*${id}.*抓来的类型不为空`));
  }
  withWall({type:{464:'Trad'}});
  rejected(/wall.*type.*464.*不在这面墙/);
  for (const bad of ['Mixed','Ice','Alpine','Snow','trad','Rock','',1,true,null,['Trad'],'Trad, Sport']) {
    withWall({type:{461:bad}});
    rejected(/wall.*461.*type.*请改成 Trad、Sport、TR、Boulder、Aid 之一/);
  }
  for (const bad of ['Trad',['Trad'],1,true,null]) {
    withWall({type:bad});
    rejected(/wall.*type 请写成线路编号到类型的对象/);
  }

  write('crags',crags);
  assert.deepEqual(build(),plain,'去掉 type 后生成结果应与未写时一致');
  write('data-src/mp',mp);
  assert.deepEqual(build(),before,'恢复原始小区域后生成结果应与最初一致');
}

function evaluateFilters(data,values = {}) {
  const app = readFileSync('engine/app.js','utf8');
  const win = {DATA:structuredClone(data),navigator:{language:'zh-CN'}};
  new Function('window','localStorage',
    app.slice(0,app.indexOf('/* ---------------- tiles ---------------- */')) +
    'window.result = { D, classify, filters, defaults }; })();'
  )(win,{getItem:key => values[key] ?? null});
  return win.result;
}

function checkRouteGrades(crags,mp,write,build,rejected) {
  const before = build();
  const factual = structuredClone(mp);
  factual.wall.routes.forEach((r,i) => { r.lr = i + 1; });
  factual.wall.routes.find(r=>r.id==='457').grade = '4th';
  Object.assign(factual.wall.routes.find(r=>r.id==='458'),{grade:'5.9 A2',safety:''});
  write('data-src/mp',factual);
  const plain = build();
  assert.deepEqual(build(),plain,'未写 grade 时同一份小区域两次生成应一致');

  const routeOf = (data,cragKey,routeId) =>
    data.crags.find(c=>c.key===cragKey).sectors.flatMap(s=>s.routes).find(r=>r.id===routeId);
  const pick = (data,cragKey,routeId) => {
    const r = routeOf(data,cragKey,routeId);
    return [r.g,r.k,r.gn,r.vn];
  };
  const tierOf = (data,cragKey,routeId,values = {}) => {
    const r = routeOf(evaluateFilters(data,values).D,cragKey,routeId);
    return {tier:r.tier,why:r.why};
  };

  assert.deepEqual(pick(plain,'wall','457'),['4th','trad',null,null]);
  assert.deepEqual(tierOf(plain,'wall','457',{'cm-cap-trad':'6'}),{tier:'out',why:'难度不明'});
  assert.deepEqual(pick(plain,'wall','458'),['5.9 A2','aid',9,null]);
  assert.deepEqual(tierOf(plain,'wall','458',{'cm-cap-trad':'6'}),{tier:'out',why:'器械攀登'});
  assert.deepEqual(pick(plain,'wall','461'),['5.8','sport',8,null]);
  assert.deepEqual(tierOf(plain,'wall','461'),{tier:'pick',why:''});
  assert.deepEqual(pick(plain,'east','464'),['V2','boulder',null,2]);
  assert.deepEqual(tierOf(plain,'east','464'),{tier:'pick',why:''});

  const withWall = extra => write('crags',[{...crags[0],...extra},...crags.slice(1)]);
  const withEast = extra => write('crags',[crags[0],{...crags[1],...extra},...crags.slice(2)]);

  write('crags',[
    {...crags[0],grade:{457:'5.8 A6',458:'5.10c',459:'C2',461:' 5.11b '}},
    {...crags[1],grade:{464:'V4-5'}},
    ...crags.slice(2),
  ]);
  const graded = build();
  const wall = graded.crags.find(c=>c.key==='wall'), east = graded.crags.find(c=>c.key==='east');
  assert.ok(!('grade' in wall) && !('grade' in east),'生成的岩壁对象不应保留 grade');
  assert.deepEqual(pick(graded,'wall','457'),['5.8 A6','aid',8,null]);
  assert.deepEqual(tierOf(graded,'wall','457',{'cm-cap-trad':'6'}),{tier:'out',why:'器械攀登'});
  assert.deepEqual(pick(graded,'wall','458'),['5.10c','trad',10.5,null]);
  assert.deepEqual(tierOf(graded,'wall','458',{'cm-cap-trad':'4'}),{tier:'out',why:'超出 5.10b'});
  assert.deepEqual(tierOf(graded,'wall','458',{'cm-cap-trad':'5'}),{tier:'pick',why:''});
  assert.deepEqual(pick(graded,'wall','459'),['C2','aid',null,null]);
  assert.deepEqual(tierOf(graded,'wall','459',{'cm-types':'tr'}),{tier:'out',why:'器械攀登'});
  assert.deepEqual(pick(graded,'wall','461'),['5.11b','sport',11.25,null]);
  assert.deepEqual(tierOf(graded,'wall','461'),{tier:'out',why:'超出 5.10d'});
  assert.deepEqual(tierOf(graded,'wall','461',{'cm-cap-sport':'8'}),{tier:'pick',why:''});
  assert.deepEqual(routeOf(graded,'wall','462'),routeOf(plain,'wall','462'),'未在 grade 中列出的线路不应受影响');
  assert.deepEqual(pick(graded,'east','464'),['V4-5','boulder',null,5]);
  assert.deepEqual(tierOf(graded,'east','464'),{tier:'out',why:'超出 V4'});
  assert.deepEqual(tierOf(graded,'east','464',{'cm-cap-boulder':'5'}),{tier:'pick',why:''});

  withEast({grade:{464:'V-easy'}});
  const vEasy = build();
  assert.deepEqual(pick(vEasy,'east','464'),['V-easy','boulder',null,0]);
  assert.deepEqual(tierOf(vEasy,'east','464',{'cm-cap-boulder':'0'}),{tier:'pick',why:''});

  const combinedInput = structuredClone(factual);
  Object.assign(combinedInput.wall.routes.find(r=>r.id==='461'),{type:', 65 ft',grade:'4th'});
  write('data-src/mp',combinedInput);
  withWall({lr:{456:10,461:0},alone:['457','461'],type:{461:'Trad'},grade:{461:'5.10b'}});
  const combined = build(), cWall = combined.crags.find(c=>c.key==='wall'), cRoutes = cWall.sectors[0].routes;
  assert.equal(cRoutes[0].id,'461');
  assert.equal(cRoutes.at(-1).id,'456');
  assert.deepEqual(
    [cRoutes[0].type,cRoutes[0].t,cRoutes[0].g,cRoutes[0].k,cRoutes[0].gn,cRoutes[0].vn,cRoutes[0].ft,cRoutes[0].ns,cRoutes[0].alone],
    ['Trad, 65 ft','Trad','5.10b','trad',10.25,null,65,'传统攀',true]
  );
  assert.deepEqual(tierOf(combined,'wall','461',{'cm-cap-trad':'3'}),{tier:'out',why:'超出 5.10a'});
  assert.deepEqual(tierOf(combined,'wall','461',{'cm-cap-trad':'4'}),{tier:'pick',why:''});
  for (const field of ['lr','alone','type','grade']) assert.ok(!(field in cWall),'生成的岩壁对象不应保留 '+field);

  withWall({lr:{456:10,461:0},alone:['461'],type:{461:'Trad'},grade:{461:'5.8 A6'}});
  const combinedAid = build(), caRoute = combinedAid.crags.find(c=>c.key==='wall').sectors[0].routes[0];
  assert.deepEqual(
    [caRoute.id,caRoute.type,caRoute.t,caRoute.g,caRoute.k,caRoute.gn,caRoute.vn,caRoute.ft,caRoute.ns,caRoute.alone],
    ['461','Trad, 65 ft','Trad','5.8 A6','aid',8,null,65,'传统攀',true]
  );
  assert.deepEqual(tierOf(combinedAid,'wall','461',{'cm-cap-trad':'6'}),{tier:'out',why:'器械攀登'});

  write('data-src/mp',factual);
  for (const bad of [['5.8'],'5.8',1,true,null]) {
    withWall({grade:bad});
    rejected(/tiny-area crags\.json wall grade 请写成线路编号到难度的对象/);
  }
  withWall({grade:{464:'5.8'}});
  rejected(/tiny-area crags\.json wall grade 线路 464 不在这面墙，请核对线路编号或移到所属岩壁/);
  for (const bad of ['','   ',5.8,true,null,['5.8'],{}]) {
    withWall({grade:{461:bad}});
    rejected(/tiny-area crags\.json wall 线路 461 First Light 的 grade 为 .*，请改成非空的难度字符串/);
  }
  for (const bad of ['<b>5.8</b>','https://example.org/5.8']) {
    withWall({grade:{461:bad}});
    rejected(/tiny-area crags\.json wall 线路 461 First Light grade 必须为不带标签或网址的单行文本/);
  }
  for (const bad of ['4th','V3','ungraded']) {
    withWall({grade:{461:bad}});
    rejected(/tiny-area crags\.json wall 线路 461 First Light 的 grade 为 .*，无法识别难度，请核对线路类型和难度写法/);
  }
  for (const bad of ['5.9','4th','ungraded']) {
    withEast({grade:{464:bad}});
    rejected(/tiny-area crags\.json east 线路 464 Cone 的 grade 为 .*，无法识别难度，请核对线路类型和难度写法/);
  }
  for (const same of ['5.8',' 5.8 ']) {
    withWall({grade:{461:same}});
    rejected(/tiny-area crags\.json wall 线路 461 First Light 抓来的难度已经是 5\.8，请删掉 grade 中的这一条/);
  }
  for (const same of ['V2',' V2 ']) {
    withEast({grade:{464:same}});
    rejected(/tiny-area crags\.json east 线路 464 Cone 抓来的难度已经是 V2，请删掉 grade 中的这一条/);
  }

  write('crags',crags);
  assert.deepEqual(build(),plain,'去掉 grade 后生成结果应与未写时一致');
  write('data-src/mp',mp);
  assert.deepEqual(build(),before,'恢复原始小区域后生成结果应与最初一致');
}

function checkNoPhoto(crags,mp,write,build,rejected,dir) {
  const before = build();
  const photo = (id,suffix = 'smallMed_1') => ({img:`https://mountainproject.com/assets/photos/climb/${id}_${suffix}.jpg?cache=1`});
  const pictured = structuredClone(mp);
  const [left,right] = [pictured.wall.routes.slice(0,4),pictured.wall.routes.slice(4)];
  left[0].photos = [photo(300001),photo(127351606,'large_3'),photo(300002),photo(1273516060,'smallMed_4')];
  left[1].photos = [photo(300003)];
  pictured.wall = {
    ...pictured.wall,
    photos:[photo(100001),photo(127351606,'smallMed_1'),photo(100002),photo(100003)],
    routes:[],
    children:[
      {id:'1231',name:'Left Wall',lat:pictured.wall.lat,lng:pictured.wall.lng,children:[],
        photos:[photo(200001),photo(127351606,'medium_2'),photo(200002)],routes:left},
      {id:'1232',name:'Right Wall',lat:pictured.wall.lat,lng:pictured.wall.lng,children:[],
        photos:[photo(200003)],routes:right},
    ],
  };
  pictured.east.photos = [photo(127351606,'smallMed_5'),photo(400001)];
  write('data-src/mp',pictured);
  const plain = build();
  assert.deepEqual(build(),plain,'未写 nophoto 时同一份小区域两次生成应一致');

  const withWall = extra => write('crags',[{...crags[0],...extra},...crags.slice(1)]);

  withWall({nophoto:['127351606']});
  const filtered = build();
  const wall = filtered.crags.find(c=>c.key==='wall'), east = filtered.crags.find(c=>c.key==='east');
  assert.ok(!('nophoto' in wall),'生成的岩壁对象不应保留 nophoto');
  assert.ok(!readFileSync(join(dir,'data.js'),'utf8').includes('"nophoto"'),'data.js 不应写入 nophoto 字段');
  assert.deepEqual(wall.ph.map(p=>p.u),[photo(100001).img,photo(100002).img,photo(100003).img]);
  assert.deepEqual(wall.sectors[0].ph.map(p=>p.u),[photo(200001).img,photo(200002).img]);
  assert.deepEqual(wall.sectors[1].ph.map(p=>p.u),[photo(200003).img]);
  assert.deepEqual(wall.sectors[0].routes[0].ph.map(p=>p.u),
    [photo(300001).img,photo(300002).img,photo(1273516060,'smallMed_4').img]);
  assert.deepEqual(wall.sectors[0].routes[1].ph.map(p=>p.u),[photo(300003).img]);
  assert.deepEqual(east.ph.map(p=>p.u),[photo(127351606,'smallMed_5').img,photo(400001).img]);
  assert.equal(filtered.offline.counts.photos,plain.offline.counts.photos - 3);

  write('crags',[
    {...crags[0],nophoto:['127351606']},
    {...crags[1],nophoto:['127351606']},
    ...crags.slice(2),
  ]);
  build();
  const raw = readFileSync(join(dir,'data.js'),'utf8');
  assert.ok(!raw.includes('"nophoto"') && !/\/climb\/127351606_/.test(raw),'data.js 不应写入 nophoto 或被撤掉的照片');

  for (const bad of ['127351606',{127351606:true},127351606,true,null]) {
    withWall({nophoto:bad});
    rejected(/tiny-area crags\.json wall nophoto 请写成照片编号字符串数组/);
  }
  withWall({nophoto:[127351606]});
  rejected(/tiny-area crags\.json wall nophoto 照片编号 127351606 请改成字符串/);
  for (const bad of [true,null]) {
    withWall({nophoto:[bad]});
    rejected(/tiny-area crags\.json wall nophoto 照片编号 .* 请改成字符串/);
  }
  withWall({nophoto:['127351606','127351606']});
  rejected(/tiny-area crags\.json wall nophoto 照片 127351606 重复，请只列一次/);
  for (const missing of ['999999999','400001','']) {
    withWall({nophoto:[missing]});
    rejected(new RegExp(`tiny-area crags\\.json wall nophoto '${missing}' 这面墙已经没有这张照片，请删掉 nophoto 中的这一条`));
  }

  write('crags',crags);
  assert.deepEqual(build(),plain,'去掉 nophoto 后生成结果应与未写时一致');
  write('data-src/mp',mp);
  assert.deepEqual(build(),before,'恢复原始小区域后生成结果应与最初一致');
}

function checkSplit(crags,mp,write,build,rejected,dir) {
  const beforeRaw = readFileSync(join(dir,'data.js'));
  const before = build();
  const wallPh = {img:'https://mountainproject.com/assets/photos/climb/500001_smallMed_1.jpg'};
  const leafPh = {img:'https://mountainproject.com/assets/photos/climb/500002_smallMed_1.jpg'};
  const factual = structuredClone(mp);
  factual.wall.photos = [wallPh];
  factual.wall.routes.forEach((r,i) => { r.lr = i + 1; });
  factual.wall.routes.find(r=>r.id==='461').type = ', 65 ft';
  factual.wall.routes.find(r=>r.id==='457').grade = '4th';
  write('data-src/mp',factual);

  const baseWall = {
    ...crags[0],
    lr:{456:999998,458:0},
    alone:['457','461'],
    type:{461:'Trad'},
    grade:{457:'5.9'},
  };
  const withWall = extra => write('crags',[{...baseWall,...extra},...crags.slice(1)]);
  withWall({});
  const unsplit = build();
  const unsplitRaw = readFileSync(join(dir,'data.js'));
  const origWall = unsplit.crags.find(c=>c.key==='wall');
  const origSec = origWall.sectors[0];
  assert.deepEqual(origSec.routes.map(r=>r.id),['458','457','459','460','461','462','463','456']);

  const parts = [
    {name:bi('左段','Left'),first:'458',note:bi('从左端起。','From the left end.')},
    {name:bi('中段','Middle'),first:'459',note:bi('中间墙面。','Middle face.')},
    {name:bi('右段','Right'),first:'462',note:bi('右侧收尾。','Right finish.')},
  ];
  withWall({split:parts});
  const splitData = build();
  const splitWall = splitData.crags.find(c=>c.key==='wall');
  assert.ok(!('split' in splitWall),'生成的岩壁对象不应保留 split');
  assert.ok(!readFileSync(join(dir,'data.js'),'utf8').includes('"split"'),'data.js 不应写入 split 字段');
  assert.equal(splitWall.sectors.length,3);
  assert.deepEqual(splitWall.sectors.map(s=>s.routes.map(r=>r.id)),
    [['458','457'],['459','460','461'],['462','463','456']]);
  assert.deepEqual(splitWall.sectors.flatMap(s=>s.routes),origSec.routes,
    '切开后各段首尾相接、一条不少、次序和线路属性不变');
  for (const [i,sec] of splitWall.sectors.entries()) {
    assert.equal(sec.id,origSec.id);
    assert.equal(sec.url,origSec.url);
    assert.equal(sec.lat,origSec.lat);
    assert.equal(sec.lng,origSec.lng);
    assert.equal(sec.ordered,true);
    assert.deepEqual(sec.ph,[],'切段后各段不应继承整墙照片');
    assert.deepEqual(sec.name,parts[i].name);
    assert.deepEqual(sec.note.note,parts[i].note);
  }
  assert.deepEqual(splitWall.ph,origWall.ph);
  assert.equal(splitData.offline.counts.photos,unsplit.offline.counts.photos);
  assert.equal(
    JSON.stringify(splitData.crags.filter(c=>c.key!=='wall')),
    JSON.stringify(unsplit.crags.filter(c=>c.key!=='wall')),
    '未写 split 的岩壁生成结果应逐字节一致'
  );

  // When a wall wraps a single child leaf sector, the unsplit sector's photos move to wall.ph without duplicates.
  const wrapped = structuredClone(factual);
  wrapped.wall = {
    ...wrapped.wall,
    photos:[wallPh],
    routes:[],
    children:[{id:'1231',name:'Only Leaf',lat:wrapped.wall.lat,lng:wrapped.wall.lng,
      photos:[wallPh,leafPh],children:[],routes:factual.wall.routes}],
  };
  write('data-src/mp',wrapped);
  withWall({split:parts});
  const wrappedWall = build().crags.find(c=>c.key==='wall');
  assert.deepEqual(wrappedWall.sectors.map(s=>s.id),['1231','1231','1231']);
  assert.ok(wrappedWall.sectors.every(s=>s.ph.length===0));
  assert.deepEqual(wrappedWall.ph.map(p=>p.u),[wallPh.img,leafPh.img]);

  // Error 1: scraped more than one leaf sector.
  const multi = structuredClone(factual);
  multi.wall = {
    ...multi.wall,
    routes:[],
    children:[
      {id:'1231',name:'Left Wall',lat:multi.wall.lat,lng:multi.wall.lng,children:[],routes:factual.wall.routes.slice(0,4)},
      {id:'1232',name:'Right Wall',lat:multi.wall.lat,lng:multi.wall.lng,children:[],routes:factual.wall.routes.slice(4)},
    ],
  };
  write('data-src/mp',multi);
  withWall({split:parts});
  rejected(/tiny-area crags\.json wall split 只适用于一个原分区，抓到 2 个分区/);

  // Error 2: no reliable left-to-right order (ordered: false, missing lr, duplicate lr).
  write('data-src/mp',factual);
  withWall({ordered:false,split:parts});
  rejected(/tiny-area crags\.json wall split 需要可靠的左右次序.*ordered: false/);
  for (const miss of [null,999999]) {
    const partial = structuredClone(factual);
    partial.wall.routes.find(r=>r.id==='457').lr = miss;
    write('data-src/mp',partial);
    write('crags',[{...crags[0],split:[{...parts[0],first:'456'},parts[1]]},...crags.slice(1)]);
    rejected(/tiny-area crags\.json wall 分区 123.*split 需要可靠的左右次序，有线路缺号.*457/);
  }
  const dupLr = structuredClone(factual);
  dupLr.wall.routes.find(r=>r.id==='457').lr = 1;
  write('data-src/mp',dupLr);
  write('crags',[{...crags[0],split:[{...parts[0],first:'456'},parts[1]]},...crags.slice(1)]);
  rejected(/tiny-area crags\.json wall 分区 123.*lr 重复/);

  // Error 3: first segment does not start from the first route after sorting.
  write('data-src/mp',factual);
  withWall({split:[{...parts[0],first:'457'},parts[1]]});
  rejected(/tiny-area crags\.json wall split 第 1 段 first 请改成排好次序后的第一条线路 458/);

  // Error 4: route id not on this crag (or not a string).
  for (const bad of ['464','999999',459]) {
    withWall({split:[parts[0],{...parts[1],first:bad}]});
    rejected(/tiny-area crags\.json wall split 第 2 段 first .* 不在这面墙/);
  }

  // Error 5: reversed order or duplicate first.
  withWall({split:[parts[0],parts[2],parts[1]]});
  rejected(/tiny-area crags\.json wall split 第 3 段 first 459 次序倒了或重复/);
  withWall({split:[parts[0],{...parts[1],first:'458'}]});
  rejected(/tiny-area crags\.json wall split 第 2 段 first 458 次序倒了或重复/);

  // Error 6: missing English / Chinese / blank / non-bilingual name or note.
  for (const field of ['name','note']) {
    for (const bad of [{zh:'只有中文'},{zh:'中文',en:'   '},{en:'English only'},'纯字符串',null]) {
      withWall({split:[{...parts[0],[field]:bad},parts[1]]});
      rejected(new RegExp(`tiny-area crags\\.json wall split 第 1 段 ${field} 请同时填写非空的中文 zh 和英文 en`));
    }
  }

  // Error 7: fewer than 2 segments or non-object item.
  for (const bad of [[parts[0]],[],{}]) {
    withWall({split:bad});
    rejected(/tiny-area crags\.json wall split 请写成至少 2 段的数组/);
  }
  withWall({split:[parts[0],'459']});
  rejected(/tiny-area crags\.json wall split 第 2 段 请写成含 name、first 和 note 的对象/);

  withWall({});
  assert.deepEqual(build(),unsplit,'去掉 split 后生成结果应与未写时一致');
  assert.ok(readFileSync(join(dir,'data.js')).equals(unsplitRaw),'去掉 split 后 data.js 应逐字节一致');
  write('crags',crags);
  write('data-src/mp',mp);
  assert.deepEqual(build(),before,'恢复原始小区域后生成结果应与最初一致');
  assert.ok(readFileSync(join(dir,'data.js')).equals(beforeRaw),'恢复原始小区域后 data.js 应逐字节一致');
}

// Exercise changes to a second copy so screenshots always use the documented sample.
async function checkInputs(tmp,check) {
  const [id,root,site] = createFixture(tmp);
  const dir = join(root,id);
  const read = name => JSON.parse(readFileSync(join(dir,name+'.json')));
  const write = (name,data) => writeFileSync(join(dir,name+'.json'),JSON.stringify(data));
  const build = () => {
    execFileSync('python3',['tools/build_area.py',id,'--areas',root],{stdio:'pipe'});
    return JSON.parse(readFileSync(join(dir,'data.js'),'utf8').slice(12,-1));
  };
  const config = read('area'), crags = read('crags'), mp = read('data-src/mp'), osm = read('data-src/osm');
  const rejected = pattern => assert.throws(build,e => pattern.test(e.stderr.toString()));
  write('area',{...config,order:'2'});
  rejected(/order/);
  write('area',config);
  for (const [field,insert] of [
    ['alt',w=>w.routes[0].photos[0].alt='story'],
    ['caption',w=>w.photos=[{img:w.routes[0].photos[0].img,caption:'story'}]],
    ['sections',w=>w.sections={}],
    ['comments',w=>w.routes[0].comments=[]],
    ['description',w=>w.children=[{...mp.east,description:'story'}]]
  ]) {
    const data = structuredClone(mp);
    insert(data.wall);
    write('data-src/mp',data);
    rejected(new RegExp('非约定字段.*'+field));
  }
  for (const [field,value] of [['votes','<b>'],['stars',4.1],['lr',false],['length','9'],['pitches',1.2],['ft',-1]]) {
    const data = structuredClone(mp);
    data.wall.routes[0][field] = value;
    write('data-src/mp',data);
    rejected(new RegExp('456 Route '+field));
  }
  write('data-src/mp',{...mp,wall:{...mp.wall,lat:'<b>'}});
  rejected(/123 lat/);
  for (const grade of ['', '   ', 'ungraded', 'V3oops']) {
    write('data-src/mp',{...mp,east:{...mp.east,routes:[{...mp.east.routes[0],grade}]}});
    rejected(/抱石线难度缺失 1\/2，超过 2%/);
  }
  write('data-src/mp',mp);
  const notes = read('notes');
  for (const p of [0,2,3.5,true,'3']) {
    write('notes',{routes:{456:{...note,p}}});
    rejected(/456 Route.*(段数|note.p)/);
  }
  write('notes',{routes:{456:note}});
  rejected(/456 Route.*段数/);
  write('notes',{routes:{456:{pitches:[{ft:'<img>'}]}}});
  rejected(/456 Route.*第 1 段 ft/);
  const pitches = structuredClone(note.pitches);
  pitches[0].t = bi('','');
  write('notes',{routes:{456:{...note,p:3,sum:bi('',''),pitches},999:{sum:'?'}},sectors:{888:{note:'?'}}});
  const overriddenRoute = build().crags[0].sectors[0].routes[0];
  assert.equal(overriddenRoute.p,3);
  assert.ok(!('sum' in overriddenRoute.note));
  assert.ok(!('t' in overriddenRoute.note.pitches[0]));
  const result = spawnSync('python3',['tools/build_area.py',id,'--areas',root],{encoding:'utf8'});
  assert.equal(result.status,0);
  assert.match(result.stderr,/routes 999/);
  assert.match(result.stderr,/sectors 888/);
  write('notes',notes);
  write('data-src/osm',{elements:[...osm.elements,{type:'node',id:98,tags:{climbing:'crag',name:'Far Wall'},lon:-110,lat:'<img>'}]});
  rejected(/Far Wall lat/);
  write('data-src/osm',osm);
  const moved = structuredClone(config);
  moved.zones[0].lat -= .003;
  moved.offline = {boxes:{walk:{zone:'lot'}},plan:[['sat','walk',18,18]]};
  write('area',moved);
  const shifted = build(), a = shifted.crags.find(c=>c.key==='wall').approach;
  const [south,west,north,east] = shifted.offline.boxes.walk;
  for (const [x,y] of [...a.start,...a.trail,...a.off])
    assert.ok(x>=west && x<=east && y>=south && y<=north,'离线框漏掉起步或步道 '+[x,y]);
  assert.deepEqual(a.start,[[-110,36.997],[-110,37]]);
  assert.deepEqual([a.start_m,a.end_m,a.off_m,a.trail_m],[334,0,334,111]);
  moved.checks = {maxOff:333};
  write('area',moved);
  rejected(/离路 334 米/);
  moved.checks = {maxApproach:445};
  write('area',moved);
  rejected(/总距离须小于 445 米/);
  write('area',config);
  const far = ['primary_link','residential','path'].map((highway,i)=>({type:'way',tags:{highway,name:'remote-'+i},
    id:80+i,nodes:[80+i,90+i],geometry:[{lon:-110,lat:37.05},{lon:-110,lat:37.06}]}));
  write('data-src/osm',{elements:[...osm.elements,...far]});
  const near = build();
  assert.deepEqual([...near.roads.features,...near.trails.features].map(f=>f.properties.name).filter(Boolean),['remote-0']);
  checkSphericalCrop(config,mp,osm,write,build);
  write('area',config);
  write('data-src/mp',mp);
  write('data-src/osm',{elements:osm.elements.slice(0,2)});
  rejected(/tiny-area.*osm.json.*没有可用步道/);
  write('data-src/osm',{elements:osm.elements.slice(2)});
  rejected(/tiny-area.*osm.json.*没有可用车道/);
  write('data-src/osm',osm);
  checkRouteOrder(crags,mp,write,build,rejected);
  checkRouteTypes(crags,mp,write,build,rejected);
  checkRouteGrades(crags,mp,write,build,rejected);
  checkNoPhoto(crags,mp,write,build,rejected,dir);
  checkSplit(crags,mp,write,build,rejected,dir);
  crags[0].at = [37.001,-110.005]; // close to a disconnected trail
  write('crags',crags);
  rejected(/tiny-area wall .*步道 \d+ 米，离路 458 米.*400 米/);
  config.checks = {maxOff:458};
  write('area',config);
  build();
  config.zones[0].maxOff = 300;
  write('area',config);
  rejected(/wall .*离路 458 米.*300 米/);
  crags[0].offOk = true;
  write('crags',crags);
  build();
  config.checks.maxApproach = 400;
  write('area',config);
  rejected(/总距离须小于 400 米/);
  delete config.checks;
  delete crags[0].offOk;
  crags[0].at = [36.9999,-110];
  crags[0].way = '沿步道直行';
  crags[1].zone = 'lot';
  crags[1].at = [37.0002,-110];
  write('crags',crags);
  config.zones[0].group = bi('山谷','Valley');
  config.zones[0].note = bi('车程 {lot} 公里','Drive {lot} km');
  config.drive = {legs:[{key:'lot',from:config.drive.origin,to:'lot'}]};
  const info = {home:{warn:bi('注意封闭','Closures')},sections:[{title:'From file',when:'onsite',items:[]}]};
  write('info',info);
  config.home = {warn:'Area warning'};
  write('area',config);
  const overridden = build();
  assert.equal(overridden.reminder,config.home.warn);
  assert.deepEqual(overridden.info.sections,config.info.sections);
  delete config.home;
  delete config.info;
  delete config.title;
  write('area',config);
  mkdirSync(join(dir,'text'));
  write('text/20',{crags:{wall:{way:{en:'Take the trail.'},walk:{en:'bad'}}},
    routes:{456:{sum:{en:'Example'}},457:{pitches:[{t:{en:'First ledge'}}]}},
    sectors:{123:{note:'起步'}}});
  rejected(/invalid walk time for wall/);
  write('text/30',{crags:{wall:{way:{en:'Straight ahead.'},walk:{en:'15 min'}}},
    routes:{456:{sum:'第二版'}},sectors:{123:{note:{en:'Start'}}}});
  const rs = mp.wall.routes;
  Object.assign(rs[0],{grade:'5.9 R',safety:'',lr:9});
  Object.assign(rs[1],{grade:'5.10b/c PG13',lr:1});
  Object.assign(rs[2],{grade:'5.10a A0',type:'Trad'});
  Object.assign(rs[3],{grade:'5.9 A3+',type:'Trad, Aid'});
  Object.assign(rs[4],{grade:'C1',type:'Trad'});
  Object.assign(rs[7],{grade:'5.11a',type:'Trad, Aid'});
  mp.wall.photos = [{img:'https://MOUNTAINPROJECT.COM:443/wall.jpg?token=Ab#fragment'}];
  rs[0].photos.push({img:'https://MountainProject.Com/p.jpg'});
  write('data-src/mp',mp);
  const data = build(), wall = data.crags[0], sec = wall.sectors[0];
  assert.deepEqual(data.title,bi('小岩场 攀岩地图','Tiny Climbing Map'));
  assert.equal(data.zones[0].kind,'mixed');
  assert.deepEqual(data.zones[0].note,bi('车程 0.9 公里','Drive 0.9 km'));
  assert.deepEqual(data.zones[0].group,config.zones[0].group);
  assert.deepEqual(data.info.sections,info.sections);
  assert.deepEqual(data.reminder,info.home.warn);
  assert.deepEqual(wall.approach,{trail:[],trail_m:0,off_m:11,off:[[-110,37],[-110,36.9999]]});
  assert.deepEqual(wall.way,bi('沿步道直行','Straight ahead.'));
  assert.deepEqual(wall.walk,bi('约 15 分钟','15 min'));
  assert.deepEqual(sec.note.note,bi('起步','Start'));
  assert.equal(sec.ordered,false);
  assert.deepEqual(sec.routes.map(r=>r.id),rs.map(r=>r.id));
  assert.deepEqual(sec.routes[0].note.sum,bi('第二版','Example'));
  assert.deepEqual(sec.routes[1].note.pitches[0],{...note.pitches[0],t:bi('沿裂缝到平台','First ledge')});
  assert.equal(sec.routes[1].note.pitches.length,3);
  assert.deepEqual(sec.routes.slice(0,2).map(r=>r.x),['R','PG13']);
  assert.deepEqual([2,3,4,7].map(i=>[sec.routes[i].k,sec.routes[i].gn]),
    [['aid',10],['aid',9],['aid',null],['aid',11]]);
  assert.equal(wall.ph[0].u,'https://mountainproject.com/wall.jpg?token=Ab');
  assert.equal(sec.routes[0].ph[1].u,'https://mountainproject.com/p.jpg');
  writeSite(root,site);
  await check(id,root,site);
  // Simulate old imported data, bypassing validation in the data generator.
  wall.ph.unshift({u:'https://%zz/p.jpg'});
  sec.url='https://%zz/guide';
  writeFileSync(join(root,id,'data.js'),'window.DATA='+JSON.stringify(data)+';');
  writeSite(root,site);
  assert.ok(!readFileSync(join(site,id,'sw.js'),'utf8').split('function bundledFiles()')[0].includes('%zz'));
  mkdirSync(join(site,'retired'));
  assert.throws(()=>writeSite(root,site),/retired/);
  assert.ok(existsSync(join(site,'retired')));
}

const temporary = () => mkdtempSync(join(tmpdir(),'climbing-maps-'));
export async function withFixture(check) {
  const tmp = temporary();
  try {
    await check(...createFixture(tmp));
    await checkInputs(join(tmp,'variant'),check);
    await check(...largeFixture(join(tmp,'large')));
    await check(...largeFixture(join(tmp,'dense'),true));
  }
  finally { rmSync(tmp,{recursive:true,force:true}); }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log((process.argv.includes('--dense') ? largeFixture(temporary(),true) :
    (process.argv.includes('--large') ? largeFixture : createFixture)(temporary()))[2]);
