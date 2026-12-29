// Run from the project root: node tools/verify-persistent.cjs [dist]
// Use a no-store origin, then reject every MP4 and check the origin log.
// No mock service worker, synthetic cache entries or mocked video element.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const serve=require('./range-server.cjs')
const opts={log:[]}, server=serve(process.argv[2]||'dist',opts)
async function run(engine){
 const name=engine.name()
 const browser=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 const settings={isMobile:true,hasTouch:true,viewport:{width:390,height:844}}
 const ctx=await browser.newContext(settings)
 let p=await ctx.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 const home='http://127.0.0.1:'+server.address().port+'/catalog/'
 const list=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.pic[data-clip]'),n=>new URL(n.dataset.clip,location.href).href))
 async function watch(index){
  const button=p.locator('.detailPlay').nth(index)
  await button.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
  await button.tap()
  await p.waitForFunction(()=>{
   const v=document.querySelector('.pic video.reveal')
   return v&&!v.paused&&v.videoWidth>0&&v.currentTime>.12
  })
  const media=p.locator('.pic video')
  const [src,time]=await media.evaluate(v=>[v.currentSrc,v.currentTime])
  await p.waitForTimeout(170)
  assert(await media.evaluate(v=>v.currentTime)>time,'stuck frame '+index)
  await button.tap()
  await p.waitForFunction(()=>!document.querySelector('video'))
  return src
 }
 try{
  opts.log.length=opts.fail=0
  await p.goto(home)
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:60000})
  const urls=await list()
  assert.equal(new Set(urls).size,19)
  assert.equal(opts.log.length,0,'unexpected preload')
  for(let i=0;i<urls.length;i++){
   await watch(i)
   const deadline=Date.now()+15000
   while(!await p.evaluate(async url=>!!(await caches.match(url))?.headers.get('X-Mirach-Clip'),urls[i])){
    if(Date.now()>deadline)throw Error('not persisted '+urls[i])
    await p.waitForTimeout(75)
   }
   if(i===0)assert.equal(opts.log.some(([url])=>!urls[i].endsWith(url)),false,'downloaded an unseen clip')
  }
  console.log(name,'saved',urls.length,'files, origin requests',opts.log.length)
  opts.fail=500
  opts.log.length=0
  await ctx.setOffline(true)
  if(engine===chromium){
   assert.match(await watch(0),/^blob:/,'oldest film after 18 newer views')
   assert.equal(opts.log.length,0)
  }
  await p.reload({waitUntil:'domcontentloaded'})
  assert.deepEqual(await list(),urls)
  const counts=await p.evaluate(async urls=>{
   const {products,base}=JSON.parse(document.querySelector('#data').textContent)
   const versions=new Map(products.filter(p=>p.clip).map(p=>[new URL(base+p.clip,location.href).href,p.clipHash]))
   const cache=(await caches.keys()).find(n=>n.startsWith('mirach-video:'))
   const saved=await (await caches.open(cache)).keys()
   if(saved.length!==urls.length)throw Error('cache count '+saved.length)
   let bytes=0
   for(const url of urls){
    const r=await fetch(url)
    const data=await r.arrayBuffer()
    const hash=await crypto.subtle.digest('SHA-256',data)
    const actual=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
    if(r.status!==200||actual!==versions.get(url))throw Error('offline file '+url)
    bytes+=data.byteLength
    const part=await fetch(url,{headers:{Range:'bytes=0-1'}})
    if(part.status!==206||part.headers.get('Content-Range')!=='bytes 0-1/'+data.byteLength||
       (await part.arrayBuffer()).byteLength!==2)throw Error('offline range '+url)
   }
   return {files:saved.length,bytes}
  },urls)
  assert.equal(opts.log.length,0)
  console.log(name,'offline reload, all hashes and byte ranges verified',counts)
  // Windows WebKit uses an OS player that can bypass the service worker
  // and lack blob: decoding. Test capability independently of the shop.
  const blobPlayback=await p.evaluate(async url=>{
   const v=document.createElement('video')
   v.muted=v.playsInline=true
   document.body.append(v)
   const src=URL.createObjectURL(await (await caches.match(url)).blob())
   v.src=src
   try{await v.play();return true}catch{return false}
   finally{v.pause();v.remove();URL.revokeObjectURL(src)}
  },urls[0])
  if(!blobPlayback&&engine===webkit&&process.platform==='win32'){
   console.warn('Windows WebKit cannot decode blob URLs. Checking native fallback online.')
   await ctx.setOffline(false)
   opts.fail=0
   await watch(0)
   console.log(name,'fallback playback OK')
  }else{
   for(let i=0;i<urls.length;i++)await watch(i)
   await p.goto(home+'claret-vest/',{waitUntil:'domcontentloaded'})
   const photo=p.locator('.gallery .motionFrame').first()
   await photo.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
   const r=await photo.boundingBox()
   await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
   await p.mouse.down()
   await p.waitForFunction(()=>document.querySelector('.reelStage video.reveal')?.currentTime>.25)
   await p.mouse.up()
   await p.waitForFunction(()=>!document.querySelector('video'))
   assert.equal(opts.log.length,0,'MP4 request during offline playback')
   console.log(name,'19/19 moving offline after reload, zero origin requests')
   // Remove the worker from the equation and verify the page cache too.
   await ctx.setOffline(false)
   await p.evaluate(async()=>{for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister()})
   await p.addInitScript(()=>{navigator.serviceWorker.register=()=>Promise.reject(Error('blocked'))})
   await p.goto(home)
   assert.equal(await p.evaluate(()=>!!navigator.serviceWorker.controller),false)
   await ctx.setOffline(true)
   for(const i of [0,5,18])assert.match(await watch(i),/^blob:/)
   assert.equal(opts.log.length,0)
   console.log(name,'offline playback without worker OK')
  }
  // Simulate the first visit before the worker activates. On Windows
  // WebKit an uncontrolled reload can discard all of Cache Storage.
  await ctx.close()
  const fresh=await browser.newContext(settings)
  p=await fresh.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(15000)
  await p.addInitScript(()=>{
   const sw=navigator.serviceWorker
   window.enableWorker=sw.register.bind(sw,'/sw.js',{scope:'/'})
   sw.register=()=>Promise.reject(Error('not yet available'))
  })
  opts.fail=opts.log.length=0
  await p.goto(home)
  const staged=()=>p.evaluate(()=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('mirach-pending:'+location.origin+'/')
   open.onsuccess=()=>{
    const db=open.result
    const count=db.transaction('clips').objectStore('clips').count()
    count.onsuccess=()=>{db.close();resolve(count.result)}
    count.onerror=()=>reject(count.error)
   }
   open.onerror=()=>reject(open.error)
  }))
  const waitFor=async condition=>{
   const deadline=Date.now()+15000
   while(!await condition()){
    if(Date.now()>deadline)throw Error('offline storage timeout')
    await p.waitForTimeout(100)
   }
  }
  for(let i=0;i<5;i++){
   await watch(i)
   await waitFor(async()=>await staged()===i+1)
  }
  // Also force the loss on browsers that would retain the cache.
  await p.evaluate(async()=>{
   for(const name of await caches.keys())if(name.startsWith('mirach-video:'))await caches.delete(name)
  })
  opts.log.length=0
  opts.fail=500
  await p.reload({waitUntil:'domcontentloaded'})
  await fresh.setOffline(true)
  await waitFor(()=>p.evaluate(async urls=>{
   for(const url of urls){
    const r=await caches.match(url)
    if(!r?.headers.has('X-Mirach-Clip'))return false
   }
   return true
  },urls.slice(0,5)))
  if(blobPlayback)assert.match(await watch(0),/^blob:/)
  await fresh.setOffline(false)
  await p.evaluate(async()=>{await window.enableWorker()})
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:60000})
  await waitFor(async()=>await staged()===0)
  assert.equal(opts.log.length,0,'worker startup downloaded a staged film')
  for(const url of urls.slice(0,5))assert(await p.evaluate(async url=>!!await caches.match(url),url))
  console.log(name,'5/5 restored from IndexedDB without a worker, migrated without network')
  assert.deepEqual(errors,[])
 }catch(error){
  console.error(name,errors,opts.log.slice(-4),await p.evaluate(()=>{
   const v=document.querySelector('video')
   return [v?.currentSrc,v?.error?.message,v?.readyState,document.querySelector('#toast')?.textContent]
  }).catch(()=>null))
  throw error
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',async()=>{
 try{
  for(const engine of [chromium,webkit]){
   if(process.env.REPLAY_ENGINE&&engine.name()!==process.env.REPLAY_ENGINE)continue
   try{await run(engine)}catch(err){console.error(err);process.exitCode=1}
  }
 }finally{server.close();server.closeAllConnections()}
})
