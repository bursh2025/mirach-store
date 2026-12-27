// The swatches and clothes rail use the shop's existing product and cart data.
;(()=>{
 const root=$('#colours'), rack=$('#wardrobe')
 if(!root||!rack)return
 const fabrics=colourGroups
 const dots=$$('[data-silk]',root)
 const hint=$('[data-pair]',root)
 const cloth=$('.silks',root)
 const preview=$('.stage',root)
 const capsule=$('.capsuleBand')
 const rail=$('.rail',rack)
 const hangers=$$('[data-hanger]',rail)
 const tray=$('.tray',rack)
 const n=hangers.length
 let focus=0, selected=[2], drag=null
 const names=()=>selected.map(i=>fabrics[i].name).join(' + ')
 function updateTones(){
  const primary=selected.at(-1), secondary=selected[0]
  const {look,ink}=fabrics[primary]
  const product=find(look)
  dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(selected.includes(i))))
  root.style.setProperty('--tone',ink)
  root.style.setProperty('--echo',fabrics[secondary].ink)
  root.dataset.shade=primary
  preview.dataset.quick=look
  preview.setAttribute('aria-label','Выбрать размер · '+product.name)
  const film=$('[data-first-film]')
  film.dataset.cinema=product.clip?look:fabrics[primary].items.find(id=>find(id).clip)
  hint.textContent=selected.length===2?names():'Добавьте второй оттенок'
  document.body.style.setProperty('--show-colour',ink)
  if(document.body.classList.contains('onStage'))$('meta[name="theme-color"]').content=ink
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('.mannequin',root).animate?.([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'})
 }
 function toggle(i){
  if(selected.includes(i))selected=selected.length===2?selected.filter(j=>j!==i):selected
  else selected=[selected.at(-1),i]
  updateTones()
 }
 // A browser fling after a fast drag can consume the next tap on Android.
 for(const area of [cloth,rail])area.addEventListener('touchmove',e=>{
  if(e.cancelable&&e.touches.length===1&&e.target.closest('[data-silk],[data-slot="0"]'))e.preventDefault()
 },{passive:false})
 let ignoreClick=0
 cloth.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-silk]')
  if(!b||!e.isPrimary||e.button!==0)return
  ignoreClick=0
  drag={b,id:e.pointerId,x:e.clientX,y:e.clientY}
  b.setPointerCapture?.(e.pointerId)
 })
 cloth.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<8)return
  drag.moved=true
  drag.b.classList.add('carried')
  drag.b.style.transform='translate('+dx+'px,'+dy+'px)'
  drag.over=dots.find(b=>{
   const r=b.getBoundingClientRect()
   return b!==drag.b&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top-24&&e.clientY<=r.bottom+24
  })
  for(const b of dots)b.classList.toggle('overSilk',drag.over===b)
 })
 function settle(e){
  if(!drag||drag.id!==e.pointerId)return
  const {b,over,moved}=drag
  drag=null
  b.style.transform=''
  b.classList.remove('carried')
  dots.forEach(d=>d.classList.remove('overSilk'))
  if(moved){
   ignoreClick=performance.now()+500
   if(over&&e.type==='pointerup'){
    selected=[+b.dataset.silk,+over.dataset.silk]
    updateTones()
   }
  }
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])cloth.addEventListener(type,settle)
 dots.forEach((b,i)=>b.addEventListener('click',e=>{
  if(!e.detail||performance.now()>=ignoreClick)toggle(i)
 }))
 $('[data-reset-capsule]').onclick=()=>filterCollection()
 $('[data-capsule]').addEventListener('click',()=>{
  if(selected.length===1){
   selected=[selected[0]===1?2:1,selected[0]]
   updateTones()
  }
  const ids=selected.flatMap(i=>fabrics[i].items)
  const main=fabrics[selected.at(-1)]
  filterCollection('Все',-1,ids)
  const grid=$('[data-collection]')
  for(const i of selected)grid.prepend($('[data-id="'+fabrics[i].look+'"]',grid))
  document.body.style.setProperty('--ink',main.ink)
  document.body.style.setProperty('--bloom',main.bloom)
  $('[data-cat="Все"]').setAttribute('aria-pressed','false')
  $('[data-heading]').textContent='Капсула'
  $('[data-capsule-name]').textContent=names()
  capsule.hidden=false
  hero.classList.add('inCapsule')
  const highlight=$('[data-first-film]').dataset.cinema
  $('.motionGuide [data-cinema]').dataset.cinema=highlight
  const nearby=hangers.findIndex(b=>main.items.includes(b.dataset.hanger))
  if(nearby>=0)position(nearby)
  hero.scrollIntoView({block:'start'})
 })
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
