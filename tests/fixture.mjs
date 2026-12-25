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
