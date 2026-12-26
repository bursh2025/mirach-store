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
