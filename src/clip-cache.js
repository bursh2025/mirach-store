// WebKit can load media outside the service worker. Keep the actual decoder
// and its buffered source for recent clips, even when the overlay goes away.
const clipCache=(()=>{
 const scope=new URL(base,document.baseURI).href
 const store=createClipStore(scope,
  Object.fromEntries(products.filter(p=>p.clip).map(p=>[p.clip,p.clipHash])))
 const local=new Map(),saving=new Map()
 const available=!file&&window.isSecureContext&&'caches' in window
 function remember(url,body){
  if(body?.size&&!local.has(url))local.set(url,URL.createObjectURL(body))
 }
 // Without an active worker WebKit can reset Cache Storage on reload.
 // Stage page downloads in IndexedDB until the worker owns the page.
 async function staging(action){
  const db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('mirach-pending:'+scope,1)
   request.onupgradeneeded=()=>request.result.createObjectStore('clips',{keyPath:'url'})
   request.onerror=()=>reject(request.error)
   request.onsuccess=()=>resolve(request.result)
  })
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction('clips','readwrite')
    const request=action(tx.objectStore('clips'))
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error)
   })
  }finally{db.close()}
 }
 async function restorePending(){
  const pending=await staging(table=>table.getAll())
  for(const {url,hash,data} of pending){
   if(store.versions.get(url)===hash){
    const hit=await store.match(url)
    const body=hit?await hit.blob():await store.save(url,new Response(data,{headers:{'Content-Type':'video/mp4'}}))
    if(body)remember(url,body)
    if(!navigator.serviceWorker?.controller)continue
   }
   await staging(table=>table.delete(url))
  }
 }
 // Prepare handles only for already saved files, without an HTTP request.
 // A tap can then call play() synchronously, including on an uncontrolled page.
 async function restore(){
  const keys=await (await store.open()).keys()
  await Promise.all(keys.map(async({url})=>{
   const hit=await store.match(url)
   if(hit)remember(url,await hit.blob())
  }))
 }
 if(available){
  restore().catch(()=>{})
  const recover=()=>restorePending().catch(()=>{})
  recover()
  navigator.serviceWorker?.addEventListener('controllerchange',recover)
 }
 async function persist(url){
  const hit=await store.match(url)
  if(hit)return remember(url,await hit.blob())
  // Native media can bypass the worker. If it did handle the request, it
  // waits for its streaming copy before serving this background read.
  const response=await fetch(url,{cache:'force-cache',priority:'low',headers:{'X-Mirach-Save':'1'}})
  if(response.headers.get('X-Mirach-Clip')===store.versions.get(url)){
   remember(url,await response.blob())
  }else{
   const stage=(data,hash)=>staging(table=>table.put({url,hash,data})).catch(()=>{})
   remember(url,await store.save(url,response,navigator.serviceWorker?.controller?null:stage))
  }
 }
 function viewed(url){
  if(!available||local.has(url)||saving.has(url)||!store.versions.has(url))return
  saving.set(url,persist(url).catch(()=>{}).finally(()=>saving.delete(url)))
 }
 const idle=new Map()
 const idlePlayerLimit=3
 function discard(video){
  video.replaceChildren()
  video.removeAttribute('src')
  video.load()
 }
 function acquire(src){
  const key=new URL(src,document.baseURI).href
  const previous=idle.get(key)
  idle.delete(key)
  const reused=!!previous&&!previous.error
  if(previous&&!reused)discard(previous)
  const video=reused?previous:document.createElement('video')
  if(!reused){
   video.muted=video.defaultMuted=video.playsInline=true
   video.setAttribute('playsinline','')
   video.setAttribute('webkit-playsinline','')
   video.setAttribute('aria-hidden','true')
   video.disablePictureInPicture=true
   video.disableRemotePlayback=true
   video.preload='auto'
   video.dataset.clip=key
   const blob=local.get(key)
   if(blob){
    // Native source selection falls back to HTTP if a web view cannot
    // decode blob URLs. Both sources refer to the same catalog film.
    const cached=document.createElement('source'),network=document.createElement('source')
    cached.src=blob
    network.src=key
    network.addEventListener('error',()=>video.dispatchEvent(new Event('error')))
    video.append(cached,network)
   }else video.src=src
  }
  // The card, long press and cinema each own their listeners only while
  // they hold this player. No callbacks from a previous view survive reuse.
  const events=new AbortController()
  video.addEventListener('playing',()=>viewed(key),{once:true,signal:events.signal})
  function on(type,fn){
   video.addEventListener(type,fn,{signal:events.signal})
  }
  function release(keep=reused){
   if(events.signal.aborted)return
   events.abort()
   video.pause()
   video.getAnimations?.().forEach(animation=>animation.cancel())
   video.remove()
   video.classList.remove('reveal')
   video.removeAttribute('poster')
   video.loop=false
   if(!keep||video.error)return discard(video)
   // Rewind while idle, never reload the src on a cache hit.
   if(video.currentTime>0||video.ended)video.currentTime=0
   if(idle.has(key))discard(idle.get(key))
   idle.set(key,video)
   if(idle.size>idlePlayerLimit){
    const oldest=idle.keys().next().value
    discard(idle.get(oldest))
    idle.delete(oldest)
   }
  }
  return {video,on,release}
 }
 return {acquire}
})()
