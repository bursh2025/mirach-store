// In-browser fitting and purchase requests. Only an explicit user action shares a draft.
let guideOrigin = ''
function openGuide(p){
 const fromQuick=mode==='quick'&&sheet.open
 guideOrigin=fromQuick?last:''
 const exact=p.fit.measurements
 const guide=sizeGuide.map(({size,bust,waist,hips})=>
   '<tr><th scope="row">'+size+'</th><td>'+bust+'</td><td>'+waist+'</td><td>'+hips+'</td></tr>').join('')
 const body='<p class="guideIntro">Для первого выбора сравните свои обхваты с ориентировочной таблицей в сантиметрах.</p>'+
   '<table class="guideTable"><thead><tr><th>Размер</th><th>Грудь</th><th>Талия</th><th>Бёдра</th></tr></thead><tbody>'+guide+'</tbody></table>'+
   '<div class="note">Здесь указаны мерки тела. Уточните посадку и точные размеры вещи у консультанта.</div>'+
   (exact?'<b>Замеры изделия · '+esc(p.name)+'</b>'+sizes.map(n=>exact[n]?'<p>'+n+' · '+esc(exact[n])+'</p>':'').join(''):'')+
   '<details><summary>Как снять мерки '+icon('more',18)+'</summary><p>Держите ленту горизонтально, без натяжения. Измерьте грудь и бёдра по самым выступающим точкам, талию — по самой узкой части.</p></details>'+
   '<div class="note">Если мерки между размерами, добавьте оба в примерочную. В бутике доступна подгонка по фигуре.</div>'+
   '<div class="sizes" aria-label="Выбрать размер">'+sizes.map(n=>'<button data-apply-size="'+n+'">Выбрать '+n+'</button>').join('')+'</div>'
 openSheet('guide','Таблица размеров',body,fromQuick?'backQuick:'+p.id:'close')
 $$('[data-apply-size]',sheet).forEach(btn=>btn.onclick=()=>{
  const number=btn.dataset.applySize
  if(fromQuick) quick(p.id,guideOrigin)
  else sheet.close()
  const item=$('[data-size="'+number+'"]',fromQuick?sheet:$('.buyBar'))
  item?.click()
  if(!fromQuick) feedback('Выбран размер '+number)
 })
}

const sumCart=()=>cart.reduce((sum,row)=>sum+find(row.id).price*row.qty,0)
function basket(){
 const pos=mode==='bag'?$('.panelBody',sheet)?.scrollTop||0:0
 const rows=cart.map(({id,size,qty},i)=>{
  const p=find(id)
  const options=sizes.map(n=>'<option value="'+n+'"'+(size===n?' selected':'')+'>Размер '+n+'</option>').join('')
  return '<div class="mini cartRow"><a aria-label="'+esc(p.name)+'" href="'+entry(p)+'">'+image(p)+'</a>'+
   '<div class="cartLabel"><a href="'+entry(p)+'"><b>'+esc(p.name)+'</b></a>'+
   '<select aria-label="Размер · '+esc(p.name)+'" data-row="'+i+'">'+options+'</select><strong>'+cash(p.price*qty)+'</strong></div>'+
   '<div class="counter">'+button('minus:'+i,icon(qty===1?'x':'minus',16),'',qty===1?'Удалить':'Уменьшить')+'<span>'+qty+'</span>'+button('plus:'+i,icon('more',16),'','Увеличить')+'</div></div>'
 }).join('')
 openSheet('bag','Моя примерочная',cart.length?
  '<div class="orderItems">'+rows+'</div><div class="total"><b>Итого</b><strong>'+cash(sumCart())+'</strong></div>'+
  (isDemo?'<p class="demoCart">Это демонстрация примерочной.<br>Цены условные, оформление недоступно.</p>':
  button('request','Примерить или заказать '+icon('next'),'cta')+
  (draft.type==='home'&&hero?button('moreFit','Выбрать ещё вещи '+icon('more',16),'insta fullButton'):'')+
  '<p class="note">'+(provisional?'Цены предварительные. ':'')+'Окончательную стоимость и наличие подтвердит бутик.</p>'):
  '<p class="empty">Выберите размер и добавьте вещи в корзину, чтобы собрать свой образ.</p>'+button('catalog','Посмотреть коллекцию '+icon('next'),'cta')+button('stylist','Подобрать образ '+icon('stylist',18),'insta fullButton'))
 $('.panelBody',sheet).scrollTop=pos
 $$('select[data-row]',sheet).forEach(select=>select.onchange=()=>{
   const index=Number(select.dataset.row), current=cart[index], size=Number(select.value)
   if(!current||!sizes.includes(size))return basket()
   const other=cart.find(row=>row!==current&&row.id===current.id&&row.size===size)
   if(other){
    if(other.qty+current.qty>25){select.value=String(current.size);feedback('Можно выбрать до 25 штук');return}
    other.qty+=current.qty
    cart.splice(index,1)
   }else current.size=size
   write('cart',cart);refresh();basket();feedback('Размер изменён')
 })
}

