const {chromium,webkit}=require('playwright')
// Run from the Astro project root with Playwright available. Examples:
//   node tools/verify-mobile-video.cjs chromium webkit
//   node tools/verify-mobile-video.cjs chrome yandex opera
// Set CHROME_PATH, YANDEX_PATH and OPERA_PATH for vendor executables.
// On the local test server, also exercise network faults and SW byte ranges.
// Set MIRACH_HOME to smoke-test a deployed URL without injecting failures.
const executables={
 chrome:process.env.CHROME_PATH, chromium:process.env.CHROMIUM_PATH,
 webkit:process.env.WEBKIT_PATH, yandex:process.env.YANDEX_PATH, opera:process.env.OPERA_PATH
}
const assert=require('node:assert/strict')
const serve=require('./range-server.cjs')
const isLive=process.env.MIRACH_HOME
const opts={log:[]}, server=serve(process.env.MIRACH_DIST||'dist',opts)
async function run(name) {
 const wk=name==='webkit', engine=wk?webkit:chromium
 const executablePath=executables[name]
 if(!['webkit','chromium'].includes(name)&&!executablePath)throw Error('Provide '+name.toUpperCase()+'_PATH')
 opts.log.length=0
 opts.slow=opts.delay=opts.fail=0
 const launch={executablePath,headless:true,timeout:40000}
 const settings={viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ru-RU',serviceWorkers:process.env.VIDEO_TEST==='ranges'?'allow':'block'}
 const portable=['opera','yandex'].includes(name)
 const browser=portable?null:await engine.launch(launch)
 const ctx=portable?await engine.launchPersistentContext('',{...launch,...settings,args:['--disable-component-update','--no-default-browser-check']}):await browser.newContext(settings)
 const p=await ctx.newPage()
 const base=isLive||'http://127.0.0.1:'+server.address().port+'/'
 const home=new URL('catalog/',base).href
 const errors=[]
 p.setDefaultTimeout(13000)
 p.on('pageerror',err=>errors.push(err.message))
 try{
  console.log(name,ctx.browser().version())
  await p.goto(home,{waitUntil:'domcontentloaded',timeout:45000})
  const cdp=wk?null:await ctx.newCDPSession(p)
  const clips=p.locator('.pic[data-clip]'), first=clips.first()
  const button=p.locator('.detailPlay').first()
  assert.equal(await clips.count(),19)
  async function center(el){
   await el.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
   await p.waitForTimeout(100)
   const {x,y,width,height}=await el.boundingBox()
   return {x:x+width/2,y:y+height/2}
  }
  async function hold(el,pt){
   pt=pt||await center(el)
   if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
   else {await p.mouse.move(pt.x,pt.y);await p.mouse.down()}
  }
  const up=async()=>cdp?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.mouse.up()
  const starts=()=>p.waitForFunction(()=>{const v=document.querySelector('video.reveal');return !!(v&&v.videoWidth>0&&!v.paused&&v.currentTime>0.065)})
  const idle=()=>p.waitForFunction(()=>!document.querySelector('.reelStage,video,.inspecting,.detailPlay[aria-pressed=true]'))
  const release=async()=>{await up();await idle();assert.equal(p.url(),home)}
  if(process.env.VIDEO_TEST==='ranges'&&!isLive){
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:60000})
  const getRange=(range,index=0)=>p.evaluate(async([range,index])=>{
   const url=document.querySelectorAll('.pic[data-clip]')[index].dataset.clip
   const r=await fetch(url,{headers:{Range:range}})
   const data=await r.arrayBuffer()
   return [r.status,data.byteLength,r.headers.get('Content-Range')]
  },[range,index])
  assert.equal(opts.log.length,0)
  const cold=await getRange('bytes=0-1')
  assert.deepEqual(cold.slice(0,2),[206,2])
  assert.equal(opts.log[0][1],'bytes=0-1')
  const complete=await getRange('bytes=0-')
  await p.waitForFunction(async()=>{
    const url=document.querySelector('.pic[data-clip]').dataset.clip
    return !!(await caches.match(new URL(url,location.href)))
  })
  const logSize=opts.log.length
  assert.deepEqual((await getRange('bytes=10-48')).slice(0,2),[206,39])
  assert.deepEqual((await getRange('bytes=-27')).slice(0,2),[206,27])
  assert.deepEqual((await getRange('bytes=99999999-')).slice(0,2),[416,0])
  assert.equal(opts.log.length,logSize)
  opts.ignoreRange=true
  opts.slow=40
  const started=Date.now()
  assert.deepEqual((await getRange('bytes=0-1',4)).slice(0,2),[206,2])
  assert(Date.now()-started<1200,'WebKit probe waited for the entire file')
  opts.ignoreRange=false
  opts.slow=0
  console.log('SW partials, prefix from 200, cache',name,complete)
  await center(first)
  await button.tap();await starts();await button.tap();await idle()
  // Verify a cold, uncached native video request and a repeated hold.
  await hold(clips.nth(1));await starts();await release()
  await hold(clips.nth(1));await starts();await release()
  // Simulate a host that only permits media on an explicit Play button.
  await p.evaluate(()=>{
    const oldPlay=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
      if(this.closest('.reelStage'))return Promise.reject(new DOMException('restricted','NotAllowedError'))
      return oldPlay.call(this)
    }
  })
  await hold(first)
  await p.waitForFunction(()=>document.querySelector('.reelStatus')?.textContent.includes('Отпустите'))
  await release()
  await button.tap();await starts();await button.tap();await idle()
  console.log(name,'SW + native media + autoplay restriction fallback OK')

  }else if(process.env.VIDEO_TEST==='long'){
  await center(first)
  await hold(first)
  await starts()
  const loop=await p.evaluate(async()=>{
    const v=document.querySelector('.reelStage video')
    let last=v.currentTime, count=0,steps=0, peak=0, lastProgress=performance.now()
    const began=performance.now()
    while(performance.now()-began<13500){
      if(!v.isConnected||!v.loop||getComputedStyle(v).opacity==='0'&&steps>8)throw Error('preview dropped')
      if(v.currentTime+.5<last)count++
      if(v.currentTime>last){steps++;lastProgress=performance.now()}
      if(performance.now()-lastProgress>1500)throw Error('playback stuck during loop')
      peak=Math.max(peak,v.currentTime)
      last=v.currentTime
      if(steps===14)window.dispatchEvent(new Event('resize'))
      await new Promise(r=>setTimeout(r,140))
    }
    return {count,steps,peak}
  })
  console.log(name,'13.5s held',loop)
  assert(loop.count>=2&&loop.peak>4)
  await release()
  const pt=await center(first)
  for(let n=0;n<6;n++){
   await hold(first,pt)
   await p.waitForTimeout(275)
   await up()
   await p.waitForTimeout(45)
  }
  await idle()
  assert.equal(p.url(),home)
  await hold(first,pt);await starts();await release()
  console.log('rapid re-press pass')
  // Reproduce a release processed before the timer callback on a busy page.
  const delayed=await first.evaluate(el=>{
    function dispatch(type,ms){
      const e=new PointerEvent(type,{bubbles:true,cancelable:true,isPrimary:true,pointerId:6,pointerType:'touch',detail:1})
      Object.defineProperty(e,'timeStamp',{value:ms})
      el.dispatchEvent(e)
    }
    const result=[]
    const click=e=>{result.push(e.defaultPrevented);e.preventDefault()}
    el.addEventListener('click',click)
    for(const duration of [280,80]){
      dispatch('pointerdown',1000)
      dispatch('pointerup',1000+duration)
      dispatch('click',1001+duration)
    }
    el.removeEventListener('click',click)
    return result
  })
  assert.deepEqual(delayed,[true,false])
  console.log('Delayed release suppressed, normal tap allowed')

  }else{
  await center(first)
  await button.tap()
  await starts()
  await button.tap()
  await idle()
  // A press on the Play control must survive release even past the photo hold threshold.
  for(const delay of [160,320,650]){
   await button.click({delay})
   await starts()
   const t=await p.locator('.pic video').evaluate(v=>v.currentTime)
   await p.waitForTimeout(340)
   assert(await p.locator('.pic video').evaluate(v=>v.currentTime)>t+.1)
   assert.equal(await p.locator('.reelStage').count(),0)
   await button.tap();await idle()
  }
  console.log('inline tap + 160/320/650 ms presses OK')
  await hold(first);await starts()
  await p.waitForTimeout(380)
  const before=await p.locator('video').evaluate(v=>v.currentTime)
  // Browser-chrome collapse or Telegram WebView resized by the host.
  await p.setViewportSize({width:390,height:737})
  await p.evaluate(wk=>{window.scrollBy(0,4);window.dispatchEvent(new Event('resize'));if(!wk)window.dispatchEvent(new Event('blur'));document.dispatchEvent(new Event('visibilitychange'))},wk)
  await p.waitForTimeout(450)
  const after=await p.locator('video').evaluate(v=>v.currentTime)
  assert(after>before,'stopped on mobile resize')
  await release()
  console.log('hold/resize/scroll OK')
  const count=isLive?3:19
  for(let i=0;i<count;i++){
   const el=clips.nth(i)
   const pt=await center(el)
   await hold(el,pt)
   await starts()
   const actual=await p.locator('video').evaluate(v=>[v.currentSrc.startsWith('blob:')?v.dataset.clip:v.currentSrc,v.loop,v.muted,v.playsInline])
   assert(actual[0].endsWith((await el.getAttribute('data-clip')).split('/').at(-1)))
   assert(actual.slice(1).every(Boolean))
   await release()
  }
  console.log(count,'video holds OK')
  if(!isLive){
   // Faults must reach the origin, not a local clip from the previous loop.
   await p.evaluate(async()=>{for(const key of await caches.keys())if(key.startsWith('mirach-video:'))await caches.delete(key)})
   await p.reload({waitUntil:'domcontentloaded'})
   const el=clips.nth(6)
   const pt=await center(el)
   opts.delay=1150;opts.slow=4
   await hold(el,pt)
   await p.locator('.reelStatus:not(:empty)').waitFor()
   assert.equal(await p.locator('.reelStage').count(),1)
   await starts();await release()
   opts.delay=0;opts.slow=0
   opts.fail=1
   await hold(clips.nth(7));await starts();await release()
   opts.fail=8
   await hold(clips.nth(9))
   await p.waitForFunction(()=>document.querySelector('.reelStatus')?.textContent.includes('недоступно'))
   await release();opts.fail=0
   await hold(clips.nth(9));await starts();await release()
   console.log('slow load, interrupted and repeated HTTP failures, recovery OK')
   await center(first)
   // Test a WebView with TouchEvents but no pointer events.
   const send=type=>first.evaluate((el,type)=>{
     const evt=new Event(type,{bubbles:true,cancelable:true})
     const pt={identifier:11,clientX:104,clientY:360}
     Object.defineProperties(evt,{touches:{value:type==='touchstart'?[pt]:[]},changedTouches:{value:[pt]}})
     el.dispatchEvent(evt)
   },type)
   await send('touchstart');await starts();await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.waitForTimeout(100);assert.equal(await p.locator('video').count(),1);await send('touchcancel');await idle()
   await send('touchstart');await starts();await send('touchend');await idle()
   console.log('TouchEvents-only hold, cancel and release OK')
  }
  await first.tap()
  await p.waitForURL(/catalog\/claret-vest\//,{waitUntil:'domcontentloaded'})
  await hold(p.locator('.gallery .motionFrame'));await starts();await up();await idle()
  }
  assert.deepEqual(errors,[])
  console.log(name,'PASS')
 }catch(e){console.error(name,'ERROR',e.message.slice(0,400),errors.slice(0,4),opts.log.slice(-3));throw e}
 finally{await ctx.close();await browser?.close()}
}
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 for(const n of (process.argv.length>2?process.argv.slice(2):['chromium'])){try{await run(n)}catch(err){console.error(err.stack?.slice(0,400));process.exitCode=1}}
})().finally(()=>{server.close();server.closeAllConnections()})