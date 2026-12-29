const assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright')
const serve=require('./range-server.cjs')
const server=serve(process.argv[2]||'dist')
const looks=['claret-vest','ivory-set','emerald-fringe','plum-fringe','cappuccino-jumpsuit']

async function run(engine){
 const b=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 try{
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ru-RU',serviceWorkers:'block'})
  const errors=[],requested=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('request',req=>requested.push(req.url()))
  const url='http://127.0.0.1:'+server.address().port+'/'
  const goto=()=>p.goto(url,{waitUntil:'domcontentloaded',timeout:45000})
  const dot=i=>p.locator('[data-silk="'+i+'"]')
  const settled=async i=>{
   await p.locator('.stage:not(.changing)[data-quick="'+looks[i]+'"]').waitFor()
   assert.equal(await dot(i).getAttribute('aria-pressed'),'true')
   assert.equal(await p.locator('[data-silk][aria-pressed=true]').count(),1)
   assert.equal(await p.locator('.current .figure').getAttribute('data-look'),String(i))
   assert.equal(await p.locator('.silkWave').isVisible(),false)
   assert.equal(await p.locator('.stage').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  }
  p.setDefaultTimeout(9000)
  await p.addInitScript(()=>{
   const stats=window.stats={letters:0,changes:[],frames:0,drift:0}
   document.addEventListener('animationstart',e=>{if(e.animationName==='unfoldLetter')stats.letters++})
   const observer=new MutationObserver(records=>{
    for(const r of records)if(r.attributeName==='data-shade')stats.changes.push(r.target.dataset.shade)
   })
   observer.observe(document,{subtree:true,attributes:true,attributeFilter:['data-shade']})
   function sample(){
    const stage=document.querySelector('.stage.changing')
    if(stage){
     stats.frames++
     const box=stage.getBoundingClientRect()
     for(const figure of stage.querySelectorAll('.figure')){
      const r=figure.getBoundingClientRect()
      stats.drift=Math.max(stats.drift,Math.abs(box.top-r.top),Math.abs(box.bottom-r.bottom))
     }
    }
    requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  await goto()
  await settled(2)
  await p.waitForTimeout(600)
  const stats=await p.evaluate(()=>window.stats)
  console.log(engine.name(),b.version(),stats)
  assert.deepEqual(stats.changes,['2'])
  assert.equal(stats.letters,21)
  assert(stats.frames>1&&stats.drift<1,'moving mask must keep both photographs stationary')
  assert.equal(requested.filter(u=>u.endsWith('/stars.webp')).length,1)
  assert.equal(requested.some(u=>/\.mp4|\/(plum|coffee)\.webp/.test(u)),false)
  for(const i of [1,3,4,0]){
   await dot(i).tap()
   await settled(i)
  }
  // An old image must never win a race against a more recent tap.
  await p.evaluate(()=>[1,3,4,0,2,4,1].forEach(i=>document.querySelectorAll('[data-silk]')[i].click()))
  await settled(1)
  await dot(2).tap()
  await p.locator('.stage').tap()
  assert.equal(await p.locator('dialog[open] [data-add]').getAttribute('data-add'),looks[2])
  await settled(2)
  // Take control while the introductory wave is still in progress.
  await goto()
  await p.waitForFunction(()=>document.querySelector('.stage.changing'))
  await dot(1).tap()
  await settled(1)
  await p.waitForTimeout(600)
  await settled(1)
  assert.deepEqual(await p.evaluate(()=>window.stats.changes),['2','1'])
  // Simulate input before the automatic transition and a delayed response.
  let release
  const pause=new Promise(resolve=>{release=resolve})
  await p.route('**/studio/plum.webp',async route=>{await pause;await route.continue()})
  await p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
   document.querySelector('[data-silk="0"]').click()
  },{once:true}))
  await goto()
  await p.waitForTimeout(1000)
  await settled(0)
  assert.deepEqual(await p.evaluate(()=>window.stats.changes),[])
  const pending=p.waitForRequest('**/studio/plum.webp')
  await dot(3).tap()
  await pending
  await dot(1).tap()
  release()
  await settled(1)
  await p.waitForTimeout(650)
  await settled(1)
  assert.deepEqual(await p.evaluate(()=>window.stats.changes),['1'])
  assert.deepEqual(errors,[])
  const reduced=await b.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
  reduced.on('pageerror',err=>errors.push(err.message))
  await reduced.goto(url,{waitUntil:'domcontentloaded',timeout:45000})
  await reduced.waitForTimeout(1000)
  assert.equal(await reduced.locator('.stage').getAttribute('data-quick'),looks[0])
  assert.equal(await reduced.locator('.questionWord span').first().evaluate(el=>getComputedStyle(el).animationName),'none')
  await reduced.locator('[data-silk="2"]').tap()
  await reduced.locator('.stage[data-quick="'+looks[2]+'"]').waitFor()
  assert.equal(await reduced.locator('.runway').evaluate(el=>el.getAnimations({subtree:true}).length),0)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'one intro, rapid taps, late image, quick view, reduced motion OK')
 }finally{await b.close()}
}
server.listen(0,'127.0.0.1',async()=>{
 try{for(const engine of [webkit,chromium])await run(engine)}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close()}
})
