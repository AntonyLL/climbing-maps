import assert from 'node:assert/strict';

// Run the bundled app and its registered click listeners. Only browser geometry,
// storage and the map renderer are simulated.
export function mount(app,data,css,language='zh',extra={}) {
  const frames=[], scrolled=[];
  const D = structuredClone(data), nodes = new Map(), events = {}, calls = [], routeDetails = new Map(), storage = extra.prefs || new Map();
  const noop = ()=>{}, rects = {'.maplibregl-ctrl-compass':{bottom:106,right:52},
    '.maplibregl-ctrl-scale':{left:8,bottom:94},'.maplibregl-ctrl-attrib-button':{right:52},'#handle':{top:262,left:150,right:230,bottom:306},'#card':{top:262},'#top':{left:8,bottom:54},'#tools':{left:299.43,bottom:240}};
  const clusterWidth = Number(css.match(/\.mk\.zone\.cluster\{width:(\d+)px/)[1]);
  function registerDetails(html) {
    for (const [,id,index] of String(html||'').matchAll(/<details id="(r[^"]+)" data-index="(\d+)"/g)) {
      routeDetails.set(id,{
        id,dataset:{index},open:false,listeners:{},
        addEventListener(k,fn){ this.listeners[k]=fn; },
        insertAdjacentHTML(_,body){ this.body=body; },
        scrollIntoView(opts){ scrolled.push({key:'#'+id,opts}); },
        remove(){ routeDetails.delete(id); },
      });
    }
  }
  function element(key) {
    const classes = new Set(), attrs = {};
    let scroll = 0, disabled = false;
    return {hidden:true,open:false,get disabled(){return disabled;},set disabled(v){disabled=Boolean(v);},style:{setProperty:noop},dataset:{},classList:{
      contains:c=>classes.has(c),add:c=>classes.add(c),remove:c=>classes.delete(c),
      toggle:(c,on)=>on?classes.add(c):classes.delete(c)},
      setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k],
      firstElementChild:{scrollHeight:128,clientHeight:44},lastElementChild:{offsetWidth:44},
      addEventListener(k,fn){ this[k]=fn; },querySelector:$,
      querySelectorAll:sel=>sel==='.rt[open]'?[...routeDetails.values()].filter(d=>d.open):sel==='.rt'?[...routeDetails.values()]:[],
      focus:noop,scrollIntoView(opts){ scrolled.push({key,opts}); },
      insertAdjacentHTML(_,html){ registerDetails(html); this.inserted=(this.inserted||'')+html; },
      showModal(){ this.open=true; },close(){ this.open=false; },remove:noop,appendChild:noop,offsetHeight:44,
      get offsetWidth(){return classes.has('cluster') ? clusterWidth : classes.has('compact') ? 44 : key==='#tools' ? 60 : 106;},
      getBoundingClientRect(){return rects[key] || this.rect;},
      set scrollTop(n){scroll=Math.min(n,this.max??500);},get scrollTop(){return scroll;},
      set innerHTML(v){
        this.html=v; this.scrollTop=0;
        if (key==='#cardBody') nodes.set('.parkingWarn',v.includes('parkingWarn') ? element('warning') : null);
        if (key==='#panelBody') { routeDetails.clear(); registerDetails(v); }
      },get innerHTML(){return this.html;}};
  }
  function $(key) {
    if (!nodes.has(key)) nodes.set(key,element(key));
    return nodes.get(key);
  }
  const document = {querySelector:$,querySelectorAll:sel=>sel==='.rt'?[...routeDetails.values()]:[],
    getElementById:id=>routeDetails.get(id)||null,createElement:element,body:element(),documentElement:element(),
    addEventListener:(k,fn)=>events[k]=fn};
  const navigator = {language,...(extra.serviceWorker ? {serviceWorker:extra.serviceWorker} : {}),...(extra.storage ? {storage:extra.storage} : {})};
  const win = {DATA:D,addEventListener:(k,fn)=>events['win:'+k]=fn,navigator,...(extra.caches ? {caches:extra.caches} : {})};
  const map = {zoom:12.3,project:([x,y])=>({x:167.87+(x+110)*7187,y:242-(y-37)*9000}),
    getContainer:()=>({clientHeight:rects['#card'].top+16,clientWidth:375}),getCanvas:()=>element(),
    resize:()=>calls.push('resize'),getZoom:()=>map.zoom,getMaxZoom:()=>20.5,getMinZoom:()=>D.map.minZoom,
    setMaxBounds:noop,setMinZoom:noop,
    easeTo:options=>calls.push({ease:options}),on:(k,fn)=>events['map:'+k]=fn,addControl:noop,setFilter:noop,setLayoutProperty:noop,
    cameraForBounds({points},{padding:p,maxZoom}) {
      const axis = i=>points.map(a=>a[i]), span = i=>Math.max(...axis(i))-Math.min(...axis(i));
      const scale = Math.min((375-p.left-p.right)/span(0),(map.getContainer().clientHeight-p.top-p.bottom)/span(1)/1.25);
      return {center:points[0],zoom:Math.min(maxZoom,Math.log2(scale*360/512))};
    },
    fitBounds(b,options) {
      calls.push({points:b.points,options});
      map.zoom=map.cameraForBounds(b,options).zoom;
      const scale=512*2**map.zoom/360, p=options.padding;
      const west=Math.min(...b.points.map(a=>a[0])),north=Math.max(...b.points.map(a=>a[1]));
      map.project=([x,y])=>({x:p.left+(x-west)*scale,y:p.top+(north-y)*scale*1.25});
    }};
  class Marker {
    constructor({element}) {this.el=element;}
    getElement(){return this.el;}
    getLngLat(){return this.pos;}
    setLngLat([lng,lat]){this.pos={lng,lat};return this;}
    addTo(){return this;}
  }
  const lib = {Map:class {constructor(){return map;}},Marker,NavigationControl:class {},ScaleControl:class {},
    MercatorCoordinate:class {
      constructor(x,y){this.x=x;this.y=y;}
      static fromLngLat([x,y]){return new this(x/360,-y*1.25/360);}
      toLngLat(){return [this.x*360,-this.y*360/1.25];}
    },
    AttributionControl:class {},LngLatBounds:class {points=[];extend(p){this.points.push(p);}}};
  const env = {window:win,document,maplibregl:lib,navigator:win.navigator,innerHeight:667,innerWidth:375,
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))},
    matchMedia:()=>({matches:false}),MutationObserver:class{observe(){}},
    requestAnimationFrame:fn=>frames.push(fn),setTimeout:noop,clearTimeout:noop,
    ...(extra.caches ? {caches:extra.caches} : {}),...(extra.fetch ? {fetch:extra.fetch} : {}),
    ...(extra.MessageChannel ? {MessageChannel:extra.MessageChannel} : {})};
  new Function(...Object.keys(env),app.replace('window.__rr = {',
    'window.__rr = {lots,parkingGroups,cragMarkers,labelParking,localizeMap,resizeMap,isDownloading:()=>downloading,offlineState:()=>offline,'))(...Object.values(env));
  const ui = win.__rr, startTitle = document.title;
  const {zoom,project}=map;
  events['map:move']();
  frames.splice(0).forEach(fn=>fn());
  assert.equal($('#card').hidden,false);
  const before=structuredClone(ui.S);
  for (const id of ['btn3d','btnBase','btnMe']) {
    assert.equal($('#'+id).disabled,true);
    $('#'+id).onclick();
  }
  assert.deepEqual(ui.S,before,'加载前地图按钮不能改变状态');
  action('zone:'+D.zones[0].key);
  action('crag:'+D.crags[0].key);
  action('lang:en');
  assert.equal(ui.S.crag,D.crags[0].key);
  assert.deepEqual(calls,[],'样式加载前不能移动镜头');
  events['map:style.load']();
  assert.equal($('#btnBase').disabled,false);
  assert.ok(calls.at(-1).points.some(([lng,lat])=>lng===D.crags[0].lng&&lat===D.crags[0].lat));
  events['map:load']();
  ui.setView('drive');
  action('lang:'+language);
  Object.assign(map,{zoom,project});
  calls.length=0;
  function photo(caption) {
    $('img').dataset.c=caption;
    events.click({target:{closest:sel=>sel==='.phs button'?element():null}});
    return $('p').textContent;
  }
  function action(action) {
    const button = action==='warning' ? $('.parkingWarn') : element();
    button.dataset.action=action;
    events.click({target:{closest:sel=>sel==='.phs button'?null:button}});
  }
  return {...ui,D,document,startTitle,action,photo,$,calls,rects,events,scrolled,routeDetails,click:m=>m.getElement().click({stopPropagation:noop})};
}

