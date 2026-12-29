// Small on-device intent classifier. The nearest examples vote in a TF-IDF
// character n-gram space. Slots (district, budget, segment) feed the same
// planner as the UI. Never evaluate user text or send it to a model provider.
const examples={
 help:['привет','здравствуйте','что ты умеешь','помоги','добрый день'],
 brief:['составь бриф для района','бриф кампании','что делать в этом районе','предложи гипотезу теста','идея для района','как привлечь покупательниц','как продвигать одежду','что посоветуешь'],
 ads:['напиши рекламный текст','создай объявление для кампании','что написать в рекламе','текст для инстаграм','составь креатив meta ads','пост в соцсети','текст объявления яндекс директ google ads','оффер под ключ','продающий заголовок','рекламировать костюм','напиши пост'],
 reel:['сценарий reels','идея для рилс','что снять для инстаграм','хук на первые секунды','придумай видео о платье','короткий ролик','сторис','видеообзор'],
 budget:['сколько лидов даст бюджет','что изменить в бюджете','посчитай прогноз','сколько будет заявок за рублей','посчитай лиды byn','распредели деньги на каналы','какой охват google и мета','сколько стоит лид','эффективность рекламы','сколько потратить на рекламу','цена клика','сколько лидов даст meta','прогноз Гугл рекламы','сколько клиентов за деньги','хватит ли бюджета','прогноз Яндекс Директ','медиаплан'],
 facts:['разбери результаты','что показал тест','продажи','вернутся ли вложения','фактическая окупаемость рекламы','перенос бюджета между каналами','какой канал лучше','сравни факты','что масштабировать','какие каналы работают'],
 zones:['в каком районе больше офисов','кого искать на карте','где искать клиенток','какой район выбрать','где показывать рекламу','сравни районы','какие районы минска для теста','где лучше запускать рекламную кампанию','охват на карте','география аудитории','клиенты в московском районе','где метро','население по районам','почему этот район','куда нацелить продвижение'],
 audience:['кто наша аудитория','портрет покупательницы','кому продавать','потенциальные клиенты','сегмент аудитории','клиенты офиса','для кого эти вещи','кто купит платье','кто наш клиент','целевая аудитория офиса','что предложить клиентке','какие модели выбрать'],
 competitors:['конкуренты','как конкурировать с другими магазинами','чем мы отличаемся от конкурентов','цены других брендов','сравни с элема','чем отличаемся от других','обзор рынка','конкурентное преимущество','аналоги в минске'],
 search:['ключевые слова','гео','аео','сео','цитирование сайта','как найти покупателей в поиске','seo продвижение','geo aeo оптимизация','яндекс директ запросы','поисковые фразы','как попасть в ответы ии','что ищут в google','улучшить позиции в поиске','какие минус слова','как попасть в chatgpt','индексация'],
 biz:['создай предложение b2b','партнерство с компаниями','офисы и коворкинги','предложение для команды','кому написать','как найти партнеров','письмо для бизнеса','обратиться в бизнес центр','пилот в офисе','корпоративный заказ'],
 plan:['что сделать сегодня','план действий на месяц','с чего начать','первый шаг','план на неделю','что дальше','пошаговая стратегия','что запускать первым','календарь маркетинга'],
 address:['как найти бутик','где находится магазин','адрес галилео','время работы','где примерить в минске','куда прийти','как добраться в galileo']
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]+/g,' ').trim()
function train(){
 const corpus=Object.entries(examples).flatMap(([topic,texts])=>texts.map(t=>({topic,txt:t})))
 const grams=text=>{
  const tokens=new Set()
  for(const w of normalize(text).split(' ')){
   if(w.length<2||/^\d+$/.test(w))continue
   const word=' '+w+' '
   for(let i=0;i<word.length-2;i++)tokens.add(word.slice(i,i+3))
  }
  return tokens
 }
 const idf=new Map()
 for(const doc of corpus){
  doc.terms=grams(doc.txt)
  for(const t of doc.terms)idf.set(t,(idf.get(t)||0)+1)
 }
 for(const [k,v] of idf)idf.set(k,Math.log((1+corpus.length)/(1+v))+1)
 function vector(terms){
  const v=new Map([...terms].map(t=>[t,idf.get(t)||5]))
  const n=Math.sqrt(sum([...v.values()],x=>x*x))||1
  for(const [k,x] of v)v.set(k,x/n)
  return v
 }
 for(const doc of corpus)doc.v=vector(doc.terms)
 return question=>{
  const q=vector(grams(question))
  const nearest=corpus.map(doc=>[doc.topic,sum([...doc.v],([k,v])=>v*(q.get(k)||0))]).sort((a,b)=>b[1]-a[1]).slice(0,4)
  if(nearest[0][1]<.2)return 'help'
  const vote={}
  for(const [topic,w] of nearest)vote[topic]=(vote[topic]||0)+w*w*w
  return Object.keys(vote).sort((a,b)=>vote[b]-vote[a])[0]
 }
}
const classify=train()
function advise(question){
 const q=normalize(question)
 const d=stats.find(x=>q.includes(normalize(x.name).slice(0,-2)))||current()
 const i=[/офис|костюм|переговор/,/каждый день|рубашк|городск|повседнев/,/вечер|торжеств|плать|свадь|праздник|выпускн|корпоратив/,/съемк|портрет|личн.+бренд|выступлен/].findIndex(x=>x.test(q))
 const p=i>=0?personas[i]:persona(),w=state.weights[personas.indexOf(p)]
 const localScore=a=>sum(a.metrics,(v,k)=>v/maxes[k]*w[k])*100/sum(w)
 const rank=ranking(localScore)
 const m=q.match(/(?:^| )(\d{1,7})(?: *(тыс|тысяч|к|k)(?= |$))? *(?:byn|руб|р(?= |$)|бел|$)/i)||q.match(/(?:бюджет\w*|за|на|потратить) +(\d{2,7})(?: |$)/)
 const budget=m?clamp(+m[1]*(m[2]?1000:1),0,1000000):null
 const named=[/google|гугл/,/meta|мета|instagram|инстаграм|инсте/,/яндекс|директ|yandex/].map(rx=>rx.test(q))
 const single=named.filter(Boolean).length===1?named.indexOf(true):-1
 const chosen=single<0?null:state.paid.map((r,i)=>[i===single?budget??r[0]:0,...r.slice(1)])
 const f=forecast(chosen||(budget==null?state.paid:allocate(budget)))
 const picks=p.items.map(k=>'«'+inventory[k].name+'»').join(', ')
 const spend=f.rows.filter(r=>single<0||r.i===single).map(r=>channels[r.i]+' — '+money(r.cost)+', кликов '+num(r.clicks)+', лидов '+num(r.leads,1)+(r.i===1?', охват ≈ '+num(r.reach)+' аккаунтов':'')).join('\n')
 const target=q.match(/(?:^| )(\d{1,5}) *(лид|заяв|обращ|пример|покуп|продаж)/)
 if(target&&+target[1]>0){
  const n=+target[1],step=/покуп|продаж/.test(target[2])?'покупок':target[2]==='пример'?'примерок':'заявок'
  const unit=forecast(single<0?allocate(10000):state.paid.map((r,j)=>[j===single?10000:0,...r.slice(1)]))
  const targetRate=step==='покупок'?unit.sales:step==='примерок'?unit.visits:unit.leads
  const cost=n*10000/targetRate
  const answer=targetRate>0?`Цель на 30 дней — ${n} ${step}. При текущих ставках и конверсиях ориентир — ${money(cost)}.${single>=0?' Канал — '+channels[single]+'.':' Использованы доли трёх каналов из прогноза.'}\n\nПри росте расходов цена клика может измениться. Проверьте доступный объём показов. ${unit.profit<0?'Текущая экономика убыточна. Перед увеличением охвата снизьте стоимость обращения или повысьте долю продаж.':'Сначала подтвердите стоимость реальными визитами.'}`:'При нулевой конверсии эту цель рассчитать нельзя. Проверьте плановые ставки и этапы воронки.'
  return ['Бюджет под цель',answer,'forecast']
 }
 const byMetric=/населен|жител/.test(q)?1:/метро|станци/.test(q)?2:/офисов|здани/.test(q)?0:-1
 const actuals=rank.map(a=>[a,state.observed[p.id+'-'+a.id]]).filter(([,v])=>v)
 if(/замер|факт/.test(q)&&/район|карт|замер/.test(q)){
  const report=actuals.map(([a,v])=>`${a.name} · охват ${num(v[1])}, лидов ${v[2]}, визитов ${v[3]}, за визит ${money(v[0]/v[3])}`)
  return ['Замеры Meta · '+p.label,report.length?report.join('\n')+'\n\nСравнивайте стоимость визита в группах с одинаковыми датами. Нет замера — нет основания судить о результате.':'В этом сегменте нет замеров. На карте выберите «Факт», затем район и введите охват и результаты кампании.','map']
 }
 if(byMetric!==-1&&/больше|где|сколько|сравни|район/.test(q)){
  const leaders=ranking(x=>x.metrics[byMetric]).slice(0,3).map(a=>a.name+' · '+num(a.metrics[byMetric]))
  return [labels[byMetric]+' по районам',`${leaders.join('\n')}\n\nВыбранный район — ${d.name}, значение ${num(d.metrics[byMetric])}. Источник — ${byMetric===1?'сводка о населении на 01.01.2026':'выборка OpenStreetMap'}. Рейтинг по одному признаку может отличаться от общего индекса.`,'map']
 }
 const topic=budget!=null&&/бюджет|лид|заяв|окуп|клик|прогноз|охват|медиаплан|сколько/.test(q)?'budget':classify(q)
 const partner=partners.findIndex(x=>q.includes(normalize(x[0])))
 const what=rank.slice(0,3).map((a,k)=>`${k+1}. ${a.name} · ${num(localScore(a))}/100`).join('\n')
 const next=weeks.flatMap((w,i)=>w[2].filter((_,j)=>!state.tasks[i+'-'+j]))
 const plan='Сначала '+(next.length?'закройте ближайшие задачи.\n'+next.slice(0,4).map((s,k)=>(k+1)+'. '+s).join('\n'):'сравните результаты и сохраните отчёт за месяц.')
 const ad=`${p.idea}\n\n${inventory[p.items[0]].name} или ${inventory[p.items[1]].name.toLowerCase()}? Посмотрите, как меняется силуэт в движении. Примерьте оба варианта в MI.RA.CH. на третьем этаже Galileo в Минске.\n\n${p.cta} → ${landing(1,'look_b',p.page)}`
 const choices={
  brief:['Бриф на один тест',`${d.name} район · ${p.name}\n${p.who}\n\nИдея — «${p.idea}». ${p.shot}\n\nГеография — ${d.spot}. ${d.test}\n\nПодборка — ${picks}.\n\nПроверка — две версии с равным расходом. Менять только первый кадр. До запуска подтвердить наличие и запись. Сравнить стоимость состоявшейся примерки.`,'plan'],
  ads:['Черновик объявления',/яндекс|директ|google|гугл/.test(q)?`${p.search}\nMI.RA.CH. в Galileo, 3-й этаж. ${p.cta}. Посмотрите посадку на видео перед примеркой.\n\n${landing(/яндекс|директ/.test(q)?2:0,'fit_a',p.page)}`:ad,'plan'],
  reel:['Сценарий на 15 секунд',`0–2 с · «${p.idea}».\n3–8 с · ${p.shot}\n9–12 с · Крупно показать детали. Варианты для съёмки — ${picks}.\n13–15 с · «${p.cta}». Адрес на экране — Galileo, 3-й этаж.\n\nТест — второй дубль с другим первым кадром, остальное без изменений.`,'market'],
  budget:['План на 30 дней',`${single>=0?channels[single]+' · ':''}При бюджете ${money(f.cost)} модель даёт ${range(f)} обращений до устранения дублей. База — ${num(f.leads,1)}, прогноз покупок — ${num(f.sales,1)}.\n\n${spend}\n\nСтоимость обращения — ${money(f.cpl)}. Предел по заданному вкладу — ${money(f.cap)}. ${f.profit<0?'План не покрывает расходы. Сначала пересмотрите конверсию или ставку.':'Проверьте допущения по фактическим визитам и покупкам.'}\n\nЭто пример на заданных ставках, бюджет в интерфейсе не изменён.`,'forecast'],
  facts:['Фактические результаты',learn().text,'results'],
  zones:['Где начать тест',`${p.name}\n${what}\n\n${d.name} район — ${d.points.length} офисных зданий в выборке, ${num(d.pop)} жителей, ${d.stations.length} станций. ${d.test}\n\nИндекс показывает приоритет по трём признакам. Фактический спрос проверит пилот.`,'map'],
  audience:['Портрет клиентки',`${p.who} ${p.job}\n\nБарьер — ${p.barrier}\n\nПредложите на выбор — ${picks}. ${p.shot}\n\nПервые районы для сравнения — ${rank[0].name} и ${rank[1].name}.`,'market'],
  competitors:['Позиционирование',rivals.map(r=>r[0]+' · '+r[1]+' · '+r[2]).join('\n')+'\n\nСрез по отдельным предложениям. Стоит проверить ценность выбора посадки и маршрута до примерочной, прежде чем давать скидку.','market'],
  search:['Запросы и ответы',`Группа фраз — «${p.search}», «${inventory[p.items[0]].name.toLowerCase()} купить в Минске», «${p.search} с примеркой». Частотность не измерена. Отдельно проверить минус-слова «выкройка», «прокат», «оптом».\n\n${p.question}\n${p.answer}\n\nПроверить статью, фактическое наличие и источник ответа. На витрине пока стоит noindex.`,'search'],
  biz:['Письмо для согласования',pitch(Math.max(0,partner)),'b2b'],
  plan:['Следующие шаги',plan+'\n\nПервый сюжет — «'+p.idea+'».','plan'],
  address:['Бутик в Минске','ТРЦ Galileo, ул. Бобруйская, 6, 3-й этаж. Ежедневно с 10 до 22 часов. Наличие конкретной модели нужно подтвердить перед визитом.','map'],
  help:['Уточните задачу','Я разбираю вопросы по Минску, аудиториям, бюджетам, поиску, рекламе и B2B. Например, «Сколько лидов за 2000 BYN?» или «Сценарий Reels для свадьбы».','sources']
 }
 return choices[topic]
}
const topics=['Составь бриф для района','Сколько лидов за 1 500 BYN?','Какой бюджет на 40 заявок?','Где искать клиенток?','Сравни замеры районов','Сценарий Reels','Ключевые слова','Сравни конкурентов','Письмо для B2B','Разбери результаты']
let chat=[]
function answer(question){
 const text=question.trim().slice(0,320)
 if(!text)return
 const result=advise(text.replace(/(\d)\s+(?=\d{3}\b)/g,'$1'))
 chat.push({text,result})
 chat=chat.slice(-12)
 const r=$('#conversation')
 r.innerHTML=rows(chat.map(({text,result:[title,msg,path]},i)=>`<div class="userLine">${esc(text)}</div><article><h3>${esc(title)}</h3><div class="reply">${esc(msg)}</div><div class="between"><button class="textAction" data-copychat="${i}">${icon('copy',16)} Копировать</button><a class="textAction" href="#${path}">${nav.find(a=>a[0]===path)[1]} ${icon('next',16)}</a></div></article>`))
 r.lastElementChild.previousElementSibling.scrollIntoView({block:'start'})
}
function openAI(question){
 const p=persona(),d=current()
 openPanel('AI-маркетолог',`<div class="aiIntro"><div class="over">${d.name} район · ${p.label}</div><h2>Что разберём?</h2><p>Локальная модель распознаёт задачу и подбирает ответ по данным карты и вашим расчётам. Без доступа к рекламным аккаунтам и внешней нейросети.</p></div>
 <div class="prompts">${rows(topics.map(t=>`<button data-question="${t}">${t}</button>`))}</div>
 <div id="conversation" aria-live="polite"></div>
 <form id="chatForm"><input type="text" name="question" autocomplete="off" placeholder="Например, сколько лидов за 800 BYN?" aria-label="Вопрос маркетологу" maxlength="320" required/><button aria-label="Спросить" class="sq">${icon('send')}</button></form>`,'assistant')
 if(question)answer(question)
 else if(chat.length){const prior=chat.pop();answer(prior.text)}
}
