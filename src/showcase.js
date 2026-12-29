// A tap opens the product. Holding it lifts a preview out of any scrolling
// gallery without changing the product link, the current slide or the page.
function setupShowcase(){
 let active, gesture, suppressed, returning, primed
 const holdMs=245
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const cancelHold=()=>{
  if(!gesture)return
  clearTimeout(gesture.warm)
  clearTimeout(gesture.timer)
  if(gesture.video){
   gesture.video.removeAttribute('src')
   gesture.video.load()
  }
  gesture=null
 }
 function dispose(state){
  if(!state||state.disposed)return
  if(returning===state)returning=null
  const {video,stage}=state
  state.disposed=true
  clearTimeout(state.cleanup)
  video.pause()
  video.removeAttribute('src')
  video.load()
  video.remove()
  stage?.remove()
 }
 function expand(state){
  const {picture,video}=state
  const track=$('.track',picture)
  const slide=track?.clientWidth?Math.round(track.scrollLeft/track.clientWidth):0
  const source=track?.children[Math.max(0,Math.min(slide,track.children.length-1))]||$('img',picture)
  const stage=state.stage=document.createElement('div')
  stage.className='reelStage'
  stage.setAttribute('aria-hidden','true')
  stage.innerHTML='<div class="reelShade"></div><div class="reelFrame"><canvas width="36" height="64"></canvas><img alt="" draggable="false"></div><span class="reelStatus"></span>'
  const frame=$('.reelFrame',stage),shade=$('.reelShade',stage),poster=$('img',frame)
  state.status=$('.reelStatus',stage)
  poster.src=source.currentSrc||source.src
  frame.append(video)
  document.body.append(stage)
  const {width:w,height:h}=stage.getBoundingClientRect()
  const origin=picture.getBoundingClientRect()
  const motion=!reduced.matches&&!!frame.animate
  const open={duration:410,easing:'cubic-bezier(.22,.74,.21,1)',fill:'both'}
  const close={duration:325,easing:'cubic-bezier(.37,0,.24,1)',fill:'both'}
  const mask=r=>'inset('+[r.top,w-r.right,h-r.bottom,r.left].map(x=>x+'px').join(' ')+' round 4px)'
  const full='inset(0px 0px 0px 0px round 0px)'
  // The card crops the frame, while the full viewport shows the whole outfit.
  // Match the source crop with a uniform scale so the silhouette never stretches.
  function fit(r,width,height,focus){
   if(!width||!height)return 'none'
   const from=(track?Math.min:Math.max)(r.width/width,r.height/height)
   const scale=from/Math.min(w/width,h/height)
   const x=r.left+(r.width-w*scale)/2
   const y=r.top+(r.height-height*from)*focus-(h*scale-height*from)/2
   return 'translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
  }
  const coverFocus=parseFloat(getComputedStyle(source).objectPosition.split(' ')[1])/100
  const filmFocus=track ? .5 : parseFloat(picture.style.getPropertyValue('--framing')||'50')/100
  const original=r=>fit(r,source.naturalWidth,source.naturalHeight,Number.isFinite(coverFocus)?coverFocus:.5)
  const film=r=>fit(r,video.videoWidth,video.videoHeight,filmFocus)
  const canvas=$('canvas',frame)
  const ctx=canvas.getContext('2d',{alpha:false})
  // Tint once from the cover. Avoid a synchronous video frame readback on iOS.
  function tint(media){
   try{ctx?.drawImage(media,0,0,canvas.width,canvas.height)}catch{/* A missing tint should never block video. */}
  }
  if(source.naturalWidth)tint(source)
  let opening
  if(motion){
   shade.animate([{opacity:0},{opacity:1}],open)
   opening=frame.animate([{clipPath:mask(origin)},{clipPath:full}],open)
   poster.animate([{transform:original(origin)},{transform:'none'}],open)
  }
  state.reveal=()=>{
   const time=opening?.currentTime||0
   if(motion&&time<open.duration){
    const zoom=video.animate([{transform:film(origin)},{transform:'none'}],open)
    zoom.currentTime=time
   }
   if(motion){
    const fade={duration:165,fill:'both',easing:'ease-out'}
    video.animate([{opacity:0},{opacity:1}],fade)
    poster.animate([{opacity:1},{opacity:0}],fade)
   }else poster.hidden=true
  }
  state.collapse=()=>{
   if(!motion||reduced.matches||!picture.isConnected)return dispose(state)
   returning=state
   const target=picture.getBoundingClientRect()
   // Start at the current presentation, including a partially opened preview.
   function back(el,end){
    const css=getComputedStyle(el)
    const start={}
    for(const key in end)start[key]=css[key]
    return el.animate([start,end],close)
   }
   back(shade,{opacity:0})
   back(poster,{transform:original(target),opacity:1})
   if(video.videoWidth)back(video,{transform:film(target),opacity:0})
   const exit=back(frame,{clipPath:mask(target)})
   exit.onfinish=exit.oncancel=()=>dispose(state)
   state.cleanup=setTimeout(()=>dispose(state),500)
  }
 }
 function stop(animate=false){
  if(!active)return
  const state=active
  active=null
  clearTimeout(state.retry)
  clearTimeout(state.watch)
  clearTimeout(state.loader)
  state.trigger.removeAttribute('aria-busy')
  if(state.status)state.status.textContent=''
  state.trigger.setAttribute('aria-pressed','false')
  state.picture.classList.remove('inspecting')
  state.video.pause()
  if(animate&&state.collapse)state.collapse()
  else dispose(state)
 }
 function clearPrime(){
  if(!primed)return
  clearTimeout(primed.expiry)
  primed.video.removeAttribute('src')
  primed.video.load()
  primed=null
 }
 function dismiss(){
  clearPrime()
  cancelHold()
  stop()
  dispose(returning)
 }
 function makeVideo(picture){
  const video=document.createElement('video')
  video.defaultMuted=true
  video.muted=true
  video.playsInline=true
  video.disablePictureInPicture=true
  video.disableRemotePlayback=true
  video.setAttribute('playsinline','')
  video.setAttribute('webkit-playsinline','')
  video.setAttribute('aria-hidden','true')
  video.preload='auto'
  video.src=picture.dataset.clip
  return video
 }
 function play(picture,trigger,held,prepared){
  stop()
  dispose(returning)
  const video=prepared||makeVideo(picture)
  const state=active={picture,video,trigger,held}
  video.loop=held
  trigger.setAttribute('aria-pressed','true')
  picture.classList.add('inspecting')
  if(held)expand(state)
  else picture.append(video)
  let started=false, attempt=0, failed=false
  const alive=()=>active===state&&!failed
  function loading(busy){
   clearTimeout(state.loader)
   if(busy){
    state.loader=setTimeout(()=>{
     if(!alive())return
     trigger.setAttribute('aria-busy','true')
     if(state.status)state.status.textContent='Загружаем видео…'
    },320)
   }else{
    trigger.removeAttribute('aria-busy')
    if(state.status)state.status.textContent=''
   }
  }
  function showFrame(){
   if(!alive()||video.paused||video.readyState<2)return
   clearTimeout(state.watch)
   loading(false)
   if(started)return
   started=true
   video.classList.add('reveal')
   state.reveal?.()
  }
  function failedPlay(error){
   if(!alive()||state.retry)return
   clearTimeout(state.watch)
   const blocked=error?.name==='NotAllowedError'
   if(!blocked&&!attempt&&!started){
    // A media error and the rejected play promise may refer to the same load.
    attempt++
    state.retry=setTimeout(()=>{
     state.retry=0
     if(!alive()||started)return
     video.load()
     start()
    },240)
    return
   }
   failed=true
   loading(false)
   video.pause()
   if(held){
    // Keep ownership of the gesture and the cover until the actual release.
    state.status.textContent=blocked?'Отпустите и нажмите ▶ на фото':'Видео недоступно. Нажмите ▶ на фото для повтора'
   }else{
    stop()
    feedback(blocked?'Браузер заблокировал видео':'Видео недоступно. Попробуйте ещё раз')
   }
  }
  function start(){
   loading(true)
   const load=attempt
   state.watch=setTimeout(()=>failedPlay(),8000)
   // Keep the explicit play button synchronous with the click, including on iOS.
   try{video.play()?.catch(err=>{if(load===attempt)failedPlay(err)})}
   catch(err){failedPlay(err)}
  }
  video.addEventListener('error',()=>failedPlay(video.error))
  video.addEventListener('waiting',()=>{
   if(!alive())return
   loading(true)
   if(started){
    clearTimeout(state.watch)
    state.watch=setTimeout(()=>failedPlay(),8000)
   }
  })
  video.addEventListener('playing',()=>{
   if(!alive())return
   if(started){clearTimeout(state.watch);return loading(false)}
   if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(showFrame)
   else showFrame()
  })
  // Some embedded engines expose the frame API but do not deliver it until
  // the overlay is visible. Advancing playback time is also a decoded frame.
  video.addEventListener('timeupdate',()=>{if(!started&&video.currentTime>0)showFrame()})
  // WebKit can pause at time zero while seeking back to the start of a
  // muted loop. Resume only this live press, never a released or hidden video.
  let resuming=false
  function resumeHold(){
   if(!held||!started||!alive()||!video.paused||resuming||document.hidden||video.error)return
   if(!gesture?.held||gesture.picture!==picture)return
   resuming=true
   if(video.ended)video.currentTime=0
   try{
    Promise.resolve(video.play()).catch(err=>{
     if(err.name!=='AbortError')failedPlay(err)
    }).finally(()=>{resuming=false})
   }catch(err){resuming=false;failedPlay(err)}
  }
  video.addEventListener('pause',resumeHold)
  video.addEventListener('seeked',resumeHold)
  video.addEventListener('ended',()=>{
   if(!alive())return
   if(held)resumeHold()
   else stop()
  })

  if(video.error)failedPlay(video.error)
  else start()
 }
 function begin(picture,trigger,id,point,isTouch,downAt){
  cancelHold()
  stop()
  suppressed=null
  const press=gesture={picture,id,x:point.clientX,y:point.clientY,isTouch,downAt}
  // Don't request a single MP4 on page load or while swiping the catalogue.
  if(!navigator.connection?.saveData){
   press.warm=setTimeout(()=>{
    if(gesture===press&&!press.held)press.video=makeVideo(picture)
   },85)
  }
  press.timer=setTimeout(()=>{
   if(press!==gesture)return
   press.held=true
   suppressed=press
   if(id!=null)try{picture.setPointerCapture(id)}catch{}
   const prepared=press.video
   press.video=null
   play(picture,trigger,true,prepared)
  },holdMs)
 }
 function move(point){
  if(gesture&&!gesture.held&&Math.hypot(point.clientX-gesture.x,point.clientY-gesture.y)>12)cancelHold()
 }
 function release(e){
  const press=gesture
  if(!press)return
  cancelHold()
  // A busy main thread can deliver pointerup before the overdue hold timer.
  // Use input timestamps so that a completed hold cannot open a product link.
  if(press.held||e.timeStamp-press.downAt>=holdMs){
   suppressed=press
   if(press.held)stop(true)
   setTimeout(()=>{if(suppressed===press)suppressed=null},650)
  }
 }
 for(const picture of $$('.pic[data-clip],.motionFrame[data-clip]')){
  const trigger=picture.nextElementSibling
  if(!trigger?.matches('.detailPlay'))continue
  // A Play button is never a press-and-hold surface. Start fetching on
  // contact, then use the same element in the trusted click (also keyboard).
  trigger.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||active?.picture===picture||navigator.connection?.saveData)return
   primed={picture,video:makeVideo(picture),expiry:setTimeout(clearPrime,3000)}
  })
  trigger.addEventListener('pointercancel',clearPrime)
  trigger.addEventListener('contextmenu',e=>e.preventDefault())
  trigger.addEventListener('click',()=>{
   if(active?.picture===picture)return stop()
   let prepared
   if(primed?.picture===picture){
    clearTimeout(primed.expiry)
    prepared=primed.video
    primed=null
   }
   play(picture,trigger,false,prepared)
  })
  picture.addEventListener('pointerdown',e=>{
   if(e.button!==0||!e.isPrimary){dismiss();return}
   begin(picture,trigger,e.pointerId,e,e.pointerType==='touch',e.timeStamp)
  })
  picture.addEventListener('touchstart',e=>{
   if(e.touches.length!==1){dismiss();return}
   const finger=e.changedTouches[0]
   if(!finger)return
   if(gesture?.picture!==picture)begin(picture,trigger,null,finger,true,e.timeStamp)
   gesture.touchId=finger.identifier
  },{passive:true})
  picture.addEventListener('touchmove',e=>{
   if(gesture?.picture!==picture)return
   if(gesture.held){
    if(e.cancelable)e.preventDefault()
   }else if(e.touches[0])move(e.touches[0])
  },{passive:false})
  picture.addEventListener('contextmenu',e=>{
   if(gesture?.picture===picture||suppressed?.picture===picture)e.preventDefault()
  })
  picture.addEventListener('click',e=>{
   if(suppressed?.picture!==picture||!(e.detail||e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))return
   e.preventDefault()
   e.stopPropagation()
   suppressed=null
  })
  picture.addEventListener('pointerleave',e=>{
   if(e.pointerType==='mouse'&&gesture?.picture===picture&&!gesture.held)cancelHold()
  })
 }
 document.addEventListener('pointermove',e=>{
  if(gesture?.id===e.pointerId)move(e)
 },{capture:true,passive:true})
 document.addEventListener('pointerup',e=>{
  if(gesture?.id===e.pointerId)release(e)
 },true)
 document.addEventListener('pointercancel',e=>{
  if(gesture?.id!==e.pointerId)return
  // In a WebView the pointer stream may be cancelled as the host grabs
  // scrolling. The original touch still has a separate end/cancel event.
  if(gesture.held&&gesture.touchId!=null)return
  release(e)
 },true)
 function endTouch(e){
  if(gesture?.touchId!=null&&(!e.touches.length||Array.from(e.changedTouches).some(t=>t.identifier===gesture.touchId)))release(e)
 }
 document.addEventListener('touchend',endTouch,true)
 document.addEventListener('touchcancel',endTouch,true)
 document.addEventListener('pointerdown',e=>{
  clearPrime()
  dispose(returning)
  if(active&&!active.trigger.contains(e.target))dismiss()
 },true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
 // Browser chrome can change the viewport height while the finger stays
 // down. Only a genuine release, cancellation or page exit should end a hold.
 window.addEventListener('scroll',()=>{
  if(!active||active.held)return
  const r=active.picture.getBoundingClientRect()
  if(r.bottom<0||r.top>innerHeight)stop()
 },{passive:true})
 window.addEventListener('pagehide',dismiss)
 window.addEventListener('blur',()=>{if(!gesture?.isTouch)dismiss()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss()})
 $('.track')?.addEventListener('scroll',()=>{if(active&&!active.held)stop()},{passive:true})
}
setupShowcase()
