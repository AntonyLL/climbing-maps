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
  const short=DATA.crags.find(c=>c.sectors[0].routes.length>=2&&c.sectors[0].routes.length<=5);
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
  for(const row of rows) {
    const [,k,j,i]=row.dataset.action.split(':'), c=crags.get(k), r=c.sectors[j].routes[i];
    const rank=r=>r.tier==='out'?2:r.tier==='pick'?0:1;
    if(previous)check((rank(r)-rank(previous) || (previous.v && previous.s!=null?previous.s:-1)-(r.v && r.s!=null?r.s:-1) || previous.v-r.v || 0)>=0,'sort',r.n);
    const lines=row.querySelectorAll('small');
    check(row.querySelector('.heading strong').textContent===r.n && row.querySelector('.heading strong+strong').textContent===(r.g||'?') &&
      lines.length===2 && lines[1].textContent.includes(nameOf(c).replaceAll(' · ','')) &&
      (r.tier!=='out'||row.querySelector('.alert')?.textContent===r.why),'recommendation',k,r.n);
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