function checkParking(ui) {
  const {D,S,map,lots,parkingGroups,labelParking,click,action,calls,$} = ui;
  function layout() {
    labelParking();
    const boxes=[], keys=[];
    for (const [i,m] of lots.entries()) {
      const e=m.getElement();
      if (e.style.display==='none') continue;
      const {lng,lat}=m.getLngLat(), {x,y}=map.project([lng,lat]), w=e.offsetWidth;
      assert.ok(!e.style.translate);
      for (const b of boxes) assert.ok(Math.abs(x-b.x)>=(w+b.w)/2 || Math.abs(y-b.y)>=44,'停车点点击区域相交');
      boxes.push({x,y,w});
      const group=parkingGroups[i];
      keys.push(...group.map(p=>p.key));
      if (group.length>1) assert.equal(e.innerHTML,'<span>P '+group.length+'</span>');
    }
    assert.deepEqual(keys.sort(),D.zones.map(p=>p.key).sort());
    return boxes.length;
  }
  const initial=map.project;
  assert.ok(layout()<40);
  for (const target of D.zones) {
    map.project=initial; map.zoom=12.3;
    for (let step=0;step<10 && S.view==='drive';step++) {
      layout();
      const i=lots.findIndex((m,i)=>m.getElement().style.display!=='none' && parkingGroups[i].includes(target));
      const group=parkingGroups[i], zoom=map.zoom;
      calls.length=0;
      click(lots[i]);
      if (group.length===1) break;
      assert.equal(S.view,'drive','点聚合标记不应直接进入某个停车点');
      if (!S.cluster) {
        assert.deepEqual(calls.at(-1)?.points.slice(0,group.length),group.map(p=>[p.lng,p.lat]));
        const {left,top}=calls.at(-1).options.padding;
        assert.ok(left>=8+100+8+29 && top>=54+8+22,'点聚合后停车标记应避开署名按钮和比例尺');
        assert.ok(map.zoom>=zoom+.5,'点聚合后必须明显放大');
      } else {
        assert.ok($('#cardBody').innerHTML.includes('data-action="zone:'+target.key+'"'));
        action('zone:'+target.key);
      }
    }
    assert.equal(S.view,target.key);
    $('#place').onclick();
  }
  D.zones.length=11;
  lots.length=11;
  const separated=([x,y])=>({x:165+(x+110)*12500,y:425-(y-37)*20000});
  map.project=separated;
  assert.equal(layout(),11);
  action('group:lot-0');
  assert.deepEqual(calls.at(-1).points,D.zones.slice(2,5).map(p=>[p.lng,p.lat]));
  assert.equal(calls.at(-1).options.maxZoom,17);
  const [a,b]=D.zones;
  b.lng=a.lng; b.lat=a.lat;
  map.project=separated; // isolate just the coincident pair from the rest of the group
  layout();
  const before=map.zoom;
  click(lots[0]);
  assert.equal(map.zoom,before,'同坐标点应直接打开名单');
  assert.match($('#cardBody').innerHTML,/这里有 2 个停车点/);
  assert.deepEqual([...$('#cardBody').innerHTML.matchAll(/data-action="zone:([^"]+)"/g)].map(m=>m[1]),[a.key,b.key]);
  assert.equal($('#place').textContent,'‹ 全部停车点');
  assert.equal($('#place').disabled,false);
  $('#place').onclick();
  assert.match($('#cardBody').innerHTML,/选停车点/);
  for (const p of [a,b]) {
    map.zoom=map.getMaxZoom(); layout(); click(lots[0]);
    action('zone:'+p.key);
    assert.equal(S.view,p.key);
    $('#place').onclick();
  }
}

function checkClicks(ui) {
  const {D,S,map,$,action,calls,cragMarkers,click,rects}=ui;
  rects['#handle'].top=rects['#card'].top=330;
  ui.resizeMap();
  assert.deepEqual(calls.splice(0),['resize']);
  assert.equal($('#map').style.bottom,'321px');
  action('zone:rocks');
  calls.length=0;
  action('filter'); action('display:all'); $('#apply').onclick();
  const walls=D.crags.filter(c=>c.zone==='rocks');
  const [b,a]=walls;
  const lot=D.zones[1], pt=p=>[p.lng,p.lat];
  assert.deepEqual(calls.at(-1)?.points,[lot,...walls].map(pt),'显示全部后取景应包含所有岩壁');
  const [one,two]=[a,b].map(c=>cragMarkers[c.key]);
  one.getElement().rect={left:3,right:47,top:20,bottom:64};
  two.getElement().rect={left:20,right:64,top:20,bottom:64};
  map.project=p=>p.lng===b.lng && p.lat===b.lat ? {x:27,y:20} : {x:10,y:20};
  map.zoom=14;
  click(one);
  assert.deepEqual(calls.at(-1).ease,{center:pt(a),zoom:15.5,offset:[-12,45]});
  assert.equal(S.crag,null);
  calls.length=0;
  action('filter'); action('display:pick'); $('#apply').onclick();
  assert.deepEqual(calls.at(-1)?.points,[pt(lot),pt(a)],'应用筛选后只框住停车点与显示的岩壁');
  assert.equal(calls.at(-1).options.maxZoom,17);
  assert.equal(two.getElement().style.display,'none');
  click(one);
  assert.equal(S.crag,a.key);
  assert.deepEqual(calls.at(-1).points,[pt(lot),pt(a),...a.approach.trail,...a.approach.start||[],...a.approach.off||[]]);
}

function checkScroll(ui) {
  const {$,action}=ui, card=$('#cardBody'), info=$('#infoBody');
  const apply=()=>{action('filter');$('#apply').onclick();};
  action('group:lot');
  card.scrollTop=122; action('lang:en');
  assert.equal(card.scrollTop,122);
  assert.match(card.innerHTML,/aria-expanded="true"/);
  action('picks'); info.scrollTop=169; apply();
  assert.equal(info.scrollTop,169);
  assert.equal(card.scrollTop,122);
  $('#infoBack').onclick();
  action('zone:lot');
  action('warning');
  card.scrollTop=93; action('lang:zh');
  assert.equal(card.scrollTop,93);
  assert.equal($('.parkingWarn').getAttribute('aria-expanded'),'true');
  apply();
  assert.equal(card.scrollTop,93);
  assert.equal($('.parkingWarn').getAttribute('aria-expanded'),'true');
  card.max=39; apply();
  assert.equal(card.scrollTop,39);
  card.max=500; $('#place').onclick();
  assert.equal(card.scrollTop,122);
}

export function checkMapInteractions(app,D,css) {
  checkParking(mount(app,D,css));
  checkClicks(mount(app,D,css));
  const page=mount(app,D,css);
  page.D.zones[0].warn='Long warning';
  checkScroll(page);
}

export function checkMoabInteractions(app,data,css) {
  // The geometry stub has no map boundaries. Real framing runs in moab.mjs.
  const D={...data,map:{...data.map,minZoom:0}};
  for (const [lang,credit] of [['zh','照片来自 Mountain Project，版权归拍摄者'],
    ['en','Photo via Mountain Project © the photographer']]) {
    const {photo}=mount(app,D,css,lang);
    assert.equal(photo(''),credit);
    assert.equal(photo(undefined),credit);
    assert.equal(photo('Copied caption'),credit,'放大照片只显示照片来源');
  }
  checkDrawerCounts(mount(app,D,css));
  checkPanelText(app,D,css);
  checkSectorDirectory(app,D,css);
}

// The route list shows our own sector notes, never text copied into the data.
function checkPanelText(app,data,css) {
  const D=structuredClone(data);
  for (const c of D.crags) for (const item of [c,...c.sectors])
    Object.assign(item,{desc:'Copied',get:'Copied',note:{note:'Own note'}});
  const {$,selectCrag,openPanel,action}=mount(app,D,css);
  for (const c of D.crags) {
    const {key}=c;
    selectCrag(key);
    openPanel(key);
    const html=$('#panelBody').innerHTML;
    assert.doesNotMatch(html,/Copied/,key+' 的找线页显示了照搬来的原文，请从 engine/app.js 的 openPanel() 里删掉 desc 和 get');
    if (c.sectors.length > 5) {
      assert.match(html,/class="list box sectors"/,key+' 超过 5 个分区应先打开分区目录');
      action('sector:0');
      const detailHtml=$('#panelBody').innerHTML;
      assert.match(detailHtml,/Own note/,key);
      assert.doesNotMatch(detailHtml,/Copied/,key+' 的分段页显示了照搬来的原文，请从 engine/app.js 的 renderPanel() 里删掉 desc 和 get');
      $('#panelBack').onclick();
    } else {
      assert.match(html,/Own note/,key);
    }
    $('#panelBack').onclick();
    assert.equal($('#panel').hidden,true,key+' 返回地图后应隐藏找线页');
  }
}

function checkDrawerCounts({D,S,action,$,selectCrag,openPanel}) {
  action('picks:sport');
  for (const display of ['all','pick']) {
    action('filter');
    action('display:'+display);
    const preview=[...$('#apply').innerHTML.matchAll(/<span>([^<]*)<\/span>/g)].map(m=>m[1]).join(' · ');
    $('#apply').onclick();
    const page=$('#infoBody').innerHTML;
    const count=key=>(page.match(new RegExp('data-action="'+key+':','g'))||[]).length;
    assert.equal(preview,'查看 '+count('crag')+' 处岩壁 · '+count('pick')+' 条线');
    if (display==='all') {
      assert.equal(count('crag'),12);
      assert.equal(count('pick'),206);
      assert.match(page,/只列前 12 处/);
    } else if (count('crag')<12) assert.doesNotMatch(page,/只列前/);
  }
  $('#infoBack').onclick();
  for (const [key,expectedSectors] of [['triple-buttress',3],['wall-street',12]]) {
    const crag=D.crags.find(c=>c.key===key);
    assert.ok(crag,'Moab 缺少 '+key);
    assert.equal(crag.sectors.length,expectedSectors,key+' 分区数必须为 '+expectedSectors);
    selectCrag(key);
    openPanel(key);
    if (key === 'wall-street') {
      assert.equal(S.sector,null,key+' 超过 5 个分区应先进目录');
      action('filter');
      action('display:all');
      const wallTotal=crag.sectors.reduce((n,s)=>n+s.routes.length,0);
      assert.equal(wallTotal,155,'wall-street 合计必须为 155 条线');
      assert.equal($('#apply').textContent,'查看 '+wallTotal+' 条线',key+' 目录筛选应统计整面墙');
      $('#apply').onclick();
      assert.equal(S.sector,null);
      for (const sector of [0,1,crag.sectors.length-1]) {
        action('sector:'+sector);
        action('filter');
        action('display:all');
        const preview=$('#apply').textContent;
        $('#apply').onclick();
        const shown=($('#panelBody').innerHTML.match(/class="rt /g)||[]).length;
        assert.equal(shown,crag.sectors[sector].routes.length,key+' '+sector);
        assert.equal(preview,'查看 '+shown+' 条线',key+' '+sector);
        $('#panelBack').onclick();
        assert.equal(S.sector,null,key+' 从一段返回应回到目录');
      }
      $('#panelBack').onclick();
      assert.equal($('#panel').hidden,true,key+' 从目录返回应回到地图');
    } else {
      for (const sector of [0,1]) {
        action('sector:'+sector);
        action('filter');
        action('display:all');
        const preview=$('#apply').textContent;
        $('#apply').onclick();
        const shown=($('#panelBody').innerHTML.match(/class="rt /g)||[]).length;
        assert.ok(shown>0);
        assert.equal(preview,'查看 '+shown+' 条线',key+' '+sector);
      }
      $('#panelBack').onclick();
      assert.equal($('#panel').hidden,true);
    }
  }
}

function checkSectorDirectory(app,data,css) {
  const sampleRoute = (id,n,extra={}) => ({
    id,n,g:'5.9',gn:9,vn:null,t:'Sport',type:'Sport, 70 ft',ft:70,p:1,s:3.5,v:20,
    tier:null,ns:'',fa:'',url:'https://www.mountainproject.com/route/'+id,ph:[],k:'sport',x:'',...extra,
  });
  const makeSector = (i,routes,extra={}) => ({
    id:'900000',name:{zh:'分段 '+(i+1),en:'Sector '+(i+1)},lat:38.5,lng:-109.6,
    url:'https://www.mountainproject.com/area/900000',ordered:true,ph:[],
    note:{note:{zh:'第 '+(i+1)+' 段说明',en:'Note for sector '+(i+1)}},routes,...extra,
  });

  // 1. Threshold check: 5 sectors use tabs; 6 sectors use the directory.
  const D = structuredClone(data);
  const template = structuredClone(D.crags.find(c=>c.key==='the-theater'));
  const five = {
    ...structuredClone(template),key:'five-sectors',zh:'五分区岩壁',name:'Five Sectors',
    ph:[{u:'https://example.org/five-wall.jpg'}],
    sectors:Array.from({length:5},(_,i)=>makeSector(i,[sampleRoute('950'+i,'Five '+i)],{id:'9500'+i})),
  };
  const six = {
    ...structuredClone(template),key:'six-sectors',zh:'Six Sectors（岩壁）',name:'Six Sectors',
    ph:[{u:'https://example.org/six-wall.jpg'}],
    sectors:[
      makeSector(0,[sampleRoute('9600','Zero Match Only',{gn:13,g:'5.13a'})]),
      makeSector(1,[sampleRoute('9601','Legacy Name Route'),sampleRoute('9602','Hard Route',{gn:12,g:'5.12a'})],
        {name:'Legacy Plain Sector'}),
      makeSector(2,[sampleRoute('9603','Top Pick A',{s:3.9,v:50}),sampleRoute('9604','Out Route B',{gn:12.5,g:'5.12c'}),sampleRoute('9605','Warm Route C',{s:2.0,v:10})],
        {ph:[{u:'https://example.org/sec2-own.jpg'}]}),
      makeSector(3,[sampleRoute('9606','Only Out',{gn:12,g:'5.12a'})]),
      makeSector(4,[sampleRoute('9607','Fifth Route')]),
      makeSector(5,[sampleRoute('9608','Sixth Route')]),
    ],
  };
  D.crags.push(five,six);
  const ui = mount(app,D,css,'zh');
  const {$,S,action,photo,selectCrag,openPanel,events,scrolled,routeDetails} = ui;
  assert.equal(events['win:popstate'],undefined,'分区目录不应监听 popstate');

  // 5 sectors -> tabs, no directory.
  selectCrag('five-sectors');
  openPanel('five-sectors');
  assert.equal(S.sector,0);
  assert.equal($('#panelBack').textContent,'‹ 地图');
  assert.equal($('#panelSubtitle').hidden,true);
  assert.match($('#panelBody').innerHTML,/class="sectabs"/);
  assert.doesNotMatch($('#panelBody').innerHTML,/class="list box sectors"/);
  assert.equal(($('#panelBody').innerHTML.match(/data-action="sector:/g)||[]).length,5);
  $('#panelBack').onclick();
  assert.equal($('#panel').hidden,true);

  // 6 sectors -> directory lists all 6 (including 0-match sectors), shows wall photo, no toolbar.
  selectCrag('six-sectors');
  openPanel('six-sectors');
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  assert.equal($('#panelBack').textContent,'‹ 地图');
  assert.equal($('#panelTitle').textContent,'Six Sectors（岩壁）');
  assert.equal($('#panelSubtitle').hidden,true);
  const dirHtml = $('#panelBody').innerHTML;
  assert.match(dirHtml,/class="list box sectors"/);
  assert.match(dirHtml,/class="summary more"/);
  assert.doesNotMatch(dirHtml,/class="toolbar"|class="sectabs"/);
  assert.match(dirHtml,/面向岩壁从左到右 · 共 6 个分区 · 9 条线/);
  assert.equal((dirHtml.match(/data-action="sector:/g)||[]).length,6,'目录必须列出全部 6 个分区');
  assert.match(dirHtml,/data-action="sector:0"[\s\S]*<span>当前筛选下 0 条<\/span><span>共 1 条<\/span>/,'0 条符合的分区也要列出');
  assert.doesNotMatch(dirHtml,/★ 0 条/,'高评分为 0 时不显示徽章');
  assert.match(dirHtml,/Legacy Plain Sector/,'老的单个字符串分区名应照常显示');
  assert.match(dirHtml,/six-wall\.jpg/,'目录页应显示整面墙照片');

  // Filter & language switch on directory preserve directory position and scrollTop.
  $('#panelBody').scrollTop = 140;
  action('lang:en');
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  assert.equal($('#panelBody').scrollTop,140);
  assert.match($('#panelBody').innerHTML,/Facing the wall · Left to right · 6 sectors · 9 routes/);
  assert.match($('#panelBody').innerHTML,/Sector 3/);
  action('lang:zh');
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);
  action('filter'); action('display:all');
  assert.equal($('#apply').textContent,'查看 9 条线');
  $('#apply').onclick();
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);
  action('filter'); action('display:pick'); $('#apply').onclick();
  assert.equal(S.sector,null);

  // Enter sector 0 (0 matches under pick filter): emptySector wording, no wall photo fallback, starts at 1.
  $('#panelBody').scrollTop = 180;
  action('sector:0');
  assert.equal(S.sector,0);
  assert.equal($('#panelBack').textContent,'‹ 全部分区');
  assert.equal($('#panelTitle').textContent,'分段 1');
  assert.equal($('#panelSubtitle').hidden,false);
  assert.equal($('#panelSubtitle').textContent,'Six Sectors（岩壁）· 第 1 / 6 分区');
  const sec0Html = $('#panelBody').innerHTML;
  assert.doesNotMatch(sec0Html,/class="sectabs"/);
  assert.doesNotMatch(sec0Html,/six-wall\.jpg/,'目录进一段时不应退回显示整面墙照片');
  assert.match(sec0Html,/本分区没有符合当前筛选的线路/);
  assert.match(sec0Html,/查看全部 1 条/);
  assert.ok(sec0Html.indexOf('class="toolbar"') < sec0Html.indexOf('第 1 段说明') &&
    sec0Html.indexOf('第 1 段说明') < sec0Html.indexOf('class="sequence"'),'分区说明应在工具条和次序条之间');

  // Return to directory: scrollTop restored and sector:0 scrolled into view.
  scrolled.length = 0;
  $('#panelBack').onclick();
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  assert.equal($('#panelBody').scrollTop,180);
  assert.ok(scrolled.some(s=>s.key==='#panelBody [data-action="sector:0"]'),'返回目录时应把刚才的分区滚到可见');

  // Enter sector 2 (has own photo + 1 pick + 2 filtered out): numbering starts at 1, only counts this sector.
  action('sector:2');
  assert.equal(S.sector,2);
  assert.equal($('#panelSubtitle').textContent,'Six Sectors（岩壁）· 第 3 / 6 分区');
  const sec2Html = $('#panelBody').innerHTML;
  assert.match(sec2Html,/sec2-own\.jpg/,'分区自己有照片时应显示');
  assert.match(sec2Html,/<span class="num">1<\/span>[\s\S]*Top Pick A/,'每段线路编号从 1 起');
  assert.match(sec2Html,/本分区另有 2 条在当前筛选之外/,'另有 N 条只数本段');
  assert.equal((sec2Html.match(/class="rt /g)||[]).length,1);
  // Language switch & filter change inside a sector preserve sector position, scrollTop, and expanded route.
  $('#panelBody').scrollTop = 95;
  action('route:0');
  assert.equal(routeDetails.get('r9603')?.open,true);
  action('lang:en');
  assert.equal(S.sector,2);
  assert.equal($('#panelBack').textContent,'‹ All sectors');
  assert.equal($('#panelTitle').textContent,'Sector 3');
  assert.equal($('#panelSubtitle').textContent,'Six Sectors · Sector 3 of 6');
  assert.match($('#panelBody').innerHTML,/2 more routes in this sector outside your filters/);
  assert.equal($('#panelBody').scrollTop,95);
  assert.equal(routeDetails.get('r9603')?.open,true);
  action('lang:zh');
  action('filter'); action('display:all');
  assert.equal($('#apply').textContent,'查看 3 条线','进入一段后筛选抽屉只算本段条数');
  $('#apply').onclick();
  assert.equal(S.sector,2);
  assert.equal(($('#panelBody').innerHTML.match(/class="rt /g)||[]).length,3);
  assert.equal($('#panelBody').scrollTop,95);

  // Overlays (photo lightbox & filter drawer) inside a sector leave sector, expanded route & scroll intact while open and after closing.
  photo('sec');
  assert.equal($('#light').hidden,false);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,2);
  assert.equal(routeDetails.get('r9603')?.open,true);
  assert.equal($('#panelBody').scrollTop,95);
  $('#lightClose').onclick();
  assert.equal($('#light').hidden,true);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,2);
  assert.equal(routeDetails.get('r9603')?.open,true);
  assert.equal($('#panelBody').scrollTop,95);
  action('filter');
  assert.equal($('#drawer').open,true);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,2);
  assert.equal(routeDetails.get('r9603')?.open,true);
  assert.equal($('#panelBody').scrollTop,95);
  $('#cancel').onclick();
  assert.equal($('#drawer').open,false);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,2);
  assert.equal(routeDetails.get('r9603')?.open,true);
  assert.equal($('#panelBody').scrollTop,95);

  // Back to directory, then test overlays on directory.
  $('#panelBack').onclick();
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  $('#panelBody').scrollTop = 140;
  photo('wall');
  assert.equal($('#light').hidden,false);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);
  $('#lightClose').onclick();
  assert.equal($('#light').hidden,true);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);
  action('filter');
  assert.equal($('#drawer').open,true);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);
  $('#cancel').onclick();
  assert.equal($('#drawer').open,false);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.sector,null);
  assert.equal($('#panelBody').scrollTop,140);

  // Rapid double-back from inside a sector stops on map.
  action('sector:2');
  assert.equal(S.sector,2);
  $('#panelBack').onclick();
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  $('#panelBack').onclick();
  assert.equal($('#panel').hidden,true);
  // Rapid double-back from inside directory also stays on map.
  openPanel('six-sectors');
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,false);
  $('#panelBack').onclick();
  $('#panelBack').onclick();
  assert.equal(S.sector,null);
  assert.equal($('#panel').hidden,true);

  // 2. Recommendation row order & entering directly into a directory sector with route expanded.
  action('picks:sport');
  const picksHtml = $('#infoBody').innerHTML;
  const pickMatch = picksHtml.match(/data-action="pick:six-sectors:2:0"[\s\S]*?<\/button>/);
  assert.ok(pickMatch,'推荐线路中应包含六分区岩壁的高评分线');
  const smalls = [...pickMatch[0].matchAll(/<small>(.*?)<\/small>/g)].map(m=>m[1]);
  assert.equal(smalls.length,2);
  assert.match(smalls[0],/运动[\s\S]*★ 3\.9/,'推荐行第一行应先写类型与评分');
  assert.match(smalls[1],/Six Sectors（岩壁）[\s\S]*分段 3/,'推荐行第二行应写岩壁、分区与停车点');
  action('pick:six-sectors:2:0');
  assert.equal($('#info').hidden,true);
  assert.equal($('#panel').hidden,false);
  assert.equal(S.crag,'six-sectors');
  assert.equal(S.sector,2);
  assert.equal(routeDetails.get('r9603')?.open,true,'从推荐线路进入应直接在该段并展开线路');
  scrolled.length = 0;
  $('#panelBack').onclick();
  assert.equal(S.sector,null,'从推荐进入目录岩壁的一段，点返回应先回目录');
  assert.equal($('#panel').hidden,false);
  assert.ok(scrolled.some(s=>s.key==='#panelBody [data-action="sector:2"]'),'从推荐返回目录时应把对应分区滚到可见');
  $('#panelBack').onclick();
  assert.equal($('#panel').hidden,true,'再点返回回到地图');

  // 3. Reload starts on map without touching history or listening to popstate; re-entering directory returns to map in ONE back.
  const reloaded = mount(app,D,css,'zh');
  assert.equal(reloaded.$('#panel').hidden,true,'刷新后应从地图开始');
  assert.equal(reloaded.events['win:popstate'],undefined,'刷新后也不应监听 popstate');
  reloaded.selectCrag('six-sectors');
  reloaded.openPanel('six-sectors');
  assert.equal(reloaded.$('#panel').hidden,false);
  assert.equal(reloaded.S.sector,null);
  reloaded.$('#panelBack').onclick();
  assert.equal(reloaded.$('#panel').hidden,true,'刷新后重进目录应一次返回地图');
  reloaded.$('#panelBack').onclick();
  assert.equal(reloaded.$('#panel').hidden,true,'地图上再点返回仍停在地图');

  // 4. Real Wall Street: must have exactly 12 sectors and 155 routes; verify directory, 0-match sector, recommendation round-trip & double-back.
  const ws = data.crags.find(c=>c.key==='wall-street');
  assert.ok(ws,'Moab 缺少 wall-street');
  assert.equal(ws.sectors.length,12,'Moab 的 wall-street 必须正好 12 段');
  assert.equal(ws.sectors.reduce((n,s)=>n+s.routes.length,0),155,'Moab 的 wall-street 必须合计 155 条线');
  const real = mount(app,data,css,'zh');
  real.selectCrag('wall-street');
  real.openPanel('wall-street');
  assert.equal(real.S.sector,null);
  const wsDir = real.$('#panelBody').innerHTML;
  assert.equal((wsDir.match(/data-action="sector:/g)||[]).length,12);
  assert.match(wsDir,/共 12 个分区 · 155 条线/);
  // Enter a 0-match sector on real Wall Street (sector 4: Potash Bong Hit, 9 routes, 0 matches under default filters).
  const emptyIdx = 4, emptyCount = ws.sectors[emptyIdx].routes.length;
  assert.equal(emptyCount,9);
  real.action('sector:'+emptyIdx);
  assert.equal(real.S.sector,emptyIdx);
  const emptyHtml = real.$('#panelBody').innerHTML;
  assert.match(emptyHtml,/本分区没有符合当前筛选的线路/);
  assert.match(emptyHtml,new RegExp(`查看全部 ${emptyCount} 条`));
  assert.equal((emptyHtml.match(/class="rt /g)||[]).length,0);
  real.action('show:all');
  const expandedHtml = real.$('#panelBody').innerHTML;
  assert.doesNotMatch(expandedHtml,/本分区没有符合当前筛选的线路/);
  assert.equal((expandedHtml.match(/class="rt /g)||[]).length,emptyCount,'点“查看全部 N 条”后应列出该段全部线路');
  real.action('show:pick');
  real.$('#panelBack').onclick();
  assert.equal(real.S.sector,null);
  // Enter sector 6 and double-click back -> stops on map.
  real.action('sector:6');
  assert.equal(real.S.sector,6);
  assert.equal(real.$('#panelSubtitle').textContent,'Wall Street · 第 7 / 12 分区');
  real.$('#panelBack').onclick();
  real.$('#panelBack').onclick();
  assert.equal(real.S.sector,null);
  assert.equal(real.$('#panel').hidden,true);
  // Enter real Wall Street from recommendations -> back to directory (row scrolled into view) -> back to map.
  real.action('picks:sport');
  assert.match(real.$('#infoBody').innerHTML,/data-action="pick:wall-street:6:1"/);
  real.action('pick:wall-street:6:1');
  assert.equal(real.$('#info').hidden,true);
  assert.equal(real.$('#panel').hidden,false);
  assert.equal(real.S.crag,'wall-street');
  assert.equal(real.S.sector,6);
  real.scrolled.length = 0;
  real.$('#panelBack').onclick();
  assert.equal(real.S.sector,null);
  assert.equal(real.$('#panel').hidden,false);
  assert.ok(real.scrolled.some(s=>s.key==='#panelBody [data-action="sector:6"]'),'从推荐返回 Wall Street 目录应滚动到第 7 分区');
  real.$('#panelBack').onclick();
  assert.equal(real.$('#panel').hidden,true);
}

function offlineSmallData(data) {
  const D = structuredClone(data);
  D.crags = [structuredClone(D.crags[0])];
  D.crags[0].sectors = [structuredClone(D.crags[0].sectors[0])];
  D.crags[0].sectors[0].routes = [structuredClone(D.crags[0].sectors[0].routes[0])];
  D.crags[0].sectors[0].ph = [];
  D.crags[0].sectors[0].routes[0].ph = [];
  D.crags[0].ph = Array.from({length:17},(_,i)=>({u:`https://example.org/off-p${i+1}.jpg`}));
  D.offline = {
    boxes:{big:[38.5,-109.6,38.51,-109.59]},
    plan:[['sat','big',10,10],['topo','big',10,10],['dem','big',10,10]],
    counts:{sat:1,topo:1,dem:1,photos:17},
  };
  return D;
}

function createOfflineHarness(app,data,css,lang,failConfig,shared = {}) {
  const D = offlineSmallData(data);
  const stored = shared.stored || new Map();
  const prefs = shared.prefs || new Map();
  let putCalls = 0, quotaTriggered = false, active = failConfig, ui = null;
  const fetched = [], fetchesAfterQuota = [], abortedFetches = [];
  const checkErrors = [], watchdogErrors = [], activeWatchdogs = new Set();
  let pendingChecks = 0, receivedChecks = 0, completedChecks = 0;
  const WAIT_TIMEOUT_MS = 10000;
  const waitChecks = async (what = '离线状态检查完成') => {
    const deadline = Date.now() + WAIT_TIMEOUT_MS;
    while (true) {
      assert.deepEqual(checkErrors, [], `离线检查消息异常：${checkErrors.join('; ')}`);
      const btn = ui.$('#offGo');
      const text = btn.textContent;
      const checking = !text || text === '正在检查…' || text === 'Checking…';
      if (pendingChecks === 0 && completedChecks >= receivedChecks && Boolean(ui.offlineState()) && !checking) return;
      if (Date.now() >= deadline) {
        throw new Error(`等待超时（${WAIT_TIMEOUT_MS}ms）：${what}（pendingChecks=${pendingChecks}, received=${receivedChecks}, completed=${completedChecks}, offline=${Boolean(ui.offlineState())}, offGo=${JSON.stringify(text)}, disabled=${btn.disabled}）`);
      }
      await new Promise(r => setTimeout(r, 5));
    }
  };

  function TrackedMessageChannel() {
    const ch = new MessageChannel();
    let finished = false, handler = null;
    const done = () => {
      if (finished) return;
      finished = true;
      // Finish runs port1.close() then resolve(ready); two microtasks run strictly after checkOffline() paints.
      queueMicrotask(() => queueMicrotask(() => {
        completedChecks++;
        pendingChecks = Math.max(0, pendingChecks - 1);
      }));
    };
    const port1 = {
      set onmessage(fn) {
        handler = fn;
        ch.port1.onmessage = fn ? (ev => {
          try { return fn(ev); }
          finally { done(); }
        }) : null;
      },
      get onmessage() { return handler; },
      close() {
        ch.port1.close();
        ch.port2.close();
        done();
      },
    };
    return { port1, port2: ch.port2 };
  }

  let fetchSeq = 0, releasedPuts = 0;
  const queued = [];
  const statusFor = url => {
    const s = active?.status;
    return (typeof s === 'function' ? s(url) : s instanceof Map ? s.get(url) : s?.[url]) ?? 200;
  };
  function pumpQueue() {
    // For quota tests, release fetches one-by-one after prior put (or non-2xx) completes so concurrent workers stay in flight until abort.
    if (!active || active.mode !== 'quota') return;
    if (quotaTriggered) return;
    if (releasedPuts >= active.failAt) return;
    while (queued.length) {
      const next = queued.shift();
      if (next.aborted) continue;
      if (next.ok) releasedPuts++;
      next.deliver();
      return;
    }
  }
  const fetch = (url,opts = {}) => {
    const {signal} = opts;
    assert.ok(signal,'离线下载的 fetch 必须传入 AbortSignal');
    if (quotaTriggered) fetchesAfterQuota.push(url);
    fetched.push(url);
    const seq = fetchSeq++;
    const status = statusFor(url);
    const ok = status >= 200 && status < 300;
    if (signal.aborted) return Promise.reject(new DOMException('Aborted','AbortError'));
    if (watchdogErrors.length) return Promise.reject(new Error(watchdogErrors[0]));
    return new Promise((resolve,reject)=>{
      let settled = false, watchdog = null;
      const cleanup = () => {
        if (watchdog) { clearTimeout(watchdog); activeWatchdogs.delete(watchdog); watchdog = null; }
        signal.removeEventListener('abort',onAbort);
      };
      const deliver = () => {
        if (settled) return;
        settled = true; cleanup();
        resolve({ok,status,url});
        if (!ok && active && active.mode === 'quota') queueMicrotask(() => queueMicrotask(pumpQueue));
      };
      const onAbort = () => {
        if (settled) return;
        settled = true; cleanup();
        abortedFetches.push(url);
        reject(new DOMException('Aborted','AbortError'));
      };
      const armWatchdog = reason => {
        watchdog = setTimeout(() => {
          if (settled) return;
          settled = true; cleanup();
          const msg = `离线下载请求超时（${WAIT_TIMEOUT_MS}ms），${reason}：seq=${seq} ${url}`;
          watchdogErrors.push(msg);
          reject(new Error(msg));
        }, WAIT_TIMEOUT_MS);
        activeWatchdogs.add(watchdog);
      };
      signal.addEventListener('abort',onAbort,{once:true});
      if (active && active.mode === 'quota') {
        if (seq === 0) {
          if (ok) releasedPuts++;
          queueMicrotask(deliver);
          return;
        }
        armWatchdog('等待前一项写入后放行或中止');
        queued.push({seq,ok,deliver,get aborted(){return settled;}});
        return;
      }
      queueMicrotask(deliver);
    });
  };
  const cache = {
    async keys(){ return [...stored.keys()].map(url=>({url})); },
    async put(url,res){
      putCalls++;
      if (active && putCalls === active.failAt) {
        if (active.mode === 'quota') quotaTriggered = true;
        throw active.error();
      }
      stored.set(url,res);
      queueMicrotask(pumpQueue);
    },
  };
  const caches = {
    async open(name){
      assert.equal(name,D.cachePrefix+'-data-v1');
      if (!ui?.isDownloading()) pendingChecks++;
      return cache;
    },
  };
  const controller = {
    postMessage(msg,[port]){
      receivedChecks++;
      if (msg.type !== D.cachePrefix+'-check-shell') checkErrors.push(`意外消息类型 ${msg.type}`);
      assert.equal(msg.type,D.cachePrefix+'-check-shell');
      queueMicrotask(()=>{
        port.postMessage({type:D.cachePrefix+'-shell-status',ready:true});
      });
    },
  };
  const serviceWorker = {
    controller,
    register:()=>Promise.resolve({}),
    addEventListener(){},
  };
  ui = mount(app,D,css,lang,{caches,serviceWorker,fetch,MessageChannel:TrackedMessageChannel,storage:{persist:async()=>true},prefs});
  const allUrls = [...ui.tileUrls(),...ui.photoUrls()];
  assert.equal(ui.tileUrls().length,3);
  assert.equal(ui.photoUrls().length,17);
  assert.equal(allUrls.length,20);
  return {
    ui,D,stored,prefs,fetched,fetchesAfterQuota,abortedFetches,allUrls,waitChecks,watchdogErrors,activeWatchdogs,
    clearFault(next = null){
      for (const id of activeWatchdogs) clearTimeout(id);
      activeWatchdogs.clear();
      active = next; putCalls = 0; quotaTriggered = false; fetchSeq = 0; releasedPuts = 0; queued.length = 0; watchdogErrors.length = 0;
    },
  };
}

export async function checkOfflineStorage(app,data,css) {
  const createHarness = (lang,failConfig,shared) => createOfflineHarness(app,data,css,lang,failConfig,shared);

  // 1. QuotaExceededError: plural (missing=16) and singular (missing=1) in zh & en, plus retry only downloading missing items.
  for (const lang of ['zh','en']) {
    for (const [failAt,expectedStored,expectedMissing] of [[5,4,16],[20,19,1]]) {
      const h = createHarness(lang,{mode:'quota',failAt,error:()=>new DOMException('Quota exceeded','QuotaExceededError')});
      const {ui,stored,fetched,fetchesAfterQuota,abortedFetches,allUrls,waitChecks,watchdogErrors,activeWatchdogs} = h;
      const {$} = ui;
      ui.action('info');
      await waitChecks(`打开离线页后的状态检查（${lang} failAt=${failAt}）`);
      assert.equal($('#offGo').disabled,false);
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'离线下载结束后不应残留兜底计时器');

      const expectedMsg = lang === 'zh'
        ? `手机存储空间不够，还缺 ${expectedMissing} 项。清出空间后再点重试。`
        : `Not enough storage on this phone. ${expectedMissing} item${expectedMissing===1?'':'s'} still missing. Free up space, then tap Retry.`;
      assert.equal(fetchesAfterQuota.length,0,`QuotaExceededError 后不能再发新请求 (${lang} missing=${expectedMissing})`);
      if (expectedMissing > 1) {
        assert.ok(fetched.length < allUrls.length,`写满后应提前停下，不再请求剩余项 (${fetched.length}/${allUrls.length})`);
        assert.ok(abortedFetches.length > 0,'写满后进行中的请求应被中止');
      }
      assert.equal(stored.size,expectedStored,'已存入缓存的项目必须保留');
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,`${expectedStored - 3} / 17`);
      assert.equal($('#offState').textContent,expectedMsg,'状态栏应写明存储不足与缺项数');
      assert.equal($('#toast').textContent,expectedMsg,'弹窗提示应写明存储不足与缺项数');
      assert.equal($('#offGo').textContent,lang==='zh'?'重试':'Retry');
      assert.equal($('#offGo').disabled,false);

      // Switching language while info page is open keeps storageFull and updates wording (including singular/plural).
      const other = lang === 'zh' ? 'en' : 'zh';
      ui.action('lang:'+other);
      await waitChecks(`切换到 ${other} 后的离线状态检查（failAt=${failAt}）`);
      const otherMsg = other === 'zh'
        ? `手机存储空间不够，还缺 ${expectedMissing} 项。清出空间后再点重试。`
        : `Not enough storage on this phone. ${expectedMissing} item${expectedMissing===1?'':'s'} still missing. Free up space, then tap Retry.`;
      assert.equal($('#offState').textContent,otherMsg,'切换语言后应保留存储不足提示并按单复数显示');
      ui.action('lang:'+lang);
      await waitChecks(`切回 ${lang} 后的离线状态检查（failAt=${failAt}）`);
      assert.equal($('#offState').textContent,expectedMsg);

      // Retry after freeing space: fetches ONLY the missing items and completes offline status.
      const beforeRetry = new Set(stored.keys());
      const missingUrls = allUrls.filter(u=>!beforeRetry.has(u));
      assert.equal(missingUrls.length,expectedMissing);
      h.clearFault();
      fetched.length = 0;
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'重试下载结束后不应残留兜底计时器');
      assert.deepEqual([...fetched].sort(),[...missingUrls].sort(),'重试只应下载缺少的项目，不重下已存项');
      assert.equal(stored.size,allUrls.length,'重试后应补齐全部项目');
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,'17 / 17');
      assert.equal($('#offState').textContent,'');
      const savedText = lang === 'zh' ? '已离线' : 'Available offline';
      assert.equal($('#offGo').textContent,savedText);
      assert.equal($('#offGo').disabled,true);
      assert.equal($('#toast').textContent,savedText);
    }
  }

  // 2. Non-QuotaExceededError write failure: keeps original unavailable wording and does NOT abort remaining downloads.
  for (const [lang,makeErr] of [
    ['zh',()=>new TypeError('cache write failed')],
    ['en',()=>new DOMException('disk io error','UnknownError')],
  ]) {
    const h = createHarness(lang,{mode:'other',failAt:5,error:makeErr});
    const {ui,stored,fetched,abortedFetches,allUrls,waitChecks,watchdogErrors,activeWatchdogs} = h;
    const {$} = ui;
    ui.action('info');
    await waitChecks(`非配额错误场景打开离线页后的状态检查（${lang}）`);
    await $('#offGo').onclick();
    assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
    assert.equal(activeWatchdogs.size,0,'非配额错误下载结束后不应残留兜底计时器');

    const expectedUnavailable = lang === 'zh'
      ? '离线地图还没准备好，请联网后重试。'
      : 'Offline maps are not ready. Connect and try again.';
    assert.equal(abortedFetches.length,0,'非配额写入错误不应中止下载');
    assert.equal(fetched.length,allUrls.length,'非配额写入错误应继续请求其余全部项目');
    assert.equal(stored.size,allUrls.length - 1,'其余未出错的项目应正常存入');
    assert.equal($('#offState').textContent,expectedUnavailable,'非配额写入错误应沿用原提示');
    assert.equal($('#toast').textContent,expectedUnavailable,'非配额写入错误弹窗应沿用原提示');
    assert.equal($('#offGo').textContent,lang==='zh'?'重试':'Retry');
    assert.equal($('#offGo').disabled,false);

    // Retry after clearing write error fetches only the single failed item and completes.
    const missing = allUrls.filter(u=>!stored.has(u));
    assert.equal(missing.length,1);
    h.clearFault();
    fetched.length = 0;
    await $('#offGo').onclick();
    assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
    assert.equal(activeWatchdogs.size,0,'非配额错误重试结束后不应残留兜底计时器');
    assert.deepEqual(fetched,missing,'非配额错误重试后只补缺的 1 项');
    assert.equal(stored.size,allUrls.length);
    assert.equal($('#offGo').disabled,true);
    assert.equal($('#offState').textContent,'');
  }

  await checkOfflineGonePhotos(app,data,css);
}

export async function checkOfflineGonePhotos(app,data,css) {
  const createHarness = (lang,failConfig,shared) => createOfflineHarness(app,data,css,lang,failConfig,shared);

  for (const lang of ['zh','en']) {
    const savedText = lang === 'zh' ? '已离线' : 'Available offline';
    const notSavedText = lang === 'zh' ? '离线地图未下载' : 'Maps not downloaded';
    const retryText = lang === 'zh' ? '重试' : 'Retry';
    const expectedUnavailable = lang === 'zh'
      ? '离线地图还没准备好，请联网后重试。'
      : 'Offline maps are not ready. Connect and try again.';

    // 1a. One 404 photo and one 410 photo: skipped from totals & cache, remembered in -gone, marked available offline.
    {
      const gone404 = 'https://example.org/off-p1.jpg';
      const gone410 = 'https://example.org/off-p2.jpg';
      const status = {[gone404]:404,[gone410]:410};
      const h = createHarness(lang,{status});
      const {ui,D,stored,prefs,waitChecks,watchdogErrors,activeWatchdogs} = h;
      const {$} = ui;
      const goneKey = D.cachePrefix + '-gone';
      ui.action('info');
      await waitChecks(`404/410 场景打开离线页后的状态检查（${lang}）`);
      assert.equal($('#tilesCount').textContent,'0 / 3');
      assert.equal($('#photosCount').textContent,'0 / 17');
      assert.equal($('#offGo').disabled,false);
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'404/410 场景下载结束后不应残留兜底计时器');

      assert.equal($('#tilesCount').textContent,'3 / 3','404/410 场景底图应为 3 / 3');
      assert.equal($('#photosCount').textContent,'15 / 15','404/410 场景照片应扣除 2 张显示 15 / 15');
      assert.equal($('#offGo').textContent,savedText,'404/410 场景下载后按钮应为已离线');
      assert.equal($('#offGo').disabled,true,'404/410 场景下载后按钮应禁用');
      assert.equal($('#toast').textContent,savedText,'404/410 场景下载后弹窗应为已离线');
      assert.equal($('#status').textContent,savedText,'404/410 场景状态应为已离线');
      assert.equal($('#openInfo').classList.contains('missing'),false,'404/410 场景顶栏不应再标缺失');
      assert.equal($('#offState').textContent,'','404/410 场景不应出现还没准备好的提示');
      assert.doesNotMatch($('#offState').textContent,/还没准备好|not ready/i);
      assert.doesNotMatch($('#toast').textContent,/还没准备好|not ready/i);
      assert.equal(stored.has(gone404),false,'404 照片不得写入缓存');
      assert.equal(stored.has(gone410),false,'410 照片不得写入缓存');
      assert.equal(stored.size,18,'缓存应只含 3 张底图和 15 张正常照片');
      assert.deepEqual(JSON.parse(prefs.get(goneKey)).sort(),[gone404,gone410].sort(),'404 和 410 照片都应写入 -gone');

      // 1b. Reopen with the same localStorage and cache: immediately 15 / 15 and available offline without redownloading.
      const h2 = createHarness(lang,{status},{prefs,stored});
      const {$:$2} = h2.ui;
      h2.ui.action('info');
      await h2.waitChecks(`重新打开页面进入须知页后的状态检查（${lang}）`);
      assert.equal($2('#tilesCount').textContent,'3 / 3','重开后底图应仍为 3 / 3');
      assert.equal($2('#photosCount').textContent,'15 / 15','重开后照片应仍为 15 / 15');
      assert.equal($2('#offGo').textContent,savedText,'重开后应直接显示已离线，不需要再点');
      assert.equal($2('#offGo').disabled,true,'重开后按钮应保持禁用');
      assert.equal($2('#offState').textContent,'','重开后不应有缺项或错误提示');
      assert.equal($2('#status').textContent,savedText,'重开后状态应仍为已离线');
      assert.equal($2('#openInfo').classList.contains('missing'),false,'重开后顶栏不应标缺失');
      assert.equal(h2.ui.offlineState().ready,true,'重开后离线状态应直接就绪');
      assert.equal(h2.ui.offlineState().missing,0,'重开后缺项数应为 0');
      assert.deepEqual(h2.ui.offlineState().todo,[],'重开后待下载清单应为空');
      assert.deepEqual(h2.fetched,[],'重开后不应再次下载已删照片或任何资源');
      assert.equal(stored.has(gone404),false,'重开后 404 照片仍不在缓存里');
      assert.equal(stored.has(gone410),false,'重开后 410 照片仍不在缓存里');
      assert.equal(stored.size,18,'重开后缓存条数不变');
    }

    // 1c. Photo returning 500: NOT treated as gone, 1 missing (16 / 17), unavailable wording, not in -gone; retry downloads only that photo.
    {
      const err500 = 'https://example.org/off-p3.jpg';
      const h = createHarness(lang,{status:{[err500]:500}});
      const {ui,D,stored,prefs,fetched,waitChecks,watchdogErrors,activeWatchdogs} = h;
      const {$} = ui;
      const goneKey = D.cachePrefix + '-gone';
      ui.action('info');
      await waitChecks(`照片 500 场景打开离线页后的状态检查（${lang}）`);
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'照片 500 场景下载结束后不应残留兜底计时器');

      assert.equal(ui.offlineState().ready,false,'500 照片不应算已离线');
      assert.equal(ui.offlineState().missing,1,'500 照片应仍缺 1 项');
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,'16 / 17','500 照片不应从照片总数扣除');
      assert.equal($('#offState').textContent,expectedUnavailable,'500 照片应提示离线地图还没准备好');
      assert.equal($('#toast').textContent,expectedUnavailable,'500 照片弹窗应提示离线地图还没准备好');
      assert.equal($('#offGo').textContent,retryText);
      assert.equal($('#offGo').disabled,false);
      assert.equal(prefs.get(goneKey),undefined,'500 照片不得写入 localStorage 的 -gone');
      assert.equal(stored.has(err500),false,'500 照片不得写入缓存');
      assert.equal(stored.size,19);

      // Recovery: retry fetches only the single 500 photo and becomes available offline.
      h.clearFault();
      fetched.length = 0;
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'照片 500 重试结束后不应残留兜底计时器');
      assert.deepEqual(fetched,[err500],'改为正常后点重试应只下载这 1 张照片');
      assert.equal(stored.has(err500),true);
      assert.equal(stored.size,20);
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,'17 / 17');
      assert.equal($('#offGo').textContent,savedText);
      assert.equal($('#offGo').disabled,true);
      assert.equal($('#offState').textContent,'');
      assert.equal($('#toast').textContent,savedText);
      assert.equal($('#status').textContent,savedText);
      assert.equal(prefs.get(goneKey),undefined,'恢复后 -gone 仍为空');
    }

    // 1d. Map tile returning 404: still missing, NOT marked available offline, NOT added to -gone.
    {
      const probe = createHarness(lang,null);
      const tile404 = probe.ui.tileUrls()[0];
      const h = createHarness(lang,{status:{[tile404]:404}});
      const {ui,D,stored,prefs,waitChecks,watchdogErrors,activeWatchdogs} = h;
      const {$} = ui;
      const goneKey = D.cachePrefix + '-gone';
      ui.action('info');
      await waitChecks(`底图 404 场景打开离线页后的状态检查（${lang}）`);
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'底图 404 场景下载结束后不应残留兜底计时器');

      assert.equal(ui.offlineState().ready,false,'底图 404 不能标记为已离线');
      assert.equal(ui.offlineState().missing,1,'底图 404 应仍算缺 1 项');
      assert.equal($('#tilesCount').textContent,'2 / 3','底图 404 应显示 2 / 3');
      assert.equal($('#photosCount').textContent,'17 / 17');
      assert.equal(stored.has(tile404),false,'404 底图不得写入缓存');
      assert.equal(stored.size,19);
      assert.equal($('#offGo').textContent,retryText);
      assert.notEqual($('#offGo').textContent,savedText,'底图 404 按钮不得显示已离线');
      assert.notEqual($('#toast').textContent,savedText,'底图 404 弹窗不得显示已离线');
      assert.equal($('#offGo').disabled,false);
      assert.equal($('#offState').textContent,expectedUnavailable);
      assert.equal($('#toast').textContent,expectedUnavailable);
      assert.equal($('#status').textContent,notSavedText);
      assert.equal(prefs.get(goneKey),undefined,'底图 404 不得写入 -gone');
    }

    // 1e. Corrupt -gone in localStorage (invalid JSON, non-array, array with non-string): page opens normally, treated as empty, photo total stays 17.
    {
      const corruptSamples = [
        ['not-json', 'not-json{'],
        ['non-array-object', '{"urls":["https://example.org/off-p1.jpg"]}'],
        ['non-array-number', '123'],
        ['non-array-string', '"https://example.org/off-p1.jpg"'],
        ['non-array-null', 'null'],
        ['array-with-number', JSON.stringify(['https://example.org/off-p1.jpg', 42])],
        ['array-with-null', JSON.stringify([null])],
        ['array-with-object', JSON.stringify(['https://example.org/off-p1.jpg', {u:'https://example.org/off-p2.jpg'}])],
      ];
      for (const [label, raw] of corruptSamples) {
        const goneKey = data.cachePrefix + '-gone';
        const prefs = new Map([[goneKey, raw]]);
        const h = createHarness(lang,null,{prefs});
        const {ui,waitChecks} = h;
        const {$} = ui;
        ui.action('info');
        await waitChecks(`坏 -gone（${label}）打开离线页后的状态检查（${lang}）`);
        assert.equal($('#info').hidden,false,`坏 -gone（${label}）应照常打开须知页`);
        assert.equal($('#tilesCount').textContent,'0 / 3',`坏 -gone（${label}）底图计数应正常`);
        assert.equal($('#photosCount').textContent,'0 / 17',`坏 -gone（${label}）应忽略坏内容，照片总数仍为 17`);
        assert.deepEqual(ui.offlineState().counts.photos,[0,17],`坏 -gone（${label}）照片进度应为 [0, 17]`);
        assert.equal(ui.offlineState().missing,20,`坏 -gone（${label}）缺项数应仍为 20`);
        assert.equal($('#offGo').disabled,false);
      }
    }

    // 1f. 404 photo and QuotaExceededError in the same download: stops with storageFull and excludes the 404 photo from missing count.
    {
      const gone404 = 'https://example.org/off-p1.jpg';
      // Exact processing order in download() with todo = [3 tiles, 17 photos] (total 20) and failAt = 5:
      // 1. seq 0..2 (3 tiles) return 200 -> cache.put #1..#3 succeed (stored = 3, tiles = 3/3).
      // 2. seq 3 (off-p1.jpg) returns 404 -> NOT passed to cache.put; added to gonePhotos & -gone, photo total 17 -> 16.
      // 3. seq 4 (off-p2.jpg) returns 200 -> cache.put #4 succeeds (stored = 4, photos = 1/16).
      // 4. seq 5 (off-p3.jpg) returns 200 -> cache.put #5 throws QuotaExceededError -> controller.abort() cancels all in-flight requests.
      // 5. checkOffline(true) recomputes via progress(): tiles = 3/3 (0 missing), photos = 1/16 (15 missing).
      // Therefore expectedStored = 4, expectedPhotoTotal = 16, expectedMissing = 20 - 4 (stored) - 1 (404 gone) = 15.
      const expectedStored = 4, expectedPhotoTotal = 16, expectedMissing = 15;
      const h = createHarness(lang,{
        mode:'quota',
        failAt:5,
        status:{[gone404]:404},
        error:()=>new DOMException('Quota exceeded','QuotaExceededError'),
      });
      const {ui,D,stored,prefs,fetched,fetchesAfterQuota,abortedFetches,allUrls,waitChecks,watchdogErrors,activeWatchdogs} = h;
      const {$} = ui;
      const goneKey = D.cachePrefix + '-gone';
      ui.action('info');
      await waitChecks(`404+存储写满场景打开离线页后的状态检查（${lang}）`);
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'404+存储写满场景下载结束后不应残留兜底计时器');

      const expectedMsg = lang === 'zh'
        ? `手机存储空间不够，还缺 ${expectedMissing} 项。清出空间后再点重试。`
        : `Not enough storage on this phone. ${expectedMissing} items still missing. Free up space, then tap Retry.`;
      assert.equal(fetchesAfterQuota.length,0,`写满后不能再发新请求（${lang}）`);
      assert.ok(fetched.length < allUrls.length,`写满后应提前停下，不再请求剩余项（${fetched.length}/${allUrls.length}）`);
      assert.ok(abortedFetches.length > 0,'写满后进行中的请求应被中止');
      assert.equal(stored.size,expectedStored,'已存入缓存的 3 张底图 + 1 张照片应保留');
      assert.equal(stored.has(gone404),false,'404 照片不得写入缓存');
      assert.deepEqual(JSON.parse(prefs.get(goneKey)),[gone404],'写满前遇到的 404 照片应已写入 -gone');
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,`1 / ${expectedPhotoTotal}`,'照片总数应扣除 404 那张变为 1 / 16');
      assert.equal(ui.offlineState().missing,expectedMissing,'缺少数应为 20 - 4(已存) - 1(404已删) = 15');
      assert.equal($('#offState').textContent,expectedMsg,'状态栏应提示存储不够且缺少数不含 404');
      assert.equal($('#toast').textContent,expectedMsg,'弹窗应提示存储不够且缺少数不含 404');
      assert.equal($('#offGo').textContent,retryText);
      assert.equal($('#offGo').disabled,false);

      // Retry after freeing space: downloads only the remaining 15 normal photos (never re-fetching the 404 photo).
      const remaining = allUrls.filter(u => u !== gone404 && !stored.has(u));
      assert.equal(remaining.length,expectedMissing);
      h.clearFault({status:{[gone404]:404}});
      fetched.length = 0;
      await $('#offGo').onclick();
      assert.deepEqual(watchdogErrors,[],watchdogErrors.join('\n'));
      assert.equal(activeWatchdogs.size,0,'404+存储写满重试结束后不应残留兜底计时器');
      assert.deepEqual([...fetched].sort(),[...remaining].sort(),'清出空间重试只应下载剩下的 15 张照片，不再请求 404 照片');
      assert.equal(stored.size,19);
      assert.equal(stored.has(gone404),false);
      assert.equal($('#tilesCount').textContent,'3 / 3');
      assert.equal($('#photosCount').textContent,'16 / 16');
      assert.equal($('#offGo').textContent,savedText);
      assert.equal($('#offGo').disabled,true);
      assert.equal($('#offState').textContent,'');
      assert.equal($('#toast').textContent,savedText);
    }
  }
}
