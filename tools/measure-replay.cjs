// Same MP4, cold tap and three repeats. Observe actual origin requests, not just DOM events.
const {chromium,webkit}=require('playwright')
const serve=require('./range-server.cjs')
const assert=require('node:assert/strict')
const root=process.argv[2]||'dist'
const options={log:[],slow:20,delay:180}
const server=serve(root,options)
async function measure(engine){
 const b=await engine.launch({executablePath:engine===webkit?process.env.WEBKIT_PATH:process.env.CHROMIUM_PATH})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844},serviceWorkers:'allow'})
  await p.goto('http://127.0.0.1:'+server.address().port+'/catalog/')
  await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:60000})
  const btn=p.locator('.detailPlay').first()
  await btn.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  assert.equal(options.log.length,0)
  for(let turn=0;turn<4;turn++){
   const prev=options.log.length
   await btn.evaluate(el=>el.addEventListener('pointerdown',()=>window.t=performance.now(),{once:true}))
   await btn.tap()
   const ms=await p.waitForFunction(()=>{
    const v=document.querySelector('.pic video.reveal')
    if(v&&!v.paused&&v.currentTime>.065&&v.videoWidth>0)return Math.round(performance.now()-window.t)
   },null,{timeout:16000})
   await p.waitForTimeout(360)
   await btn.tap()
   await p.waitForTimeout(170)
   console.log(engine.name(),turn,await ms.jsonValue(),'ms',options.log.slice(prev))
   if(turn>0&&!process.env.BASELINE)assert.equal(options.log.length,prev)
  }
 }finally{await b.close();options.log.length=0}
}
server.listen(0,'127.0.0.1',async()=>{
 try{for(const engine of [webkit,chromium])await measure(engine)}
 catch(e){console.error(e);process.exitCode=1}
 finally{server.close();server.closeAllConnections()}
})
