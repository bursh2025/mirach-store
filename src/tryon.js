// Coordinates are in the 200 x 267 cover grid, relative to each exact photograph.
// [neckline centre X, shoulders Y, distance to floor, garment outline]
// Keep separate paths for openings and exposed arms. New covers without an outline
// still work side by side. The customer's photograph is never exported.
function openTryOn(product) {
  const garments = {
    'claret-arrival':[100,68,190,'M80 68L93 66 96 79H109L110 67 121 71Q121 81 116 96L115 106 120 124 114 132 121 157 116 242 95 245 100 149 79 210 72 247 53 244 63 206 74 164 82 145 80 125 85 106 81 94Z'],
    'plum-garden':[100,78,339,'M71 81L83 75 101 107 116 71 130 75Q129 91 135 106L132 145 144 163 137 176 141 179 149 190 150 218 143 267H103L101 231 92 267H59Q60 196 77 147L71 120Z'],
    'graphite-suit-location':[116,75,170,'M96 79L110 73 111 88 114 88 121 73 136 77 144 106Q145 113 131 117L135 144 130 146 125 211 114 211 114 146 107 215 95 214 98 151 95 143 96 116 94 136 91 135Z'],
    'ivory-mesh-location':[101,81,172,'M85 83L94 78 100 101 107 77 118 81 117 112Q126 143 125 165L124 167 126 221 112 222 102 219 99 211 92 210 88 167 84 164Q82 140 87 121Z'],
    'emerald-fringe-daylight':[99,65,194,'M72 68L90 62 92 80 106 81 107 62 124 67Q134 110 133 138L125 138 121 98 124 139 116 176 112 211 107 247 106 252 94 252 84 219 82 195 74 144 72 143 76 111 70 144 64 142 68 104Z'],
    'ivory-jacket':[103,71,333,'M90 88Q107 92 125 90L125 71 130 73Q132 91 130 103Q121 127 129 143L140 177 139 209 146 252 116 262 70 263 64 178Q68 155 79 133L78 126Z'],
    'cocoa-maxi-location':[101,72,181,'M69 84L84 77 98 68 108 68 129 71 145 90 145 102 131 110 126 105 137 97 129 96 125 94 118 106 117 122 115 131 121 159 136 206Q128 215 115 207L72 205 73 127 79 111 76 107 85 96 87 88 78 86 82 97 75 102Z'],
    'navy-cape':[99,55,322,'M64 91Q66 66 73 62L88 55 88 74Q98 78 108 72L110 50 130 54Q162 101 167 113L151 120 131 71 131 113 122 115 126 126 117 137 121 137 128 142Q134 163 134 267H103L97 201 95 267H68L70 153 79 117 79 115 72 117 71 83 68 126 58 125Z'],
    'petrol-riverside':[109,57,204,'M104 51L116 46 125 53Q135 56 151 128L139 134 133 99 131 127 129 132 128 145 118 146 117 161 124 169 132 172 135 225 120 228 115 229 111 224 106 231 75 230 75 227 60 224 81 117 78 132 73 132 79 106Q86 85 91 67L103 56Z'],
    'coral-vest-street':[100,76,182,'M82 75L92 71 101 82 107 70 117 76 115 105 116 114 101 119 82 115ZM82 118Q99 125 117 117L119 125 114 132 116 134 122 137 123 218Q123 245 118 248L98 247 96 233 99 180 92 229 92 248 71 253 69 242 74 167 79 144 78 138Z'],
    'white-dress-daylight':[99,74,177,'M89 71Q82 85 89 87L104 75 108 69Q103 81 113 87L110 102 111 109Q93 120 106 123L114 118Q117 132 114 148Q96 156 80 147Q77 131 84 103L81 88Z'],
    'cappuccino-jumpsuit-street':[104,57,196,'M97 53L110 52 114 58Q114 65 122 73L121 91 123 104Q117 119 121 130L130 126 131 151 125 245 101 243 106 146 99 246 70 245 83 157 86 143 83 134 86 119 90 104 87 76Q97 65 96 58Z'],
    'noir-glow-street':[104,71,185,'M82 79Q84 71 94 70Q106 78 119 69L129 73 134 139 127 138 122 93 120 107Q125 140 121 155Q109 159 85 154Q76 131 91 108L89 96 78 144 71 144 81 96Z'],
    'ivory-window':[117,93,562,'M54 103Q56 92 85 91L98 88 114 110 125 150 130 86Q152 96 166 100L174 151 177 172 188 188 175 211 152 211 153 197Q127 206 93 198L76 174 68 170 63 152 51 164 44 185 18 179Q8 167 20 149L27 147Z'],
    'bordeaux-gold-street':[100,69,190,'M81 69L92 65 102 90 105 65 117 70 117 111 122 141 116 215 109 236 99 239 94 227 99 152 78 228 69 240 61 235 62 226 74 143 77 132 79 117 84 109Z'],
    'lace-matinee-street':[105,72,331,'M68 88Q71 70 81 72L96 67 117 68 135 79Q143 84 143 105L146 130 135 132 133 96 132 130Q149 163 141 192L138 267H110Q109 232 96 209L90 246 79 184Q80 156 86 139L85 100 74 125 63 123Z'],
    'cocoa-courtyard':[100,77,414,'M57 99Q59 84 66 83L83 75 88 71 108 68 113 73 137 82Q143 88 147 127L158 182 153 193 156 203 148 204 143 179 131 182 128 171Q111 181 72 178L75 199 61 203 59 195 50 193 48 170Z'],
    'noir-beret-street':[103,56,198,'M81 57L96 56 104 60 112 58 128 63 131 103 124 105 119 91 117 94 123 104 119 107 126 115Q131 139 128 148L84 150 84 111 86 89 82 127 74 127Q74 73 81 57Z'],
    'mint-dress-street':[100,68,180,'M78 70L87 65Q100 76 111 65L120 67 127 76 121 78 118 74 108 105Q101 111 116 116L123 152Q107 159 81 154L82 140Q78 127 84 101L83 76 76 78Z'],
    'bronze-suit-street':[99,65,193,'M83 76L94 64 109 62 123 66Q117 95 124 126L127 170 126 181 116 190 114 159 116 242 114 254 98 256 92 195 93 160 91 201 95 246 91 251 75 250 69 207 67 138 70 133 76 129 70 124 73 118 79 103Z']
  }
  let item = product || products[0]
  const order=[item,...products.filter(p=>p.id!==item.id)]
  const camera='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h4l2-3h6l2 3h4q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V7q0-1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg>'
  openSheet('tryon','Фотопримерка',`
    <div class="tryon" data-view="start">
      <input type="file" accept="image/*" aria-label="Фото для примерки" hidden>
      <div class="tryNav">
        <div role="group" aria-label="Вид примерки">
          <button type="button" data-layout="layer">Коллаж</button>
          <button type="button" data-layout="pair">Рядом</button>
        </div>
        <button type="button" data-pick>Сменить фото</button>
      </div>
      <div class="tryFrame">
        <button type="button" data-pick class="tryPick">${camera}<b>Выбрать фото</b><span>Лучше в полный рост</span></button>
        <img class="trySelf" alt="Моё фото" draggable="false">
        <img class="tryLook" alt="" draggable="false">
        <div class="tryMove" tabindex="0" role="group" aria-label="Перемещайте одежду пальцем или стрелками клавиатуры">
          <img alt="" draggable="false">
        </div>
      </div>
      <div class="tryAdjust">
        <button type="button" data-zoom="-.08" aria-label="Уменьшить">${icon('minus',18)}</button>
        <input type="range" min="35" max="350" value="100" step="1" aria-label="Масштаб одежды">
        <button type="button" data-zoom=".08" aria-label="Увеличить">${icon('more',18)}</button>
        <button type="button" class="tryReset">Сбросить</button>
      </div>
      <div class="tryItem">
        <a></a><button type="button" class="circle">${icon('fav',19)}</button>
      </div>
      <div class="tryRail" role="group" aria-label="Образы для примерки">
        ${order.map(p=>'<button type="button" data-outfit="'+esc(p.id)+'" aria-label="'+esc(p.name)+'">'+image(p)+'</button>').join('')}
      </div>
      <p class="tryTip" aria-live="polite"></p>
      <p class="tryPrivacy">Снимок не отправляется и не сохраняется. Посадка в коллаже условная.</p>
    </div>`)

  const host=$('.tryon',sheet), el=selector=>$(selector,host)
  const frame=el('.tryFrame'), mover=el('.tryMove'), layer=el('.tryMove img')
  const self=el('.trySelf'), picker=el('input[type=file]'), slider=el('input[type=range]')
  const pointers=new Map()
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
  const dimensions=()=>garments[item.photo]
  let url, upload=0, layout='layer', zoom=1, x=.5, y=.225
  function place(){
    if(host.dataset.view!=='layer')return
    const [neck,top,body]=dimensions()
    const width=frame.clientWidth,height=frame.clientHeight
    const scale=height*.725*zoom/body
    layer.style.transform='translate('+(x*width-neck*scale)+'px,'+(y*height-top*scale)+'px) scale('+scale+')'
    slider.value=Math.round(zoom*100)
  }
  function reset(){
    x=.5;y=.225;zoom=1
    place()
  }
  function view(){
    const available=dimensions()
    const state=host.dataset.view=url?(available?layout:'pair'):'start'
    pointers.clear()
    $$('[data-layout]',host).forEach(b=>{
      b.disabled=b.dataset.layout==='layer'&&!available
      b.setAttribute('aria-pressed',String(b.dataset.layout===state))
    })
    el('.tryTip').textContent=state==='layer'?'Перемещайте одежду пальцем. Для масштаба используйте два пальца или ползунок.':
      state==='pair'?'Выберите другой образ в ленте для сравнения.':'Сравните образ со своим фото или примерьте его в коллаже.'
    place()
  }
  function choose(p){
    item=p
    const src=base+'images/'+p.photo+'.webp'
    el('.tryLook').src=src
    el('.tryLook').alt=p.name
    const asset=dimensions()
    if(asset){
      const shape='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 267" preserveAspectRatio="none"><path fill-rule="evenodd" d="'+asset[3]+'"/></svg>'
      const mask='url("data:image/svg+xml,'+encodeURIComponent(shape)+'")'
      layer.style.webkitMaskImage=mask
      layer.style.maskImage=mask
      layer.src=src
      layer.alt=p.name
    }
    const link=el('.tryItem a')
    link.href=entry(p)
    link.innerHTML=esc(p.name)+' '+icon('ne',15)
    el('.tryItem button').dataset.fav=p.id
    $$('[data-outfit]',host).forEach(b=>b.setAttribute('aria-pressed',String(p.id===b.dataset.outfit)))
    refresh()
    view()
  }
  function magnify(target){
    zoom=clamp(target,.35,3.5)
    place()
  }
  host.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.hasAttribute('data-pick'))picker.click()
    if(b.dataset.layout){layout=b.dataset.layout;view()}
    if(b.dataset.outfit){
      choose(find(b.dataset.outfit))
      const rail=el('.tryRail')
      rail.scrollLeft=b.offsetLeft-(rail.clientWidth-b.clientWidth)/2
    }
    if(b.dataset.zoom)magnify(zoom+Number(b.dataset.zoom))
    if(b.classList.contains('tryReset'))reset()
  }
  slider.oninput=()=>magnify(slider.valueAsNumber/100)
  picker.onchange=async()=>{
    const photo=picker.files[0]
    picker.value=''
    if(!photo)return
    const token=++upload
    const next=URL.createObjectURL(photo)
    const preview=new Image()
    try{
      preview.src=next
      await preview.decode()
      if(token!==upload||!host.isConnected)return
      self.src=next
      if(url)URL.revokeObjectURL(url)
      url=next
      reset();view()
      host.parentNode.scrollTop=0
    }catch{
      if(token===upload)el('.tryTip').textContent='Не удалось открыть фото. Попробуйте JPG, PNG или WebP.'
    }finally{
      if(url!==next)URL.revokeObjectURL(next)
    }
  }

  // Keep the grab point under the finger when a second finger changes zoom.
  function gesture(){
    const [a,b]=pointers.values()
    const rect=mover.getBoundingClientRect()
    return {x:((b?(a.x+b.x)/2:a.x)-rect.left)/rect.width,
      y:((b?(a.y+b.y)/2:a.y)-rect.top)/rect.height,
      length:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1}
  }
  function move(dx,dy){
    x=clamp(dx,-.65,1.65); y=clamp(dy,-1.7,.98);place()
  }
  mover.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return
    mover.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  }
  mover.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    const prev=gesture()
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const next=gesture(), size=clamp(zoom*next.length/prev.length,.35,3.5)
    const ratio=size/zoom
    zoom=size
    move(next.x+(x-prev.x)*ratio,next.y+(y-prev.y)*ratio)
  }
  mover.onpointerup=mover.onpointercancel=mover.onlostpointercapture=e=>pointers.delete(e.pointerId)
  mover.onkeydown=e=>{
    const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
    if(dir){e.preventDefault();move(x+dir[0]*.01,y+dir[1]*.01)}
  }
  const resize=new ResizeObserver(place)
  resize.observe(frame)
  const changed=new MutationObserver(()=>{if(!sheet.contains(host))dispose()})
  changed.observe(sheet,{childList:true})
  function dispose(){
    changed.disconnect();resize.disconnect()
    sheet.removeEventListener('close',dispose)
    window.removeEventListener('pagehide',leave)
    upload++
    if(url)URL.revokeObjectURL(url)
    self.removeAttribute('src')
    host.remove()
  }
  function leave(){sheet.close();dispose()}
  sheet.addEventListener('close',dispose)
  window.addEventListener('pagehide',leave)
  choose(item)
}
