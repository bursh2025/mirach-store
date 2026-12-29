const view=$('#view'),panel=$('#panel')
const renderers={map:renderMap,market:renderMarket,forecast:renderForecast,search:renderSearch,b2b:renderBiz,plan:renderPlan,results:renderResults,sources:renderSources}
function openPanel(title,content,cls=''){
 document.body.append($('#toast'))
 panel.className=cls
 panel.innerHTML=`<div class="dialogHead"><h2 id="dialogTitle">${cls==='assistant'?icon('ai',22):''}${title}</h2><button class="sq" aria-label="Закрыть" data-action="close">${icon('x',22)}</button></div><div class="dialogBody">${content}</div>`
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
function menu(on){
 document.body.classList.toggle('showMenu',on)
 $('#menu').setAttribute('aria-expanded',String(on))
 $('#shade').hidden=!on
 if(on)$('#nav a').focus()
}
function render(){
 originalShares=null
 page=nav.find(x=>x[0]===location.hash.slice(1))?.[0]||'map'
 $('#nav').innerHTML=rows(nav.map(([k,t,i],idx)=>`${idx===0?'<span>Анализ</span>':idx===2?'<span>Продвижение</span>':idx===5?'<span>Управление</span>':''}<a href="#${k}" ${k===page?'aria-current="page"':''}>${icon(i,19)}${t}</a>`))
 document.title=nav.find(n=>n[0]===page)[1]+' · MI.RA.CH.'
 view.innerHTML=renderers[page]()
 if(page==='map')initMap()
 save()
}
function openWeights(){
 const w=weights()
 openPanel('Индекс приоритета',`<p>Для сценария «${persona().label}» делим каждый показатель на его максимум по Минску. Итог — среднее с учётом весов, от 0 до 100. Это гипотеза для сравнения районов.</p>
 <form id="weights">${rows(w.map((x,i)=>`<label class="weight">${labels[i]}<input type="range" min="0" max="100" name="w${i}" value="${x}"/><output>${x}</output></label>`))}
 <p>Веса нормируются автоматически. Нельзя обнулить все три.</p><div class="buttons"><button class="primary">Применить</button>${btn('defaultWeights','По умолчанию')}</div></form><p><a class="textAction" href="#sources">Данные и методика ${icon('next')}</a></p>`)
}
function exportFile(name,content,type='text/plain'){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}))
 link.download='mirach-'+name
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function csv(name,rows){
 const value=v=>`"${String(typeof v==='number'?v.toFixed(2).replace('.',','):v??'').replaceAll('"','""')}"`
 exportFile(name+'.csv','\uFEFF'+rows.map(r=>r.map(value).join(';')).join('\r\n'),'text/csv')
}
async function copy(t){
 try{await navigator.clipboard.writeText(t);toast('Скопировано')}
 catch{openPanel('Скопируйте текст',`<textarea readonly rows="10">${esc(t)}</textarea>`);$('textarea',panel).select()}
}
const taskText=()=>weeks.map(([name,days,a],i)=>days+' · '+name+'\n'+a.map((s,k)=>(state.tasks[i+'-'+k]?'[x] ':'[ ] ')+s).join('\n')).join('\n\n')
function reportText(){
 const f=forecast()
 return [
 'MI.RA.CH. · Минск · '+new Date().toLocaleDateString('ru-RU'),
 'Плановый сценарий, не данные рекламных систем. Денежные значения в BYN.',
 'Сегмент — '+persona().name+' · '+current().name+' район. Веса (офисы / жители / метро) '+weights().join(' / '),
 ranking(score).map(a=>a.name+' · индекс '+num(score(a))+' · офисов '+a.points.length+' · жителей '+a.pop+' · метро '+a.stations.length).join('\n'),
 'Замеры Meta · сегмент и район / BYN / охват / лиды / визиты',
 ...Object.entries(state.observed).map(([k,a])=>{const [s,d]=k.split('-');return personas.find(p=>p.id===s).label+' · '+stats.find(x=>x.id===+d).name+' / '+a.join(' / ')}),
 advise('Составь бриф для района')[1],
 advise('Сколько лидов даст бюджет')[1],
 ...channels.map((_,i)=>campaign(i).text),
 'Канал · расход · CPC · конверсия (%) · CTR (%) · частота · прогноз лидов',
 f.rows.map((r,i)=>[channels[i],...state.paid[i],num(r.leads,1)].join(' · ')).join('\n'),
 'Примерки '+state.visit+'%, продажи '+state.sale+'%, вклад с покупки '+money(state.contribution)+'. После рекламы '+money(f.profit),
 'Факт · расход / клики / заявки / примерки / покупки',
 state.facts.map((r,i)=>channels[i]+' · '+r.map(x=>x===''?'—':x).join(' / ')).join('\n'),
 learn().text,
 'B2B · кандидаты\n'+partners.map((p,i)=>p[0]+' · '+stages[state.stages[i]]+' · '+p[4]).join('\n'),
 'Сценарий B2B · контакты / доля ответов / пилоты, % / участницы / конверсия, %\n'+state.business.join(' / '),
 'Органика после индексации · поиск, сеансы / CR / ассистенты, сеансы / CR\n'+state.organic.join(' / '),
 checks.map((c,i)=>(state.checks[i]?'[x] ':'[ ] ')+c).join('\n'),
 state.tests.map(t=>[t.date,t.engine,t.question,t.found].join(' · ')).join('\n'),
 taskText(),'Методика и источники https://bursh2025.github.io/mirach-store/admin/#sources\n© OpenStreetMap contributors · ODbL 1.0'
 ].join('\n\n')
}
function positionMap(){
 const x=535*(zoom-1),y=372*(zoom-1)
 pan=[clamp(pan[0],-x,x),clamp(pan[1],-y,y)]
 $('#scene').setAttribute('transform',`translate(${535+pan[0]} ${372+pan[1]}) scale(${zoom}) translate(-535 -372)`)
 $('.canvas').classList.toggle('draggable',zoom>1)
 $('[data-action=minus]').disabled=zoom===1
 $('[data-action=plus]').disabled=zoom>=3
}
function setZoom(next){zoom=clamp(next,1,3);positionMap()}
let ignoreClick=false
function initMap(){
 const map=$('.city')
 const names=['Приблизить','Отдалить','Показать весь Минск']
 $$('.zoom button').forEach((b,i)=>b.setAttribute('aria-label',names[i]))
 positionMap()
 let drag
 map.addEventListener('pointerdown',e=>{
  if(zoom===1||!e.isPrimary||e.button!==0)return
  drag=[e.clientX,e.clientY,...pan,map.getBoundingClientRect().width/1070]
 })
 map.addEventListener('pointermove',e=>{
  if(!drag||!e.isPrimary)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  if(Math.abs(dx)+Math.abs(dy)<5&&!ignoreClick)return
  ignoreClick=true;map.setPointerCapture(e.pointerId)
  pan=[drag[2]+dx/drag[4],drag[3]+dy/drag[4]];positionMap()
 })
 const end=()=>{drag=null;setTimeout(()=>ignoreClick=false,20)}
 map.addEventListener('pointerup',end)
 map.addEventListener('pointercancel',end)
 map.addEventListener('keydown',e=>{
  if(['Enter',' '].includes(e.key)&&e.target.closest('[data-zone],[data-action]')){
   e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
  }
 })
}
function updateOutput(){
 const f=forecast()
 if(page==='forecast'){
  if(document.activeElement!==$('#budget'))$('#budget').value=f.cost
  $('#slider').max=Math.max(f.cost,10000)
  $('#slider').value=f.cost
  $('#summary').innerHTML=forecastSummary()
  $('#economics').innerHTML=economics()
  $('#zoneCalc').innerHTML=zoneSummary()
 }
 if(page==='b2b')$('#bizSummary').innerHTML=bizSummary()
 if(page==='search')$('#organic').innerHTML=organicSummary()
 if(page==='results')$('#factSummary').innerHTML=factSummary()
 if(page==='plan')$('#linkValue').textContent=landing(+$('#utmChannel').value,$('#adFormat').value)
 save()
}
let originalShares
function syncBudget(total){
 originalShares??=state.paid.map(r=>r[0])
 state.paid=allocate(Math.round(clamp(total,0,1000000)),originalShares)
 state.paid.forEach((v,i)=>$('#f-paid-'+i+'-0').value=v[0])
 updateOutput()
}
function setNumber(el,done){
 originalShares=null
 const path=el.dataset.num
 if(!path)return
 const keys=path.split('.'),key=keys.pop(),obj=keys.reduce((a,k)=>a[k],state)
 if(el.value===''&&!path.startsWith('facts.')){
  if(done)el.value=obj[key]
  return
 }
 const old=obj[key],val=clamp(el.value,el.min,el.max)
 obj[key]=el.value===''?'':Number(val.toFixed(el.step==='1'?0:2))
 if(done)el.value=obj[key]
 if(old!==obj[key])updateOutput()
}
document.addEventListener('input',e=>{
 const el=e.target
 if(el.id==='slider'||el.id==='budget'&&el.value!=='')syncBudget(el.value)
 else if(el.dataset.num)setNumber(el,false)
 else if(el.closest('#weights'))el.nextElementSibling.value=el.value
})
document.addEventListener('change',e=>{
 const el=e.target
 if(el.id==='slider'||el.id==='budget'){originalShares=null;$('#budget').value=forecast().cost}
 else if(el.dataset.num)setNumber(el,true)
 else if(el.dataset.check){
  const [group,idx]=el.dataset.check.split('.')
  state[group][idx]=el.checked
  if(page==='plan')$('#progress').innerHTML=progress()
 }else if(el.id==='district'){state.district=+el.value;updateOutput()}
 else if(el.id==='utmChannel'||el.id==='adFormat')updateOutput()
 else if(el.hasAttribute('data-partner'))state.stages[el.dataset.partner]=+el.value
 save()
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target,data=new FormData(form)
 if(form.id==='sampleForm'){
  const a=data.getAll('value').map(Number)
  if(a[3]>a[2]||a[2]>a[1]){toast('Проверьте порядок значений от охвата до примерки');return}
  state.observed[sampleKey(current())]=a
  panel.close();render();toast('Замер сохранён в этом браузере')
 }
 if(form.id==='weights'){
  const w=[...data.values()].map(Number)
  if(!sum(w)){toast('Оставьте хотя бы один вес больше нуля');return}
  state.weights[state.segment]=w;panel.close();render()
 }
 if(form.id==='visibility'){
  const t=+data.get('topic')
  state.tests.unshift({date:new Date().toLocaleDateString('ru-RU'),question:personas[t]?.question||'Где находится MI.RA.CH. в Минске?',engine:data.get('engine'),found:data.get('found')})
  save();$('#logs').innerHTML=logList()
 }
 if(form.id==='chatForm'){answer(data.get('question'));form.reset()}
})
const actions={
 sample:openSample,
 clearSample:()=>{delete state.observed[sampleKey(current())];panel.close();render()},
 close:()=>panel.close(),weights:openWeights,defaultWeights:()=>{$$('#weights input').forEach((el,i)=>{el.value=persona().weights[i];el.nextElementSibling.value=el.value})},
 plus:()=>setZoom(zoom+.5),minus:()=>setZoom(zoom-.5),resetMap:()=>setZoom(1),
 mall:()=>openPanel('MI.RA.CH. в Galileo',`<img src="../images/boutique-01.webp" alt="Бутик MI.RA.CH." class="boutique"/><h3>Минск, ул. Бобруйская, 6</h3><p>ТРЦ Galileo · 3-й этаж · 10:00–22:00 ежедневно. Ориентир для сравнения визитов и запросов на домашнюю примерку.</p>${external('../#boutique-banner','Открыть на витрине')}`),
 export:()=>exportFile('marketing.txt',reportText()),
 zonesCsv:()=>csv('districts',[['Минск · © OpenStreetMap contributors ODbL','Жители','Здания office','Станции','Индекс · '+persona().label,'Meta · оценка аккаунтов','Расход BYN','Охват по факту','Лиды','Примерки'],...ranking(score).map(a=>[a.name,a.pop,a.points.length,a.stations.length,score(a),reach(a),...(actual(a)||['','','',''])])]),
 bizCopy:()=>copy(briefMeeting),
 bizCsv:()=>csv('partners',[['Площадка','Кому','Статус','Источник'],...partners.map((p,i)=>[p[0],p[2],stages[state.stages[i]],p[4]])]),
 copyPlan:()=>copy(taskText()),copyAnswer:()=>copy(persona().answer),copyLink:()=>copy($('#linkValue').textContent),
 geo:()=>exportFile('minsk.json',JSON.stringify(geo),'application/json'),
 forecastCsv:()=>csv('forecast',[['Сценарий','Расход BYN','CPC','CR %','CTR %','Частота','Показы','Клики','Лиды','BYN за лид'],...forecast().rows.map((r,i)=>[channels[i],...state.paid[i],r.impressions,r.clicks,r.leads,r.cpl])]),
 resetSpend:()=>{const a=defaults();for(const k of ['paid','visit','sale','contribution','mix'])state[k]=a[k];render()},
 method:()=>openPanel('Формулы прогноза',list(['Клики = бюджет / цена клика. Показы = клики / CTR в долях единицы.','Лиды = клики × доля обращений. Нижняя граница — цена клика выше на 20%, конверсия ниже на 25%. Верхняя — цена клика ниже на 20%, конверсия выше на 25% и не более 100%.','Диапазон — проверка чувствительности, без статистической вероятности. Суммы считаем до округления.','Охват Meta ≈ показы / заданная средняя частота. Пересечение аудиторий неизвестно.','Допустимая стоимость лида = вклад с покупки × доля визитов × доля покупок. Вклад после рекламы = покупки × вклад с покупки − расход.'])),
 shift:()=>{const r=learn();if(r.move){state.paid[r.from][0]-=r.move;state.paid[r.to][0]+=r.move;save();location.hash='forecast';toast('Изменён только прогноз')}},
 erase:()=>openPanel('Очистить локальные данные?',`<p>Будут удалены только введённые здесь показатели, проверки, статусы и план. Корзина и кеш видео останутся.</p><div class="buttons">${btn('close','Отмена')+btn('eraseYes','Очистить','primary')}</div>`),
 eraseYes:()=>{state=defaults();chat=[];panel.close();render();toast('Восстановлен пример')}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a,[data-zone],[data-action]')
 if(!el||ignoreClick)return
 const a=el.dataset
 if(el.id==='menu')menu(!document.body.classList.contains('showMenu'))
 else if(el.tagName==='A'){if(el.closest('dialog'))panel.close();menu(false)}
 else if(a.measure){state.district=+a.measure;render();openSample()}
 else if(a.action)actions[a.action]?.()
 else if(a.ask!==undefined)openAI(a.ask)
 else if(a.question)answer(a.question)
 else if(a.copychat!==undefined)copy(chat[a.copychat].result[1])
 else if(a.ad!==undefined)openCampaign(+a.ad)
 else if(a.copyad!==undefined)copy(campaign(+a.copyad).text)
 else if(a.pitch!==undefined)openPanel(partners[a.pitch][0],`<h3>Черновик первого обращения</h3><p>${pitch(+a.pitch)}</p><button class="primary" data-copybiz="${a.pitch}">${icon('copy')} Копировать текст</button>`)
 else if(a.copybiz!==undefined)copy(pitch(+a.copybiz))
 else if(a.remove!==undefined){state.tests.splice(+a.remove,1);save();$('#logs').innerHTML=logList()}
 else if(a.zone!==undefined){
  const lower=!!el.closest('.rank')
  state.district=+a.zone;render()
  if(lower)$('.mapGrid').scrollIntoView({block:'start'})
  if(!e.detail&&!lower)$('.areaLabel.chosen').focus({preventScroll:true})
 }else if(a.segment!==undefined){state.segment=+a.segment;state.district=ranking(score)[0].id;render()}
 else if(a.layer!==undefined){state.layer=+a.layer;render()}
})
panel.addEventListener('close',()=>document.body.append($('#toast')))
panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close()})
$('#shade').onclick=()=>menu(false)
window.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
window.addEventListener('hashchange',()=>{menu(false);panel.close();render();window.scrollTo(0,0)})
$('#menu').innerHTML=icon('menu',23)
$('#where').innerHTML=icon('pin',17)+' Минск <span>·</span> MI.RA.CH. Couture'
$('#export').innerHTML=icon('down')+' Отчёт'
$('#store').innerHTML=icon('store')+' Открыть витрину '+icon('open',15)
$$('.aiButton').forEach(el=>el.innerHTML=icon('ai',19)+' <span>AI-маркетолог</span>')
render()
