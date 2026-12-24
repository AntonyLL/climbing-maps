// Exercise the bundled MapLibre camera and the actual phone layout in Chrome.
// Only the background tiles are substituted, so this can run offline in CI.
import {testFont,checkFont} from './layout.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const puppeteer = createRequire(new URL('../tools/shots/package.json',import.meta.url))('puppeteer-core');

export async function checkMoabParking() {
  const browser = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',
    args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--hide-scrollbars']});
  try {
    const html = readFileSync('site/moab/index.html','utf8').replace('window.__rr = {',
      'window.__rr = {lots,parkingGroups,');
    const tile = readFileSync('areas/moab/icon-180.png');
    for (const [width,height] of [[375,667],[390,844]]) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', e=>errors.push(e.message));
      await page.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2});
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
      await page.setRequestInterception(true);
      page.on('request',r=>{
        if (r.isNavigationRequest()) return r.respond({contentType:'text/html',body:html});
        if (r.url().startsWith('https:')) return r.respond({contentType:'image/png',body:tile,
          headers:{'access-control-allow-origin':'*'}});
        return r.continue();
      });
      await page.evaluateOnNewDocument(()=>localStorage.setItem('cm-lang','zh'));
      await page.goto(pathToFileURL('site/moab/index.html').href);
      await page.addStyleTag({content:testFont});
      await checkFont(page);
      await page.waitForFunction(()=>window.__rr && !document.querySelector('#btn3d').disabled && !__rr.map.isMoving());
      const result = await page.evaluate(async ()=>{
        const {lots,parkingGroups,map,S,errs} = __rr;
        const frame = ()=>new Promise(resolve=>requestAnimationFrame(resolve));
        async function settle() {
          do { await frame(); } while (map.isMoving());
          await frame();
        }
        function click(el) {
          if (!el?.offsetWidth) throw Error('找不到可见按钮 '+el?.outerHTML);
          el.scrollIntoView({block:'nearest'});
          const r = el.getBoundingClientRect();
          const target = document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          if (!el.contains(target)) throw Error(el.innerText+' 被遮挡 '+target?.className+' '+el.outerHTML+' '+JSON.stringify(r));
          target.click();
        }
        await settle();
        const initial = map.getZoom(), selected = [];
        const markers = lots.map(m=>m.getElement()).filter(e=>e.offsetWidth);
        for (const [i,el] of markers.entries()) {
          const a=el.getBoundingClientRect();
          for (const other of markers.slice(i+1)) {
            const b=other.getBoundingClientRect();
            if(a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top)
              throw Error('停车点相交 '+el.innerText+' '+other.innerText);
          }
        }
        let zooms = 0, lists = 0;
        for (const p of DATA.zones) {
          if (Math.abs(map.getZoom()-initial) > .001) throw Error('未恢复首页自动取景');
          for (let step=0; step<30 && S.view==='drive'; step++) {
            const i = lots.findIndex((m,i)=>m.getElement().offsetWidth && parkingGroups[i].includes(p));
            if (i<0) throw Error('无标记 '+p.key);
            if (lots[i].getElement().style.visibility==='hidden') throw Error([p.key,step,map.getZoom(),parkingGroups[i].map(q=>q.key),lots[i].getElement().outerHTML]);
            const group=parkingGroups[i], before=map.getZoom();
            click(lots[i].getElement());
            await settle();
            if (group.length===1) break;
            if (S.view!=='drive') throw Error('点聚合标记误选停车点');
            if (!S.cluster) {
              if (map.getZoom()-before < .49999) throw Error(p.key+' 缩放不足 '+before+' → '+map.getZoom());
              if (lots.some((m,j)=>m.getElement().offsetWidth && group.every(q=>parkingGroups[j].includes(q))))
                throw Error(p.key+' 放大后仍在同一组');
              zooms++;
              continue;
            }
            lists++;
            const title=document.querySelector('#cardBody h2');
            if (getComputedStyle(title).outlineStyle !== 'none') throw Error('聚合标题出现焦点框');
            if (document.activeElement!==title || title.innerText!=='这里有 '+group.length+' 个停车点')
              throw Error('聚合名单标题或焦点不正确');
            const rows=[...document.querySelectorAll('#cardBody [data-action^="zone:"]')];
            if (rows.length!==group.length || !group.every(q=>rows.some(r=>r.dataset.action==='zone:'+q.key)))
              throw Error('名单与聚合成员不一致');
            const button=rows.find(r=>r.dataset.action==='zone:'+p.key);
            const section=button.closest('.lots');
            if (group.length>10 && !document.querySelector('#cardBody .group')) throw Error('长名单未分组');
            if (section?.hidden) click(document.querySelector('[aria-controls="'+section.id+'"]'));
            click(button);
          }
          if (S.view!==p.key) throw Error('未选中 '+p.key);
          selected.push(S.view);
          document.querySelector('#place').click();
          await settle();
        }
        return {count:new Set(selected).size,initial,zooms,lists,errs};
      });
      assert.equal(result.count,41);
      assert.deepEqual([...errors,...result.errs],[]);
      console.log('moab parking',width,height,JSON.stringify(result));
      await page.close();
    }
  } finally { await browser.close(); }
}
