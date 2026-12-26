// Local form data stays in memory. Only the item IDs, sizes and quantities persist.
const draft={type:'fit',date:'',time:'',area:'',homeTime:'',name:'',contact:'',note:''}
function minskClock(){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Minsk',year:'numeric',month:'2-digit',day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date())
 const {year,month,day,hour,minute}=Object.fromEntries(parts.map(x=>[x.type,x.value]))
 return {date:year+'-'+month+'-'+day,time:hour+':'+minute}
}
function request(initialIntent=draft.type){
 if(!cart.length)return basket()
 const count=cart.reduce((n,r)=>n+r.qty,0)
 const thumbnails=[...new Set(cart.map(r=>r.id))].slice(0,3).map(id=>image(find(id))).join('')
 const formHTML='<div class="orderChoice" role="group" aria-label="Вариант покупки">'+
  '<button type="button" data-intent="fit">Примерка<br>в бутике</button>'+
  '<button type="button" data-intent="home">Примерка<br>дома</button>'+
  '<button type="button" data-intent="order">Заказ</button></div>'+
  '<form class="orderForm"><div class="schedule"><p>Бутик в Galileo · 3-й этаж · Минск<br>Ежедневно '+esc(brand.hours)+'</p>'+
  '<div class="visitWhen"><label>Желаемая дата<input name="date" type="date" min="'+minskClock().date+'"></label>'+
  '<label>Время в Минске<input name="time" type="time" min="10:00" max="21:59"></label></div></div>'+
  '<div class="homeFitting" hidden>'+
  '<p>Наш водитель привезёт выбранные вещи. Вы примерите их дома и купите только то, что понравится.</p>'+
  '<button type="button" class="homeSelection" data-go="bag"><span>'+thumbnails+'</span>На примерку · '+count+' шт.<u>Изменить</u></button>'+
  '<div class="homeWhen"><label>Город или район<input name="area" autocomplete="off" placeholder="Например, Минск" maxlength="80"></label>'+
  '<label>Когда удобно<input name="homeTime" autocomplete="off" placeholder="В субботу после 15" maxlength="100"></label></div>'+
  '<p class="note">Точный адрес, время и условия доставки согласуйте с консультантом.</p></div>'+
  '<div class="orderHint" hidden>Бутик подтвердит наличие, итоговую стоимость и способ получения.</div>'+
  '<label>Имя<input name="name" autocomplete="given-name" placeholder="Как к вам обращаться" maxlength="60"></label>'+
  '<label>Контакт для ответа<input name="contact" placeholder="Телефон или @ник" maxlength="100"></label>'+
  '<label>Комментарий<input name="note" placeholder="Например, уточнить длину брюк" maxlength="250"></label>'+
  '<p class="note">Все поля по желанию. Заявка останется на устройстве, пока вы сами не отправите её консультанту.</p>'+
  '<details class="draftPreview"><summary>Текст заявки '+icon('down',16)+'</summary><textarea id="message" rows="8" readonly aria-label="Текст заявки"></textarea></details>'+
  '<div class="requestError" role="alert"></div>'+
  '<div class="shareActions">'+(navigator.share?'<button type="button" data-send="share" class="cta">'+icon('share',18)+'Поделиться</button>':'')+
  '<button type="button" data-go="copy" class="'+(navigator.share?'copyAlt':'cta')+'">Скопировать заявку</button></div>'+
  '<div class="shareLinks"><button type="button" data-send="save">Скачать .txt '+icon('down',16)+'</button>'+
  '<a rel="noreferrer" target="_blank" href="'+brand.profile+'">Instagram бутика '+icon('ne',16)+'</a></div>'+
  '<p class="note">Отправьте текст в сообщении бутику. Дождитесь подтверждения консультанта.</p></form>'
 openSheet('request','Ваша заявка',formHTML,'bag')
 const form=$('.orderForm',sheet), err=$('.requestError',form), message=$('#message',form)
 const fields=$$('input',form)
 for(const input of fields)input.value=draft[input.name]
 const field=name=>form.elements.namedItem(name)
 function update(){
  const visit=draft.type==='fit',home=draft.type==='home'
  for(const input of fields)draft[input.name]=input.value.trim()
  const {date,time,name,contact,note,area}=draft
  const lines=['Здравствуйте! '+(home?'Хочу заказать доставку MI.RA.CH. с примеркой дома.':visit?'Хочу примерить в MI.RA.CH.':'Хочу заказать в MI.RA.CH.') ]
  for(const r of cart)lines.push('• '+find(r.id).name+', размер '+r.size+', '+r.qty+' шт. — '+cash(find(r.id).price*r.qty))
  if(!home)lines.push((provisional?'Предварительная сумма — ':'Сумма — ')+cash(sumCart()))
  if(home&&provisional)lines.push('Цены предварительные.')
  if(home&&area)lines.push('Город или район — '+area)
  if(home&&draft.homeTime)lines.push('Удобное время — '+draft.homeTime)
  if(visit&&(date||time))lines.push('Удобно прийти '+(date?date.split('-').reverse().join('.'):'')+(time?' в '+time+' по Минску':'')+'.')
  if(name)lines.push('Имя — '+name)
  if(contact)lines.push('Для связи — '+contact)
  if(note)lines.push(note)
  lines.push(home?'Подтвердите, пожалуйста, наличие вещей и их цены. Подскажите, когда возможна доставка и на каких условиях.':
    'Подтвердите, пожалуйста, наличие, стоимость и '+(visit?'возможность примерки.':'способ получения.'))
  message.value=lines.join('\n')
  const now=minskClock()
  let reason=''
  if(visit){
   field('date').min=now.date
   if(time&&!date)reason='Выберите дату примерки.'
   else if((date&&date<now.date)||(date===now.date&&time&&time<=now.time))reason='Выберите будущее время.'
   else if(time&&(time<'10:00'||time>='22:00'))reason='Бутик открыт с 10:00 до 22:00.'
   else if(date===now.date&&!time&&now.time>='22:00')reason='Сегодня бутик уже закрыт.'
  }
  err.textContent=reason
  message.closest('details').hidden=!!reason
  $$('[data-send],[data-go="copy"]',form).forEach(b=>b.disabled=!!reason)
  $('[data-go="copy"]',form).textContent='Скопировать заявку'
  return !reason
 }
 function intent(value){
  draft.type=value
  $('.schedule',sheet).hidden=value!=='fit'
  $('.homeFitting',sheet).hidden=value!=='home'
  $('.orderHint',sheet).hidden=value!=='order'
  $$('[data-intent]',sheet).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.intent===value)))
  update()
 }
 $$('[data-intent]',sheet).forEach(b=>b.onclick=()=>intent(b.dataset.intent))
 form.onsubmit=e=>e.preventDefault()
 form.oninput=update
 // Validate again if the draft has been open for a long time.
 form.addEventListener('click',async e=>{
  const action=e.target.closest('button')
  if(!action)return
  if(!update()){e.stopPropagation();return}
  if(action.dataset.send==='share'){
   try{await navigator.share({text:message.value})}
   catch(error){if(error.name!=='AbortError')feedback('Скопируйте текст заявки')}
  }
  if(action.dataset.send==='save'){
   const url=URL.createObjectURL(new Blob(['\uFEFF',message.value],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a')
   a.href=url;a.download='MI.RA.CH-'+(draft.type==='home'?'home-fitting':draft.type==='fit'?'visit':'order')+'.txt'
   form.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)
  }
 })
 intent(initialIntent)
}
