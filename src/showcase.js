// A tap opens the product. Holding it lifts a preview out of any scrolling
// gallery without changing the product link, the current slide or the page.
function setupShowcase(){
 let active, gesture, suppressed, returning
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const cancelHold=()=>{
  if(gesture)clearTimeout(gesture.timer)
  gesture=null
 }
 function dispose(state){
  if(!state)return
  if(returning===state)returning=null
  const {video,stage}=state
  state.disposed=true
  video.pause()
  video.removeAttribute('src')
  video.load()
  video.remove()
  stage?.remove()
 }
 function expand(state){
  const {picture,video}=state
  const track=$('.track',picture)
  const source=track?track.children[Math.round(track.scrollLeft/track.clientWidth)]:$('img',picture)
  const stage=state.stage=document.createElement('div')
  stage.className='reelStage'
  stage.setAttribute('aria-hidden','true')
  stage.innerHTML='<div class="reelShade"></div><div class="reelFrame"><canvas width="36" height="64"></canvas><img alt="" draggable="false"></div>'
  const frame=$('.reelFrame',stage),shade=$('.reelShade',stage),poster=$('img',frame)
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
  // Extend the current colours softly into the margins. Only one video decodes.
  function tint(media){
   if(ctx)ctx.drawImage(media,0,0,canvas.width,canvas.height)
  }
  if(source.naturalWidth)tint(source)
  let opening
  if(motion){
   shade.animate([{opacity:0},{opacity:1}],open)
   opening=frame.animate([{clipPath:mask(origin)},{clipPath:full}],open)
   poster.animate([{transform:original(origin)},{transform:'none'}],open)
  }
  state.reveal=()=>{
   let last=-1
   const paint=now=>{
    if(active!==state)return
    if(now-last>110||last===-1){
     tint(video)
     last=now
    }
    if(!reduced.matches)video.requestVideoFrameCallback?.(paint)
   }
   paint(performance.now())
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
   exit.onfinish=()=>{if(!state.disposed)dispose(state)}
  }
 }
 function stop(animate=false){
  if(!active)return
  const state=active
  active=null
  state.trigger.setAttribute('aria-pressed','false')
  state.picture.classList.remove('inspecting')
  state.video.pause()
  if(animate&&state.collapse)state.collapse()
  else dispose(state)
 }
 function dismiss(){
  cancelHold()
  stop()
  dispose(returning)
 }
 function play(picture,trigger,held){
  stop()
  dispose(returning)
  const video=document.createElement('video')
  const state=active={picture,video,trigger}
  video.muted=true
  video.defaultMuted=true
  video.playsInline=true
  video.loop=held
  if(!held)video.addEventListener('ended',()=>{if(active===state)stop()},{once:true})
  video.controls=false
  video.disablePictureInPicture=true
  video.setAttribute('aria-hidden','true')
  video.setAttribute('playsinline','')
  trigger.setAttribute('aria-pressed','true')
  picture.classList.add('inspecting')
  const failed=()=>{
   if(active!==state)return
   stop(true)
   feedback('Видео недоступно. Попробуйте ещё раз')
  }
  video.addEventListener('error',failed,{once:true})
  video.addEventListener('playing',()=>{
   if(active!==state)return
   video.classList.add('reveal')
   state.reveal?.()
  },{once:true})
  if(held)expand(state)
  else picture.append(video)
  video.src=picture.dataset.clip
  video.play().catch(failed)
 }
 for(const picture of $$('.pic[data-clip],.motionFrame[data-clip]')){
  const trigger=picture.nextElementSibling
  if(!trigger?.matches('.detailPlay'))continue
  for(const area of [picture,trigger]){
   area.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary){dismiss();return}
    cancelHold()
    // Preserve the active clip until the second tap toggles it off.
    if(area!==trigger||active?.picture!==picture)stop()
    suppressed=null
    const press=gesture={picture,id:e.pointerId,x:e.clientX,y:e.clientY}
    press.timer=setTimeout(()=>{
     if(press!==gesture)return
     suppressed=picture
     if(area.hasPointerCapture(e.pointerId)===false){
      try{area.setPointerCapture(e.pointerId)}catch{}
     }
     play(picture,trigger,true)
    },260)
   })
   area.addEventListener('touchmove',e=>{
    if(gesture?.picture===picture&&active?.stage&&e.cancelable)e.preventDefault()
   },{passive:false})
   area.addEventListener('contextmenu',e=>{
    if(gesture?.picture===picture||suppressed===picture)e.preventDefault()
   })
   area.addEventListener('click',e=>{
    if(suppressed===picture&&e.detail){
     e.preventDefault()
     suppressed=null
    }else if(area===trigger){
     if(active?.picture===picture)stop()
     else play(picture,trigger,false)
    }
   })
   area.addEventListener('pointerleave',e=>{
    if(e.pointerType==='mouse'&&gesture?.picture===picture&&!active?.stage)dismiss()
   })
  }
 }
 document.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return
  if(!suppressed&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12)cancelHold()
 },{passive:true})
 const release=e=>{
  if(gesture?.id!==e.pointerId)return
  cancelHold()
  if(suppressed)stop(true)
  if(suppressed)setTimeout(()=>{if(!gesture)suppressed=null},500)
 }
 document.addEventListener('pointercancel',release)
 document.addEventListener('pointerup',release)
 document.addEventListener('pointerdown',e=>{
  dispose(returning)
  if(active&&!active.trigger.contains(e.target))dismiss()
 },true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
 window.addEventListener('scroll',dismiss,{passive:true})
 window.addEventListener('resize',dismiss,{passive:true})
 window.addEventListener('pagehide',dismiss)
 window.addEventListener('blur',dismiss)
 document.addEventListener('visibilitychange',dismiss)
 $('.track')?.addEventListener('scroll',dismiss,{passive:true})
}
setupShowcase()
