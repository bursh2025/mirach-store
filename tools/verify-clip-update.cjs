// Check isolation from page revisions, stale/partial files.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const serve=require('./range-server.cjs')
const options={log:[]}, server=serve(process.argv[2]||'dist',options)
server.listen(0,'127.0.0.1',async()=>{
 let browser
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const page=await browser.newPage()
  const origin='http://127.0.0.1:'+server.address().port
  await page.goto(origin+'/catalog/')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:60000})
  async function until(fn,arg){
   const deadline=Date.now()+60000
   while(!await page.evaluate(fn,arg)){
    if(Date.now()>deadline)throw Error('cache update timed out')
    await page.waitForTimeout(100)
   }
  }
  const [a,b,c,d,e]=await page.evaluate(()=>Array.from(document.querySelectorAll('.pic[data-clip]'),n=>new URL(n.dataset.clip,location.href).href))
  const request=(url,range)=>page.evaluate(async({url,range})=>{
   const r=await fetch(url,{headers:range?{range}:{}})
   return [r.status,(await r.arrayBuffer()).byteLength]
  },{url,range})
  assert.deepEqual(await request(a,'bytes=0-1'),[206,2])
  assert.equal(await page.evaluate(async url=>!!await caches.match(url),a),false)
  const first=await request(a)
  await request(b)
  const migrated=await request(c)
  await until(async urls=>(await Promise.all(urls.map(url=>caches.match(url)))).every(Boolean),[a,b,c])
  // Simulate a previous release with a film in the old page cache,
  // one incomplete file, one changed version and one obsolete path.
  await page.evaluate(async([url,legacyUrl,bad])=>{
   const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('mirach-video:')))
   const legacy=await caches.open('mirach-couture:'+location.origin+'/:legacy')
   await legacy.put(legacyUrl,await cache.match(legacyUrl))
   await cache.delete(legacyUrl)
   await legacy.put(bad,new Response('broken',{headers:{'Content-Type':'video/mp4'}}))
   await cache.put(url,new Response('old bytes',{headers:{'X-Mirach-Clip':'old'}}))
   await cache.put('/videos/removed.mp4',new Response('removed'))
   await navigator.serviceWorker.register('/sw.js?update',{scope:'/'})
  },[b,c,d])
  await until(async()=>navigator.serviceWorker.controller?.scriptURL.endsWith('?update')&&
   !await caches.match('/videos/removed.mp4')&&!(await caches.keys()).some(k=>k.endsWith(':legacy')))
  assert.equal(await page.evaluate(async url=>!!await caches.match(url),b),false)
  options.log.length=0
  assert.deepEqual(await request(a),first)
  assert.deepEqual(await request(c),migrated)
  assert.equal(options.log.length,0,'unchanged video lost during update')
  assert.equal((await request(b))[0],200)
  assert.equal(options.log.length,1)
  assert.equal(await page.evaluate(async url=>!!await caches.match(url),d),false)
  assert.equal(await page.evaluate(async url=>!!await caches.match(url),e),false)
  console.log('Partial and corrupt files ignored, legacy video migrated, unchanged film retained, stale film replaced, deleted film pruned, unseen film untouched')
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser?.close();server.close();server.closeAllConnections()}
})
