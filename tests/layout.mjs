// Real CSS layout, MapLibre projections and marker positions. Only network images are replaced.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const puppeteer = createRequire(new URL('../tools/shots/package.json',import.meta.url))('puppeteer-core');
export const testFont='*{font-family:"Liberation Sans",sans-serif!important}';
const cases = {redrock:'southeast-buttress','moes-valley':'sentinel-boulder',moab:'the-theater',zion:'namaste-wall'};
export async function checkLayout() {
  const browser = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  const errors=[];
  try {
    const home=await browser.newPage();
    await home.goto(pathToFileURL('site/index.html').href);
    await home.addStyleTag({content:testFont});
    await assert.rejects(checkFont(home,"monospace"),/Liberation Sans.*安装/);
    await checkFont(home);
    await checkStep11(browser,errors);
    await checkDirectoryLayout(browser,errors);
    await checkOfflineStorageLayout(browser,errors);
    for (const [width,height] of [[375,667],[390,844]]) {
      await home.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2});
      for (const lang of ['zh','en']) {
        const ok=await home.evaluate(lang=>{
          document.querySelector('button[value="'+lang+'"]').click();
          const active=document.querySelector('[aria-pressed=true]');
          const arrow=document.querySelector('section[lang="'+lang+'"] .arrow');
          const links=[...document.querySelectorAll('main a')];
          if(!links.every(a=>getComputedStyle(a).overflow==='hidden' && getComputedStyle(a,'::before').width==='6px' &&
            getComputedStyle(a,'::before').top==='0px' && getComputedStyle(a,'::before').bottom==='0px' && getComputedStyle(a,'::before').borderRadius==='0px') ||
            arrow.getBoundingClientRect().width!==parseFloat(getComputedStyle(arrow.parentElement).fontSize))return false;
          const stats=[...document.querySelectorAll('main [lang="'+lang+'"] small:has(.count)')];
          return active.offsetHeight===30 && active.parentElement.offsetHeight===36 &&
            getComputedStyle(active).backgroundColor==='rgb(255, 255, 255)' &&
            getComputedStyle(arrow).fontSize===getComputedStyle(arrow.parentElement).fontSize &&
            getComputedStyle(arrow).verticalAlign==='baseline' && stats.length===4 &&
            stats.every(s=>getComputedStyle(s).overflow==='hidden' && !s.textContent.includes('·') &&
              s.scrollWidth<=s.clientWidth && [...s.children].slice(1).every(c=>
                getComputedStyle(c,'::before').content==='"·"' && getComputedStyle(c,'::before').position==='absolute'));
        },lang);
        if(!ok)errors.push('home switch, counts and arrow '+width+' '+lang);
      }
    }
    await home.close();
    for (const [area,key] of Object.entries(cases)) {
      const page=await browser.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
      const path='site/'+area+'/index.html';
      let html=readFileSync(path,'utf8').replace('window.__rr = {',
        'window.__rr = {get resizing(){return !!resizeTimer},changeLanguage,recommended,changeFilters,defaults,cragMarkers,nameOf,lots,parkingGroups,');
      const tile=readFileSync('areas/'+area+'/icon-180.png');
      await page.setRequestInterception(true);
      page.on('request',r=>r.isNavigationRequest()?r.respond({contentType:'text/html',body:html}):
        r.url().startsWith('https:')?r.respond({contentType:'image/png',body:tile,headers:{'access-control-allow-origin':'*'}}):r.continue());
      for (const [width,height] of [[375,667],[390,844]]) {
        await page.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2});
        await page.goto(pathToFileURL(path).href);
        await page.addStyleTag({content:testFont});
        await page.waitForFunction(()=>window.__rr && !document.querySelector('#btn3d').disabled && !__rr.map.isMoving());
        for (const lang of ['zh','en']) {
          const issues=await page.evaluate(measure,key,lang);
          errors.push(...issues.map(e=>[area,width,lang,...e].join(' ')));
        }
      }
      await checkPhones(page,area,key,errors);
      if(area==='zion') {
        html=html.replace('<script data-shell="app.js">',`<script>
          const bad=DATA.crags[0].sectors[0];
          bad.url='https://%zz/link';bad.ph=[{u:'https://%zz/p.jpg'},{u:'https://mountainproject.com/good.jpg'}];
        </script><script>`);
        await page.goto(pathToFileURL(path).href);
        await page.waitForFunction(()=>window.__rr && !document.querySelector('#card').hidden);
        await checkBadUrls(page,errors);
      }
      await page.close();
    }
  } finally { await browser.close(); }
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('layout ok',Object.keys(cases).join(' '));
}
async function measure(key,lang) {
  const {map,setView,changeLanguage,selectCrag,openPanel,cragMarkers,nameOf}=__rr;
  const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const rect=e=>e.getBoundingClientRect(), box=s=>rect($(s));
  const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const errors=[];
  function check(ok,...args) { if (!ok) errors.push(args); }
  const inside=(r,f)=>r.left>=f.left && r.top>=f.top && r.right<=f.right && r.bottom<=f.bottom;
  const hit=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
  function frame() {
    const below=box('#card').top-8-box('.maplibregl-ctrl-attrib-button').bottom>innerWidth-60;
    if(__rr.S.view==='drive' && box('#card').top-box('#top').bottom<260) return {top:box('#top').bottom+8,
      left:box('.maplibregl-ctrl-scale').right+8,right:box('#tools').left-8,bottom:box('#card').top-8};
    return {top:Math.max(below?box('.maplibregl-ctrl-attrib-button').bottom:0,box('#top').bottom,box('.maplibregl-ctrl-compass').bottom,box('.maplibregl-ctrl-scale').bottom)+8,
      left:below?8:box('.maplibregl-ctrl-attrib-button').right+8,right:box('#tools').left-8,bottom:box('#card').top-8};
  }
  function summary() {
    const s=$('.summary span'), b=s.parentElement, label=s.nextElementSibling;
    const available=b.clientWidth-32-8-rect(label).width;
    const probe=s.cloneNode(); probe.style.position='absolute'; probe.style.width='max-content'; b.append(probe);
    const best=JSON.parse(s.dataset.variants).find(t=>{probe.textContent=t;return rect(probe).width<=available;});
    probe.remove();
    check(s.textContent===best && rect(s).height<24 && b.scrollWidth<=b.clientWidth,'summary',__rr.S.view,s.textContent,best);
  }
  function markers(zone) {
    const f=frame();
    const scale=$('.maplibregl-ctrl-scale'), range=document.createRange();
    range.selectNodeContents(scale);
    check(inside(range.getBoundingClientRect(),rect(scale)),'scale',scale.textContent,scale.offsetWidth);
    const dots=all('.mk.c,.mk.zone').filter(e=>e.offsetWidth);
    for(const e of dots) {
      check(getComputedStyle(e).visibility==='visible' && inside(rect(e),f),'frame',zone,e.innerText,JSON.stringify(rect(e)),JSON.stringify(f));
      if(e.matches('.mk.c:not(.dot)')) {
        const c=DATA.crags.find(c=>cragMarkers[c.key].getElement()===e);
        check(c.famous && !dots.some(d=>d!==e && hit(rect(d),rect(e))),'label',zone,c.key);
      }
      if(e.matches('.mk.c')) for (const d of dots.filter(d=>d.matches('.mk.c'))) {
        if (+e.firstChild.innerText < +d.firstChild.innerText) check(+e.style.zIndex>+d.style.zIndex,'stack',zone);
      }
    }
  }
  function languageSwitch(selector) {
    const el=$(selector), on=el.querySelector('[aria-pressed=true]');
    check(rect(el).width<200 && rect(el).height===36 && rect(on).height===30 &&
      getComputedStyle(on).backgroundColor==='rgb(255, 255, 255)' &&
      parseFloat(getComputedStyle(on,'::after').top)<=-8,'switch',selector);
  }
  function entryRows() {
    for (const b of all('.more').filter(e=>e.offsetWidth)) {
      const css=getComputedStyle(b);
      check(css.paddingLeft==='16px' && css.backgroundColor==='rgb(241, 233, 221)' &&
        css.borderRadius==='12px' && rect(b).height>=48 && b.lastElementChild.innerText.endsWith('›') &&
        rect(b.lastElementChild).height<24 && !b.innerText.includes('. ·'),'entry',b.innerText);
    }
  }
  function controls(selector) {
    for (const row of all(selector)) {
      const buttons=[...row.querySelectorAll(':scope>button')].filter(b=>b.offsetWidth);
      check(buttons.every(b=>parseFloat(getComputedStyle(b).paddingTop)>=8 &&
        parseFloat(getComputedStyle(b).paddingBottom)>=8 && b.offsetHeight===buttons[0].offsetHeight &&
        b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1),'controls',selector,row.innerText);
    }
  }
  function arrows() {
    const points=all('.arrow:not([hidden])').map(rect);
    if(key==='southeast-buttress' && map.getZoom()===16) check(points.length>1,'zoomed arrows');
    for(const [i,p] of points.entries()) for(const q of points.slice(i+1))
      check(Math.hypot(p.x+p.width/2-q.x-q.width/2,p.y+p.height/2-q.y-q.height/2)>=80,'arrows',map.getZoom());
  }
  setView('drive'); changeLanguage(lang); await tick(); await tick();
  markers('drive');
  languageSwitch('#cardBody .language');
  if($('.home .warn')) check(box('.home .list').top-box('.home .warn').bottom>=8,'home gap');
  for(const el of all('.listRow .badge')) check(el.parentElement.classList.contains('heading'),'badge row');
  check(all('.listRow small .series').length>0 && getComputedStyle($('.series')).overflow==='hidden','separators');
  $('#openInfo').click(); languageSwitch('#infoLanguage .language');
  for(const d of all('#infoBody details'))d.open=true;
  const dated=all('#infoBody .entry small').filter(e=>/查证于|Checked/.test(e.textContent));
  check(dated.length && dated.every(e=>{
    const date=e.querySelector('.checked');
    return date && date.getClientRects().length===1 && /^(查证于|Checked) \d{4}-\d\d-\d\d$/.test(date.textContent);
  }),'date group');
  $('#infoBack').click();
  function grip() {
    const body=$('#cardBody'), top=rect(body).top, grip=box('#handle');
    check(grip.height===44 && grip.bottom<=top && grip.top<box('#card').top &&
      parseFloat(getComputedStyle($('#handle')).paddingBottom)>=8,'handle clearance',__rr.S.view);
    const limit=body.scrollHeight-body.clientHeight;
    if(!limit)return;
    for(const offset of [limit/3,limit/2,limit]) {
      body.scrollTop=offset;
      const first=all('#cardBody button').find(e=>rect(e).bottom>top+3 && rect(e).top<rect(body).bottom-3);
      if(!first)continue;
      const r=rect(first);
      const target=document.elementFromPoint(r.left+r.width/2,Math.max(r.top,top)+2);
      let clicked;
      document.addEventListener('click',e=>{clicked=e.target.closest('button');e.stopImmediatePropagation();e.preventDefault();},{once:true,capture:true});
      target.click();
      check(clicked===first,'handle stole click',__rr.S.view,offset,first.className);
    }
    body.scrollTop=0;
  }
  grip();
  for(const c of DATA.crags) {
    const expected=lang==='en'?c.zh.replace(/（岩壁）$/,''):c.zh;
    check(nameOf(c)===expected && cragMarkers[c.key].getElement().querySelector('.l').textContent===expected,'name',c.key);
  }
  arrows();
  const initial=map.getZoom();
  for(const z of [initial+1,initial+3,16]) {map.jumpTo({zoom:z});await tick();await tick();arrows();}
  setView('drive');
  check(map.getZoom()>=DATA.map.minZoom-1-.001,'offline zoom',map.getZoom());
  const firstRows=all('#cardBody .listRow').filter(e=>e.offsetHeight).slice(0,3);
  if (innerWidth===375) check(firstRows.every(e=>rect(e).bottom<=box('#cardBody').bottom),'home',firstRows.map(e=>rect(e).bottom));
  for(const p of DATA.zones) {
    setView(p.key);
    const rows=all('#cardBody .listRow');
    const last=rows.slice(0,innerWidth===375?2:3).at(-1);
    if(last) check(rect(last).bottom<=box('#cardBody').bottom,'rows',p.key,Math.ceil(rect(last).bottom-innerHeight),
      [...$('#cardBody').children,...$('.list').children].slice(0,11).map(e=>e.className+Math.round(rect(e).height)).join(','));
    check(box('#card').height<=innerHeight*(innerHeight<700?.58:.5)+.1 && (innerHeight<700 || box('#card').top-box('#top').bottom>=innerHeight*.4),'height',p.key);
    summary(); entryRows(); grip();
    if($('.parkingWarn b')) {
      const style=getComputedStyle($('.parkingWarn b'));
      check(style.color==='rgb(138, 59, 0)' && style.fontWeight==='700' && style.textDecorationLine==='underline','warning');
    }
    if(p.key==='pr'||p.key==='south') {
      $('.summary').click(); controls('#options .segments,dialog footer');
      const btn=$('[data-action="type:boulder"]');
      if(p.key==='pr') {
        check(btn?.classList.contains('on')&&$('#cap-b')&&$('#options small+small').innerText.includes('5.9'),'mixed default');
        check(getComputedStyle($('#drawer')).animationName==='none'&&!map.isMoving(),'reduced motion');
        check($('#options small+small').innerText.includes('\n'),'near per type');
        const [a,b]=all('#apply .series>span').map(e=>{
          const range=document.createRange();range.selectNodeContents(e);return range.getBoundingClientRect();
        });
        const center=r=>r.left+r.width/2;
        check(a.top===b.top ? Math.abs(b.left-a.right-17)<1 && Math.abs((a.left+b.right)/2-center(box('#apply')))<1 :
          [a,b].every(r=>Math.abs(center(r)-center(box('#apply')))<1),'center apply');
        if(lang==='en' && innerWidth===375)
          check($('.summary span').innerText==='Sport/Trad/Boulder · Top rated','compact types',$('.summary span').innerText);
        btn.click(); check(!$('#cap-b'),'mixed hide');
        $('#apply').click(); check(localStorage.getItem('cm-boulder')==='off','mixed saved');
        $('.summary').click(); $('#reset').click();
      } else {
        check(!btn && $('#cap-b'),'pure boulder');
        for(const n of [4,5]) {
          if(n===5)$('[data-action="plus:b"]').click();
          const rule=$('#options small+small').innerText;
          check(rule.includes('V'+(n-1)) && rule.includes('V'+n),'boulder boundary',n,rule);
        }
        $('#reset').click();
      }
      check(all('#apply .series>span').length===2 && $('#apply').scrollWidth<=$('#apply').clientWidth,'result counts');
      const opts=$('#options'); opts.scrollTop=opts.scrollHeight;
      check(rect(opts).bottom-rect(opts.lastElementChild).bottom>=15.5,'options bottom');
      $('#apply').click();
    }
    await tick(); await tick(); markers(p.key);
  }
  selectCrag(key);
  for (const expanded of [false,true]) {
    if(expanded) $('#cWay').click();
    await tick(); await tick();
    const f=frame(), c=DATA.crags.find(c=>c.key===key);
    const P=box('.mk.zone.compact:not([style*="display: none"]) span'), dot=box('.mk.c.on .no');
    check(inside(P,f)&&inside(dot,f)&&!hit(P,dot)&&dot.width===36&&dot.height===36&&$('.mk.c.on.dot')&&
      getComputedStyle($('.mk.c.on')).visibility==='visible'&&getComputedStyle($('.mk.zone.compact:not([style*="display: none"])')).visibility==='visible','crag',expanded,JSON.stringify([P,dot,f]));
    const path=[...c.approach.trail,...(c.approach.start||[]),...(c.approach.off||[])].map(a=>map.project(a));
    const extent=dim=>Math.max(...path.map(a=>a[dim]))-Math.min(...path.map(a=>a[dim]));
    const w=extent('x'),h=extent('y');
    check(path.every(a=>a.x>=f.left&&a.x<=f.right&&a.y>=f.top&&a.y<=f.bottom) &&
      (map.getZoom()>=map.getMaxZoom()-.001 || (w>h?w/(f.right-f.left):h/(f.bottom-f.top))>=.6),'approach',expanded,w,h,map.getZoom(),JSON.stringify(f));
  }
  openPanel(key); entryRows(); controls('.toolbar .segments');
  check($('#panelTitle').innerText===nameOf(DATA.crags.find(c=>c.key===key)),'panel name');
  const stone=key==='sentinel-boulder';
  const link=$('#routeSources a');
  check(link.textContent===(lang==='zh'?'在 Mountain Project 上看这'+(stone?'块石头':'面岩壁')+' ↗（需联网）':
    'View this '+(stone?'boulder':'crag')+' on Mountain Project ↗ (online)'),'source',link.textContent);
  const suffix=lang==='zh'?'（需联网）':' (online)';
  function checkUnderline(a) {
    check(getComputedStyle(a).textDecorationLine==='none' && a.querySelector('u')?.textContent+suffix===a.textContent,'online underline',a.textContent);
  }
  checkUnderline(link);
  $('.topo button').click();
  await new Promise(resolve=>$('#panelBody').addEventListener('toggle',resolve,{once:true,capture:true}));
  checkUnderline($('.rt[open] .sources a'));
  openPanel(key);
  if($('.routeMore'))check(Math.abs(box('#routeSources').top-box('.routeMore').bottom-16)<.1,'footer gap');
  if(key==='southeast-buttress'){
    check($('.primary.routeMore') && $('.primary.routeMore').previousElementSibling.innerText===
      (lang==='zh'?'没有符合当前筛选的线路':'No routes match these filters'),'empty');
    const gap=box('.primary.routeMore').top-rect($('.primary.routeMore').previousElementSibling).bottom;
    check(gap>=12 && gap<=16,'empty gap',gap);
    $('.primary.routeMore').click();
    check(all('.rt').length===7,'show all routes');
  }
  async function orderStrip() {
    const strip=$('.topo'), dots=all('.topo .num');
    for(const offset of [0,strip.children[0].offsetWidth+8,strip.scrollWidth]){
      strip.scrollLeft=offset; await tick(); await tick();
      const bounds=rect(strip), full=dots.filter(d=>rect(d).left>=bounds.left&&rect(d).right<=bounds.right);
      check($('#range').textContent===full[0].textContent+'–'+full.at(-1).textContent+' / '+dots.length,'caption',offset,$('#range').textContent);
      if(strip.scrollLeft+strip.clientWidth<strip.scrollWidth-1) {
        const next=rect(dots[+full.at(-1).textContent]);
        check(Math.abs(next.left+next.width/2-bounds.right)<1,'half',offset,next.left+next.width/2-bounds.right);
      } else check(full.at(-1)===dots.at(-1),'end',offset);
    }
  }
  check(all('.rt summary small .series').length>0,'route stats');
  await orderStrip();
  if(key==='sentinel-boulder') check(!$('.topo i'),'boulder lengths');
  const short=DATA.crags.find(c=>c.sectors.length<=5&&c.sectors[0].routes.length>=2&&c.sectors[0].routes.length<=5);
  if(short) {
    selectCrag(short.key);openPanel(short.key);
    check($('.topo').scrollWidth===$('.topo').clientWidth,'short strip'); await orderStrip();
  }
  $('#panelBack').click();setView('drive');
  __rr.changeFilters({...__rr.defaults(),show:'all'});
  __rr.recommended();
  summary();controls('#infoBody .segments');
  check(!!$('#infoBody .segments')===(key!=='sentinel-boulder'),'tabs');
  const rows=all('#infoBody [data-action^="pick:"]');
  check(rows.length>0,'recommendations');
  let previous;
  const crags=new Map(DATA.crags.map(c=>[c.key,c]));
  const zones=new Map(DATA.zones.map(z=>[z.key,z]));
  const localText=v=>v&&typeof v==='object'?v[lang]||v.zh||v.en||'':v||'';
  for(const row of rows) {
    const [,k,j,i]=row.dataset.action.split(':'), c=crags.get(k), r=c.sectors[j].routes[i];
    const rank=r=>r.tier==='out'?2:r.tier==='pick'?0:1;
    if(previous)check((rank(r)-rank(previous) || (previous.v && previous.s!=null?previous.s:-1)-(r.v && r.s!=null?r.s:-1) || previous.v-r.v || 0)>=0,'sort',r.n);
    const lines=row.querySelectorAll('small');
    const wallName=nameOf(c), lotName=localText(zones.get(c.zone).short);
    const expectedLoc=[wallName,...(c.sectors.length>1?[localText(c.sectors[j].name)]:[]),...(lotName!==wallName?[lotName]:[])]
      .filter(Boolean).join(' · ').replace(/） · /g,'）· ').split(' · ');
    const actualLoc=[...(lines[1]?.querySelectorAll('.series>span')||[])].map(e=>e.textContent);
    check(row.querySelector('.heading strong').textContent===r.n && row.querySelector('.heading strong+strong').textContent===(r.g||'?') &&
      lines.length===2 && lines[0].textContent.trim().length>0 &&
      JSON.stringify(actualLoc)===JSON.stringify(expectedLoc) &&
      (r.tier!=='out'||row.querySelector('.alert')?.textContent===r.why),'recommendation',k,r.n,JSON.stringify([actualLoc,expectedLoc]));
    previous=r;
  }
  $('#infoBack').click();__rr.changeFilters(__rr.defaults());
  check(!__rr.errs.length,'runtime',__rr.errs);
  return errors;
}

