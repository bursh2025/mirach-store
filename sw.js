const revision="a10687912e8601be49ae"
const assets=["./catalog/bordeaux-gold/","./catalog/bronze-suit/","./catalog/cappuccino-jumpsuit/","./catalog/category/bluzy-i-rubashki/","./catalog/category/kombinezony/","./catalog/category/komplekty/","./catalog/category/kostyumy/","./catalog/category/platya/","./catalog/category/zhakety/","./catalog/claret-vest/","./catalog/cocoa-courtyard/","./catalog/cocoa-maxi/","./catalog/coral-vest/","./catalog/emerald-fringe/","./catalog/graphite-suit/","./catalog/","./catalog/ivory-mesh/","./catalog/ivory-set/","./catalog/ivory-shirt/","./catalog/lace-matinee/","./catalog/mint-dress/","./catalog/navy-cape/","./catalog/noir-beret/","./catalog/noir-glow/","./catalog/plum-fringe/","./catalog/teal-scarf/","./catalog/white-dress/","./film/bordeaux-gold.webp","./film/bronze-suit.webp","./film/cappuccino-jumpsuit.webp","./film/claret-vest.webp","./film/cocoa-courtyard.webp","./film/cocoa-maxi.webp","./film/coral-vest.webp","./film/emerald-fringe.webp","./film/graphite-suit.webp","./film/ivory-mesh.webp","./film/ivory-shirt.webp","./film/lace-matinee.webp","./film/mint-dress.webp","./film/navy-cape.webp","./film/noir-beret.webp","./film/noir-glow.webp","./film/plum-fringe.webp","./film/teal-scarf.webp","./film/white-dress.webp","./fonts/cormorant-garamond-cyrillic-wght-italic.woff2","./fonts/cormorant-garamond-cyrillic-wght-normal.woff2","./fonts/cormorant-garamond-latin-wght-italic.woff2","./fonts/cormorant-garamond-latin-wght-normal.woff2","./fonts/manrope-cyrillic-wght-normal.woff2","./fonts/manrope-latin-wght-normal.woff2","./icons/apple-touch-icon.png","./icons/mirach-192.png","./icons/mirach-512.png","./icons/mirach-masked.png","./icons/mirach.svg","./images/bordeaux-gold-street.webp","./images/boutique-01.webp","./images/boutique-02.webp","./images/boutique-03.webp","./images/boutique-mirror.webp","./images/boutique-tailoring.webp","./images/bronze-suit-street.webp","./images/cappuccino-jumpsuit-street.webp","./images/claret-arrival.webp","./images/claret-styling-evening-model.webp","./images/claret-styling-meeting-model.webp","./images/claret-vest-studio-1.webp","./images/claret-vest-studio-2.webp","./images/claret-vest-studio-3.webp","./images/cocoa-courtyard.webp","./images/cocoa-maxi-location.webp","./images/coral-vest-street.webp","./images/cover-cream.webp","./images/cover-peach.webp","./images/cover-pear.webp","./images/cover-petrol.webp","./images/cover-wine.webp","./images/emerald-fringe-daylight.webp","./images/fabric-shirt.webp","./images/galileo-floor.svg","./images/graphite-suit-location.webp","./images/home-fitting.webp","./images/ivory-jacket.webp","./images/ivory-mesh-location.webp","./images/ivory-set-studio.webp","./images/ivory-shirt-portrait-1.webp","./images/ivory-shirt-portrait-2.webp","./images/ivory-shirt-studio-3.webp","./images/ivory-styling-daylight-day.webp","./images/ivory-styling-evening-smile.webp","./images/ivory-styling-window-gaze.webp","./images/ivory-window.webp","./images/lace-matinee-street.webp","./images/lace-matinee.webp","./images/mi-ra-ch.webp","./images/mint-dress-street.webp","./images/navy-cape-studio.webp","./images/navy-cape.webp","./images/noir-beret-street.webp","./images/noir-beret-studio-1.webp","./images/noir-beret-studio-2.webp","./images/noir-beret-studio-3.webp","./images/noir-glow-street.webp","./images/petrol-riverside.webp","./images/petrol-styling-day-model.webp","./images/petrol-styling-evening-model.webp","./images/plum-fringe-portrait-1.webp","./images/plum-fringe-portrait-2.webp","./images/plum-fringe-studio-3.webp","./images/plum-garden.webp","./images/runway-light-mobile.webp","./images/runway-light-wide.webp","./images/teal-scarf-studio-1.webp","./images/teal-scarf-studio-2.webp","./images/teal-scarf-studio-3.webp","./images/white-dress-daylight.webp","./","./journal/bryuchnyy-kostyum/","./journal/chto-nadet-na-svadbu/","./journal/gde-kupit-v-minske/","./journal/","./journal/kombinezon/","./journal/ofisnaya-kapsula/","./journal/plate-na-vypusknoy/","./journal/razmer-44-48/","./journal/s-chem-nosit-zhilet/","./journal/vinnyy-tsvet/","./journal/yubka-maksi/","./manifest.webmanifest","./premiere/plinth.webp","./premiere/runway.webp","./premiere/stars.webp","./studio/bordeaux-gold.webp","./studio/cocoa-courtyard.webp","./studio/coffee.webp","./studio/coral-vest.webp","./studio/emerald-fringe.webp","./studio/ivory-shirt.webp","./studio/plum-fringe.webp","./studio/plum.webp","./studio/room.webp","./studio/silk.webp","./studio/swatch.webp"]
const clips=["./videos/bordeaux-gold.mp4","./videos/bronze-suit.mp4","./videos/cappuccino-jumpsuit.mp4","./videos/claret-vest.mp4","./videos/cocoa-courtyard.mp4","./videos/cocoa-maxi.mp4","./videos/coral-vest.mp4","./videos/emerald-fringe.mp4","./videos/graphite-suit.mp4","./videos/ivory-mesh.mp4","./videos/ivory-shirt.mp4","./videos/lace-matinee.mp4","./videos/mint-dress.mp4","./videos/navy-cape.mp4","./videos/noir-beret.mp4","./videos/noir-glow.mp4","./videos/plum-fringe.mp4","./videos/teal-scarf.mp4","./videos/white-dress.mp4"]
// finish-static.mjs prepends revision and assets from the compiled shop.
const prefix = 'mirach-couture:'+self.registration.scope+':'
const current = prefix+revision
const urls = new Set(assets.map(path=>new URL(path,self.registration.scope).href))

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(current)
    // Keep connection slots available for pages and foreground video.
    const queue=[...urls]
    async function fill(){
      while(queue.length)await cache.add(new Request(queue.shift(),{cache:'no-cache',priority:'low'}))
    }
    await Promise.all([fill(),fill()])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==current).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})

