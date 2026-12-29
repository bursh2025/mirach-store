const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const views=[[320,568],[375,667],[390,844],[430,932],[768,1024],[844,390],[568,320],[950,650],[1024,768],[1440,900],[1920,900]]
const looks=['claret-vest','ivory-set','emerald-fringe','plum-fringe','cappuccino-jumpsuit']
async function run(engine,dir){
 const b=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 try{
  const p=await b.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,locale:'ru-RU',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('requestfailed',r=>errors.push(r.url()))
  p.on('request',r=>{if(r.url().endsWith('.mp4'))errors.push('Unrequested video: '+r.url())})
  p.setDefaultTimeout(9000)
  await p.goto(process.env.MIRACH_HOME||pathToFileURL(process.cwd()+'/'+dir+'/index.html').href)
  await p.evaluate(()=>document.fonts.ready)
  const scene=p.locator('.runway')
  assert.equal(await p.locator('.demoNotice,.capsuleBand,.discover,.colourTitle,.meet,.projection,.premiere-play').count(),0)
  assert.equal(await scene.locator('button').count(),6)
  assert.equal(await scene.locator('[data-silk]').count(),5)
  assert.equal(await p.locator('header .wordmark svg').count(),1)
  assert.equal(await scene.locator('.stage').getAttribute('data-quick'),looks[2])
  for(const [width,height] of views){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(100)
   const result=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const model=rect('.mannequin'),logo=rect('header .wordmark svg'),dock=rect('.dock')
    const buttons=[...document.querySelectorAll('[data-silk]')]
    const hit=el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
    const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
    return {
     fits:document.documentElement.scrollWidth<=innerWidth&&rect('.runway').bottom<=innerHeight+1,
     brand:logo.width>120&&!overlap(logo,model)&&hit(document.querySelector('header .wordmark')),
     model:model.top>=0&&model.height>innerHeight*.53&&model.bottom<innerHeight&&hit(document.querySelector('.stage')),
     swatches:buttons.every(el=>{const r=el.getBoundingClientRect();return r.width>=43&&r.height>=43&&hit(el)&&!overlap(r,model)&&!overlap(r,dock)}),
     backdrop:document.querySelector('.backdrop').naturalWidth>0
    }
   })
   assert(Object.values(result).every(Boolean),width+' x '+height+' '+JSON.stringify(result))
  }
  await p.setViewportSize({width:375,height:667})
  for(const [i,id] of looks.entries()){
   await scene.locator('[data-silk="'+i+'"]').tap()
   assert.equal(await scene.locator('[aria-pressed=true]').count(),1)
   assert.equal(await scene.locator('.stage').getAttribute('data-quick'),id)
   await scene.locator('.stage').tap()
   assert.equal(await p.locator('dialog[open] [data-add]').getAttribute('data-add'),id)
   await p.locator('dialog[open] [data-go="close"]').tap()
   await p.locator('dialog[open]').waitFor({state:'hidden'})
  }
  assert.equal(await p.locator('[data-collection] .card:visible').count(),20)
  assert.deepEqual(errors,[])
  console.log(dir,engine.name(),views.length,'viewports + five model selections OK')
 }finally{await b.close()}
}
;(async()=>{
 for(const engine of [chromium,webkit])await run(engine,process.argv[2]||'dist')
})().catch(err=>{console.error(err);process.exitCode=1})
