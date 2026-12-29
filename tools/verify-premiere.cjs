const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const views=[[320,568],[360,640],[375,667],[390,844],[430,932],[600,800],[679,850],[680,575],[768,1024],[850,900],[844,390],[568,320],[950,650],[1024,768],[1280,720],[1440,900],[1920,900]]
const looks=['claret-vest','ivory-set','emerald-fringe','plum-fringe','cappuccino-jumpsuit']
async function run(engine,dir){
 const b=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 try{
  const p=await b.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce',serviceWorkers:'block'})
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
  assert.equal(await scene.locator('.stage').getAttribute('data-quick'),looks[0])
  assert.equal(await p.locator('h1').count(),1)
  assert.equal((await scene.locator('h1').textContent()).replace(/\s+/g,' ').trim(),'Женская одежда в Минске')
  assert.equal(await scene.getByRole('heading',{name:'Какой образ сегодня ваш?'}).count(),1)
  assert.match(await p.title(),/Женская одежда в Минске.*платья и костюмы.*MI\.RA\.CH\./)
  assert.match(await p.locator('meta[name=description]').getAttribute('content'),/Galileo.*Доставка с примеркой/)
  assert.match(await p.locator('#boutique-banner').innerText(),/Galileo, 3-й этаж[\s\S]*Бобруйская, 6/)
  assert.match(await p.locator('#delivery-banner').innerText(),/Доставка с примеркой[\s\S]*на дом/)
  for(const [width,height] of views){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(100)
   const result=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    const model=rect('.mannequin'),logo=rect('header .wordmark svg'),dock=rect('.dock')
    const buttons=[...document.querySelectorAll('[data-silk]')]
    const hit=el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
    const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
    const heading=rect('.coverQuestion'),seo=rect('.coverCopy h1'),cta=rect('.collectionLink'),picker=rect('.lookPicker'),backdrop=rect('.backdrop')
    const info=rect('.visitBanners')
    const mobilePortrait=innerWidth<600&&innerWidth<innerHeight
    return {
     seo:seo.height>=12&&seo.width>90&&seo.top>logo.bottom&&!overlap(seo,heading)&&!overlap(seo,model),
     title:heading.width>90&&heading.height>55&&!overlap(heading,cta)&&heading.top>logo.bottom&&!overlap(model,heading),
     action:hit(document.querySelector('.collectionLink'))&&!overlap(cta,picker)&&!overlap(cta,model),
     details:Math.abs(info.top-rect('.runway').bottom)<2&&(!mobilePortrait||info.bottom<=dock.top+2),
     fits:document.documentElement.scrollWidth<=innerWidth&&rect('.runway').bottom<=innerHeight+1,
     brand:logo.width>120&&!overlap(logo,model)&&hit(document.querySelector('header .wordmark')),
     model:model.top>=0&&model.height>backdrop.height*.68&&model.bottom<innerHeight&&hit(document.querySelector('.stage')),
     swatches:buttons.every(el=>{const r=el.getBoundingClientRect();return r.width>=43&&r.height>=43&&hit(el)&&!overlap(r,model)&&!overlap(r,dock)}),
     backdrop:document.querySelector('.backdrop').naturalWidth>0
    }
   })
   assert(Object.values(result).every(Boolean),width+' x '+height+' '+JSON.stringify(result))
  }
  await p.setViewportSize({width:375,height:667})
  for(const [i,id] of looks.entries()){
   await scene.locator('[data-silk="'+i+'"]').tap()
   await scene.locator('[data-silk="'+i+'"][aria-pressed=true]').waitFor()
   assert.equal(await scene.locator('[aria-pressed=true]').count(),1)
   assert.equal(await scene.locator('.stage').getAttribute('data-quick'),id)
   await scene.locator('.stage').tap()
   assert.equal(await p.locator('dialog[open] [data-add]').getAttribute('data-add'),id)
   await p.locator('dialog[open] [data-go="close"]').tap()
   await p.locator('dialog[open]').waitFor({state:'hidden'})
  }
  assert.equal(await p.locator('[data-collection] .card:visible').count(),20)
  for(const [id,title] of [['boutique','Карта бутика'],['delivery','Доставка с примеркой']]){
   const link=p.locator('#'+id+'-banner')
   await link.tap()
   await p.locator('dialog[open]').waitFor()
   assert.equal(await p.locator('#sheetTitle').innerText(),title)
   assert(!p.url().endsWith('#'+id),'a dialog must not also navigate')
   if(id==='boutique')assert.match(await p.locator('dialog .floorPlan').getAttribute('href'),/floor=3&shop=mi-ra-ch/)
   else assert.equal(await p.locator('dialog .deliverySteps li').count(),3)
   await p.keyboard.press('Escape')
   await p.locator('dialog[open]').waitFor({state:'hidden'})
  }
  await scene.locator('a[href="#selection"]').focus()
  await p.keyboard.press('Enter')
  await p.waitForURL(/#selection$/)
  await p.waitForFunction(()=>Math.abs(document.querySelector('#selection').getBoundingClientRect().top)<3)
  assert.deepEqual(errors,[])
  console.log(dir,engine.name(),views.length,'viewports, H1, five looks, both dialogs, keyboard navigation OK')
 }finally{await b.close()}
}
;(async()=>{
 for(const engine of [chromium,webkit])await run(engine,process.argv[2]||'dist')
})().catch(err=>{console.error(err);process.exitCode=1})