async function stableLayout(page) {
  await page.evaluate(()=>{ window.lastLayout=null; });
  await page.waitForFunction(()=>{
    if(__rr.resizing || __rr.map.isMoving()) { window.lastLayout=null; return false; }
    const next=JSON.stringify([innerWidth,innerHeight,window.refits,__rr.map.getCenter(),__rr.map.getZoom(),
      ...['#card','#map','#handle','#tools'].map(s=>document.querySelector(s).getBoundingClientRect())]);
    const stable=next===window.lastLayout;
    window.lastLayout=next;
    return stable;
  },{polling:'raf',timeout:5000});
}

// Control only the map notice deadlines. WebGL, animation frames and layout use real time.
function noticeClock() {
  const schedule=window.setTimeout, cancel=window.clearTimeout, timers=new Map();
  let now=0, id=0;
  window.setTimeout=(fn,delay,...args)=>{
    if(delay!==8000)return schedule(fn,delay,...args);
    timers.set(--id,{fn,at:now+delay});
    return id;
  };
  window.clearTimeout=key=>timers.delete(key)||cancel(key);
  window.advanceNotice=ms=>{
    now+=ms;
    for(const [key,t] of timers)if(t.at<=now){timers.delete(key);t.fn();}
  };
}

async function checkPhones(page,area,key,errors) {
  const viewport=async (width,height,top=0,bottom=0,side=0)=>{
    await page.evaluate((t,b,x)=>{
      for(const [k,n] of Object.entries({t,b,l:x,r:x}))
        document.documentElement.style.setProperty('--safe-'+k,n+'px');
    },top,bottom,side);
    await page.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await stableLayout(page);
  };
  const run=async(fn,...args)=>{
    const issues=await page.evaluate(fn,...args);
    errors.push(...issues.map(e=>area+' '+fn.name+' '+e));
  };
  await viewport(375,667);
  await page.evaluate(k=>{__rr.selectCrag(k);document.querySelector('#cWay').click();},key);
  for(const size of [[667,375],[375,667],[844,390,0,21,47],[390,844,47,34]]) {
    await viewport(...size);
    await run(checkRotation,key,size[4]||0);
  }
  await run(checkFilters);
  for(const size of [[390,844,47,34],[393,852,59,34],[375,812,44,34],[375,667],[320,568],
                     [428,926,47,34],[430,932,59,34]]) {
    await viewport(...size);
    for(const lang of ['zh','en']) await run(checkSafe,lang,...size);
  }
  await page.addStyleTag({content:'*{letter-spacing:0.4px!important}'});
  for(const size of [[375,667],[390,844]]) {
    await viewport(...size);
    for(const lang of ['zh','en']) await run(checkSafe,lang,...size);
  }
}
function checkRotation(key,side) {
  const box=s=>document.querySelector(s).getBoundingClientRect();
  const errors=[];
  if(box('#map').height<120 || box('#card').top-box('#top').bottom<120 ||
     Math.abs(box('#map').bottom-box('#card').top-16)>1) errors.push('map height '+innerWidth+' '+box('#map').height);
  if(box('#card').left<side || box('#tools').right>innerWidth-side) errors.push('unsafe sides');
  if(__rr.S.crag!==key || innerHeight>innerWidth && !document.querySelector('.way')) errors.push('restore');
  for(const el of document.querySelectorAll('.mk.c.on,.mk.zone.compact')) if(el.offsetWidth) {
    const r=el.getBoundingClientRect();
    if(getComputedStyle(el).visibility!=='visible'||r.bottom>box('#card').top)errors.push('hidden '+innerWidth);
  }
  return [...errors,...__rr.errs];
}
async function checkSafe(lang,width,height,top=0,bottom=0) {
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const errors=[], check=(ok,...msg)=>{if(!ok)errors.push([width,lang,...msg].join(' '));};
  const rect=e=>e.getBoundingClientRect();
  const hit=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
  const {map,lots,parkingGroups,setView,changeLanguage,changeFilters,defaults}=__rr;
  const settle=async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);};
  function structure() {
    for(const el of all('#cardBody,#tools button,#top button,#cardBody button,dialog button,#options').filter(e=>e.offsetWidth))
      check(el.scrollWidth<=el.clientWidth+1,'overflow',el.className||el.id,el.innerText.slice(0,40));
    const span=$('#cardBody .summary span');
    if(span)check(rect(span).height<=24 && rect(span).right+8<=rect($('#cardBody .summary b')).left+.1,'summary',span.textContent);
    const fixed=all('#card,#handle,#top,#tools,.maplibregl-ctrl-compass,.maplibregl-ctrl-scale,.maplibregl-ctrl-attrib-button').map(rect);
    for(const m of all('.mk.zone,.mk.c').filter(e=>e.offsetWidth && getComputedStyle(e).visibility==='visible'))
      check(!fixed.some(b=>hit(b,rect(m))),'control',m.innerText);
    check(rect($('#card')).bottom<=height-bottom && rect($('#top')).top>=top,'insets');
  }
  setView('drive');changeLanguage(lang);await settle();structure();
  check(map.getZoom()>=DATA.map.minZoom-1-.001,'zoom');
  const reached=[], boxes=[];
  for(const [i,m] of lots.entries()) {
    const el=m.getElement();
    if(!el.offsetWidth)continue;
    const r=rect(el);
    check(!boxes.some(b=>hit(b,r)),'collision',i);boxes.push(r);
    if(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))
      reached.push(...parkingGroups[i].map(p=>p.key));
  }
  check(reached.sort().join()===DATA.zones.map(p=>p.key).sort().join(),'unreachable',DATA.zones.filter(p=>!reached.includes(p.key)).map(p=>p.key));
  const zone=DATA.zones.find(z=>z.key==='pr') || DATA.zones.find(z=>z.kind==='mixed') || DATA.zones[0];
  setView(zone.key);
  changeFilters({...defaults(),mp:'off',show:'can'});await settle();structure();
  if(width===320 && lang==='en' && zone.key==='pr')
    check($('#cardBody .summary span').textContent==='3 types · Within limit','shortest',$('#cardBody .summary span').textContent);
  $('#cardBody .summary').click();structure();$('#cancel').click();
  changeFilters(defaults());
  return [...errors,...__rr.errs];
}

async function checkFilters() {
  const {setView,selectCrag,openPanel,recommended,changeLanguage,changeFilters,defaults,errs,cragMarkers}=__rr;
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],click=s=>$(s).click();
  const errors=[],check=(ok,...msg)=>{if(!ok)errors.push(msg.join(' '));};
  changeLanguage('zh');setView('drive');
  const list=s=>all(s).map(e=>e.dataset.action).sort().join();
  const picks=()=>list('#infoBody [data-action^="pick:"]');
  const preview=()=>$('#apply').innerText.match(/\d+/g).map(Number);
  const mixed=DATA.zones.find(z=>z.kind==='mixed');
  if(DATA.crags.some(c=>c.kind==='boulder')) {
    recommended('boulder');
    const initial=picks();
    click('#infoBack');
    if(mixed) {
      setView(mixed.key);click('#cardBody .summary');click('[data-action="type:boulder"]');click('#apply');
    } else changeFilters({...defaults(),boulder:'off'});
    setView('drive');recommended('boulder');
    check(initial && picks()===initial && $('#infoBody .summary').innerText.includes('V4'),'boulder picks');
    click('#infoBody .summary');
    check(!$('#options [data-action="type:boulder"]')&&preview()[1]===initial.split(',').length,'boulder preview');
    click('#cancel');click('#infoBack');
    const c=DATA.crags.find(c=>c.kind==='boulder'&&c.sectors[0].routes.some(r=>r.vn<=4 && r.s>=2.75 && r.v>=5 && !['R','X'].includes(r.x))&&(!mixed||DATA.zones.some(z=>z.key===c.zone&&z.kind==='mixed')));
    if(c) {
      selectCrag(c.key);openPanel(c.key);
      const n=all('.rt').length;
      click('.toolbar>button');
      check(n>0 && preview()[0]===n && !$('#options [data-action="type:boulder"]'),'boulder panel');
      click('#cancel');click('#panelBack');
    }
    setView('drive');recommended('boulder');click('#infoBody .summary');click('#reset');click('#apply');
    check(initial===picks() && localStorage.getItem('cm-boulder')==='off','boulder reset');click('#infoBack');
  }
  if(DATA.id==='redrock') {
    setView('pr');
    for(const [mp,show,sport] of [['only','can',true],['off','can',true],['on','all',true],['on','pick',false]]) {
      click('#cardBody .summary');click('#reset');click('[data-action="pitch:'+mp+'"]');click('[data-action="display:'+show+'"]');
      if(!sport)click('[data-action="type:sport"]');
      const counts=preview();click('#apply');
      const text=$('#cardBody .summary').innerText;
      check(text.includes({only:'多段',off:'单段',on:''}[mp])&&text.includes({can:'上限内',all:'全部',pick:'仅高评分'}[show])&&text.includes('运动')===sport,'summary',mp,show,text);
      let n=0;
      const keys=[];
      for(const c of DATA.crags.filter(c=>c.zone==='pr')) {
        const rs=c.sectors.flatMap(s=>s.routes).filter(r=>{
          if(show==='all')return true;
          const within=r.k==='boulder'?r.vn!=null&&r.vn<=4:sport&&r.k==='sport'&&r.gn!=null&&r.gn<=10.75&&
            !(mp==='only'&&r.p===1||mp==='off'&&r.p>1);
          return within&&(show==='can'||(!['R','X'].includes(r.x)&&(r.note?.pick===true||r.s>=2.75&&r.v>=5)));
        });
        if(rs.length)keys.push('crag:'+c.key);n+=rs.length;
      }
      check(counts.join()===[keys.length,n].join()&&keys.sort().join()===list('#cardBody [data-action^="crag:"]'),'preview/list',mp,show);
    }
  }
  changeFilters(defaults());
  // A reproducible sample without replacement, cycling in the two-wall area.
  let seed=12345;
  const walls=DATA.crags.map(c=>({c,n:seed=seed*16807%2147483647})).sort((a,b)=>a.n-b.n);
  for(let i=0;i<5;i++) {
    const {c}=walls[i%walls.length];
    setView(c.zone);selectCrag(c.key);
    for(const [step,expanded] of [['',false],['#cWay',true],['#cWay',false],['#place',true]]) {
      if(step)click(step);
      await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
      const back=step==='#place';
      check(__rr.S.view===c.zone && __rr.S.crag===(back?null:c.key) && __rr.S.expanded===expanded,'selection',c.key,step);
      const dot=back?$('.mk.zone.compact:not([style*="display: none"])'):cragMarkers[c.key].getElement();
      const r=dot?.getBoundingClientRect();
      check($('#map').offsetHeight>0 && r?.width && dot.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)) &&
        !errs.length,'wall',c.key,step,errs);
    }
  }
  return errors;
}

async function checkBadUrls(page,errors) {
  const result=await page.evaluate(async()=>{
    const $=s=>document.querySelector(s);
    const c=DATA.crags[0];
    c.sectors[0].ph.push({u:'https://%zz/after-load.jpg'});
    __rr.selectCrag(c.key);__rr.openPanel(c.key);
    if($('#panel [src*="%zz"],#panel [href*="%zz"]') || !$('#panel [src$="good.jpg"]'))return 'bad link or photo';
    $('#panelBack').click();
    Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>({})}});
    Object.defineProperty(window,'caches',{value:{open:async()=>({keys:async()=>[]})}});
    Object.defineProperty(navigator,'storage',{value:{}});
    let fetched=false;
    window.fetch=()=>{fetched=true;return new Promise(()=>{});};
    $('#openInfo').click();
    await new Promise(requestAnimationFrame);
    if($('#info').hidden||$('#photosBar+.warn')||__rr.photoUrls().some(u=>u.includes('%zz')))return 'offline page';
    $('#offGo').click();
    await new Promise(requestAnimationFrame);
    return fetched && !__rr.errs.length ? '' : 'download '+__rr.errs;
  });
  if(result)errors.push(result);
}

