'use strict'
const $=(s,el=document)=>el.querySelector(s)
const $$=(s,el=document)=>Array.from(el.querySelectorAll(s))
const {zones,personas,sources,rivals,partners,weeks,geo,inventory}=JSON.parse($('#data').textContent)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=(n,k=0)=>n==null||!Number.isFinite(n)?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:k})
const money=n=>n==null||!Number.isFinite(n)?'—':num(n,2)+' BYN'
const sum=(a,f=x=>x)=>a.reduce((t,v,i)=>t+f(v,i),0)
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0))
const art={
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3ZM9 2v17M15 5v17',
 people:'M15 20v-1a6 6 0 00-12 0v1M9 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7M16 4a3 3 0 010 6m1 4q4 1 4 6',
 chart:'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
 search:'M16 16l5 5M18 10a8 8 0 11-16 0 8 8 0 0116 0Z',
 case:'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V4q0-1 1-1h6q1 0 1 1v3M2 12q10 4 20 0m-10 1v3',
 plan:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2ZM7 2v5m10-5v5M3 10h18m-13 5 3 3 5-5',
 book:'M12 6q-4-4-10-2v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15',
 ai:'M10 3C10 10 8 12 2 13c6 1 8 3 8 9 1-6 3-8 9-9-6-1-8-3-9-10ZM19 2v6m-3-3h6',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1116 0ZM15 10a3 3 0 11-6 0 3 3 0 016 0Z',
 store:'M3 10v11h18V10M2 10l2-7h16l2 7q-2 5-7 1-3 4-6 0-5 4-7-1Zm8 11v-6h4v6',
 open:'M5 19 19 5M6 5h13v13',next:'M3 12h17M14 5l7 7-7 7',
 down:'M4 16v5h16v-5M12 3v13m-5-5 5 5 5-5',x:'M5 5l14 14M19 5 5 19',
 check:'M4 13l5 5L20 6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',menu:'M2 6h20M2 12h20M2 18h14',
 bag:'M4 8h16l1 13H3ZM8 10V6a4 4 0 018 0v4',
 star:'M12 2l3 6.5 7 .9-5 5 .9 7-5.9-3.3L6 21.4l1-7-5-5 7-.9Z',
 camera:'M2 8h5l2-4h6l2 4h5v13H2ZM16 14a4 4 0 11-8 0 4 4 0 018 0Z',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M15 12a3 3 0 11-6 0 3 3 0 016 0Z',
 house:'M3 21h18M5 21V4h10v17M15 8h4v13M9 8h2m-2 4h2m-2 4h2',
 copy:'M9 9h12v12H9zM15 6V3H3v12h3',send:'M12 21V3M4 11l8-8 8 8',
 info:'M22 12a10 10 0 11-20 0 10 10 0 0120 0ZM12 11v6m0-10v.4',
 target:'M21 12a9 9 0 11-9-9M16 12a4 4 0 11-4-4M12 12 21 3m0 0v5m0-5h-5'
}
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${art[name]}"/></svg>`
const external=(url,label)=>`<a class="external" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${label} ${icon('open',14)}</a>`
const nav=[
 ['map','Карта аудитории','map'],['market','Рынок и клиенты','people'],['forecast','Прогноз лидов','chart'],['search','SEO · AEO · GEO','search'],['b2b','Партнёрства B2B','case'],['plan','План на 30 дней','plan'],['results','Результаты','target'],['sources','Источники','book']
]
const layers=['Потенциал','Офисы','Жители','Метро','Охват','Факт']
const labels=['Офисы','Жители','Метро']
const channels=['Google Ads','Meta Ads','Яндекс Директ']
const defaults=()=>({
 segment:0, district:59208, layer:0, weights:personas.map(p=>[...p.weights]),
 // Spend, CPC, percentage of clicks that lead, CTR, impressions per account.
 paid:[[450,1.5,3.5,5,0],[600,.9,1.8,1.1,2.4],[450,1.2,3,5,0]],
 visit:60,sale:35,contribution:105,organic:[200,2,35,3],business:[12,25,40,6,50],
 facts:channels.map(()=>['','','','','']),tasks:{},stages:partners.map(()=>0),
 checks:{},tests:[],mix:20,observed:{}
})
const key='mirach.market.v1'
let state=defaults(),page='map',zoom=1,pan=[0,0],feedbackTimer
try{
 const saved=JSON.parse(localStorage.getItem(key))
 if(saved&&saved.paid?.length===3&&zones[saved.district]&&personas[saved.segment])state={...state,...saved}
}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{$('#storage').textContent='Только до перезагрузки'}
}
function toast(text){
 const t=$('#toast')
 if(panel.open)panel.append(t);else document.body.append(t)
 t.textContent=text;t.classList.add('visible')
 clearTimeout(feedbackTimer)
 feedbackTimer=setTimeout(()=>t.classList.remove('visible'),2700)
}
const persona=()=>personas[state.segment]
const stats=geo.districts.map(d=>{
 const [pop,x,y,spot,why,test]=zones[d.id]
 return {...d,pop,x,y,spot,why,test,metrics:[d.points.length,pop,d.stations.length]}
})
const current=()=>stats.find(d=>d.id===state.district)
const maxes=labels.map((_,i)=>Math.max(...stats.map(d=>d.metrics[i])))
const weights=()=>state.weights[state.segment]
const score=d=>sum(d.metrics,(v,i)=>v/maxes[i]*weights()[i])*100/sum(weights())
const reach=d=>forecast().rows[1].reach*score(d)/sum(stats,score)
const metric=d=>state.layer===5?actual(d)?.[1]??-1:state.layer===4?reach(d):state.layer?d.metrics[state.layer-1]:score(d)
const ranking=(f=metric)=>stats.slice().sort((a,b)=>f(b)-f(a))
const displayMetric=d=>state.layer===5?(actual(d)?(metric(d)>=1000?num(metric(d)/1000,1)+' тыс.':num(metric(d))):'—'):state.layer===2?num(d.pop/1000,1)+' тыс.':state.layer===4&&reach(d)>=1000?num(reach(d)/1000,1)+' тыс.':num(metric(d))
const head=(title,desc='')=>`<div class="pageHead"><div><h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div></div>`
const note=text=>`<div class="note">${icon('info',17)}<div>${text}</div></div>`
const source=i=>external(sources[i][3],sources[i][1])
const btn=(a,t,cls='outline')=>`<button type="button" class="${cls}" data-action="${a}">${t}</button>`
const ask=(q,label='Спросить AI')=>`<button class="primary" data-ask="${esc(q)}">${icon('ai',19)}${label}</button>`
const chip=(v,t,attr,active)=>`<button type="button" aria-pressed="${active}" data-${attr}="${v}">${t}</button>`
const segments=()=>`<div class="choices" aria-label="Сценарий покупки">${personas.map((p,i)=>chip(i,icon(p.icon,17)+p.label,'segment',state.segment===i)).join('')}</div>`
const stat=(title,val,sub='')=>`<div class="stat"><span>${title}</span><strong>${val}</strong>${sub?`<small>${sub}</small>`:''}</div>`
const rows=a=>a.join('')
const product=(id)=>`<a target="_blank" rel="noopener" class="product" href="../catalog/${id}/"><img loading="lazy" src="../images/${inventory[id].photo}.webp" alt=""/><span>${inventory[id].name}${icon('open',13)}</span></a>`
function mapMarkup(){
 const d=current(),max=Math.max(1,...stats.map(metric))
 const palette=[['#f5e1d6','#f3c7b5','#e7a18d','#cc6b61','#ad4048','#813044'],
 ['#f4e3d9','#eccebb','#e5b292','#d28556','#b65937','#833828'],
 ['#e1eae3','#bfdcd1','#8ac1ad','#5f9e8d','#377569','#184f4c'],
 ['#e9e3ed','#d5cae3','#b7abcc','#9a83b4','#79618c','#503a67'],
 ['#dbe9ed','#b2d8e6','#8cbbcf','#6597bc','#426a95','#2c4969'],
 ['#dceae6','#b7d8d1','#91bcaf','#519789','#347263','#15594c']][state.layer]
 const fill=a=>metric(a)<0?'#dcd7d0':palette[Math.min(5,Math.floor(metric(a)/max*5.7))]
 const district=a=>`<path d="${a.path}" data-zone="${a.id}" fill="${fill(a)}" fill-rule="evenodd" stroke="white" stroke-width="2.6" stroke-linejoin="round"><title>${a.name} · ${displayMetric(a)}</title></path>`
 const name=a=>`<g class="areaLabel ${a===d?'chosen':''}" data-zone="${a.id}" role="button" tabindex="0" aria-label="${a.name} район, ${displayMetric(a)}" aria-pressed="${a===d}" transform="translate(${a.x} ${a.y})">
   <rect x="-96" y="-35" width="192" height="75" fill="transparent"/>
   <rect class="mapTag" x="${state.layer===2||state.layer>=4?-63:-32}" width="${state.layer===2||state.layer>=4?126:64}" y="-32" height="40" rx="20" />
   <text y="-4" class="mapValue">${displayMetric(a)}</text>
   <text y="36" class="mapName">${a.name}</text></g>`
 const roads=`<path d="${geo.roads}" stroke-width="1.3"/><path d="${geo.main}" stroke-width="2.3"/>`
 const map=`<svg class="city" viewBox="0 0 1070 744" role="group" aria-label="Схема районов Минска. ${layers[state.layer]}">
  <g id="scene">
   <g class="outskirts" fill="none" stroke="#ddd9d2">${roads}</g>
   <g class="zones">${rows(stats.map(district))}</g>
   <g pointer-events="none">
    <path d="${geo.trees}" fill="#9eb399" opacity=".36"/>
    <g fill="none" stroke="white" opacity=".45">${roads}</g>
    <path d="${geo.water}" fill="#95c7ce"/>
    <path d="${geo.river}" fill="none" stroke="#8abac2" stroke-width="4"/>
    <path d="${d.path}" fill="none" stroke="#4a1829" stroke-width="5" stroke-linejoin="round"/>
    ${state.layer===1?rows(stats.map(a=>rows(a.points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#632338" stroke="#fff9f0" stroke-width="1.4"/>`)))):''}
    ${state.layer===3?rows(geo.metro.map((m,i)=>`<g stroke="${['#0067a7','#af2835','#148464'][i]}" stroke-width="4"><polyline points="${m.join(' ')}" fill="none"/>${rows(m.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="white"/>`))}</g>`)):''}
   </g>
   ${rows(stats.map(name))}
   <g class="mall" tabindex="0" role="button" aria-label="Бутик MI.RA.CH. в Galileo" data-action="mall" transform="translate(430 356)">
    <path d="M0 0C-7-7-24-25-24-39a24 24 0 0148 0C24-25 7-7 0 0" fill="#361825" stroke="white" stroke-width="3"/>
    <g transform="translate(-12 -51)" stroke="white" stroke-width="1.8" fill="none"><path d="${art.bag}"/></g>
   </g>
  </g></svg>`
 return `<section class="card mapCard">
  <div class="mapHead"><div class="tabs">${layers.map((l,i)=>chip(i,l,'layer',i===state.layer)).join('')}</div>
  <button class="mapInfo" title="Методика расчёта" aria-label="Методика расчёта" data-action="weights">${icon('info')}</button></div>
  <div class="canvas">${map}<div class="zoom">${btn('plus',icon('plus'),'sq')}${btn('minus',icon('minus'),'sq')}${btn('resetMap',icon('focus'),'sq')}</div>
   <button class="position" data-action="mall">${icon('bag',16)} Galileo</button>
   <a class="attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
  </div>
  <div class="legend"><span>${['Индекс приоритета · 0–100','Здания с меткой office','Население · 01.01.2026','Станции · по точкам OSM','Meta · модель, аккаунты','Meta · фактический охват'][state.layer]}</span><div>Меньше <i style="background:linear-gradient(90deg,${palette.join(',')})"></i> Больше</div></div>
 </section>`
}
function detail(){
 const d=current(),p=persona()
 return `<section class="card detail">
  <div class="detailHero"><img src="../images/${p.photo}.webp" alt="${inventory[p.items[0]].name}"/><div><span class="over">${p.name}</span><h2>${d.name}</h2><p>${d.spot}</p></div></div>
  <div class="detailBody">
   <div class="between"><strong>Приоритет теста</strong><span class="badge">№ ${ranking(score).indexOf(d)+1} из 9</span></div>
   <div class="metricRow">${stat('Офисы',d.points.length)}${stat('Жителей',num(d.pop/1000,1)+' тыс.')}${stat('Метро',d.stations.length)}</div>
   ${state.layer===5?sampleCard(d):state.layer===4?`<div class="reachPanel"><strong>≈ ${num(reach(d))} аккаунтов Meta</strong><small>Доля бюджета · ${money(state.paid[1][0]*score(d)/sum(stats,score))}</small></div>`:''}<h3>Кому предложить</h3><p>${p.who}</p>
   <h3>Гипотеза района</h3><p>${d.why}</p>
   <div class="bottom">${ask('Составь бриф для района','Составить бриф')}<a class="textAction" href="#forecast">Прогноз лидов ${icon('next',16)}</a></div>
  </div>
 </section>`
}
function districtTable(){
 const d=current(),p=persona()
 return `<div class="columns below">
 <section class="card inset"><div class="between"><h2>Районы Минска</h2>${btn('zonesCsv',icon('down',16)+' CSV','textAction')}</div>
 <p class="muted">Сортировка по слою «${layers[state.layer]}»</p>
 <div class="rank">${rows(ranking().map((a,i)=>`<button data-zone="${a.id}" aria-pressed="${a===d}"><small>${i+1}</small><span>${a.name}</span><i><b style="width:${Math.max(metric(a),0)/Math.max(1,metric(ranking()[0]))*100}%"></b></i><strong>${displayMetric(a)}</strong></button>`))}</div>
 </section><div class="stack">
 <section class="card inset"><div class="between"><h2>Что проверить</h2>${icon('target',22)}</div><p>${d.test}</p><p><strong>Метро</strong> · ${d.stations.join(', ')}</p>
 <a href="#market" class="textAction">Портрет клиентки ${icon('next')}</a></section>
 <section class="card inset"><h2>Образы для теста</h2><div class="products">${rows(p.items.map(product))}</div></section>
 </div></div>`
}
function renderMap(){
 return head('Карта аудитории','Минск · 9 районов. Выберите сценарий покупки и район на карте.')+segments()+
 `<div class="mapGrid">${mapMarkup()}${detail()}</div><div class="caption">${icon('info',16)}<span>${state.layer===5?'Серый район — данных пока нет. Вводите реальный охват Meta за одинаковый период отдельно для каждого сегмента.':state.layer===4?'Пример на 30 дней. Делим расчётный охват Meta по долям индекса. Взаимные пересечения и лимиты аудитории неизвестны. Бюджет меняется в прогнозе.':'Индекс помогает выбрать район для теста. Фактический охват рекламы и места проживания клиенток неизвестны.'}</span>${btn('weights','Настроить веса','textAction')}</div>`+(state.layer===5?sampleTable():'')+districtTable()
}
