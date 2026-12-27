const revision="f41d17d52b093b416218"
const assets=["./catalog/bordeaux-gold/","./catalog/bronze-suit/","./catalog/cappuccino-jumpsuit/","./catalog/category/bluzy-i-rubashki/","./catalog/category/kombinezony/","./catalog/category/komplekty/","./catalog/category/kostyumy/","./catalog/category/platya/","./catalog/category/zhakety/","./catalog/claret-vest/","./catalog/cocoa-courtyard/","./catalog/cocoa-maxi/","./catalog/coral-vest/","./catalog/emerald-fringe/","./catalog/graphite-suit/","./catalog/","./catalog/ivory-mesh/","./catalog/ivory-set/","./catalog/ivory-shirt/","./catalog/lace-matinee/","./catalog/mint-dress/","./catalog/navy-cape/","./catalog/noir-beret/","./catalog/noir-glow/","./catalog/plum-fringe/","./catalog/teal-scarf/","./catalog/white-dress/","./fonts/cormorant-garamond-cyrillic-wght-italic.woff2","./fonts/cormorant-garamond-cyrillic-wght-normal.woff2","./fonts/cormorant-garamond-latin-wght-italic.woff2","./fonts/cormorant-garamond-latin-wght-normal.woff2","./fonts/manrope-cyrillic-wght-normal.woff2","./fonts/manrope-latin-wght-normal.woff2","./icons/apple-touch-icon.png","./icons/mirach-192.png","./icons/mirach-512.png","./icons/mirach-masked.png","./icons/mirach.svg","./images/bordeaux-gold-street.webp","./images/boutique-01.webp","./images/boutique-02.webp","./images/boutique-03.webp","./images/boutique-mirror.webp","./images/boutique-tailoring.webp","./images/bronze-suit-street.webp","./images/cappuccino-jumpsuit-street.webp","./images/claret-arrival.webp","./images/claret-styling-evening-model.webp","./images/claret-styling-meeting-model.webp","./images/claret-vest-studio-1.webp","./images/claret-vest-studio-2.webp","./images/claret-vest-studio-3.webp","./images/cocoa-courtyard.webp","./images/cocoa-maxi-location.webp","./images/coral-vest-street.webp","./images/cover-cream.webp","./images/cover-petrol.webp","./images/cover-wine.webp","./images/emerald-fringe-daylight.webp","./images/fabric-shirt.webp","./images/galileo-floor.svg","./images/graphite-suit-location.webp","./images/home-fitting.webp","./images/ivory-jacket.webp","./images/ivory-mesh-location.webp","./images/ivory-set-studio.webp","./images/ivory-shirt-portrait-1.webp","./images/ivory-shirt-portrait-2.webp","./images/ivory-shirt-studio-3.webp","./images/ivory-styling-daylight-day.webp","./images/ivory-styling-evening-smile.webp","./images/ivory-styling-window-gaze.webp","./images/ivory-window.webp","./images/lace-matinee-street.webp","./images/lace-matinee.webp","./images/mi-ra-ch.webp","./images/mint-dress-street.webp","./images/navy-cape-studio.webp","./images/navy-cape.webp","./images/noir-beret-street.webp","./images/noir-beret-studio-1.webp","./images/noir-beret-studio-2.webp","./images/noir-beret-studio-3.webp","./images/noir-glow-street.webp","./images/petrol-riverside.webp","./images/petrol-styling-day-model.webp","./images/petrol-styling-evening-model.webp","./images/plum-fringe-portrait-1.webp","./images/plum-fringe-portrait-2.webp","./images/plum-fringe-studio-3.webp","./images/plum-garden.webp","./images/runway-light-mobile.webp","./images/runway-light-wide.webp","./images/teal-scarf-studio-1.webp","./images/teal-scarf-studio-2.webp","./images/teal-scarf-studio-3.webp","./images/white-dress-daylight.webp","./","./journal/bryuchnyy-kostyum/","./journal/chto-nadet-na-svadbu/","./journal/gde-kupit-v-minske/","./journal/","./journal/kombinezon/","./journal/ofisnaya-kapsula/","./journal/plate-na-vypusknoy/","./journal/razmer-44-48/","./journal/s-chem-nosit-zhilet/","./journal/vinnyy-tsvet/","./journal/yubka-maksi/","./manifest.webmanifest","./premiere/plinth.webp","./premiere/runway.webp","./premiere/stars.webp"]
const clips=["./videos/bordeaux-gold.mp4","./videos/bronze-suit.mp4","./videos/cappuccino-jumpsuit.mp4","./videos/claret-vest.mp4","./videos/cocoa-courtyard.mp4","./videos/cocoa-maxi.mp4","./videos/coral-vest.mp4","./videos/emerald-fringe.mp4","./videos/graphite-suit.mp4","./videos/ivory-mesh.mp4","./videos/ivory-shirt.mp4","./videos/lace-matinee.mp4","./videos/mint-dress.mp4","./videos/navy-cape.mp4","./videos/noir-beret.mp4","./videos/noir-glow.mp4","./videos/plum-fringe.mp4","./videos/teal-scarf.mp4","./videos/white-dress.mp4"]
// finish-static.mjs prepends revision and assets from the compiled shop.
const prefix = 'mirach-couture:'+self.registration.scope+':'
const current = prefix+revision
const urls = new Set(assets.map(path=>new URL(path,self.registration.scope).href))

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(current)
    await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})))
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

// Fetch the short, silent local files only on demand. A saved full response
// also serves Safari's byte range probes and subsequent offline playback.
const reelFiles=new Set(clips.map(path=>new URL(path,self.registration.scope).href))
const loading=new Map()
async function loadClip(url){
  const cache=await caches.open(current)
  const hit=await cache.match(url)
  if(hit)return hit
  // The same file name can point to a new edit after a shop update.
  const response=await fetch(url,{cache:'reload'})
  if(response.status===200 && response.headers.get('Content-Type')?.startsWith('video/')){
    try{await cache.put(url,response.clone())}catch{}
  }
  return response
}
async function clipResponse(url,request){
  if(!loading.has(url)){
    loading.set(url,loadClip(url).finally(()=>loading.delete(url)))
  }
  const whole=(await loading.get(url)).clone()
  const range=request.headers.get('range')
  if(!range||whole.status!==200)return whole
  const match=range.match(/^bytes=(\d*)-(\d*)$/i)
  if(!match||(!match[1]&&!match[2]))return whole
  const file=await whole.blob()
  const start=match[1]?Number(match[1]):Math.max(0,file.size-Number(match[2]))
  const end=match[1]&&match[2]?Math.min(Number(match[2]),file.size-1):file.size-1
  if(start>end||start>=file.size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+file.size}})
  return new Response(file.slice(start,end+1),{status:206,headers:{
    'Accept-Ranges':'bytes','Content-Type':'video/mp4',
    'Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+file.size
  }})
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
    event.respondWith(clipResponse(url.href,request))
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