// Use the actual list and drawer controls, including lots nested in a group.
function chooseLot(key) {
  const row=document.querySelector('[data-action="zone:'+key+'"]');
  const group=row.closest('.lots');
  if(group?.hidden)document.querySelector('[aria-controls="'+group.id+'"]').click();
  row.click();
}
async function checkTextActions(page) {
  await page.evaluate(chooseLot,'pr');
  await page.click('[data-action="crag:the-crd"]');
  await page.click('#cFind');
  await page.click('.rt summary');
  await page.waitForSelector('.rt[open] .body',{timeout:2000});
  await page.click('#panelBack');
  await page.click('#openInfo');
  await page.click('#infoLanguage [data-action="lang:en"]');
  assert.equal(await page.evaluate(()=>document.documentElement.lang),'en');
  await page.click('#infoBack');
  await page.click('#cFind');
  await page.click('.toolbar [data-action="filter"]');
  await page.click('[data-action="display:all"]');
  await page.click('#apply');
  assert.ok(await page.$('.toolbar [data-action="show:all"].on'));
  await page.click('#panelBack');
}

async function checkStartup(browser,mode) {
  const page=await browser.newPage(), errors=[], pending=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  const path='site/redrock/index.html';
  let html=readFileSync(path,'utf8');
  if(mode==='slow')await page.evaluateOnNewDocument(noticeClock);
  if(mode==='style')html=html.replace(/version: 8,(\s+sources:)/,'version: 0,$1');
  if(mode==='webgl')await page.evaluateOnNewDocument(()=>{
    const get=window.originalContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args) {
      return kind.includes('webgl')?null:get.call(this,kind,...args);
    };
  });
  const tile={contentType:'image/png',body:readFileSync('areas/redrock/icon-180.png'),headers:{'access-control-allow-origin':'*'}};
  let hold=mode==='slow', requests=0;
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.isNavigationRequest())return r.respond({contentType:'text/html',body:html});
    if(!r.url().startsWith('https:'))return r.continue();
    if(r.url().includes('MapServer/tile/')){
      requests++;
      if(hold)return pending.push(r);
      if(mode==='fail')return r.abort();
    }
    return r.respond(tile);
  });
  await page.evaluateOnNewDocument(()=>{localStorage.clear();localStorage.setItem('cm-lang','zh');});
  try {
    await page.goto(pathToFileURL(path).href,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!document.querySelector('#card').hidden,{timeout:2000});
    assert.ok(await page.evaluate(()=>['place','openInfo','panelBack','infoBack','btnBase','btnMe','btn3d','status']
      .every(id=>document.getElementById(id).textContent)&&document.querySelector('.home .listRow')));
    await checkTextActions(page);
    if(mode==='webgl'){
      await page.evaluate(()=>{
        Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>({})}});
        Object.defineProperty(window,'caches',{value:{open:async()=>({keys:async()=>[]})}});
        Object.defineProperty(navigator,'storage',{value:{}});
        window.originalFetch=window.fetch;
        window.fetch=()=>{window.downloadingTiles=true;return new Promise(()=>{});};
      });
      await page.click('#openInfo');
      await page.waitForSelector('#offGo:enabled',{timeout:2000});
      await page.click('#offGo');
      await page.waitForFunction(()=>window.downloadingTiles,{timeout:2000});
      await page.click('#infoBack');
    }
    if(mode==='style'||mode==='webgl'){
      assert.equal(await page.$$eval('#tools button:disabled',es=>es.length),3);
      await page.click('#openInfo');
      await page.click('#infoLanguage [data-action="lang:zh"]');
      await page.click('#infoBack');
      assert.equal(await page.$eval('#mapNotice:not([hidden]) #mapMessage',e=>e.textContent),'地图没能加载，名单和线路说明可以照常使用');
      assert.equal(await page.$eval('#mapNotice button',e=>e.innerText),'重试');
      if(mode==='webgl'){
        await page.evaluate(()=>{HTMLCanvasElement.prototype.getContext=window.originalContext;window.fetch=window.originalFetch;});
        await page.click('#mapNotice button');
        await page.waitForFunction(()=>__rr.map?.loaded() && !document.querySelector('#btn3d').disabled);
        assert.equal(await page.evaluate(()=>__rr.S.crag),'the-crd');
      }
    }else{
      const selected=()=>window.__rr.S.crag==='the-crd'&&document.querySelector('.mk.c.on')?.offsetWidth &&
        __rr.map.queryRenderedFeatures({layers:['ap-c']}).some(f=>f.properties.key==='the-crd');
      await page.waitForFunction(selected,{timeout:4000});
      assert.ok(requests>0);
      if(hold){
        await page.evaluate(()=>advanceNotice(7999));
        assert.equal(await page.$('#mapNotice:not([hidden])'),null);
        await page.evaluate(()=>advanceNotice(1));
        assert.equal(await page.$eval('#mapNotice',e=>e.textContent),'The map is slow to load. Lists and route notes still work.');
        assert.ok(await page.evaluate(()=>{
          const notice=document.querySelector('#mapNotice').getBoundingClientRect();
          const scale=document.querySelector('.maplibregl-ctrl-scale').getBoundingClientRect();
          return notice.top>=scale.bottom||notice.left>=scale.right;
        }),'notice obscures scale');
        await page.click('#openInfo');
        await page.click('#infoLanguage [data-action="lang:zh"]');
        await page.click('#infoBack');
        assert.equal(await page.$eval('#mapNotice',e=>e.textContent),'地图加载慢，名单和线路说明可以先用');
        assert.ok(await page.$eval('#mapNotice',e=>e.offsetHeight<=Math.ceil(parseFloat(getComputedStyle(e).lineHeight))+8),'Chinese notice wraps');
        hold=false;
        await Promise.all(pending.map(r=>r.respond(tile)));
      }
      await page.waitForFunction(()=>__rr.map.loaded() && document.querySelector('#mapNotice').hidden,{timeout:5000});
      await page.waitForFunction(selected);
    }
    assert.deepEqual([...errors,...await page.evaluate(()=>__rr.errs)],[],mode);
  } finally {await page.close();}
}

async function checkOfflineStart(browser) {
  const {createServer}=await import('node:http');
  const server=createServer((req,res)=>{
    const file=req.url.slice(1)||'index.html';
    if(!['index.html','manifest.json','icon-180.png','icon-512.png','sw.js'].includes(file))return res.writeHead(404).end();
    res.setHeader('content-type',file==='sw.js'?'application/javascript':file==='index.html'?'text/html':'application/octet-stream');
    res.end(readFileSync('site/redrock/'+file));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const context=await browser.createBrowserContext();
  try{
    const warm=await context.newPage();
    await warm.goto(url);
    await warm.evaluate(async()=>{await navigator.serviceWorker.ready;});
    await warm.close();
    await new Promise(resolve=>server.close(resolve));
    const page=await context.newPage();
    await page.evaluateOnNewDocument(()=>localStorage.setItem('cm-lang','zh'));
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await page.setOfflineMode(true);
    const response=await page.goto(url);
    assert.ok(response.fromServiceWorker());
    await page.waitForSelector('.home .listRow',{timeout:2000});
    await checkTextActions(page);
    assert.deepEqual(await page.evaluate(()=>__rr.errs),[]);
  } finally {server.close();await context.close();}
}

async function checkTabPreferences() {
  const {changeFilters,defaults,setView}=__rr, $=s=>document.querySelector(s), click=s=>$(s).click();
  const issues=[], saved=()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>/^cm-(types|boulder|cap-|mp|cf)/.test(k)));
  for(const [tab,cap] of [['sport','s'],['trad','t'],['boulder','b']]){
    if(!DATA.crags.some(c=>c.sectors.some(s=>s.routes.some(r=>r.k===tab))))continue;
    const types=tab==='sport'?['trad']:['sport'];
    const enter=()=>{
      click('[data-action="picks"]');
      $('#infoBody [data-action="picks:'+tab+'"]')?.click();
    };
    setView('drive');
    changeFilters({...defaults(),types,boulder:'off',t:12,show:'all'});
    const expected=saved();
    for(const edit of [false,true]){
      enter();click('#infoBody .summary');
      if(edit){
        click('[data-action="plus:'+cap+'"]');
        const key='cm-cap-'+tab;
        expected[key]=String(+expected[key]+1);
      }
      click('#apply');click('#infoBack');
      if(JSON.stringify(saved())!==JSON.stringify(expected))issues.push(tab+' preferences '+edit);
    }
    if(tab==='sport' && DATA.crags.some(c=>c.sectors.some(s=>s.routes.some(r=>r.k==='tr')))){
      enter();click('#infoBody .summary');click('#options [data-action="type:tr"]');click('#apply');click('#infoBack');
      if(saved()['cm-types']!=='trad,tr')issues.push('top rope selection');
    }
    enter();click('#infoBody [data-action^="pick:"]');
    await new Promise(resolve=>$('.rt[open]').addEventListener('toggle',resolve,{once:true}));
    if(tab==='boulder'?saved()['cm-boulder']!=='on':!saved()['cm-types'].split(',').includes(tab))issues.push('follow '+tab);
    click('#panelBack');
  }
  changeFilters(defaults());setView('drive');
  return issues;
}

function checkMultiPitchCap() {
  const $=s=>document.querySelector(s), click=s=>$(s).click(), rows=()=>document.querySelectorAll('#infoBody [data-action^="pick:"]').length;
  __rr.changeFilters({...__rr.defaults(),t:12});__rr.recommended('trad');
  const initial=rows();
  click('#infoBody .summary');
  if(!$('#cap-s') || !$('#cap-t'))return 'missing limit';
  for(let i=0;i<6;i++)click('[data-action="minus:s"]');
  const count=+$('#apply').innerText.match(/\d+/g)[1];
  click('#apply');
  if(count>=initial || rows()!==count || !$('#infoBody .summary span').dataset.variants.includes('5.7'))return 'preview or summary';
  click('#infoBody .summary');click('#reset');
  if(!$('#cap-s') || !$('#cap-t') || !+$('#apply').innerText.match(/\d+/g)[1])return 'reset';
  click('#cancel');click('#infoBack');
}

async function checkTabSelection() {
  const {setView,changeFilters,changeLanguage,defaults}=__rr;
  const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],click=s=>$(s).click();
  const issues=[],check=(ok,msg)=>{if(!ok)issues.push(msg);};
  changeLanguage('zh');
  for(const tab of ['boulder','sport','trad']){
    changeFilters({...defaults(),t:12});
    setView(DATA.id==='moab'?(tab==='sport'?'day-canyon':'jeep-arch'):'pr');
    click('#cardBody .summary');
    click('[data-action="type:'+tab+'"]');
    click('#apply');
    const enabled=()=>tab==='boulder'?localStorage.getItem('cm-boulder')==='on':localStorage.getItem('cm-types').split(',').includes(tab);
    check(!enabled(),'disable '+tab);
    click('#place');click('[data-action="picks"]');click('[data-action="picks:'+tab+'"]');
    const rows=all('[data-action^="pick:"]');
    click('#infoBody .summary');
    const chips=all('#options [data-action^="type:"]');
    if(tab==='sport' && DATA.crags.some(c=>c.sectors.some(s=>s.routes.some(r=>r.k==='tr')))){
      check(chips.length===2 && chips[0].matches('[data-action="type:sport"].on:disabled[aria-pressed=true]') &&
        chips[1].matches('[data-action="type:tr"]:enabled'),'sport/tr chips');
      const tr=chips.find(e=>e.dataset.action==='type:tr');
      const on=tr.classList.contains('on');
      tr.click();
      check($('[data-action="type:tr"]').classList.contains('on')!==on,'toggle tr');
      click('[data-action="type:tr"]');
    }else check(!chips.length && !all('#options>b').some(e=>e.innerText==='类型'),'irrelevant type row '+tab);
    check(+$('#apply').innerText.match(/\d+/g)[1]===rows.length,'preview '+tab);
    click('#cancel');
    const row=rows.find(e=>{
      const [,k,j,i]=e.dataset.action.split(':'), r=DATA.crags.find(c=>c.key===k).sectors[j].routes[i];
      return tab==='boulder'?r.n===(DATA.id==='moab'?'MOLCOW':'Sorange'):r.k===tab;
    });
    if(!row){issues.push('missing '+tab);click('#infoBack');continue;}
    row.click();
    await new Promise(resolve=>$('.rt[open]').addEventListener('toggle',resolve,{once:true}));
    const c=DATA.crags.find(c=>c.key===__rr.S.crag), sec=c.sectors[__rr.S.sector];
    check(enabled() && $('.rt.pick[open]') && !$('#panelBody').innerText.includes('没有符合当前筛选的线路'),'route '+tab);
    const count=all('.rt').length;
    check(count===sec.routes.filter(r=>r.tier==='pick').length && count>0,'tier '+tab);
    click('.toolbar [data-action="filter"]');
    check(parseInt($('#apply').innerText.match(/\d+/)[0])===count,'panel preview '+tab);
    click('#cancel');click('#panelBack');
    const total=c.sectors.flatMap(s=>s.routes).filter(r=>r.tier==='pick').length;
    check(total>0 && $('#cardBody .badge')?.innerText==='★ 高评分 '+total,'card '+tab);
    click('#place');
    check($('#cardBody [data-action="crag:'+c.key+'"] .badge')?.innerText==='★ '+total+' 条','list '+tab);
    click('#cardBody .summary');
    const toggle=$('[data-action="type:'+tab+'"]');
    check(toggle?toggle.classList.contains('on'):!!$('#cap-b'),'drawer '+tab);
    click('#cancel');
    click('#cardBody .summary');click('[data-action="type:'+tab+'"]');click('#apply');
    check(!enabled(),'disable before wall '+tab);
    click('#place');click('[data-action="picks"]');click('[data-action="picks:'+tab+'"]');
    click('#infoBody [data-action^="crag:"]');
    check(enabled() && $('#card.crag .badge'),'recommended wall '+tab);
  }
  changeFilters(defaults());setView('drive');
  return issues;
}

async function checkShortScreen(page,width,height,lang) {
  await page.setViewport({width,height,isMobile:true,hasTouch:true});
  await stableLayout(page);
  return page.evaluate(async lang=>{
    __rr.changeLanguage(lang);__rr.selectCrag('the-crd');
    if(document.querySelector('#cardBody').scrollHeight>document.querySelector('#cardBody').clientHeight+1)
      return 'collapsed buttons scroll away '+innerHeight;
    document.querySelector('#cWay').click();
    const box=s=>document.querySelector(s).getBoundingClientRect();
    const body=document.querySelector('.way');
    const card=box('#card');
    if(innerHeight>=389 && box('#cardBody').height<175)return 'landscape body shrank '+innerHeight;
    if(box('.maplibregl-ctrl-scale').bottom>card.top)return 'scale clipped '+innerWidth+' '+innerHeight;
    if(card.top-box('#top').bottom<120 || !body || box('.way').height<45 ||
        ['#cardBody h2','#cFind','#cWay','.way'].some(s=>box(s).top<card.top||box(s).bottom>card.bottom))
      return 'short '+innerWidth+' '+innerHeight+' '+lang+' '+JSON.stringify([card,box('#cardBody')]);
    body.scrollTop=100;
    if(body.scrollHeight>body.clientHeight&&!body.scrollTop)return 'way cannot scroll';
  },lang);
}
async function checkResize(page) {
  const resize=(width,height)=>page.setViewport({width,height,isMobile:true,hasTouch:true});
  await resize(390,844);
  await page.evaluate(()=>{
    __rr.setView('pr');
    const original=__rr.map.fitBounds;
    window.refits=0;
    __rr.map.fitBounds=function(...args){window.refits++;return original.apply(this,args);};
  });
  await resize(391,844);await resize(392,844);await resize(390,844);await resize(393,844);
  await stableLayout(page);
  assert.equal(await page.evaluate(()=>window.refits),1,'automatic width refit should be debounced');
  await resize(390,844);await stableLayout(page);
  await page.evaluate(()=>{__rr.map.jumpTo({zoom:17});__rr.map.panBy([16,12],{duration:0});});
  const camera=()=>page.evaluate(()=>[__rr.map.getZoom(),...__rr.map.getCenter().toArray()]);
  const before=await camera();
  for(const h of [843,842,841,840])await resize(390,h);
  await stableLayout(page);
  assert.deepEqual(await camera(),before,'height changed camera');
  await resize(395,840);await stableLayout(page);
  assert.deepEqual(await camera(),before,'width reset manual camera');
  await resize(840,395);await stableLayout(page);
  assert.notEqual((await camera())[0],17,'rotation should refit');
}

