// Check video reuse even if the native player bypasses the service worker.
// The origin counts requests and sends Cache-Control: no-store.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const serve=require('./range-server.cjs')
const opts={log:[]}, server=serve(process.argv[2]||'dist',opts)
async function run(engine){
 const b=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 // Exercise the in-memory fallback even when persistent storage is denied.
 await p.addInitScript(()=>Object.defineProperty(window,'caches',{get(){throw new DOMException('disabled','SecurityError')}}))
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 // Allow the two 8 s cold-start attempts and the retry delay.
 p.setDefaultTimeout(20000)
 const base=process.env.MIRACH_HOME||'http://127.0.0.1:'+server.address().port+'/'
 const home=new URL('catalog/',base).href
 const button=p.locator('.detailPlay').first()
 const pic=p.locator('.pic[data-clip]').first()
 const move=async(selector='.pic video.reveal')=>{
  await p.waitForFunction(s=>{
   const v=document.querySelector(s)
   return v&&!v.paused&&!v.seeking&&v.currentTime>.08&&v.videoWidth>0
  },selector)
  const video=p.locator(selector)
  const pos=await video.evaluate(v=>v.currentTime)
  await p.waitForTimeout(280)
  assert(await video.evaluate(v=>!v.paused&&v.currentTime)>pos+.05,'stuck frame')
  return pos
 }
 const empty=()=>p.waitForFunction(()=>!document.querySelector('video,.reelStage,.cinema,.inspecting'))
 const stop=async()=>{await button.tap();await empty()}
 const same=async()=>assert(await p.evaluate(()=>document.querySelector('video')===window.firstPlayer),'player was replaced')
 try{
  opts.log.length=0
  await p.goto(home,{waitUntil:'domcontentloaded',timeout:45000})
  const center=el=>el.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
  await center(pic)
  assert.equal(opts.log.length,0)
  await button.tap()
  await move()
  await p.evaluate(()=>window.firstPlayer=document.querySelector('video'))
  await p.waitForFunction(()=>window.firstPlayer.currentTime>1.3)
  await stop()
  const cold=opts.log.length
  if(!process.env.MIRACH_HOME)assert(cold>0)
  // Nothing can be fetched once the first view finishes, even for a seek.
  opts.fail=100
  await button.tap()
  assert(await move()<1.25,'repeat did not restart from zero')
  await same()
  await p.waitForFunction(()=>!document.querySelector('video'))
  await button.tap()
  await move()
  await same()
  await stop()
  await center(pic)
  const r=await pic.boundingBox()
  await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
  await p.mouse.down()
  await move('.reelStage video.reveal')
  await same()
  await p.mouse.up()
  await empty()
  await button.tap()
  await move()
  await same()
  assert.equal(await p.locator('video').evaluate(v=>v.loop),false)
  await stop()
  if(!process.env.MIRACH_HOME)assert.equal(opts.log.length,cold,'replayed from network')
  console.log(engine.name(),'stop, natural end, hold, return: same player')
  opts.fail=0
  // The actual cinema link selects a different film. Prime its matching card.
  const link=p.locator('.filmLink')
  const filmId=await link.getAttribute('data-cinema')
  const other=p.locator('[data-id="'+filmId+'"] .detailPlay').first()
  await other.tap()
  await move()
  await p.evaluate(()=>window.cinemaPlayer=document.querySelector('video'))
  await other.tap()
  await empty()
  const before=opts.log.length
  opts.fail=100
  await link.tap()
  await move('.cinema video')
  assert(await p.evaluate(()=>window.cinemaPlayer===document.querySelector('.cinema video')))
  await p.locator('.filmClose').tap()
  await empty()
  await other.tap()
  await move()
  assert(await p.evaluate(()=>window.cinemaPlayer===document.querySelector('.pic video')))
  await other.tap()
  await empty()
  if(!process.env.MIRACH_HOME)assert.equal(opts.log.length,before)
  console.log(engine.name(),'card ↔ cinema OK')
  opts.fail=0
  if(!process.env.MIRACH_HOME){
   // Stop and start again before the first response has sent a single byte.
   const third=p.locator('.detailPlay').nth(2)
   await center(third)
   const startCount=opts.log.length
   opts.slow=10
   opts.delay=1250
   await third.tap()
   await p.waitForTimeout(200)
   await third.tap()
   await empty()
   await third.tap()
   await move()
   await third.tap()
   await empty()
   assert.equal(opts.log.length,startCount+1,'repeated a pending download')
   opts.slow=opts.delay=0
   console.log(engine.name(),'early restart reused pending request')
   const fourth=p.locator('.detailPlay').nth(3)
   await fourth.tap()
   await move()
   await fourth.tap()
   await empty()
   assert(await p.evaluate(()=>!window.firstPlayer.hasAttribute('src')),'oldest player not released')
   // Visit all 19 clips and replay each against a rejecting server.
   const clips=p.locator('.pic[data-clip]')
   const total=await clips.count()
   assert.equal(total,19)
   for(let i=0;i<total;i++){
    const control=p.locator('.detailPlay').nth(i)
    await center(clips.nth(i))
    await control.tap()
    await move()
    await control.tap()
    await empty()
    const requests=opts.log.length
    opts.fail=100
    await control.tap()
    await move()
    await control.tap()
    await empty()
    opts.fail=0
    assert.equal(opts.log.length,requests,'network hit for #'+i)
    console.log(engine.name(),i+1,await clips.nth(i).getAttribute('data-clip'),'OK')
   }
   console.log(engine.name(),'bounded player pool, 19/19 repeats without network requests')
  }
  assert.deepEqual(errors,[])
 }catch(err){
  console.error('player',await p.evaluate(()=>{
   const v=document.querySelector('video')
   return [v?.currentSrc,v?.readyState,v?.networkState,v?.error?.message,document.querySelector('#toast')?.textContent]
  }).catch(()=>null))
  throw err
 }finally{opts.fail=opts.slow=opts.delay=0;await b.close()}
}
server.listen(0,'127.0.0.1',async()=>{
 try{
  for(const engine of [webkit,chromium]){
   if(process.env.REPLAY_ENGINE&&engine.name()!==process.env.REPLAY_ENGINE)continue
   try{await run(engine)}catch(e){console.error(engine.name(),e.stack,opts.log.slice(-3));process.exitCode=1}
  }
 }finally{server.close();server.closeAllConnections()}
})
