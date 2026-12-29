// The swatches and clothes rail use the shop's existing product and cart data.
;(()=>{
 const root=$('#colours'), rack=$('#wardrobe')
 if(!root||!rack)return
 const fabrics=colourGroups
 const dots=$$('[data-silk]',root)
 const preview=$('.stage',root)
 const rail=$('.rail',rack)
 const hangers=$$('[data-hanger]',rail)
 const tray=$('.tray',rack)
 const n=hangers.length
 let focus=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const figure=$('.current .figure',preview)
 const previous=$('.previous .figure',preview)
 const wave=$('.silkWave',preview)
 const canAnimate=!!preview.animate&&CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)')
 const sprite=figure.getAttribute('src')
 const pictures=new Map()
 async function decode(url){
  const img=figure.getAttribute('src')===url?figure:new Image()
  if(img!==figure)img.src=url
  if(img.decode)await img.decode()
  else if(!img.complete)await new Promise((resolve,reject)=>{
   img.onload=resolve
   img.onerror=reject
  })
  if(!img.naturalWidth)throw Error('Missing outfit')
  return url
 }
 function ready(i){
  // The first three looks share the preloaded sprite. Keep showing the
  // current look while one of the separate photographs loads.
  const url=i===3?'studio/plum.webp':i===4?'studio/coffee.webp':sprite
  if(!pictures.has(url)){
   pictures.set(url,decode(url).catch(()=>{pictures.delete(url);return null}))
  }
  return pictures.get(url)
 }
 let animations=[]
 function settle(){
  preview.classList.remove('changing')
  for(const a of animations)a.cancel()
  animations=[]
 }
 function reveal(i,auto){
  const duration=auto?960:560
  const timing={duration,easing:'cubic-bezier(.30,.20,.38,.94)',fill:'both'}
  const slide=distance=>[-distance,distance].map(y=>({transform:'translate3d(0,'+y+'%,0)'}))
  preview.classList.add('changing')
  // Each mask is 2.5 times the height of its figure. Match translations
  // in the compositor, without reading layout or running a JS frame loop.
  for(const mask of $$('.drape',preview)){
   animations.push(mask.animate(slide(25),timing),mask.firstElementChild.animate(slide(-62.5),timing))
  }
  const sweep=wave.animate(slide(62.5),timing)
  animations.push(sweep,wave.animate([
   {opacity:0},{opacity:0,offset:.17},{opacity:1,offset:.28},
   {opacity:1,offset:.78},{opacity:0,offset:.91},{opacity:0}
  ],timing),dots[i].animate([{scale:'1'},{scale:'1.13',offset:.45},{scale:'1'}],{duration,easing:'ease-out'}))
  sweep.onfinish=()=>{if(animations.includes(sweep))settle()}
 }
 let requestId=0
 async function choose(i,auto=false){
  const id=++requestId
  if(root.dataset.shade===String(i))return
  const photo=await ready(i)
  if(id!==requestId||!photo||(auto&&!introPending))return
  settle()
  previous.dataset.look=figure.dataset.look
  if(figure.getAttribute('src')!==photo)figure.src=photo
  figure.dataset.look=i
  root.dataset.shade=i
  root.style.setProperty('--accent',fabrics[i].ink)
  dots.forEach((b,index)=>b.setAttribute('aria-pressed',String(index===i)))
  const {look}=fabrics[i]
  preview.dataset.quick=look
  preview.setAttribute('aria-label','Выбрать размер · '+find(look).name)
  if(canAnimate&&!reduced.matches&&!document.hidden)reveal(i,auto)
 }
 // Only one opening cue. User input takes priority, including during decode.
 let introPending=true
 const interrupts=['pointerdown','keydown','click','scroll']
 function stopIntro(){
  introPending=false
  for(const event of interrupts)window.removeEventListener(event,stopIntro,true)
 }
 function interrupt(){
  requestId++
  stopIntro()
  settle()
 }
 if(canAnimate&&!reduced.matches&&!location.hash&&!document.hidden&&!scrollY){
  for(const event of interrupts)window.addEventListener(event,stopIntro,{capture:true,passive:true})
  ready(0).then(photo=>{
   if(!photo||!introPending)return stopIntro()
   setTimeout(async()=>{
    if(introPending&&!scrollY)await choose(2,true)
    stopIntro()
   },410)
  })
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
 window.addEventListener('pagehide',interrupt)
 reduced.addEventListener?.('change',interrupt)
 preview.addEventListener('click',interrupt)
 dots.forEach((b,i)=>{
  b.addEventListener('pointerdown',()=>ready(i),{passive:true})
  b.addEventListener('click',()=>choose(i))
 })
 rail.addEventListener('touchmove',e=>{
  if(e.cancelable&&e.touches.length===1&&e.target.closest('[data-slot="0"]'))e.preventDefault()
 },{passive:false})
 function position(next){
  focus=(next+n)%n
  for(const [i,b] of hangers.entries()){
   const delta=(i-focus+n)%n
   b.dataset.slot=delta>n/2?delta-n:delta
   b.tabIndex=delta===0?0:-1
   b.setAttribute('aria-hidden',String(delta!==0))
  }
  const item=find(hangers[focus].dataset.hanger)
  const link=$('[data-current-item]',rack)
  link.href=entry(item)
  link.innerHTML=esc(item.name)+' '+icon('ne',15)
  $('[data-rail-price]',rack).textContent=cash(item.price)
  const watch=$('[data-rail-watch]',rack)
  watch.hidden=!item.clip
  watch.dataset.cinema=item.id
  $('[data-rail-pick]',tray).setAttribute('aria-label','На примерку · '+item.name)
 }
 function pick(){
  const id=hangers[focus].dataset.hanger
  quick(id,'')
  const add=$('[data-add]',sheet)
  add.dataset.railAdd=''
  add.innerHTML='На примерку '+icon('more',18)
 }
 // Only the active piece moves down to the tray. Neighbours slide along the rail.
 $('.prevItem',rack).onclick=()=>position(focus-1)
 $('.nextItem',rack).onclick=()=>position(focus+1)
 $('[data-rail-pick]',tray).onclick=pick
 rail.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  position(focus+(e.key==='ArrowLeft'?-1:1))
  hangers[focus].focus({preventScroll:true})
 })
 let move=null, skip=0
 rail.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-hanger]')
  if(!b||!e.isPrimary||e.button!==0)return
  move={id:e.pointerId,x:e.clientX,y:e.clientY,b}
  skip=0
  b.setPointerCapture(e.pointerId)
 })
 rail.addEventListener('pointermove',e=>{
  if(!move||move.id!==e.pointerId)return
  const dx=e.clientX-move.x,dy=e.clientY-move.y
  if(!move.moved&&Math.hypot(dx,dy)<10)return
  move.moved=true
  const target=tray.getBoundingClientRect()
  move.drop=e.clientX>=target.left&&e.clientX<=target.right&&e.clientY>=target.top&&e.clientY<=target.bottom
  if(!move.ghost&&move.b===hangers[focus]&&(move.drop||dy>22&&dy>Math.abs(dx))){
    const ghost=move.ghost=$('img',move.b).cloneNode()
    ghost.className='ghostGarment'
    document.body.append(ghost)
    rack.classList.add('dragGarment')
  }
  if(move.ghost){
   move.ghost.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0) translate(-50%,-55%)'
   tray.classList.toggle('canDrop',move.drop)
  }else rail.style.setProperty('--glide',Math.max(-80,Math.min(80,dx*.68))+'px')
 })
 function finish(e){
  if(!move||move.id!==e.pointerId)return
  const {ghost,drop,x,moved}=move
  move=null
  rail.style.removeProperty('--glide')
  ghost?.remove()
  rack.classList.remove('dragGarment')
  tray.classList.remove('canDrop')
  if(!moved)return
  skip=performance.now()+500
  if(e.type!=='pointerup')return
  if(drop&&ghost)pick()
  else if(Math.abs(e.clientX-x)>32)position(focus+(e.clientX<x?1:-1))
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(type,finish)
 hangers.forEach((b,i)=>b.addEventListener('click',e=>{
  if(e.detail&&performance.now()<skip)return
  i===focus?pick():position(i)
 }))
 let snapshot
 function sync(){
  const contents=JSON.stringify(cart)
  if(contents===snapshot)return
  snapshot=contents
  const count=cart.reduce((sum,r)=>sum+r.qty,0)
  const ending={one:'вещь',few:'вещи',many:'вещей'}[new Intl.PluralRules('ru').select(count)]
  $('[data-tray-total]',tray).textContent=count+' '+ending
  $('[data-rail-order] span',tray).textContent=count?'Доставка с примеркой':'Выбрать размер'
  const rows=$('[data-rail-items]',tray)
  rows.innerHTML=cart.map(({id,size,qty},i)=>{
   const p=find(id)
   return '<div class="railTile"><a href="'+entry(p)+'" aria-label="'+esc(p.name)+' · '+size+'">'+image(p)+'<span>'+size+(qty>1?' × '+qty:'')+'</span></a>'+
    '<button data-rail-remove="'+i+'" aria-label="Убрать · '+esc(p.name)+' · '+size+'">'+icon('x',15)+'</button></div>'
  }).join('')
  const line=rows.parentElement
  line.scrollLeft=line.scrollWidth
 }
 tray.addEventListener('click',e=>{
  const remove=e.target.closest('[data-rail-remove]')
  if(remove){
   const index=Number(remove.dataset.railRemove)
   if(--cart[index].qty<=0)cart.splice(index,1)
   write('cart',cart)
   refresh()
  }
 })
 $('[data-rail-order]',tray).onclick=()=>{
  if(cart.length)request('home')
  else pick()
 }
 const note=$('.railHint',rack),instruction=note.textContent
 let reminder
 document.addEventListener('mirach:fitted',({detail})=>{
  // The dialog can receive focus while the previous anchor scroll is in flight.
  // Bring the hanger and newly selected size back into view together.
  const bottom=$('[data-rail-order]',tray).getBoundingClientRect().bottom
  const dock=$('.dock').getBoundingClientRect()
  const top=rack.getBoundingClientRect().top
  const offset=Math.max(0,bottom-top-(dock.height?dock.top:innerHeight)+6)
  window.scrollTo({top:window.scrollY+top+offset,behavior:'instant'})
  clearTimeout(reminder)
  note.textContent='На примерке · '+find(detail.id).name+' · '+detail.size
  reminder=setTimeout(()=>{note.textContent=instruction},2000)
 })
 document.addEventListener('mirach:cart',sync)
 sync()
 position(0)
})()