async function checkRecommendationsAndPhotos(page) {
  return page.evaluate(()=>{
    const $=s=>document.querySelector(s);
    const {recommended,changeLanguage,changeFilters,defaults}=__rr;
    changeLanguage('zh');
    const routes=DATA.crags.flatMap(c=>c.sectors.flatMap(s=>s.routes));
    const sample=routes.filter(r=>r.k==='sport'&&r.p===1).slice(0,3);
    for(const [i,r] of sample.entries())Object.assign(r,{s:[4,null,1][i],v:[0,12,1][i],gn:8,x:'',note:null,n:'sample'+i});
    changeFilters({...defaults(),show:'all'});
    recommended('sport');
    const issues=[];
    const rows=[...document.querySelectorAll('[data-action^="pick:"]')].filter(r=>r.innerText.includes('sample'));
    if(rows.length!==3||!rows[0].innerText.includes('sample2')||!rows.slice(1).every(e=>e.innerText.includes('暂无评分')))issues.push('invalid scores sorted before real ratings');
    $('#infoBack').click();
    const items=DATA.crags.flatMap(c=>[c,...c.sectors]).concat(routes);
    for(const item of items)item.ph=[];
    $('#openInfo').click();
    if($('#photosBar+.warn'))issues.push('empty data warning');
    items[0].ph=[{u:'https://%zz'}];routes[0].ph=[{u:'file:///bad'}];
    $('#infoBack').click();$('#openInfo').click();
    if($('#photosBar+.warn')?.innerText!=='有 2 张照片的地址无效，已跳过')issues.push('invalid photo count');
    return issues;
  });
}

async function checkStep11(browser,errors) {
  for(const mode of ['slow','fail','style','webgl'])
    await checkStartup(browser,mode).catch(e=>errors.push(mode+' '+e.message));
  await checkOfflineStart(browser).catch(e=>errors.push('cold '+e.message));
  for(const [id,key] of Object.entries(cases)){
    const page=await browser.newPage();
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    const path='site/'+id+'/index.html';
    const html=readFileSync(path,'utf8').replace('window.__rr = {','window.__rr = {get resizing(){return !!resizeTimer},get ready(){return mapReady},mapFrame,lots,parkingGroups,cragMarkers,nameOf,changeLanguage,changeFilters,recommended,defaults,');
    const tile=readFileSync('areas/'+id+'/icon-180.png');
    // A flat Terrarium tile at 1024m lets the real tilt complete offline.
    const dem=Buffer.from(await page.evaluate(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#840000';ctx.fillRect(0,0,256,256);
      return canvas.toDataURL().split(',')[1];
    }),'base64');
    await page.setRequestInterception(true);
    page.on('request',r=>r.isNavigationRequest()?r.respond({contentType:'text/html',body:html}):
      r.url().startsWith('https:')?r.respond({contentType:'image/png',body:r.url().includes('terrarium')?dem:tile,
        headers:{'access-control-allow-origin':'*'}}):r.continue());
    await page.evaluateOnNewDocument(()=>{localStorage.clear();localStorage.setItem('cm-lang','zh');});
    await page.evaluateOnNewDocument(noticeClock);
    await page.goto(pathToFileURL(path).href);
    await page.addStyleTag({content:testFont+':root{--safe-t:47px;--safe-b:34px}'});
    await page.waitForFunction(()=>window.__rr?.map.loaded());
    errors.push(...(await page.evaluate(checkTabPreferences)).map(msg=>id+' '+msg));
    if(id==='redrock')assert.equal(await page.evaluate(checkMultiPitchCap),undefined);
    await checkHeights(page,key);
    await checkRecovery(page,id,key);
    await page.evaluate(()=>{document.documentElement.style.cssText+=';--safe-t:0px;--safe-b:0px';});
    if(!['redrock','moab'].includes(id)){await page.close();continue;}
    errors.push(...(await page.evaluate(checkTabSelection)).map(msg=>id+' '+msg));
    if(id==='redrock'){
      await checkLandscapeParking(page);
      await checkResize(page).catch(e=>errors.push(e.message));
      for(const [w,h] of [[568,320],[667,300],[844,389],[844,390],[844,391],[844,392],[852,393],[896,414]])for(const lang of ['zh','en']){
        const issue=await checkShortScreen(page,w,h,lang);
        if(issue)errors.push(issue);
      }
      // Keep the user's expanded selection when rotating through an unusably short viewport.
      for(const [width,height,expanded] of [[568,270,false],[390,844,true]]){
        await page.setViewport({width,height,isMobile:true,hasTouch:true});
        await stableLayout(page);
        if(await page.evaluate(()=>!!document.querySelector('.way'))!==expanded)errors.push('restore approach '+height);
      }
      errors.push(...await checkRecommendationsAndPhotos(page));
    }else{
      for(const [width,height,side,bottom] of [[667,375,0,0],[844,390,47,21]]){
        await page.setViewport({width,height,isMobile:true,hasTouch:true});
        await stableLayout(page);
        for(const lang of ['zh','en']) {
          await page.evaluate((side,bottom,lang)=>{
            for(const [k,n] of Object.entries({l:side,r:side,b:bottom}))document.documentElement.style.setProperty('--safe-'+k,n+'px');
            __rr.changeLanguage(lang);__rr.setView('drive');
          },side,bottom,lang);
          await page.evaluate(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
          const failures=await page.evaluate(()=>{
            const grip=document.querySelector('#handle').getBoundingClientRect();
            return [...document.querySelectorAll('.mk.zone')].filter(e=>e.offsetWidth).filter(e=>{
              const r=e.getBoundingClientRect();
              return getComputedStyle(e).visibility==='hidden'||r.left<grip.right&&r.right>grip.left&&r.bottom>grip.top&&r.top<grip.bottom ||
                !e.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-1));
            }).map(e=>e.getAttribute('aria-label'));
          });
          if(failures.length)errors.push('grip '+width+' '+lang+' '+failures);
        }
      }
    }
    await page.close();
  }
}

export async function checkFont(page,override) {
  const cdp=await page.createCDPSession();
  try {
    await page.evaluate(async family=>{
      const probe=document.createElement('span');
      probe.id='font-probe';
      probe.textContent='Climbing 123';
      if(family)probe.style.setProperty('font-family',family,'important');
      document.body.append(probe);
      await document.fonts.ready;
    },override);
    await cdp.send('DOM.enable');await cdp.send('CSS.enable');
    const {root}=await cdp.send('DOM.getDocument');
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#font-probe'});
    const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
    assert.deepEqual(fonts.map(f=>f.familyName.replace(/ \(Fontations\)$/,'')),['Liberation Sans'],
      '布局测试需要 Liberation Sans，实际使用 '+fonts.map(f=>f.familyName).join(', ')+'。请安装 fonts-liberation 或 liberation-sans-fonts。');
  } finally {
    await page.evaluate(()=>document.querySelector('#font-probe')?.remove());
    await cdp.detach();
  }
}

async function checkLandscapeParking(page) {
  await page.$$eval('.group[aria-expanded=true]',groups=>groups.forEach(g=>g.click()));
  const style=await page.addStyleTag({content:':root{--safe-l:47px;--safe-r:47px;--safe-b:21px!important}'});
  for(const [width,height] of [[844,391],[852,393],[896,414]]){
    await page.setViewport({width,height,isMobile:true,hasTouch:true});
    await page.evaluate(()=>__rr.setView('drive'));
    await stableLayout(page);
    const blocked=await page.evaluate(()=>__rr.lots.map(m=>m.getElement()).filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width&&!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(e=>e.innerText));
    assert.deepEqual(blocked,[],width+'×'+height+' parking '+blocked);
  }
  await style.evaluate(e=>e.remove());
}

