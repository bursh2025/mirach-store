// © OpenStreetMap contributors. Derived database minsk.json under ODbL 1.0.
// https://www.openstreetmap.org/copyright · https://opendatacommons.org/licenses/odbl/1-0/
// Usage: node tools/prepare-minsk.mjs tmp/minsk-geo.json tmp/minsk-places.json
// Overpass queries used for the 2026-12-29 snapshot:
// [out:json][timeout:35][bbox:53.80,27.37,54.015,27.76];(rel[boundary=administrative][admin_level~"^(8|9|10)$"];way[waterway=river];way[highway~"^(trunk|motorway|primary|secondary)$"];node[railway=station][station=subway];);out geom;
// [out:json][timeout:40][bbox:53.79,27.37,53.98,27.85];(way[building=office];way[office][building];way[building][name~"БЦ |Бизнес-центр|Бізнес-цэнтр|Бізнэс-цэнтр",i];);out tags center;(way[natural=water][name];way[leisure=park][name];);out geom;
// The office metric deliberately counts only building=office ways with
// a centre in a district. No employee totals, occupant names or contacts.
import fs from 'node:fs'
const [city,places]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f,'utf8')))
const osm=city.elements
const xy=p=>[(p.lon-27.35)*2110,(53.99-p.lat)*3580]
const round=a=>a.map(Math.round)
const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1]
function merge(parts){
 const result=[]
 while(parts.length){
  let a=parts.pop()
  while(!equal(a[0],a.at(-1))){
   const idx=parts.findIndex(b=>equal(b[0],a.at(-1))||equal(b.at(-1),a.at(-1)))
   if(idx<0)throw Error('Missing boundary')
   const [b]=parts.splice(idx,1)
   if(!equal(b[0],a.at(-1)))b.reverse()
   a=a.concat(b.slice(1))
  }
  result.push(a)
 }
 return result
}
function inside([x,y],rings){
 let value=false
 for(const ring of rings)for(let i=1;i<ring.length;i++){
  const [a,b]=ring[i-1],[c,d]=ring[i]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)value=!value
 }
 return value
}
function simplify(p,t){
 if(p.length<3)return p
 const [x,y]=p[0],dx=p.at(-1)[0]-x,dy=p.at(-1)[1]-y
 let best=t,k=0
 for(let i=1;i<p.length-1;i++){
  const u=p[i][0]-x,v=p[i][1]-y
  const w=Math.min(1,Math.max(0,(u*dx+v*dy)/(dx*dx+dy*dy||1)))
  const dist=Math.hypot(u-dx*w,v-dy*w)
  if(dist>best){best=dist;k=i}
 }
 return k?[...simplify(p.slice(0,k+1),t).slice(0,-1),...simplify(p.slice(k),t)]:[p[0],p.at(-1)]
}
function path(points,t=1){
 const p=simplify(points,t).map(round).filter((a,i,r)=>!i||!equal(a,r[i-1]))
 return p.length>1?'M'+p.map(a=>a.join(' ')).join('L'):''
}
const regions=osm.filter(x=>x.type==='relation'&&x.tags.admin_level==='9')
const areas=regions.map(r=>{
 const edges=r.members.filter(m=>m.role==='outer'||m.role==='inner').map(m=>m.geometry.map(xy))
 const rings=merge(edges)
 return {id:r.id,name:r.tags['name:ru'].split(' ')[0],rings,
  path:rings.filter(a=>a.some(p=>p[0]<1090)).map(a=>path(a,.64)).filter(Boolean).map(s=>s+'Z').join(''),
  points:[],stations:[]}
})
const offices=places.elements.filter(p=>p.center&&p.tags.building==='office')
const stops=osm.filter(p=>p.type==='node'&&p.tags.station==='subway')
for(const p of offices)areas.find(a=>inside(xy(p.center),a.rings))?.points.push(round(xy(p.center)))
for(const p of stops)areas.find(a=>inside(xy(p),a.rings))?.stations.push(p.tags['name:ru'])
const metro=['1','2','3'].map(d=>stops.filter(x=>x.tags.ref.startsWith(d)).sort((a,b)=>a.tags.ref-b.tags.ref||a.lat-b.lat).map(x=>round(xy(x))))
const roads=osm.filter(o=>o.type==='way'&&o.tags.highway)
const lines=items=>items.map(w=>path(w.geometry.filter(Boolean).map(xy),1.4)).join('')
const data={credit:"© OpenStreetMap contributors, ODbL 1.0",date:city.osm3s.timestamp_osm_base,
 districts:areas.map(({rings,...a})=>a),metro,
 roads:lines(roads.filter(o=>o.tags.highway==='secondary')),
 main:lines(roads.filter(o=>o.tags.highway!=='secondary')),
 river:lines(osm.filter(w=>w.tags?.waterway==='river'&&w.tags.name==='Свіслач')),
 water:lines(places.elements.filter(w=>w.geometry&&w.tags.natural==='water')),
 trees:lines(places.elements.filter(w=>w.geometry&&w.tags.leisure==='park'))}
if(data.districts.length!==9||areas.reduce((s,d)=>s+d.stations.length,0)!==stops.length)throw Error('Check district coverage')
fs.writeFileSync('src/marketing/minsk.json',JSON.stringify(data)+'\n')
console.table(data.districts.map(a=>({area:a.name,offices:a.points.length,metro:a.stations.length})))
