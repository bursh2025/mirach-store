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
