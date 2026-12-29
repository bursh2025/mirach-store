// WebKit can load media outside the service worker. Keep the actual decoder
// and its buffered source for recent clips, even when the overlay goes away.
const clipCache=(()=>{
 const idle=new Map()
 const limit=3
 function discard(video){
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
   video.src=src
  }
  // The card, long press and cinema each own their listeners only while
  // they hold this player. No callbacks from a previous view survive reuse.
  const events=new AbortController()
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
   if(idle.size>limit){
    const oldest=idle.keys().next().value
    discard(idle.get(oldest))
    idle.delete(oldest)
   }
  }
  return {video,on,release}
 }
 return {acquire}
})()