// A cold request goes straight to the origin with its original Range. In
// particular, the WebKit bytes=0-1 probe must not wait for the full MP4.
const reelFiles=new Set(clips.map(path=>new URL(path,self.registration.scope).href))

async function partialClip(response,range){
  if(!range)return response
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range)
  if(!match||(!match[1]&&!match[2]))return response
  const length=Number(response.headers.get('Content-Length'))
  const stream=length>0&&!response.headers.has('Content-Encoding')
  // WebKit checks the first two bytes before requesting playback. If a
  // static host ignores Range, read just this prefix from the streamed 200.
  if(stream&&length>=2&&range==='bytes=0-1'&&response.body){
    const reader=response.body.getReader()
    const probe=new Uint8Array(2)
    let offset=0
    try{
      while(offset<2){
        const {value,done}=await reader.read()
        if(done)throw Error('Incomplete video')
        const chunk=value.subarray(0,2-offset)
        probe.set(chunk,offset)
        offset+=chunk.length
      }
    }finally{reader.cancel().catch(()=>{})}
    return new Response(probe,{status:206,headers:{
      'Accept-Ranges':'bytes','Content-Type':'video/mp4',
      'Content-Length':'2','Content-Range':'bytes 0-1/'+length
    }})
  }
  // An open-ended request at offset zero needs no copy or blob conversion.
  const body=stream && range==='bytes=0-' ? response.body : await response.blob()
  const size=body===response.body ? length : body.size
  const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
  const end=match[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1
  if(start>end||start>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(body===response.body ? body : body.slice(start,end+1),{status:206,headers:{
    'Accept-Ranges':'bytes','Content-Type':'video/mp4',
    'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+size
  }})
}

async function serveClip(url,request){
  let cache
  const range=request.headers.get('range')
  try{
    cache=await caches.open(current)
    const hit=await cache.match(url)
    if(hit)return {response:await partialClip(hit,range)}
  }catch{ /* CacheStorage may be unavailable in private browsing. */ }
  const response=await fetch(request)
  if(!response.headers.get('Content-Type')?.toLowerCase().startsWith('video/mp4'))return {response}
  // Cache only complete representations. Cache API rejects status 206, even
  // if the client requested the entire file via bytes=0-.
  const bytes=/^bytes 0-(\d+)\/(\d+)$/i.exec(response.headers.get('Content-Range')||'')
  const complete=response.status===200||(response.status===206&&bytes&&Number(bytes[1])+1===Number(bytes[2]))
  let saved
  if(cache && complete && !response.headers.get('Content-Encoding')){
    const copy=response.clone()
    const headers=new Headers(copy.headers)
    headers.delete('Content-Range')
    if(bytes)headers.set('Content-Length',bytes[2])
    saved=cache.put(url,new Response(copy.body,{headers})).catch(()=>{})
  }
  // Also support simple static servers that ignore a Range header.
  return {response:response.status===200 && range ? await partialClip(response,range) : response,saved}
}

self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET')return
  const url=new URL(request.url)
  if(url.origin!==location.origin)return
  url.search=''
  url.hash=''
  url.pathname=url.pathname.replace(/\/index\.html$/,'/')
  if(reelFiles.has(url.href)){
    const task=serveClip(url.href,request)
    event.respondWith(task.then(result=>result.response))
    event.waitUntil(task.then(result=>result.saved).catch(()=>{}))
    return
  }
  if(request.headers.has('range')||!urls.has(url.href))return
  event.respondWith((async()=>{
    // Always check the server for current product descriptions and prices.
    if(request.mode==='navigate'){
      try{
        const fresh=await fetch(request)
        if(fresh.status<500)return fresh
      }catch{}
    }
    const copy=await caches.match(url.href,{cacheName:current})
    return copy||fetch(request)
  })())
})
