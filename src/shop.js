(()=>{
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)]
const {isDemo,products,sizes,sizeGuide,base,currency,provisional,icons,brand,palettes}=JSON.parse($('#data').textContent)
const find=id=>products.find(p=>p.id===id)
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
const file=location.protocol==='file:'
function makeLocal(){
 if(file) $$('a[href]').forEach(a=>{if(a.protocol==='file:'&&a.pathname.endsWith('/'))a.pathname+='index.html'})
}
makeLocal()
const entry=p=>base+p.url+(file?'index.html':'')
const sheet=$('#drawer'), hero=$('#hero'), toast=$('#toast')
const colourGroups=hero?JSON.parse($('#fabrics').textContent):palettes
const icon=(name,size=21)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
const cash=n=>n.toLocaleString('ru-BY',{maximumFractionDigits:2})+' '+currency
const button=(act,body,cls='',lbl='')=>'<button data-go="'+esc(act)+'" class="'+cls+'"'+(lbl?' aria-label="'+esc(lbl)+'"':'')+'>'+body+'</button>'
const image=p=>'<img alt="" src="'+base+'images/'+p.photo+'.webp" width="64" height="82"/>'
let notice, tone=-1, slideX, slideY,pullY, mode='', last='', query=''
const read=(k)=>{try{return JSON.parse(localStorage.getItem('mirach1:'+k)||'[]')}catch{return []}}
const write=(k,val)=>{try{localStorage.setItem('mirach1:'+k,JSON.stringify(val))}catch{}}
let saved=new Set(),cart=[]
function restore(){
 const f=read('saved'),c=read('cart')
 saved=new Set(Array.isArray(f)?f.filter(id=>find(id)):[])
 cart=Array.isArray(c)?c.filter(r=>r&&find(r.id)&&sizes.includes(r.size)&&Number.isInteger(r.qty)&&r.qty>0&&r.qty<=25):[]
 refresh()
}
function refresh(){
 $$('[data-fit-label]').forEach(label=>{
  label.textContent=cart.length?(isDemo?'Открыть примерочную':'Оформить примерку дома'):'Выбрать вещи для примерки'
 })
 $$('[data-fav]').forEach(btn=>{const on=saved.has(btn.dataset.fav);btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',(on?'Убрать из избранного · ':'Сохранить · ')+find(btn.dataset.fav).name)})
 document.dispatchEvent(new Event('mirach:cart'))
 $$('[data-count]').forEach(v=>v.textContent=(v.dataset.count==='bag'?cart.reduce((n,r)=>n+r.qty,0):saved.size)||'')
}
restore()
addEventListener('pageshow',restore)
addEventListener('storage',restore)
function feedback(text){
 const t=sheet.open?$('#feedback'):toast;if(!t)return;t.textContent=text;t.classList.add('visible');clearTimeout(notice)
 notice=setTimeout(()=>{t.classList.remove('visible');t.textContent=''},1950)
}
function filterCollection(category='Все',i=-1,selection=null){
 if(hero?.classList.contains('inCapsule')){
  const grid=$('[data-collection]')
  for(const p of products)grid.append($('[data-id="'+p.id+'"]',grid))
 }
 const palette=colourGroups[i]
 tone=i
 const ids=palette?.items||selection
 const cards=$$('[data-collection] .card')
 let count=0
 for(const card of cards){
  card.hidden=ids?!ids.includes(card.dataset.id):category!=='Все'&&category!==card.dataset.category
  if(!card.hidden)count++
 }
 $$('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(!palette&&b.dataset.cat===category)))
 if(!hero)return
 const firstVideo=$('[data-collection] .card:not([hidden]) [data-clip]')
 const strip=$('.motionGuide [data-cinema]')
 strip.hidden=!firstVideo
 if(firstVideo)strip.dataset.cinema=firstVideo.closest('.card').dataset.id
 $('[data-heading]',hero).textContent='Коллекция'
 $('.capsuleBand').hidden=true
 hero.classList.remove('inCapsule')
 document.body.style.setProperty('--ink',palette?.ink||'')
 document.body.style.setProperty('--bloom',palette?.bloom||'')
 $('[data-title]',hero).textContent=palette?.name||'Цвет дня'
 $('[data-total]',hero).textContent=count
 $$('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.tone===tone)))
 if(palette||category==='Все')$('.filters').scrollLeft=0
}
if(hero){
 const runway=$('.runway')
 const updateDock=()=>{
  const onStage=runway.getBoundingClientRect().bottom>=innerHeight-105
  if(onStage===document.body.classList.contains('onStage'))return
  document.body.classList.toggle('onStage',onStage)
  $('meta[name="theme-color"]').content=onStage?document.body.style.getPropertyValue('--show-colour')||'#001c18':'#fffaf4'
 }
 updateDock()
 addEventListener('scroll',updateDock,{passive:true})
 addEventListener('resize',updateDock)
 hero.addEventListener('touchstart',e=>{slideX=e.touches[0].clientX;slideY=e.touches[0].clientY},{passive:true})
 hero.addEventListener('touchend',e=>{const x=e.changedTouches[0].clientX-slideX,y=e.changedTouches[0].clientY-slideY;if(Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.6)filterCollection('Все',(tone+1+(x<0?1:-1)+colourGroups.length+1)%(colourGroups.length+1)-1)},{passive:true})
}
if($('.track')){
 const track=$('.track')
 track.addEventListener('scroll',()=>{
  const current=Math.round(track.scrollLeft/track.clientWidth)
  $$('[data-frame]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.frame===current)))
 },{passive:true})
}
function openSheet(type,title,html,back=''){
 mode=type
 sheet.dataset.panel=type
 sheet.innerHTML='<div class="grip"></div><div class="panelHead">'+(back?button(back,icon('prev'),'circle','Назад'):'')+'<h2 id="sheetTitle">'+esc(title)+'</h2>'+button('close',icon('x'),'circle','Закрыть')+'</div><div class="panelBody">'+html+'</div><div id="feedback" role="status"></div>'
 if(!sheet.open){sheet.showModal();document.body.classList.add('locked')}
 sheet.scrollTop=0;refresh()
}
sheet.addEventListener('close',()=>{
 if(sheet.open)return
 if(mode==='deliveryInfo'||mode==='boutiqueInfo')sheet.replaceChildren()
 mode='';document.body.classList.remove('locked')
})
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right||e.clientY>r.bottom)sheet.close()}})
sheet.addEventListener('touchstart',e=>{pullY=e.target.closest('.grip,.panelHead')?e.touches[0].clientY:null},{passive:true})
// A fast drag on the handle must not start a fling that consumes the next tap.
sheet.addEventListener('touchmove',e=>{
 if(pullY!==null&&e.touches.length===1&&e.touches[0].clientY-pullY>8&&e.cancelable)e.preventDefault()
},{passive:false})
sheet.addEventListener('touchend',e=>{if(pullY!==null&&e.changedTouches[0].clientY-pullY>55)sheet.close()},{passive:true})
const btnClose=(act,label)=>button(act,icon('x',18),'circle',label)
function mini(p,removable=false){
 return '<div class="mini"><a href="'+entry(p)+'">'+image(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc(p.color)+'</small>'+cash(p.price)+'</span></a>'+
 (removable?btnClose('discard:'+p.id,'Убрать из избранного'):'')+button('quick:'+p.id,icon('more'),'circle','Выбрать размер · '+p.name)+'</div>'
}
function listing(ids){
 return ids.map(p=>mini(p)).join('')||'<p class="empty">Ничего не нашли. Попробуйте другое название или цвет.</p>'
}
function quick(id,back){
 const p=find(id);last=back??(sheet.open?mode:'')
 openSheet('quick',p.name,'<div class="mini summary"><a href="'+entry(p)+'">'+image(p)+'<span><b>'+cash(p.price)+'</b><small>'+esc(p.color)+'</small>Карточка модели ↗</span></a></div>'+
 '<div class="quickTools">'+button('guide:'+p.id,icon('ruler',16)+'Размеры','measureAction')+button('tryon:'+p.id,icon('camera',16)+'Фотопримерка','measureAction')+'</div>'+
 '<div class="sizes" role="group" aria-label="Размер">'+sizes.map(n=>'<button data-size="'+n+'" aria-pressed="false">'+n+'</button>').join('')+'</div>'+
 '<button data-add="'+p.id+'" class="cta">В корзину '+icon('bag',18)+'</button><div class="note">'+(provisional?'Цена предварительная. ':'')+'Наличие размера уточните в бутике.</div>',last)
}
/*EXTENSIONS*/
function catalogMenu(){
 const home=hero?'':base+(file?'index.html':'')
 const section=(id,title,symbol)=>'<a class="menuRow" data-visit href="'+home+'#'+id+'">'+title+' '+icon(symbol)+'</a>'
 const collection=hero?'#selection':base+'catalog/'+(file?'index.html':'')
 const categories=[...new Set(products.map(p=>p.category))]
 return button('stylist','Подобрать образ '+icon('stylist'),'menuRow styleRow')+
  button('bag','Моя примерочная '+icon('bag'),'menuRow')+
  (document.body.classList.contains('productPage')?button('saved','Избранное '+icon('fav'),'menuRow'):'')+
  '<a class="menuRow" data-visit href="'+collection+'">Все модели '+icon('ne')+'</a>'+
  section('wardrobe','Бутик у вас дома','next')+
  section('delivery','Доставка с примеркой','next')+
  section('boutique','Карта бутика','location')+
  categories.map(c=>button('group:'+c,c+icon('next'),'menuRow')).join('')+
  '<a href="'+base+'journal/'+(file?'index.html':'')+'" class="menuRow" data-visit>Журнал о стиле '+icon('next')+'</a>'
}
function go(code){
 const [act,arg]=code.split(':')
 switch(act){
 case 'close':sheet.close();break
 case 'stylist':openStylist();break
 case 'tryon':openTryOn(find(arg));break
 case 'guide':openGuide(find(arg));break
 case 'backQuick':quick(arg,guideOrigin);break
 case 'catalog':openSheet('catalog','Каталог',catalogMenu());break
 case 'deliveryInfo':{
  const service=$('#delivery')
  const details=$('.deliveryVisual',service).outerHTML+$('.deliverySteps',service).outerHTML
  openSheet('deliveryInfo','Доставка с примеркой',
   '<div class="deliveryConditions">'+details+'</div>'+$('.deliveryAction',service).outerHTML)
  break}
 case 'boutiqueInfo':{
  const shop=$('#boutique').cloneNode(true)
  $('#boutiqueTitle',shop).outerHTML='<strong>'+esc(brand.mall)+'</strong>'
  const links=$('.floorLinks',shop)
  links.remove()
  openSheet('boutiqueInfo','Карта бутика','<div class="boutiqueDetails">'+shop.innerHTML+'</div>'+links.outerHTML)
  break}
 case 'group':openSheet(code,arg,listing(products.filter(p=>p.category===arg)),'catalog');break
 case 'search':{
 openSheet('search','Поиск','<input id="query" type="search" placeholder="Название, цвет или категория" aria-label="Поиск по коллекции"><section id="hits"></section>')
 const q=$('#query')
 q.value=query
 const show=()=>{query=q.value;const norm=s=>s.toLowerCase().replaceAll('ё','е');$('#hits').innerHTML=listing(products.filter(p=>norm([p.name,p.color,p.category].join(' ')).includes(norm(query.trim()))))}
 q.oninput=show;show();q.focus();break}
 case 'discard':saved.delete(arg);write('saved',[...saved]);refresh();go('saved');break
 case 'saved':openSheet('saved','Избранное',saved.size?[...saved].map(id=>mini(find(id),true)).join(''):'<p class="empty">Нажмите на сердце рядом с моделью, чтобы сохранить её здесь.</p>'+button('catalog','Посмотреть коллекцию '+icon('next'),'cta'));break
 case 'quick':quick(arg);break
 case 'moreFit':{
  sheet.close()
  const section=$('#selection')
  const rect=section.getBoundingClientRect()
  if(rect.bottom<innerHeight*.45||rect.top>innerHeight*.55)section.scrollIntoView()
  break}
 case 'bag':basket();break
 case 'plus':case 'minus':{
 const row=cart[+arg];if(act==='plus'&&row.qty===25)return
 row.qty+=act==='plus'?1:-1;if(!row.qty)cart.splice(+arg,1)
 write('cart',cart);refresh();basket();break}
 case 'request':request();break
 case 'copy':{const field=$('#message')
 const ok=()=>{const copy=$('[data-go="copy"]');if(copy)copy.textContent='Скопировано ✓'}
 const old=()=>{
   if(!field.isConnected)return
   const preview=field.closest('details'),opened=preview.open
   preview.open=true
   field.focus({preventScroll:true});field.select()
   try{if(document.execCommand('copy')){preview.open=opened;ok();return}}catch{}
   field.scrollIntoView({block:'nearest'});feedback('Скопируйте выделенный текст')
 }
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(field.value).then(ok,old);else old();break}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return
 const d=b.dataset
 if('visit' in d)sheet.close()
 if(d.go==='homeFit'){
  if(cart.length){
   e.preventDefault()
   request('home')
   return
  }
  draft.type='home'
  if(sheet.open)sheet.close()
 }
 if('top' in d){e.preventDefault();scrollTo({top:0,behavior:'smooth'})}
 if('tone' in d)filterCollection('Все',tone===+d.tone?-1:+d.tone)
 if(hero&&b.matches('a[href="#selection"]'))filterCollection()
 if('frame' in d){const g=$('.track');g.scrollTo({left:g.clientWidth*Number(d.frame),behavior:'smooth'})}
 if(d.cat)filterCollection(d.cat,-1,d.items?.split(' '))
 if(d.fav){const id=d.fav;if(saved.has(id))saved.delete(id);else saved.add(id);write('saved',[...saved]);refresh();feedback(saved.has(id)?'В избранном':'Убрано из избранного')}
 if(d.quick)quick(d.quick)
 if(d.size){$$('[data-size]',b.parentNode).forEach(s=>s.setAttribute('aria-pressed',String(s===b)))}
 if(d.add){
 const pick=$('[data-size][aria-pressed=true]',b.parentNode)
 if(!pick){feedback('Выберите размер');return}
 const id=d.add,size=Number(pick.dataset.size)
 const row=cart.find(r=>r.id===id&&r.size===size)
 if(row)row.qty=Math.min(25,row.qty+1);else cart.push({id,size,qty:1})
 write('cart',cart);refresh()
 if('railAdd' in d){
  draft.type='home'
  sheet.close()
  document.dispatchEvent(new CustomEvent('mirach:fitted',{detail:{id,size}}))
 }else basket()
 }
 if(d.go)go(d.go)
})
})()
