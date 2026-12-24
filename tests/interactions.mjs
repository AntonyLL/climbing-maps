import assert from 'node:assert/strict';

// Run the bundled app and its registered click listeners. Only browser geometry,
// storage and the map renderer are simulated.
export function mount(app,data,css,language='zh') {
  const frames=[];
  const D = structuredClone(data), nodes = new Map(), events = {}, calls = [];
  const noop = ()=>{}, rects = {'.maplibregl-ctrl-compass':{bottom:106,right:52},
    '.maplibregl-ctrl-scale':{left:8,bottom:94},'.maplibregl-ctrl-attrib-button':{right:52},'#handle':{top:262,left:150,right:230,bottom:306},'#card':{top:262},'#top':{left:8,bottom:54},'#tools':{left:299.43,bottom:240}};
  const clusterWidth = Number(css.match(/\.mk\.zone\.cluster\{width:(\d+)px/)[1]);
  function element(key) {
    const classes = new Set(), attrs = {};
    let scroll = 0;
    return {hidden:true,style:{setProperty:noop},dataset:{},classList:{
      contains:c=>classes.has(c),add:c=>classes.add(c),remove:c=>classes.delete(c),
      toggle:(c,on)=>on?classes.add(c):classes.delete(c)},
      setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k],
      firstElementChild:{scrollHeight:128,clientHeight:44},lastElementChild:{offsetWidth:44},
      addEventListener(k,fn){ this[k]=fn; },querySelector:$,querySelectorAll:()=>[],
      focus:noop,scrollIntoView:noop,showModal:noop,close:noop,remove:noop,appendChild:noop,offsetHeight:44,
      get offsetWidth(){return classes.has('cluster') ? clusterWidth : classes.has('compact') ? 44 : key==='#tools' ? 60 : 106;},
      getBoundingClientRect(){return rects[key] || this.rect;},
      set scrollTop(n){scroll=Math.min(n,this.max??500);},get scrollTop(){return scroll;},
      set innerHTML(v){
        this.html=v; this.scrollTop=0;
        if (key==='#cardBody') nodes.set('.parkingWarn',v.includes('parkingWarn') ? element('warning') : null);
      },get innerHTML(){return this.html;}};
  }
  function $(key) {
    if (!nodes.has(key)) nodes.set(key,element(key));
    return nodes.get(key);
  }
  const document = {querySelector:$,createElement:element,body:element(),documentElement:element(),
    addEventListener:(k,fn)=>events[k]=fn};
  const win = {DATA:D,addEventListener:noop,navigator:{language}};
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
    localStorage:{getItem:()=>null,setItem:noop},matchMedia:()=>({matches:false}),MutationObserver:class{observe(){}},
    requestAnimationFrame:fn=>frames.push(fn),setTimeout:noop};
  new Function(...Object.keys(env),app.replace('window.__rr = {',
    'window.__rr = {lots,parkingGroups,cragMarkers,labelParking,localizeMap,resizeMap,'))(...Object.values(env));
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
  return {...ui,D,document,startTitle,action,photo,$,calls,rects,click:m=>m.getElement().click({stopPropagation:noop})};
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
}

// The route list shows our own sector notes, never text copied into the data.
function checkPanelText(app,data,css) {
  const D=structuredClone(data);
  for (const c of D.crags) for (const item of [c,...c.sectors])
    Object.assign(item,{desc:'Copied',get:'Copied',note:{note:'Own note'}});
  const {$,selectCrag,openPanel}=mount(app,D,css);
  for (const {key} of D.crags) {
    selectCrag(key);
    openPanel(key);
    const html=$('#panelBody').innerHTML;
    assert.match(html,/Own note/,key);
    assert.doesNotMatch(html,/Copied/,key+' 的找线页显示了照搬来的原文，请从 engine/app.js 的 openPanel() 里删掉 desc 和 get');
  }
}

function checkDrawerCounts({action,$,selectCrag,openPanel}) {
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
  for (const key of ['triple-buttress','wall-street']) {
    selectCrag(key);
    openPanel(key);
    for (const sector of key==='wall-street'?[0]:[0,1]) {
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
  }
}