async function checkHeights(page,key) {
  const camera=()=>page.evaluate(()=>[__rr.map.getZoom(),...__rr.map.getCenter().toArray()]);
  for(const lang of ['zh','en']){
    await page.evaluate(lang=>{__rr.setView('drive');__rr.changeLanguage(lang);},lang);
    for(const screen of ['home','manual','parking','wall']){
      if(screen==='manual')await page.evaluate(()=>{
        __rr.map.jumpTo({zoom:__rr.map.getZoom()+1});
        __rr.map.panBy([16,12],{duration:0});
      });
      if(screen==='parking')await page.evaluate(k=>__rr.setView(DATA.crags.find(c=>c.key===k).zone),key);
      if(screen==='wall')await page.evaluate(k=>__rr.selectCrag(k),key);
      const before=await camera();
      for(const height of [830,810,790,760,700,844]){
        await page.setViewport({width:390,height,isMobile:true,hasTouch:true});
        await stableLayout(page);
        if(screen==='manual')assert.deepEqual(await camera(),before,'manual camera '+height);
        const issues=await page.evaluate(screen=>{
          const {map,mapFrame,lots,parkingGroups,cragMarkers,S}=__rr;
          const frame=mapFrame(), errors=[], reached=[];
          function check(el){
            const r=el.getBoundingClientRect();
            if(getComputedStyle(el).visibility!=='visible')errors.push('hidden '+el.innerText);
            if(screen==='manual')return;
            if(r.left<frame.left || r.top<frame.top || r.bottom>Math.min(frame.bottom,frame.grip[1]) || r.right>frame.right)
              errors.push([el.innerText,r.toJSON(),frame]);
            if(screen==='home' && !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push('blocked '+el.innerText);
          }
          for(const [i,m] of lots.entries()){
            const el=m.getElement();
            if(!el.offsetWidth)continue;
            check(el); reached.push(...parkingGroups[i].map(p=>p.key));
          }
          const expected=S.view==='drive'?DATA.zones.map(p=>p.key):[S.view];
          if(expected.sort().join()!==reached.sort().join())errors.push(['parking',expected,reached]);
          if(screen==='parking')for(const m of Object.values(cragMarkers))if(m.getElement().offsetWidth)check(m.getElement());
          if(screen==='wall'){
            const dot=cragMarkers[S.crag].getElement();
            if(!dot.offsetWidth)errors.push('missing dot');
            check(dot);
            const a=DATA.crags.find(c=>c.key===S.crag).approach;
            for(const p of [...a.trail,...a.start||[],...a.off]){
              const {x,y}=map.project(p);
              if(x<frame.left || x>frame.right || y<frame.top || y>Math.min(frame.bottom,frame.grip[1])){
                errors.push(['approach',p,x,y]);break;
              }
            }
          }
          return errors;
        },screen);
        assert.deepEqual(issues,[],[key,lang,screen,height,JSON.stringify(issues)].join(' '));
      }
    }
  }
}

async function checkRecovery(page,id,key){
  await page.evaluate(()=>{
    __rr.changeLanguage('zh');
    __rr.changeFilters({...__rr.defaults(),show:'all'});
    __rr.setView('drive');
  });
  const loaded=()=>page.waitForFunction(()=>__rr.ready && __rr.map.loaded() && !__rr.map.isMoving(),{timeout:8000});
  await loaded();
  const inventory=()=>page.evaluate(()=>[document.querySelectorAll('.maplibregl-marker').length,
    __rr.map.getStyle().layers.map(l=>l.id),document.querySelectorAll('#map canvas').length]);
  const initial=await inventory();
  async function lose(){
    await loaded();
    await page.evaluate(async()=>{
      const canvas=__rr.map.getCanvas();
      window.lost=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      await new Promise(resolve=>{
        canvas.addEventListener('webglcontextlost',()=>resolve(),{once:true});
        lost.loseContext();
      });
    });
    assert.equal(await page.$eval('#mapNotice',e=>e.innerText),'地图正在恢复，名单和线路说明可以照常使用');
    assert.equal(await page.$$eval('#tools button:disabled',es=>es.length),3);
    assert.ok(await page.evaluate(()=>!__rr.ready && [...document.querySelectorAll('#map canvas,.mk.c.on')]
      .every(e=>!e.checkVisibility({visibilityProperty:true}))));
  }
  async function restore(retry=false){
    const state=()=>page.evaluate(()=>[__rr.S.view,__rr.S.crag,__rr.S.expanded,document.querySelector('#panel').hidden,
      document.querySelector('#cardBody h2')?.innerText,!!document.querySelector('.way')]);
    const before=await state();
    if(retry)await page.click('#mapNotice button');
    else await page.evaluate(()=>lost.restoreContext());
    await loaded();
    await stableLayout(page);
    assert.deepEqual(await state(),before);
    assert.deepEqual(await inventory(),initial);
    const result=await page.evaluate(()=>{
      const {map,S,cragMarkers,nameOf}=__rr;
      const active=Object.keys(cragMarkers).filter(k=>cragMarkers[k].getElement().matches('.on'));
      const lines=[...new Set(map.queryRenderedFeatures({layers:['ap-c','ap-trail','ap-off']}).map(f=>f.properties.key))];
      const frame=__rr.mapFrame();
      const inFrame=[...__rr.lots,...Object.values(cragMarkers)].every(m=>{
        const el=m.getElement(),r=el.getBoundingClientRect();
        return !el.offsetWidth || (r.left>=frame.left && r.right<=frame.right && r.top>=frame.top && r.bottom<=Math.min(frame.grip[1],frame.bottom));
      });
      return [active,lines,inFrame,!S.crag || (cragMarkers[S.crag].getElement().checkVisibility({visibilityProperty:true}) &&
        document.querySelector('#cardBody h2').innerText===nameOf(DATA.crags.find(c=>c.key===S.crag))),
        map.getPitch(),S.d3,!!map.getTerrain(),document.querySelectorAll('#tools button:enabled').length,
        document.querySelector('#mapNotice').hidden && map.getCanvas().checkVisibility({visibilityProperty:true}),__rr.errs];
    });
    const selected=before[1]?[before[1]]:[];
    assert.deepEqual(result,[selected,selected,true,true,0,false,false,3,true,[]],id+' '+before);
  }
  if(id!=='redrock'){
    await page.evaluate(k=>__rr.selectCrag(k),key);
    await lose();await restore();return;
  }
  await page.evaluate(chooseLot,'pr');
  const pick=k=>page.click('[data-action="crag:'+k+'"]');
  await pick('the-crd');
  await lose();
  await page.click('#place');await pick('jabba-the-hutt-rock');
  await restore();
  // The previous filter can survive for a frame while the style worker updates.
  await page.evaluate(()=>{
    const {map,S}=__rr;
    window.staleLines=[];
    map.on('render',()=>{
      if(!__rr.ready || !map.getCanvas().checkVisibility({visibilityProperty:true}))return;
      for(const f of map.queryRenderedFeatures({layers:['ap-c','ap-trail','ap-off']}))
        if(f.properties.key!==S.crag)staleLines.push([S.crag,f.properties.key]);
    });
    __rr.selectCrag('the-crd');
  });
  await loaded();
  await page.click('#place');await loaded();
  assert.deepEqual(await page.evaluate(()=>staleLines),[],'old approach still drawn');
  assert.ok(await page.evaluate(()=>__rr.map.getCanvas().checkVisibility({visibilityProperty:true})));
  await pick('jabba-the-hutt-rock');
  await lose();
  for(const k of ['the-crd','jabba-the-hutt-rock','the-crd']){
    await page.click('#place');await pick(k);
  }
  await page.click('#place');await page.click('#place');
  await page.evaluate(chooseLot,'pine');await pick('southeast-buttress');
  await restore();
  await lose();await page.click('#place');await page.click('#place');
  // Close focused groups to return to the all-lots overview.
  await page.$$eval('.group[aria-expanded=true]',groups=>groups.forEach(g=>g.click()));
  await restore();
  await lose();await restore();
  await page.evaluate(chooseLot,'pr');
  await lose();await restore();
  await pick('the-crd');
  await lose();await restore();
  await page.click('#cWay');
  await lose();await restore();
  await page.click('#cFind');
  await lose();await restore();
  await page.click('#panelBack');
  await page.setViewport({width:390,height:770,isMobile:true,hasTouch:true});
  await stableLayout(page);
  await page.click('#btn3d');
  await page.waitForFunction(()=>__rr.map.getPitch()>=50 && !document.querySelector('#btn3d').classList.contains('busy'),{timeout:12000});
  await page.evaluate(()=>{window.terrain=__rr.map.terrain;});
  await page.setViewport({width:390,height:750,isMobile:true,hasTouch:true});
  await stableLayout(page);
  assert.ok(await page.evaluate(()=>__rr.map.terrain===terrain && __rr.map.getPitch()>=50 &&
    !document.querySelector('#btn3d').classList.contains('busy')),'height change reloaded terrain');
  await lose();await restore();
  await lose();
  await page.evaluate(()=>advanceNotice(7999));
  assert.equal(await page.$('#mapNotice button:not([hidden])'),null);
  await page.evaluate(()=>advanceNotice(1));
  assert.equal(await page.$eval('#mapNotice button',e=>e.innerText),'重试');
  await page.evaluate(()=>{window.oldMap=__rr.map;window.oldLot=__rr.lots[0];});
  await restore(true);
  assert.ok(await page.evaluate(()=>{
    oldLot.getElement().click();
    return oldMap!==__rr.map && oldMap._removed && !oldMap.listens('webglcontextlost') && !oldLot._map && __rr.S.crag==='the-crd';
  }),'old map or marker still attached');
  // Lose the restored context again before MapLibre can finish restoring its style.
  await lose();
  await page.evaluate(()=>{
    const map=window.stalled=__rr.map, gl=map.getCanvas().getContext('webgl2');
    // Keep style.load from racing the second loss on fast machines.
    const setStyle=map.setStyle;
    map.setStyle=function(style,...args){return style ? this : setStyle.call(this,style,...args);};
    map.once('webglcontextrestored',()=>{
      const second=gl.getExtension('WEBGL_lose_context');
      map.once('webglcontextlost',()=>requestAnimationFrame(()=>second.restoreContext()));
      second.loseContext();
    });
    lost.restoreContext();
  });
  await page.waitForFunction(()=>__rr.map!==stalled,{timeout:3500});
  await loaded();
  assert.deepEqual(await inventory(),initial);
  assert.ok(await page.evaluate(()=>__rr.S.crag==='the-crd' && document.querySelector('#mapNotice').hidden &&
    __rr.map.queryRenderedFeatures({layers:['ap-c']}).some(f=>f.properties.key==='the-crd')),'automatic recovery');
}

async function checkDirectoryLayout(browser,errors) {
  const {createServer}=await import('node:http');
  const moabHtml=readFileSync('site/moab/index.html','utf8').replace('window.__rr = {',
    'window.__rr = {get resizing(){return !!resizeTimer},get landscape(){return landscape},changeLanguage,recommended,changeFilters,defaults,nameOf,');
  const redrockHtml=readFileSync('site/redrock/index.html','utf8').replace('window.__rr = {',
    'window.__rr = {changeLanguage,recommended,changeFilters,defaults,nameOf,');
  const tile=readFileSync('areas/moab/icon-180.png');
  const server=createServer((req,res)=>{
    const path=req.url.split('?')[0];
    if(path==='/moab/'||path==='/moab/index.html'){
      res.setHeader('content-type','text/html; charset=utf-8');
      return res.end(moabHtml);
    }
    if(path==='/redrock/'||path==='/redrock/index.html'){
      res.setHeader('content-type','text/html; charset=utf-8');
      return res.end(redrockHtml);
    }
    res.writeHead(404).end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage();
  page.on('pageerror',e=>errors.push('directory '+e.message));
  await page.setRequestInterception(true);
  page.on('request',r=>r.url().startsWith('https:')
    ? r.respond({contentType:'image/png',body:tile,headers:{'access-control-allow-origin':'*'}})
    : r.continue());
  const waitCond = async (fn, what, ...args) => {
    try {
      await page.waitForFunction(fn, {polling:'raf', timeout:10000}, ...args);
    } catch (e) {
      throw new Error(`等待超时（10s）：${what}（${e.message}）`);
    }
  };
  const waitScroll = async (selector, target, what) => {
    await page.evaluate((sel, top) => {
      window.__scrollLast = null;
      document.querySelector(sel).scrollTop = top;
    }, selector, target);
    await waitCond((sel, top) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const expected = Math.min(top, Math.max(0, el.scrollHeight - el.clientHeight));
      if (Math.abs(el.scrollTop - expected) > 1) { window.__scrollLast = null; return false; }
      const hdr = document.querySelector('#panel header')?.getBoundingClientRect().top ?? 0;
      const snap = `${el.scrollTop}|${hdr}`;
      const ok = snap === window.__scrollLast;
      window.__scrollLast = snap;
      return ok;
    }, what, selector, target);
  };
  const waitOverlay = async (selector, wantOpen, what) => {
    await waitCond((sel, open) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const isOpen = sel === '#drawer' ? el.open : !el.hidden;
      if (isOpen !== open) return false;
      return !el.getAnimations || el.getAnimations().every(a => a.playState === 'finished');
    }, what, selector, wantOpen);
  };
  const waitVisitedRowVisible = async (secIdx, what) => {
    await page.evaluate(() => { window.__rowStable = null; });
    await waitCond(idx => {
      const panel = document.querySelector('#panel');
      const body = document.querySelector('#panelBody');
      const row = document.querySelector(`[data-action="sector:${idx}"]`);
      if (!panel || panel.hidden || __rr.S.sector !== null || !body || !row) {
        window.__rowStable = null;
        return false;
      }
      const br = body.getBoundingClientRect(), rr = row.getBoundingClientRect();
      if (rr.top < br.top - 1 || rr.bottom > br.bottom + 1) {
        window.__rowStable = null;
        return false;
      }
      const snap = `${body.scrollTop}|${rr.top.toFixed(1)}|${rr.bottom.toFixed(1)}`;
      const ok = snap === window.__rowStable;
      window.__rowStable = snap;
      return ok;
    }, what, secIdx);
  };
  const waitRouteExpanded = async (expectedIdx, what) => {
    await page.evaluate(() => { window.__routeStable = null; });
    await waitCond(idx => {
      const d = document.querySelector('.rt[open]');
      const body = document.querySelector('#panelBody');
      if (!d || !d.querySelector('.body') || !body) { window.__routeStable = null; return false; }
      if (idx != null && +d.dataset.index !== idx) { window.__routeStable = null; return false; }
      const snap = `${d.id}|${body.scrollTop}`;
      const ok = snap === window.__routeStable;
      window.__routeStable = snap;
      return ok;
    }, what, expectedIdx);
  };
  const setViewportAndWait = async (width, height) => {
    const changed = await page.evaluate((w, h) => {
      window.__rotStable = null;
      const diff = innerWidth !== w || innerHeight !== h;
      window.__resizeSeen = !diff;
      if (diff) window.addEventListener('resize', () => { window.__resizeSeen = true; }, {once:true});
      return diff;
    }, width, height);
    await page.setViewport({width, height, isMobile:true, hasTouch:true, deviceScaleFactor:2});
    await waitCond((w, h, needResize) => {
      if (innerWidth !== w || innerHeight !== h) { window.__rotStable = null; return false; }
      if (needResize && !window.__resizeSeen) { window.__rotStable = null; return false; }
      if (__rr.landscape !== (w > h) || __rr.resizing || __rr.map.isMoving()) {
        window.__rotStable = null;
        return false;
      }
      const panel = document.querySelector('#panel');
      const body = document.querySelector('#panelBody');
      const hdr = document.querySelector('#panel header');
      const snap = JSON.stringify([
        innerWidth, innerHeight, panel.hidden, body.scrollWidth, body.clientWidth,
        hdr.getBoundingClientRect().top,
        ...['#card', '#map', '#handle', '#tools'].map(s => {
          const r = document.querySelector(s).getBoundingClientRect();
          return [r.left, r.top, r.width, r.height];
        }),
      ]);
      const ok = snap === window.__rotStable;
      window.__rotStable = snap;
      return ok;
    }, `视口切换到 ${width}x${height} 并完成重排`, width, height, changed);
  };
  try {
    // 1. 5-sector crag (redrock black-corridor) keeps tabs, not directory.
    await page.setViewport({width:375,height:667,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await page.goto(origin+'/redrock/');
    await page.addStyleTag({content:testFont});
    await waitCond(()=>Boolean(window.__rr && !document.querySelector('#card').hidden),'Red Rock 首页卡片显示');
    const fiveIssues=await page.evaluate(()=>{
      const $=s=>document.querySelector(s), issues=[];
      const c=DATA.crags.find(c=>c.sectors.length===5);
      if(!c)return ['no 5-sector crag in redrock'];
      for(const lang of ['zh','en']){
        __rr.changeLanguage(lang);
        __rr.selectCrag(c.key);
        __rr.openPanel(c.key);
        if(!$('.sectabs')||document.querySelectorAll('.sectabs button').length!==5)issues.push('5-sector tabs '+lang);
        if($('.sectors'))issues.push('5-sector opened directory '+lang);
        if(!$('#panelSubtitle').hidden)issues.push('5-sector subtitle visible '+lang);
        if($('#panelBack').textContent!==(lang==='zh'?'‹ 地图':'‹ Map'))issues.push('5-sector back '+lang);
        $('#panelBack').click();
      }
      return issues;
    });
    errors.push(...fiveIssues.map(e=>'directory '+e));

    // 2. Moab directory layout & behavior across viewports, languages, and color schemes.
    await page.goto(origin+'/moab/');
    await page.addStyleTag({content:testFont});
    await waitCond(()=>Boolean(window.__rr?.map && !document.querySelector('#card').hidden && !__rr.resizing && !__rr.map.isMoving()),'Moab 地图与卡片就绪');
    const wsInfo=await page.evaluate(()=>{
      const ws=DATA.crags.find(c=>c.key==='wall-street');
      return ws && {sectors:ws.sectors.length,routes:ws.sectors.reduce((n,s)=>n+s.routes.length,0)};
    });
    assert.deepEqual(wsInfo,{sectors:12,routes:155},'Moab 的 wall-street 必须正好 12 段、合计 155 条');
    const startHref=page.url();
    const startHistoryLen=await page.evaluate(()=>history.length);
    assert.ok(startHistoryLen>=2,'进入 /moab/ 前应有上一页历史，用于验证连点返回不会离开页面');
    const unexpectedNavs=[];
    const onNav=frame=>{ if(frame===page.mainFrame()) unexpectedNavs.push(frame.url()); };
    page.on('framenavigated',onNav);

    // Exact 5 vs 6 threshold check in real Chrome on the same crag.
    {
      const out=[];
      await page.evaluate(()=>{
        const ws=DATA.crags.find(c=>c.key==='wall-street');
        window.__origWsSectors=ws.sectors;
      });
      try {
        await page.evaluate(()=>{
          const ws=DATA.crags.find(c=>c.key==='wall-street');
          ws.sectors=window.__origWsSectors.slice(0,5);
          __rr.selectCrag('wall-street'); __rr.openPanel('wall-street');
        });
        await waitCond(()=>!document.querySelector('#panel').hidden && !__rr.map.isMoving(),'5 分区阈值打开面板');
        out.push(...await page.evaluate(()=>{
          const $=s=>document.querySelector(s), res=[];
          if(!$('.sectabs')||document.querySelectorAll('.sectabs button').length!==5||$('.sectors'))
            res.push('5 sectors should use tabs');
          $('#panelBack').click();
          return res;
        }));
        await waitCond(()=>document.querySelector('#panel').hidden,'5 分区阈值返回地图');
        await page.evaluate(()=>{
          const ws=DATA.crags.find(c=>c.key==='wall-street');
          ws.sectors=window.__origWsSectors.slice(0,6);
          __rr.selectCrag('wall-street'); __rr.openPanel('wall-street');
        });
        await waitCond(()=>!document.querySelector('#panel').hidden && !__rr.map.isMoving(),'6 分区阈值打开目录');
        out.push(...await page.evaluate(len=>{
          const $=s=>document.querySelector(s), res=[];
          if(!$('.sectors')||document.querySelectorAll('.sectors .listRow').length!==6||$('.sectabs'))
            res.push('6 sectors should use directory');
          $('#panelBack').click();
          if(history.length!==len)res.push('threshold changed history.length '+history.length);
          return res;
        },startHistoryLen));
        await waitCond(()=>document.querySelector('#panel').hidden,'6 分区阈值返回地图');
      } finally {
        await page.evaluate(()=>{
          const ws=DATA.crags.find(c=>c.key==='wall-street');
          if(window.__origWsSectors) ws.sectors=window.__origWsSectors;
          delete window.__origWsSectors;
        });
      }
      errors.push(...out.map(e=>'directory '+e));
    }
    for(const [width,height] of [[375,667],[390,844]]){
      await setViewportAndWait(width,height);
      for(const scheme of ['light','dark']){
        await page.emulateMediaFeatures([
          {name:'prefers-reduced-motion',value:'reduce'},
          {name:'prefers-color-scheme',value:scheme},
        ]);
        for(const lang of ['zh','en']){
          const out=[];
          const check=(ok,...msg)=>{if(!ok)out.push([width,scheme,lang,...msg].join(' '));};
          await page.evaluate(lang=>{
            __rr.changeFilters(__rr.defaults());
            __rr.changeLanguage(lang);
            __rr.selectCrag('wall-street');
            __rr.openPanel('wall-street');
          },lang);
          await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && !__rr.resizing && !__rr.map.isMoving(),
            `打开目录页（${width} ${scheme} ${lang}）`);
          out.push(...await page.evaluate((lang,width,scheme)=>{
            const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
            const rect=e=>e.getBoundingClientRect();
            const res=[], check=(ok,...msg)=>{if(!ok)res.push([width,scheme,lang,...msg].join(' '));};
            const ws=DATA.crags.find(c=>c.key==='wall-street');
            check(ws && ws.sectors.length===12 && ws.sectors.reduce((n,s)=>n+s.routes.length,0)===155,'ws 12/155');
            check(!$('#panel').hidden && __rr.S.sector===null,'open dir');
            check(!$('.toolbar') && !$('.sectabs') && !!$('.sectors'),'dir structure');
            const rows=all('.sectors .listRow');
            check(rows.length===12,'dir row count',rows.length);
            // Light palette preserved under both light and dark OS preference.
            check(getComputedStyle($('#panel')).backgroundColor==='rgb(255, 250, 242)','panel bg');
            const noStyle=getComputedStyle($('.sectors .no'));
            check(noStyle.backgroundColor==='rgb(241, 233, 221)' && noStyle.color==='rgb(29, 26, 23)','sector no colors',noStyle.backgroundColor,noStyle.color);
            // No horizontal overflow & >=44px buttons on directory.
            check($('#panel').scrollWidth<=$('#panel').clientWidth+1,'panel overflow dir');
            check($('#panelBody').scrollWidth<=$('#panelBody').clientWidth+1,'body overflow dir');
            for(const btn of all('#panel header button,#panelBody button').filter(e=>e.offsetWidth)){
              const r=rect(btn);
              check(r.height>=43.9,'dir button height',btn.className||btn.id,r.height);
              check(btn.scrollWidth<=btn.clientWidth+1,'dir button overflow',btn.innerText.slice(0,30));
            }
            for(const title of all('.sectors .listRow .heading strong')){
              const cs=getComputedStyle(title);
              check(cs.whiteSpace!=='nowrap' && cs.textOverflow!=='ellipsis' && title.scrollWidth<=title.clientWidth+1,'dir title wrap',title.textContent);
            }
            return res;
          },lang,width,scheme));
          // Header stays fixed when body scrolls.
          await waitScroll('#panelBody',200,`目录页滚动到 200（${width} ${scheme} ${lang}）`);
          check(await page.evaluate(()=>Math.abs(document.querySelector('#panel header').getBoundingClientRect().top)<1),'dir header fixed');

          // Enter sector 6 (30 Seconds Over Potash) and verify detail layout.
          const secIdx=6;
          await page.evaluate(i=>{ document.querySelector('[data-action="sector:'+i+'"]').click(); },secIdx);
          await waitCond(i=>__rr.S.sector===i && !document.querySelector('#panelSubtitle').hidden && Boolean(document.querySelector('.topo .num')),
            `进入第 7 分区（${width} ${scheme} ${lang}）`,secIdx);
          out.push(...await page.evaluate((lang,width,scheme,secIdx)=>{
            const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
            const rect=e=>e.getBoundingClientRect();
            const res=[], check=(ok,...msg)=>{if(!ok)res.push([width,scheme,lang,...msg].join(' '));};
            const ws=DATA.crags.find(c=>c.key==='wall-street');
            check(__rr.S.sector===secIdx,'entered sector');
            check($('#panelBack').textContent===(lang==='zh'?'‹ 全部分区':'‹ All sectors'),'sector back label');
            check(!$('#panelSubtitle').hidden,'sector subtitle visible');
            check(!$('.sectabs'),'no sectabs in dir detail');
            const noteEl=$('.toolbar')?.nextElementSibling;
            const seqEl=$('.sequence');
            if(ws.sectors[secIdx].note?.note) check(noteEl && noteEl.tagName==='P' && noteEl.nextElementSibling===seqEl,'note placement');
            check($('.topo .num')?.textContent==='1','topo starts at 1');
            check($('#panel').scrollWidth<=$('#panel').clientWidth+1,'panel overflow sec');
            check($('#panelBody').scrollWidth<=$('#panelBody').clientWidth+1,'body overflow sec');
            for(const el of all('#panel header button,.toolbar button,.rt>summary,.routeMore').filter(e=>e.offsetWidth)){
              check(rect(el).height>=43.9,'sec button height',el.className||el.id,rect(el).height);
            }
            const titleEl=$('#panelTitle');
            check(titleEl.scrollWidth<=titleEl.clientWidth+1 && getComputedStyle(titleEl).textOverflow!=='ellipsis','sec title wrap');
            return res;
          },lang,width,scheme,secIdx));
          await waitScroll('#panelBody',180,`分段页滚动到 180（${width} ${scheme} ${lang}）`);
          check(await page.evaluate(()=>Math.abs(document.querySelector('#panel header').getBoundingClientRect().top)<1),'sec header fixed');

          // Back to directory: visited sector row is scrolled into visible viewport.
          await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
          await waitVisitedRowVisible(secIdx,`返回目录后第 7 分区滚入可视区（${width} ${scheme} ${lang}）`);
          out.push(...await page.evaluate((lang,width,scheme,secIdx)=>{
            const $=s=>document.querySelector(s), rect=e=>e.getBoundingClientRect();
            const res=[], check=(ok,...msg)=>{if(!ok)res.push([width,scheme,lang,...msg].join(' '));};
            check(__rr.S.sector===null && !$('#panel').hidden,'back to dir');
            const bodyRect=rect($('#panelBody')), visitedRect=rect($('[data-action="sector:'+secIdx+'"]'));
            check(visitedRect.top>=bodyRect.top-1 && visitedRect.bottom<=bodyRect.bottom+1,'visited row visible',JSON.stringify([visitedRect.top,visitedRect.bottom,bodyRect.top,bodyRect.bottom]));
            return res;
          },lang,width,scheme,secIdx));
          // Back to map.
          await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
          await waitCond(()=>document.querySelector('#panel').hidden,`从目录返回地图（${width} ${scheme} ${lang}）`);
          const histLen=await page.evaluate(()=>history.length);
          check(histLen===startHistoryLen,'history length unchanged',histLen,startHistoryLen);
          errors.push(...out.map(e=>'directory '+e));
        }
      }
    }

    // 3. Long sector name wrapping check (mutate one Wall Street sector name temporarily in memory).
    {
      for(const [width,height] of [[375,667],[390,844]]){
        await setViewportAndWait(width,height);
        await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
        for(const lang of ['zh','en']){
          const out=[];
          await page.evaluate(()=>{
            const ws=DATA.crags.find(c=>c.key==='wall-street');
            window.__origSec0Name=ws.sectors[0].name;
            ws.sectors[0].name={
              zh:'很长的中文分区名称用来验证在窄屏目录页和分段页头里能够自然折行而不被截断',
              en:'Very Long Sandstone Buttress Sector Name To Verify Wrapping Without Clipping',
            };
          });
          try {
            await page.evaluate(lang=>{
              __rr.changeLanguage(lang);
              __rr.selectCrag('wall-street');
              __rr.openPanel('wall-street');
            },lang);
            await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && Boolean(document.querySelector('[data-action="sector:0"] .heading strong')),
              `长名称目录打开（${width} ${lang}）`);
            out.push(...await page.evaluate((lang,width)=>{
              const $=s=>document.querySelector(s), rect=e=>e.getBoundingClientRect(), res=[];
              const rowStrong=$('[data-action="sector:0"] .heading strong');
              const cs=getComputedStyle(rowStrong);
              if(rect(rowStrong).height <= parseFloat(cs.lineHeight)*1.3) res.push('dir long name did not wrap '+width+' '+lang);
              if(rowStrong.scrollWidth > rowStrong.clientWidth+1) res.push('dir long name overflow '+width+' '+lang);
              if($('#panelBody').scrollWidth > $('#panelBody').clientWidth+1) res.push('dir body overflow with long name '+width+' '+lang);
              $('[data-action="sector:0"]').click();
              return res;
            },lang,width));
            await waitCond(()=>__rr.S.sector===0 && !document.querySelector('#panelSubtitle').hidden,
              `长名称分段页打开（${width} ${lang}）`);
            out.push(...await page.evaluate((lang,width)=>{
              const $=s=>document.querySelector(s), rect=e=>e.getBoundingClientRect(), res=[];
              const title=$('#panelTitle'), tcs=getComputedStyle(title);
              if(rect(title).height <= parseFloat(tcs.lineHeight)*1.3) res.push('sec long title did not wrap '+width+' '+lang);
              if(title.scrollWidth > title.clientWidth+1) res.push('sec long title overflow '+width+' '+lang);
              if($('#panel').scrollWidth > $('#panel').clientWidth+1) res.push('sec panel overflow with long title '+width+' '+lang);
              $('#panelBack').click();
              return res;
            },lang,width));
            await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null,
              `长名称分段返回目录（${width} ${lang}）`);
            await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
            await waitCond(()=>document.querySelector('#panel').hidden,`长名称目录返回地图（${width} ${lang}）`);
          } finally {
            await page.evaluate(()=>{
              const ws=DATA.crags.find(c=>c.key==='wall-street');
              if(window.__origSec0Name) ws.sectors[0].name=window.__origSec0Name;
              delete window.__origSec0Name;
            });
          }
          errors.push(...out.map(e=>'directory '+e));
        }
      }

      // 4. Real Wall Street 0-match sector -> emptySector + "查看全部 N 条" -> lists all N routes (zh & en).
      await setViewportAndWait(390,844);
      {
        const out=[], check=(ok,...m)=>{if(!ok)out.push(m.join(' '));};
        const emptyIdx=4;
        const totalN=await page.evaluate(i=>DATA.crags.find(c=>c.key==='wall-street').sectors[i].routes.length,emptyIdx);
        check(totalN===9,'wall-street sector 4 count',totalN);
        for(const lang of ['zh','en']){
          await page.evaluate(lang=>{
            __rr.changeFilters(__rr.defaults());
            __rr.changeLanguage(lang);
            __rr.selectCrag('wall-street');
            __rr.openPanel('wall-street');
          },lang);
          await waitCond(i=>!document.querySelector('#panel').hidden && __rr.S.sector===null && Boolean(document.querySelector('[data-action="sector:'+i+'"]')),
            `空分区测试打开目录（${lang}）`,emptyIdx);
          await page.evaluate(i=>{ document.querySelector('[data-action="sector:'+i+'"]').click(); },emptyIdx);
          await waitCond(i=>__rr.S.sector===i && Boolean(document.querySelector('.primary.routeMore')),
            `进入 0 符合分区（${lang}）`,emptyIdx);
          out.push(...await page.evaluate((lang,emptyIdx,totalN)=>{
            const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
            const res=[], check=(ok,...m)=>{if(!ok)res.push(m.join(' '));};
            check(__rr.S.sector===emptyIdx,'empty sec entered',lang);
            check(all('.rt').length===0,'empty sec 0 routes',lang);
            const btn=$('.primary.routeMore');
            const expectedEmpty=lang==='zh'?'本分区没有符合当前筛选的线路':'No routes in this sector match these filters';
            const expectedBtn=lang==='zh'?`查看全部 ${totalN} 条`:`Show all ${totalN} routes`;
            check(btn && btn.previousElementSibling?.textContent===expectedEmpty,'empty wording',lang,btn?.previousElementSibling?.textContent);
            check(btn?.textContent===expectedBtn,'show all N wording',lang,btn?.textContent);
            btn.click();
            return res;
          },lang,emptyIdx,totalN));
          await waitCond((i,n)=>__rr.S.sector===i && document.querySelectorAll('.rt').length===n && !document.querySelector('.primary.routeMore'),
            `展开 0 符合分区全部线路（${lang}）`,emptyIdx,totalN);
          out.push(...await page.evaluate((lang,emptyIdx,totalN)=>{
            const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
            const res=[], check=(ok,...m)=>{if(!ok)res.push(m.join(' '));};
            const expectedEmpty=lang==='zh'?'本分区没有符合当前筛选的线路':'No routes in this sector match these filters';
            check(__rr.S.sector===emptyIdx,'show all kept sector',lang);
            check(all('.rt').length===totalN,'show all listed all N',lang,all('.rt').length,totalN);
            check(!$('.primary.routeMore') && !$('#panelBody').innerText.includes(expectedEmpty),'empty cleared',lang);
            $('#panelBack').click(); $('#panelBack').click();
            return res;
          },lang,emptyIdx,totalN));
          await waitCond(()=>document.querySelector('#panel').hidden,`空分区测试关闭面板（${lang}）`);
        }
        const histLen=await page.evaluate(()=>{
          __rr.changeFilters(__rr.defaults());
          __rr.changeLanguage('zh');
          return history.length;
        });
        check(histLen===startHistoryLen,'empty check history len',histLen,startHistoryLen);
        errors.push(...out.map(e=>'directory '+e));
      }

      // 5. Double-click back from sector & from directory: stops on map, never leaves page, history.length unchanged.
      {
        const out=[], check=(ok,...m)=>{if(!ok)out.push(m.join(' '));};
        await page.evaluate(()=>{
          window.__doubleBackPops=0;
          window.__onDoubleBackPop=()=>{ window.__doubleBackPops++; };
          window.addEventListener('popstate',window.__onDoubleBackPop);
          __rr.changeFilters(__rr.defaults());
          __rr.changeLanguage('zh');
          __rr.selectCrag('wall-street');
          __rr.openPanel('wall-street');
          document.querySelector('[data-action="sector:6"]').click();
        });
        try {
          await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===6,'连点返回前进入第 7 分区');
          await page.evaluate(()=>{
            window.__doubleBackStable=null;
            document.querySelector('#panelBack').click();
            document.querySelector('#panelBack').click();
          });
          await waitCond(()=>{
            const ok=document.querySelector('#panel').hidden && __rr.S.sector===null &&
              !document.querySelector('#card').hidden && !__rr.resizing && !__rr.map.isMoving();
            if(!ok){ window.__doubleBackStable=null; return false; }
            const snap=`${location.href}|${history.length}|${window.__doubleBackPops}`;
            const settled=snap===window.__doubleBackStable;
            window.__doubleBackStable=snap;
            return settled;
          },'从分区连点两次返回停在地图');
          const secRes=await page.evaluate((href,len)=>({
            stopped:document.querySelector('#panel').hidden && __rr.S.sector===null && !document.querySelector('#card').hidden,
            href:location.href,len:history.length,pops:window.__doubleBackPops,
            samePage:location.href===href && history.length===len && window.__doubleBackPops===0,
          }),startHref,startHistoryLen);
          check(secRes.stopped,'double-back from sector stopped on map');
          check(secRes.samePage,'double-back from sector kept page & history',secRes.href,secRes.len,secRes.pops);
          // Same from directory: double-click back stays on map without leaving page.
          await page.evaluate(()=>{ __rr.openPanel('wall-street'); });
          await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null,'连点返回前打开分区目录');
          await page.evaluate(()=>{
            window.__doubleBackStable=null;
            document.querySelector('#panelBack').click();
            document.querySelector('#panelBack').click();
          });
          await waitCond(()=>{
            const ok=document.querySelector('#panel').hidden && __rr.S.sector===null &&
              !document.querySelector('#card').hidden && !__rr.resizing && !__rr.map.isMoving();
            if(!ok){ window.__doubleBackStable=null; return false; }
            const snap=`${location.href}|${history.length}|${window.__doubleBackPops}`;
            const settled=snap===window.__doubleBackStable;
            window.__doubleBackStable=snap;
            return settled;
          },'从目录连点两次返回停在地图');
          const dirRes=await page.evaluate((href,len)=>({
            stopped:document.querySelector('#panel').hidden && __rr.S.sector===null && !document.querySelector('#card').hidden,
            href:location.href,len:history.length,pops:window.__doubleBackPops,
            samePage:location.href===href && history.length===len && window.__doubleBackPops===0,
          }),startHref,startHistoryLen);
          check(dirRes.stopped,'double-back from dir stopped on map');
          check(dirRes.samePage,'double-back from dir kept page & history',dirRes.href,dirRes.len,dirRes.pops);
        } finally {
          await page.evaluate(()=>{
            if(window.__onDoubleBackPop) window.removeEventListener('popstate',window.__onDoubleBackPop);
            delete window.__onDoubleBackPop;
          });
        }
        errors.push(...out.map(e=>'directory '+e));
      }
      assert.equal(page.url(),startHref,'连点两次返回不能离开当前页面');
      assert.deepEqual(unexpectedNavs,[],'连点两次返回不应触发页面跳转');

      // 6. Photo lightbox & filter drawer open/close preserve underlying directory and sector state & scroll position.
      {
        const out=[], check=(ok,...m)=>{if(!ok)out.push(m.join(' '));};
        await page.evaluate(()=>{
          __rr.changeFilters(__rr.defaults());
          __rr.changeLanguage('zh');
          __rr.selectCrag('wall-street');
          __rr.openPanel('wall-street');
        });
        await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && Boolean(document.querySelector('.sectors')),'弹层测试打开分区目录');
        await waitScroll('#panelBody',140,'弹层测试目录页滚到 140');
        const dirScroll=await page.evaluate(()=>document.querySelector('#panelBody').scrollTop);
        check(dirScroll>0,'dir scroll positive',dirScroll);
        // Lightbox on directory wall photos.
        const hasDirPhoto=await page.evaluate(()=>{
          const btn=document.querySelector('#panelBody .phs button');
          if(!btn)return false;
          btn.click();
          return true;
        });
        check(hasDirPhoto,'dir has wall photo');
        await waitOverlay('#light',true,'目录页打开照片放大层');
        check(await page.evaluate(s=>!document.querySelector('#light').hidden && !document.querySelector('#panel').hidden &&
          __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && document.querySelector('#panelBody').scrollTop===s,dirScroll),'dir intact while light open');
        await page.evaluate(()=>{ document.querySelector('#lightClose').click(); });
        await waitOverlay('#light',false,'目录页关闭照片放大层');
        check(await page.evaluate(s=>document.querySelector('#light').hidden && !document.querySelector('#panel').hidden &&
          __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && document.querySelector('#panelBody').scrollTop===s,dirScroll),'dir intact after light close');
        // Filter drawer on directory.
        await page.evaluate(()=>{ document.querySelector('#panelBody .summary').click(); });
        await waitOverlay('#drawer',true,'目录页打开筛选抽屉');
        check(await page.evaluate(s=>document.querySelector('#drawer').open && !document.querySelector('#panel').hidden &&
          __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && document.querySelector('#panelBody').scrollTop===s,dirScroll),'dir intact while drawer open');
        await page.evaluate(()=>{ document.querySelector('#cancel').click(); });
        await waitOverlay('#drawer',false,'目录页关闭筛选抽屉');
        check(await page.evaluate(s=>!document.querySelector('#drawer').open && !document.querySelector('#panel').hidden &&
          __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && document.querySelector('#panelBody').scrollTop===s,dirScroll),'dir intact after drawer cancel');
        // Enter sector 6, expand Nervous in Suburbia (has 12 photos), scroll, test both overlays.
        await page.evaluate(()=>{ document.querySelector('[data-action="sector:6"]').click(); });
        await waitCond(()=>__rr.S.sector===6 && Boolean(document.querySelector('.rt')),'弹层测试进入第 7 分区');
        const hasRoute=await page.evaluate(()=>{
          const d=document.querySelector('.rt');
          if(!d)return false;
          d.querySelector('summary').click();
          return true;
        });
        check(hasRoute,'sector 6 has visible pick route');
        await waitRouteExpanded(null,'弹层测试展开第 7 分区线路');
        const expandedId=await page.evaluate(()=>document.querySelector('.rt[open]')?.id || '');
        check(Boolean(expandedId) && await page.evaluate(id=>{
          const d=document.getElementById(id);
          return Boolean(d && d.open && d.querySelector('.body'));
        },expandedId),'sector 6 route expanded');
        await waitScroll('#panelBody',120,'弹层测试分段页滚到 120');
        const secScroll=await page.evaluate(()=>document.querySelector('#panelBody').scrollTop);
        check(secScroll>0,'sector 6 scroll positive',secScroll);
        const hasSecPhoto=await page.evaluate(id=>{
          const btn=document.getElementById(id)?.querySelector('.phs button');
          if(!btn)return false;
          btn.click();
          return true;
        },expandedId);
        check(hasSecPhoto,'sector 6 expanded route has photo');
        await waitOverlay('#light',true,'分段页打开照片放大层');
        check(await page.evaluate((id,s)=>!document.querySelector('#light').hidden && !document.querySelector('#panel').hidden &&
          __rr.S.sector===6 && Boolean(document.getElementById(id)?.open) && document.querySelector('#panelBody').scrollTop===s,expandedId,secScroll),'sector intact while light open');
        await page.evaluate(()=>{ document.querySelector('#lightClose').click(); });
        await waitOverlay('#light',false,'分段页关闭照片放大层');
        check(await page.evaluate((id,s)=>document.querySelector('#light').hidden && !document.querySelector('#panel').hidden &&
          __rr.S.sector===6 && Boolean(document.getElementById(id)?.open) && document.querySelector('#panelBody').scrollTop===s,expandedId,secScroll),'sector intact after light close');
        await page.evaluate(()=>{ document.querySelector('.toolbar [data-action="filter"]').click(); });
        await waitOverlay('#drawer',true,'分段页打开筛选抽屉');
        check(await page.evaluate((id,s)=>document.querySelector('#drawer').open && !document.querySelector('#panel').hidden &&
          __rr.S.sector===6 && Boolean(document.getElementById(id)?.open) && document.querySelector('#panelBody').scrollTop===s,expandedId,secScroll),'sector intact while drawer open');
        await page.evaluate(()=>{ document.querySelector('#cancel').click(); });
        await waitOverlay('#drawer',false,'分段页关闭筛选抽屉');
        check(await page.evaluate((id,s)=>!document.querySelector('#drawer').open && !document.querySelector('#panel').hidden &&
          __rr.S.sector===6 && Boolean(document.getElementById(id)?.open) && document.querySelector('#panelBody').scrollTop===s,expandedId,secScroll),'sector intact after drawer cancel');
        await page.evaluate(()=>{ document.querySelector('#panelBack').click(); document.querySelector('#panelBack').click(); });
        await waitCond(()=>document.querySelector('#panel').hidden,'弹层测试关闭找线面板');
        check(await page.evaluate(len=>document.querySelector('#panel').hidden && history.length===len,startHistoryLen),'overlays cleaned up & history unchanged');
        errors.push(...out.map(e=>'directory '+e));
      }

      // 7. Real-Chrome recommendation entry (default pick & bottom sector): back -> directory with row visible -> back -> map.
      {
        const out=[], check=(ok,...m)=>{if(!ok)out.push(m.join(' '));};
        for(const [show,wantSector] of [['pick',6],['all',11]]){
          await page.evaluate(show=>{
            __rr.changeFilters({...__rr.defaults(),show});
            __rr.changeLanguage('zh');
            __rr.recommended('sport');
          },show);
          await waitCond(s=>!document.querySelector('#info').hidden && Boolean(document.querySelector(`#infoBody [data-action^="pick:wall-street:${s}:"]`)),
            `推荐页列出 wall-street 第 ${wantSector+1} 分区（${show}）`,wantSector);
          const pickInfo=await page.evaluate(s=>{
            const wsPick=document.querySelector(`#infoBody [data-action^="pick:wall-street:${s}:"]`);
            if(!wsPick)return null;
            const [,crag,sec,idx]=wsPick.dataset.action.split(':');
            wsPick.click();
            return {crag,sec:+sec,idx:+idx};
          },wantSector);
          check(Boolean(pickInfo),'missing wall-street sport pick for sector',wantSector,show);
          if(!pickInfo)continue;
          const {crag,sec,idx}=pickInfo;
          await waitCond((c,s)=>document.querySelector('#info').hidden && !document.querySelector('#panel').hidden &&
            __rr.S.crag===c && __rr.S.sector===s && !__rr.map.isMoving(),
            `从推荐进入 wall-street 第 ${sec+1} 分区（${show}）`,crag,sec);
          await waitRouteExpanded(idx,`从推荐展开对应线路（${show}）`);
          const pickCheck=await page.evaluate((c,s,i)=>{
            const opened=document.querySelector('.rt[open]');
            return {
              panelOpen:document.querySelector('#info').hidden && !document.querySelector('#panel').hidden,
              exactSector:__rr.S.crag===c && __rr.S.sector===s,
              exactRoute:Boolean(opened && +opened.dataset.index===i),
            };
          },crag,sec,idx);
          check(pickCheck.panelOpen,'pick opened panel',show);
          check(pickCheck.exactSector,'pick entered exact sector',show);
          check(pickCheck.exactRoute,'pick expanded exact route',show);
          if(show==='all'){
            // Language switch and filter change inside sector keep exact sector.
            await page.evaluate(()=>{ __rr.changeLanguage('en'); });
            await waitCond(s=>!document.querySelector('#panel').hidden && __rr.S.sector===s && document.querySelector('#panelBack').textContent==='‹ All sectors',
              '推荐进入分段后切换英文',sec);
            check(await page.evaluate(s=>!document.querySelector('#panel').hidden && __rr.S.sector===s && document.querySelector('#panelBack').textContent==='‹ All sectors',sec),'lang switch kept sector');
            await page.evaluate(()=>{ __rr.changeLanguage('zh'); });
            await waitCond(s=>!document.querySelector('#panel').hidden && __rr.S.sector===s && document.querySelector('#panelBack').textContent==='‹ 全部分区',
              '推荐进入分段后切回中文',sec);
            await page.evaluate(()=>{ document.querySelector('.toolbar [data-action="filter"]').click(); });
            await waitOverlay('#drawer',true,'分段页打开筛选抽屉');
            await page.evaluate(()=>{
              document.querySelector('[data-action="display:all"]').click();
              document.querySelector('#apply').click();
            });
            await waitOverlay('#drawer',false,'分段页应用筛选并关闭抽屉');
            check(await page.evaluate(s=>!document.querySelector('#panel').hidden && __rr.S.sector===s,sec),'filter change kept sector');
          }
          // Back to directory: visited sector row must be visible inside #panelBody.
          await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
          await waitVisitedRowVisible(sec,`从推荐返回目录并滚到第 ${sec+1} 分区（${show}）`);
          const backRes=await page.evaluate(s=>{
            const bodyRect=document.querySelector('#panelBody').getBoundingClientRect();
            const visitedRect=document.querySelector(`[data-action="sector:${s}"]`).getBoundingClientRect();
            return {
              inDir:!document.querySelector('#panel').hidden && __rr.S.sector===null,
              visible:visitedRect.top>=bodyRect.top-1 && visitedRect.bottom<=bodyRect.bottom+1,
              rects:[visitedRect.top,visitedRect.bottom,bodyRect.top,bodyRect.bottom],
            };
          },sec);
          check(backRes.inDir,'pick back to directory',show);
          check(backRes.visible,'pick back row visible',show,sec,JSON.stringify(backRes.rects));
          if(show==='all'){
            // Language switch and filter change on directory keep directory.
            await page.evaluate(()=>{ __rr.changeLanguage('en'); });
            await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && document.querySelector('#panelBack').textContent==='‹ Map',
              '目录页切换英文');
            check(await page.evaluate(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null),'lang switch kept directory');
            await page.evaluate(()=>{ __rr.changeLanguage('zh'); });
            await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && document.querySelector('#panelBack').textContent==='‹ 地图',
              '目录页切回中文');
            await page.evaluate(()=>{ document.querySelector('#panelBody .summary').click(); });
            await waitOverlay('#drawer',true,'目录页打开筛选抽屉（推荐流程）');
            await page.evaluate(()=>{ document.querySelector('#apply').click(); });
            await waitOverlay('#drawer',false,'目录页应用筛选并关闭抽屉（推荐流程）');
            check(await page.evaluate(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null),'filter kept directory');
          }
          // Back to map.
          await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
          await waitCond(()=>document.querySelector('#panel').hidden,`推荐流程从目录返回地图（${show}）`);
          check(await page.evaluate(()=>document.querySelector('#panel').hidden),'dir back to map',show);
        }
        const flowEnd=await page.evaluate((href,len)=>{
          __rr.changeFilters(__rr.defaults());
          return {same:location.href===href && history.length===len,len:history.length};
        },startHref,startHistoryLen);
        check(flowEnd.same,'pick flow kept page & history',flowEnd.len,startHistoryLen);
        errors.push(...out.map(e=>'directory '+e));
      }

      // 8. Real viewport rotation (390×844 -> 844×390 -> 390×844) with directory open and with sector + expanded route open.
      // 8a. Rotate while directory is open.
      await setViewportAndWait(390,844);
      await page.evaluate(()=>{
        __rr.changeFilters(__rr.defaults());
        __rr.changeLanguage('zh');
        __rr.selectCrag('wall-street');
        __rr.openPanel('wall-street');
      });
      await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null && Boolean(document.querySelector('.sectors')) && !__rr.map.isMoving(),
        '转屏前打开分区目录');
      for(const [w,h] of [[844,390],[390,844]]){
        await setViewportAndWait(w,h);
        const dirRotIssues=await page.evaluate((w,h)=>{
          const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
          const out=[], check=(ok,...m)=>{if(!ok)out.push(['rot-dir',w,h,...m].join(' '));};
          check(!$('#panel').hidden && __rr.S.crag==='wall-street' && __rr.S.sector===null,'dir stayed open');
          check(all('.sectors .listRow').length===12,'dir rows kept');
          check($('#panel').scrollWidth<=$('#panel').clientWidth+1,'panel overflow');
          check($('#panelBody').scrollWidth<=$('#panelBody').clientWidth+1,'body overflow');
          check(document.documentElement.scrollWidth<=innerWidth+1,'doc overflow');
          for(const btn of all('.sectors .listRow'))
            check(btn.scrollWidth<=btn.clientWidth+1,'row overflow',btn.innerText.slice(0,25));
          check(Math.abs($('#panel header').getBoundingClientRect().top)<1,'header fixed');
          return out;
        },w,h);
        errors.push(...dirRotIssues.map(e=>'directory '+e));
      }
      // 8b. Rotate while sector 6 is open with an expanded route.
      await page.evaluate(()=>{ document.querySelector('[data-action="sector:6"]').click(); });
      await waitCond(()=>__rr.S.sector===6 && Boolean(document.querySelector('.rt')),'转屏前进入第 7 分区');
      await page.evaluate(()=>{ document.querySelector('.rt summary').click(); });
      await waitRouteExpanded(null,'转屏前展开第 7 分区线路');
      const expandedRouteId=await page.evaluate(()=>document.querySelector('.rt[open]')?.id || '');
      assert.ok(expandedRouteId,'sector 6 应展开一条线路');
      for(const [w,h] of [[844,390],[390,844]]){
        await setViewportAndWait(w,h);
        const secRotIssues=await page.evaluate((w,h,id)=>{
          const $=s=>document.querySelector(s);
          const out=[], check=(ok,...m)=>{if(!ok)out.push(['rot-sec',w,h,...m].join(' '));};
          const d=document.getElementById(id);
          check(!$('#panel').hidden && __rr.S.crag==='wall-street' && __rr.S.sector===6,'sec stayed open');
          check(d && d.open && !!d.querySelector('.body'),'expanded route stayed open');
          check($('#panelBack').textContent==='‹ 全部分区' && !$('#panelSubtitle').hidden,'sec header intact');
          check($('#panel').scrollWidth<=$('#panel').clientWidth+1,'panel overflow');
          check($('#panelBody').scrollWidth<=$('#panelBody').clientWidth+1,'body overflow');
          check(document.documentElement.scrollWidth<=innerWidth+1,'doc overflow');
          check(d && d.scrollWidth<=d.clientWidth+1,'expanded route overflow');
          check(Boolean($('#range')?.textContent.trim()),'range caption present');
          check(Math.abs($('#panel header').getBoundingClientRect().top)<1,'header fixed');
          return out;
        },w,h,expandedRouteId);
        errors.push(...secRotIssues.map(e=>'directory '+e));
      }
      await page.evaluate(()=>{ document.querySelector('#panelBack').click(); document.querySelector('#panelBack').click(); });
      await waitCond(()=>document.querySelector('#panel').hidden,'转屏测试后关闭面板');
      assert.equal(await page.evaluate(()=>history.length),startHistoryLen,'整个目录流程历史条数不应变化');
      assert.deepEqual(unexpectedNavs,[],'整个目录流程不应触发跳转');
      page.off('framenavigated',onNav);

      // 9. Reload while on directory and while inside a sector: starts on map, re-enter dir -> 1 back returns to map, history unchanged.
      for(const enterSector of [false,true]){
        await page.evaluate(enterSector=>{
          __rr.selectCrag('wall-street');
          __rr.openPanel('wall-street');
          if(enterSector)document.querySelector('[data-action="sector:3"]').click();
        },enterSector);
        await waitCond(sec=>!document.querySelector('#panel').hidden && (sec ? __rr.S.sector===3 : __rr.S.sector===null),
          `刷新前打开${enterSector?'分段':'目录'}`,enterSector);
        await page.reload();
        await page.addStyleTag({content:testFont});
        await waitCond(()=>Boolean(window.__rr?.map && !document.querySelector('#card').hidden && !__rr.resizing && !__rr.map.isMoving()),
          `刷新后地图就绪（enterSector=${enterSector}）`);
        const reloadIssues=[];
        reloadIssues.push(...await page.evaluate((enterSector,startHistoryLen)=>{
          const $=s=>document.querySelector(s), out=[];
          if(!$('#panel').hidden)out.push('reload did not start on map '+enterSector);
          if(history.state!==null)out.push('reload left history.state '+enterSector);
          if(history.length!==startHistoryLen)out.push('reload changed history.length '+enterSector);
          __rr.selectCrag('wall-street');
          __rr.openPanel('wall-street');
          return out;
        },enterSector,startHistoryLen));
        await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null,`刷新后重进目录（enterSector=${enterSector}）`);
        reloadIssues.push(...await page.evaluate(enterSector=>{
          const $=s=>document.querySelector(s), out=[];
          if($('#panel').hidden || __rr.S.sector!==null)out.push('re-enter dir failed '+enterSector);
          $('#panelBack').click();
          return out;
        },enterSector));
        await waitCond(()=>document.querySelector('#panel').hidden,`刷新后重进目录一次返回地图（enterSector=${enterSector}）`);
        reloadIssues.push(...await page.evaluate((enterSector,startHistoryLen)=>{
          const $=s=>document.querySelector(s), out=[];
          if(!$('#panel').hidden)out.push('one back after reload did not return to map '+enterSector);
          if(history.length!==startHistoryLen)out.push('back after reload changed history.length '+enterSector);
          return out;
        },enterSector,startHistoryLen));
        errors.push(...reloadIssues.map(e=>'directory '+e));
      }

      // 10. Pre-existing stale directory history entries from older versions are untouched and ignored on reload & browser Back.
      await page.evaluate(()=>{
        history.pushState({directory:'wall-street',sector:null},'');
        history.pushState({directory:'wall-street',sector:2},'');
      });
      await page.reload();
      await page.addStyleTag({content:testFont});
      await waitCond(()=>Boolean(window.__rr?.map && !document.querySelector('#card').hidden && !__rr.resizing && !__rr.map.isMoving()),
        '旧历史条目刷新后地图就绪');
      {
        const staleIssues=[];
        staleIssues.push(...await page.evaluate(()=>{
          const $=s=>document.querySelector(s), out=[];
          if(!$('#panel').hidden)out.push('stale reload opened panel');
          if(history.state?.directory!=='wall-street' || history.state?.sector!==2)out.push('stale reload mutated history.state');
          __rr.selectCrag('wall-street');
          __rr.openPanel('wall-street');
          return out;
        }));
        await waitCond(()=>!document.querySelector('#panel').hidden && __rr.S.sector===null,'旧历史条目场景重进目录');
        await page.evaluate(()=>{ document.querySelector('#panelBack').click(); });
        await waitCond(()=>document.querySelector('#panel').hidden,'旧历史条目场景一次返回地图');
        staleIssues.push(...await page.evaluate(()=>{
          const $=s=>document.querySelector(s), out=[];
          if(!$('#panel').hidden)out.push('stale reload one back failed');
          if(history.state?.sector!==2)out.push('stale back touched history');
          window.__stalePopped=false;
          window.__staleStable=null;
          window.addEventListener('popstate',()=>{ window.__stalePopped=true; },{once:true});
          history.back();
          return out;
        }));
        await waitCond(()=>{
          if(!window.__stalePopped)return false;
          const snap=`${document.querySelector('#panel').hidden}|${history.state?.directory}|${history.state?.sector}`;
          const ok=snap===window.__staleStable;
          window.__staleStable=snap;
          return ok;
        },'旧历史条目浏览器后退完成');
        staleIssues.push(...await page.evaluate(()=>{
          const $=s=>document.querySelector(s), out=[];
          if(!$('#panel').hidden)out.push('stale browser back opened panel');
          if(history.state?.directory!=='wall-street' || history.state?.sector!==null)out.push('stale browser back mutated history.state');
          return out;
        }));
        errors.push(...staleIssues.map(e=>'directory '+e));
      }
    }
  } finally {
    await page.close();
    server.close();
  }
}

