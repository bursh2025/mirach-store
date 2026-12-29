// Shared by the page and the service worker. Page revisions must never
// invalidate an unchanged film. Only complete, verified files enter the cache.
function createClipStore(scope,clips){
 const versions=new Map(Object.entries(clips).map(([path,hash])=>[new URL(path,scope).href,hash]))
 const name='mirach-video:'+scope+':v1'
 const tag='X-Mirach-Clip'
 let opening
 async function open(){
  return opening??=caches.open(name)
 }
 async function match(url){
  if(!versions.has(url))return
  const hit=await (await open()).match(url)
  if(hit?.headers.get(tag)===versions.get(url))return hit
 }
 async function save(url,response,stage){
  if(!versions.has(url)||!response.ok||!response.headers.get('Content-Type')?.toLowerCase().startsWith('video/mp4'))return
  const data=await response.arrayBuffer()
  const digest=await crypto.subtle.digest('SHA-256',data)
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  if(hash!==versions.get(url))return
  if(stage)await stage(data,hash)
  // CacheStorage rejects status 206, including complete bytes=0- responses.
  const body=new Blob([data],{type:'video/mp4'})
  const headers={'Content-Type':body.type,'Content-Length':String(body.size),'Accept-Ranges':'bytes',[tag]:hash}
  await (await open()).put(url,new Response(body,{headers}))
  return body
 }
 async function prune(){
  const cache=await open()
  for(const key of await cache.keys()){
   if(!await match(key.url))await cache.delete(key)
  }
 }
 return {versions,open,match,save,prune}
}