async function checkOfflineStorageLayout(browser,errors) {
  const {createServer}=await import('node:http');
  const rawHtml=readFileSync('site/moab/index.html','utf8');
  const html=rawHtml.replace('<script data-shell="app.js">',`<script>
    DATA.crags = [DATA.crags[0]];
    DATA.crags[0].sectors = [DATA.crags[0].sectors[0]];
    DATA.crags[0].sectors[0].routes = [DATA.crags[0].sectors[0].routes[0]];
    DATA.crags[0].sectors[0].ph = [];
    DATA.crags[0].sectors[0].routes[0].ph = [];
    DATA.crags[0].ph = Array.from({length:17},(_,i)=>({u:'https://example.org/chrome-p'+(i+1)+'.jpg'}));
    DATA.offline = {
      boxes:{big:[38.5,-109.6,38.51,-109.59]},
      plan:[['sat','big',10,10],['topo','big',10,10],['dem','big',10,10]],
      counts:{sat:1,topo:1,dem:1,photos:17},
    };
  </script><script data-shell="app.js">`).replace('window.__rr = {',
    'window.__rr = {get downloading(){return downloading},get offline(){return offline},changeLanguage,');
  const server=createServer((req,res)=>{
    const path=req.url.split('?')[0];
    if(path==='/moab/'||path==='/moab/index.html'){
      res.setHeader('content-type','text/html; charset=utf-8');
      return res.end(html);
    }
    res.writeHead(404).end();
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage();
  page.on('pageerror',e=>errors.push('storage '+e.message));
  try {
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await page.evaluateOnNewDocument(()=>{
      localStorage.clear();
      localStorage.setItem('cm-lang','zh');
      // Disable WebGL so MapLibre makes no background tile fetches; only offline download uses fetch.
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.includes('webgl')?null:get.call(this,kind,...args);
      };
      const stored=new Map(), activeWatchdogs=new Set();
      const WATCHDOG_MS=10000;
      const ctrl={
        mode:'quota',failAt:5,putCalls:0,quotaHit:false,fetchSeq:0,
        fetched:[],afterQuota:[],aborted:[],queued:[],
        pendingChecks:0,receivedChecks:0,completedChecks:0,checkErrors:[],watchdogErrors:[],
      };
      const resetCtrl=(mode,failAt=0)=>{
        for(const id of activeWatchdogs)clearTimeout(id);
        activeWatchdogs.clear();
        ctrl.mode=mode; ctrl.failAt=failAt; ctrl.putCalls=0; ctrl.quotaHit=false; ctrl.fetchSeq=0;
        ctrl.fetched.length=0; ctrl.afterQuota.length=0; ctrl.aborted.length=0; ctrl.queued.length=0;
        ctrl.watchdogErrors.length=0;
      };
      window.__offTest={ctrl,stored,activeWatchdogs,resetCtrl};
      const OrigMC=window.MessageChannel;
      window.MessageChannel=function MessageChannel(){
        const ch=new OrigMC();
        let finished=false, handler=null;
        const done=()=>{
          if(finished)return;
          finished=true;
          queueMicrotask(()=>queueMicrotask(()=>{
            ctrl.completedChecks++;
            ctrl.pendingChecks=Math.max(0,ctrl.pendingChecks-1);
          }));
        };
        const port1={
          set onmessage(fn){
            handler=fn;
            ch.port1.onmessage=fn?(ev=>{
              try{return fn(ev);}
              finally{done();}
            }):null;
          },
          get onmessage(){return handler;},
          close(){
            ch.port1.close();
            ch.port2.close();
            done();
          },
        };
        return {port1,port2:ch.port2};
      };
      const pump=()=>{
        if(ctrl.mode!=='quota'||ctrl.quotaHit)return;
        if(ctrl.queued.length && ctrl.queued[0].seq<ctrl.failAt){
          const next=ctrl.queued.shift();
          if(!next.aborted)next.deliver();
        }
      };
      Object.defineProperty(window,'caches',{configurable:true,value:{
        async open(){
          if(!window.__rr?.downloading)ctrl.pendingChecks++;
          return {
            async keys(){ return [...stored.keys()].map(url=>({url})); },
            async put(url,res){
              ctrl.putCalls++;
              if(ctrl.mode && ctrl.putCalls===ctrl.failAt){
                if(ctrl.mode==='quota'){
                  ctrl.quotaHit=true;
                  throw new DOMException('Quota exceeded','QuotaExceededError');
                }
                throw new TypeError('write failed');
              }
              stored.set(url,res);
              queueMicrotask(pump);
            },
          };
        },
      }});
      Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{
        controller:{
          postMessage(msg,[port]){
            ctrl.receivedChecks++;
            if(msg.type!==DATA.cachePrefix+'-check-shell')ctrl.checkErrors.push('unexpected '+msg.type);
            queueMicrotask(()=>port.postMessage({type:DATA.cachePrefix+'-shell-status',ready:true}));
          },
        },
        register:async()=>({}),
        addEventListener(){},
      }});
      Object.defineProperty(navigator,'storage',{configurable:true,value:{persist:async()=>true}});
      window.fetch=(url,opts={})=>{
        const {signal}=opts;
        if(ctrl.quotaHit)ctrl.afterQuota.push(url);
        ctrl.fetched.push(url);
        const seq=ctrl.fetchSeq++;
        if(signal?.aborted)return Promise.reject(new DOMException('Aborted','AbortError'));
        if(ctrl.watchdogErrors.length)return Promise.reject(new Error(ctrl.watchdogErrors[0]));
        return new Promise((resolve,reject)=>{
          let done=false, watchdog=null;
          const finish=()=>{
            if(watchdog){clearTimeout(watchdog);activeWatchdogs.delete(watchdog);watchdog=null;}
            signal?.removeEventListener('abort',onAbort);
          };
          const deliver=()=>{if(done)return;done=true;finish();resolve(new Response('ok'));};
          const onAbort=()=>{if(done)return;done=true;finish();ctrl.aborted.push(url);reject(new DOMException('Aborted','AbortError'));};
          const armWatchdog=reason=>{
            watchdog=setTimeout(()=>{
              if(done)return;
              done=true;finish();
              const msg=`浏览器离线下载请求超时（${WATCHDOG_MS}ms），${reason}：seq=${seq} ${url}`;
              ctrl.watchdogErrors.push(msg);
              reject(new Error(msg));
            },WATCHDOG_MS);
            activeWatchdogs.add(watchdog);
          };
          signal?.addEventListener('abort',onAbort,{once:true});
          if(ctrl.mode==='quota'){
            if(seq===0){queueMicrotask(deliver);return;}
            if(seq<ctrl.failAt){
              armWatchdog('等待前一项写入后放行或中止');
              ctrl.queued.push({seq,deliver,get aborted(){return done;}});
              return;
            }
            // Stay parked until AbortSignal aborts; 10s watchdog only prevents hanging forever and fails the test.
            armWatchdog('等待写满后被中止');
            return;
          }
          queueMicrotask(deliver);
        });
      };
    });
    await page.goto(origin+'/moab/');
    await page.addStyleTag({content:testFont});
    await page.waitForFunction(()=>Boolean(window.__rr && !document.querySelector('#card').hidden),{timeout:10000});
    const waitOffline = async (expectedText, expectedDisabled, what) => {
      try {
        await page.waitForFunction((text, disabled) => {
          const {ctrl} = window.__offTest;
          if (ctrl.checkErrors.length || ctrl.watchdogErrors.length) return true;
          const btn = document.querySelector('#offGo');
          return !__rr.downloading && Boolean(__rr.offline) &&
            ctrl.pendingChecks === 0 && ctrl.completedChecks >= ctrl.receivedChecks &&
            Boolean(btn) && btn.disabled === disabled && btn.textContent === text;
        }, {timeout:10000}, expectedText, expectedDisabled);
      } catch (e) {
        const snap = await page.evaluate(() => {
          const {ctrl} = window.__offTest, btn = document.querySelector('#offGo');
          return {
            downloading: __rr.downloading, offline: Boolean(__rr.offline),
            pending: ctrl.pendingChecks, received: ctrl.receivedChecks, completed: ctrl.completedChecks,
            offGo: btn?.textContent, disabled: btn?.disabled,
            checkErrors: ctrl.checkErrors, watchdogErrors: ctrl.watchdogErrors,
          };
        });
        throw new Error(`等待超时（10s）：${what}（${JSON.stringify(snap)}，${e.message}）`);
      }
      const errSnap = await page.evaluate(() => {
        const {ctrl, activeWatchdogs} = window.__offTest;
        return {checkErrors:[...ctrl.checkErrors], watchdogErrors:[...ctrl.watchdogErrors], timers:activeWatchdogs.size};
      });
      if (errSnap.checkErrors.length) throw new Error(`浏览器离线检查消息异常：${errSnap.checkErrors.join('; ')}`);
      if (errSnap.watchdogErrors.length) throw new Error(errSnap.watchdogErrors.join('\n'));
      if (errSnap.timers !== 0) throw new Error(`离线下载结束后残留 ${errSnap.timers} 个未清理的兜底计时器（${what}）`);
    };

    const out=[], check=(ok,...m)=>{if(!ok)out.push(m.join(' '));};
    const allUrls=await page.evaluate(()=>[...__rr.tileUrls(),...__rr.photoUrls()]);
    check(allUrls.length===20,'total items 20',allUrls.length);
    await page.evaluate(()=>{ document.querySelector('#openInfo').click(); });
    await waitOffline('下载离线地图',false,'打开离线页等待初始状态检查完成');

    // 1a. QuotaExceededError on 5th put -> 4 stored, 16 missing (plural).
    await page.evaluate(()=>{ document.querySelector('#offGo').click(); });
    await waitOffline('重试',false,'写满 4/20 后停下并切为重试');
    {
      const r=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), {ctrl,stored}=window.__offTest;
        return {
          afterQuota:ctrl.afterQuota.length, fetched:ctrl.fetched.length, aborted:ctrl.aborted.length,
          stored:stored.size, offState:$('#offState').textContent, toast:$('#toast').textContent,
        };
      });
      check(r.afterQuota===0,'chrome no fetch after quota',r.afterQuota);
      check(r.fetched<allUrls.length,'chrome stopped early',r.fetched);
      check(r.aborted>0,'chrome aborted inflight',r.aborted);
      check(r.stored===4,'chrome preserved 4 stored',r.stored);
      const zhMsg='手机存储空间不够，还缺 16 项。清出空间后再点重试。';
      check(r.offState===zhMsg,'chrome zh offState',r.offState);
      check(r.toast===zhMsg,'chrome zh toast',r.toast);
    }
    // Switch to en and verify plural storageFull wording.
    await page.evaluate(()=>{ __rr.changeLanguage('en'); });
    await waitOffline('Retry',false,'存储不足（16 项）切英文后状态检查完成');
    {
      const offState=await page.evaluate(()=>document.querySelector('#offState').textContent);
      check(offState==='Not enough storage on this phone. 16 items still missing. Free up space, then tap Retry.',
        'chrome en offState',offState);
    }
    // Retry -> only fetches the 16 missing items and finishes.
    const missing16=await page.evaluate(urls=>{
      const {stored,resetCtrl}=window.__offTest;
      const before=new Set(stored.keys());
      resetCtrl(null,0);
      document.querySelector('#offGo').click();
      return urls.filter(u=>!before.has(u));
    },allUrls);
    await waitOffline('Available offline',true,'补齐缺少的 16 项并完成离线');
    {
      const r=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), {ctrl,stored}=window.__offTest;
        return {fetched:[...ctrl.fetched],stored:stored.size,offState:$('#offState').textContent,toast:$('#toast').textContent};
      });
      check(JSON.stringify([...r.fetched].sort())===JSON.stringify([...missing16].sort()),'chrome retry fetched only missing');
      check(r.stored===20 && r.offState==='' && r.toast==='Available offline','chrome retry completed');
    }

    // 1b. QuotaExceededError on 20th put -> 19 stored, 1 missing (singular).
    await page.evaluate(()=>{
      const {stored,resetCtrl}=window.__offTest;
      stored.clear();
      resetCtrl('quota',20);
      __rr.changeLanguage('en');
    });
    await waitOffline('Download 20 missing items',false,'单数场景重置后状态检查完成');
    await page.evaluate(()=>{ document.querySelector('#offGo').click(); });
    await waitOffline('Retry',false,'写满 19/20 后停下并切为 Retry');
    {
      const r=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), {ctrl,stored}=window.__offTest;
        return {afterQuota:ctrl.afterQuota.length,stored:stored.size,offState:$('#offState').textContent,toast:$('#toast').textContent};
      });
      check(r.afterQuota===0,'chrome singular no fetch after quota',r.afterQuota);
      check(r.stored===19,'chrome singular preserved 19 stored',r.stored);
      const enSingular='Not enough storage on this phone. 1 item still missing. Free up space, then tap Retry.';
      check(r.offState===enSingular && r.toast===enSingular,'chrome en singular',r.offState,r.toast);
    }
    await page.evaluate(()=>{ __rr.changeLanguage('zh'); });
    await waitOffline('重试',false,'单数场景切中文后状态检查完成');
    {
      const offState=await page.evaluate(()=>document.querySelector('#offState').textContent);
      check(offState==='手机存储空间不够，还缺 1 项。清出空间后再点重试。','chrome zh singular',offState);
    }
    const missingOne=await page.evaluate(urls=>{
      const {stored,resetCtrl}=window.__offTest;
      const miss=urls.filter(u=>!stored.has(u));
      resetCtrl(null,0);
      document.querySelector('#offGo').click();
      return miss;
    },allUrls);
    await waitOffline('已离线',true,'单数场景补齐最后 1 项并完成离线');
    {
      const r=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), {ctrl,stored}=window.__offTest;
        return {fetched:[...ctrl.fetched],stored:stored.size,offState:$('#offState').textContent,toast:$('#toast').textContent};
      });
      check(JSON.stringify(r.fetched)===JSON.stringify(missingOne),'chrome singular retry fetched only missing 1');
      check(r.stored===20 && r.offState==='' && r.toast==='已离线','chrome singular retry completed');
    }

    // 2. Non-quota write error keeps original unavailable prompt and does not abort.
    await page.evaluate(()=>{
      const {stored,resetCtrl}=window.__offTest;
      stored.clear();
      resetCtrl('other',4);
      __rr.changeLanguage('zh');
    });
    await waitOffline('补齐缺少的 20 项',false,'非配额错误场景重置后状态检查完成');
    await page.evaluate(()=>{ document.querySelector('#offGo').click(); });
    await waitOffline('重试',false,'非配额错误下载结束后切为重试');
    {
      const r=await page.evaluate(()=>{
        const $=s=>document.querySelector(s), {ctrl,stored}=window.__offTest;
        return {aborted:ctrl.aborted.length,fetched:ctrl.fetched.length,stored:stored.size,offState:$('#offState').textContent,toast:$('#toast').textContent};
      });
      check(r.aborted===0,'chrome other error did not abort',r.aborted);
      check(r.fetched===20 && r.stored===19,'chrome other error continued all',r.fetched,r.stored);
      const unavail='离线地图还没准备好，请联网后重试。';
      check(r.offState===unavail && r.toast===unavail,'chrome other error kept original prompt',r.offState,r.toast);
    }
    errors.push(...out.map(e=>'storage '+e));
  } finally {
    await page.close();
    server.close();
  }
}
