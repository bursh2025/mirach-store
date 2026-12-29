const block=(title,body,extra='')=>`<section class="card inset ${extra}"><h2>${title}</h2>${body}</section>`
const box=(...items)=>`<div class="columns">${rows(items)}</div>`
const lead=(title,desc)=>head(title,desc)
const panelTitle=(a,b)=>`<div class="between"><h2>${a}</h2>${b}</div>`
const list=a=>`<ul>${a.map(t=>`<li>${t}</li>`).join('')}</ul>`
const strip=items=>`<div class="card strip">${rows(items)}</div>`
const channelNames=['Google Ads · Поиск','Meta Ads · Instagram','Яндекс Директ · Поиск']
const cc=['#793247','#198172','#c67a38']
function renderMarket(){
 const p=persona(),d=ranking(score)[0]
 return lead('Рынок и клиенты','Минск · спрос по ситуации покупки. Портреты ниже предстоит проверить интервью и продажами.')+
 strip([stat('Жителей Минска','1 995 091',source(0)),stat('Занятых женщин · 2025','547,7 тыс.',source(1)),stat('Instagram · вся Беларусь','3,9 млн',source(2))])+
 note('Цифры описывают разные группы. Занятость включает все отрасли. Оценка Instagram относится ко всей стране в конце 2026 года. По этим данным нельзя определить число покупательниц MI.RA.CH.')+
 segments()+`<section class="card profile"><img src="../images/${p.photo}.webp" alt="${p.name}"/><div class="inset">
 <div class="over">Гипотеза · ${d.name} район</div><h2>${p.name}</h2><p>${p.who}</p>
 <h3>Задача</h3><p>${p.job}</p><h3>Что мешает купить</h3><p>${p.barrier}</p><h3>Сюжет для ролика</h3><p>${p.shot}</p>
 <div class="buttons">${ask('Напиши рекламный текст','Создать объявление')}<a class="textAction" href="#map">К карте ${icon('next')}</a></div>
 </div></section>`+box(
 block('Что предложить',`<div class="products">${rows(p.items.map(product))}</div><p>Проверить наличие в размерах 44, 46, 48 перед запуском. Цены на витрине условные.</p>`),
 block('Как проверить спрос',`<p>Первые две зоны по выбранным весам — ${d.name} и ${ranking(score)[1].name} районы. Проверить один и тот же ролик при равном бюджете.</p>`+list(['Спросить на примерке, куда нужен образ и что было сложно выбрать.','Выделить тех, кто пришёл по объявлению. Записать район только со слов клиентки без адреса.','Сопоставить затраты на состоявшуюся примерку и покупку с учётом возвратов.'])))+
 block('Конкурентное поле',`<p>Ориентиры по отдельным жакетам и сервису. Примеры из доступных на 29.12.2026 версий каталогов. Цены могут измениться. Сравнение цен на комплект требует отдельной выборки.</p>
 <div class="tiles">${rows(rivals.map(([name,model,price,insight,url])=>`<article><h3>${external(url,name)}</h3><small>${model}</small><h4>${price}</h4><p>${insight}</p></article>`))}</div>`)+
 block('Как выделиться',`<p>Преимущество, которое можно показать в кадре уже сейчас, — движение ткани и посадка на модели. На витрине ${Object.keys(inventory).length} образов. Вместо общего обещания качества проверить конкретный выбор между двумя фасонами, примеркой у вокзала и подбором дома.</p><div class="chips">${rows([...new Set(Object.values(inventory).map(x=>x.category))].map(c=>`<span>${c} · ${Object.values(inventory).filter(x=>x.category===c).length}</span>`))}</div>`)
}
function at(path){return path.split('.').reduce((v,k)=>v[k],state)}
function field(path,label,max=100,min=0,step=.1){
 const id=path.replaceAll('.','-')
 return `<label class="field" for="f-${id}"><span>${label}</span><input id="f-${id}" inputmode="decimal" type="number" step="${step}" min="${min}" max="${max}" data-num="${path}" placeholder="—" value="${at(path)}"/></label>`
}
function forecast(paid=state.paid){
 const rows=paid.map(([cost,cpc,rate,ctr,freq],i)=>{
  const clicks=cost/cpc, leads=clicks*rate/100, impressions=clicks*100/ctr
  return {i,cost,clicks,leads,impressions,reach:freq?impressions/freq:null,cpl:leads?cost/leads:null}
 })
 const total=k=>sum(rows,r=>r[k])
 const leads=total('leads'),cost=total('cost'),visits=leads*state.visit/100,sales=visits*state.sale/100
 const cpl=leads?cost/leads:null,cap=state.contribution*state.visit*state.sale/10000
 return {rows,leads,cost,clicks:total('clicks'),visits,sales,cpl,cap,profit:sales*state.contribution-cost,low:leads*.75/1.2,high:sum(rows,r=>r.clicks/.8*Math.min(1,paid[r.i][2]*.0125))}
}
function allocate(budget,weights=state.paid.map(r=>r[0])){
 const w=sum(weights)?weights:[1,1,1]
 const shares=w.map(x=>Math.floor(budget*x/sum(w)))
 shares[w.indexOf(Math.max(...w))]+=budget-sum(shares)
 return state.paid.map((r,i)=>[shares[i],...r.slice(1)])
}
const range=f=>num(f.low)+'–'+num(f.high)
const resultRows=f=>rows(f.rows.map((r,i)=>`<tr><th><i style="background:${cc[i]}"></i>${channels[i]}</th><td>${num(r.cost)}</td><td>${num(r.impressions)}</td><td>${num(r.clicks)}</td><td>${num(r.leads,1)}</td><td>${num(r.cpl,2)}</td></tr>`))
function forecastSummary(){
 const f=forecast()
 return `<section class="card dark summary"><div class="between"><div><div class="over">Оценка на 30 дней</div><strong>${range(f)} <em>лидов</em></strong></div>${btn('forecastCsv',icon('down')+' CSV','outline')}</div>
 <div class="distribution">${rows(f.rows.map((r,i)=>`<i style="background:${['#f5b5b4','#72d2bb','#eeb26f'][i]};width:${f.leads?r.leads/f.leads*100:0}%"></i>`))}</div>
 <div class="metricRow">${stat('Бюджет, BYN',num(f.cost))}${stat('Клики',num(f.clicks))}${stat('Лиды · база',num(f.leads,1))}${stat('За лид, BYN',num(f.cpl,2))}</div></section>
 <div class="card inset">${panelTitle('Воронка по каналам',btn('method','Как считаем','textAction'))}
 <div class="tableWrap"><table><thead><tr><th>Источник</th><th>BYN</th><th>Показы</th><th>Клики</th><th>Лиды</th><th>BYN / лид</th></tr></thead><tbody>${resultRows(f)}</tbody></table></div>
 <p>Оценка охвата Meta при частоте ${num(state.paid[1][4],1)} — около <b>${num(f.rows[1].reach)} аккаунтов</b>. Это расчёт из показов без учёта лимита доступной аудитории. Уникальный охват поиска неизвестен.</p>
 <p>Для района «${current().name}» можно отдельно выделить долю бюджета в тест. Геотаргетинг и доступность аудитории проверьте в каждом кабинете.</p></div>`
}
function economics(){
 const f=forecast()
 return `<div class="metricRow">${stat('Примерки',num(f.visits,1))}${stat('Покупки',num(f.sales,1))}${stat('Предел за лид',money(f.cap))}</div><p class="notice ${f.profit<0?'negative':''}">Вклад за вычетом рекламы <strong>${money(f.profit)}</strong>. ${f.cost===0?'Бюджет не задан.':f.profit<0?'В этом сценарии расходы превышают вклад от продаж. Сначала проверить экономику на малом бюджете.':'Вклад покрывает рекламные расходы. Постоянные издержки не учтены.'}</p>`
}
function zoneSummary(){
 const pct=state.mix/100,f=forecast(),r=f.rows[1]
 return `<p>Для района «${current().name}» при сохранении параметров каналов — <b>${money(f.cost*pct)}</b>, около ${num(f.clicks*pct)} переходов и ${num(f.leads*pct,1)} лидов. Условный охват Meta — ${num(r.reach*pct)} аккаунтов. Это альтернативное распределение части общего бюджета. На карте для сравнения показано распределение по индексу.</p>`
}
function renderForecast(){
 const f=forecast()
 return lead('Прогноз лидов','Модель на 30 дней в BYN. Данные рекламных кабинетов не подключены.')+
 note('Все ставки и конверсии — изменяемые примеры. Лидом считаем уникальное обращение по конкретному образу с запросом примерки. Итог по каналам до удаления возможных дублей. Заказы отключены.')+
 `<section class="card inset budget"><label class="field"><span>Общий бюджет, BYN</span><input type="number" inputmode="numeric" id="budget" min="0" max="1000000" step="1" value="${f.cost}"/></label><input id="slider" aria-label="Общий бюджет в BYN" type="range" min="0" max="${Math.max(f.cost,10000)}" step="10" value="${f.cost}"/><div class="buttons">${btn('resetSpend','Сбросить пример','textAction')}${ask('Что изменить в бюджете?','Разобрать план')}</div></section>
 <div id="summary" class="stack">${forecastSummary()}</div>
 <div class="planner">${segments()}${zonePicker()}</div><div class="trio">${rows(channelNames.map((name,i)=>`<article class="card inset channel" style="--brand:${cc[i]}"><h3>${name}</h3>
 <div class="formGrid">${field('paid.'+i+'.0','Бюджет, BYN',1000000,0,1)}${field('paid.'+i+'.1','Клик, BYN',1000,.01,.01)}${field('paid.'+i+'.2','Клик → лид, %') +field('paid.'+i+'.3','CTR, %',100,.01,.01)}${i===1?field('paid.1.4','Частота показов',100,1):''}</div>
 <p>${['Фразы с намерением купить. Подтвердить оплату в аккаунте из Беларуси.','Проверить показы по Минску, оплату и доступность плейсментов в Ads Manager.','Проверить запросы, регион и прогноз ставок на поиске отдельно от сетей.'][i]}</p>${source(6+i)}<button class="textAction" data-ad="${i}">Бриф канала ${icon('next',16)}</button></article>`))}</div>`+
 box(block('От заявки до покупки',`<div class="formGrid">${field('visit','Лид → примерка, %')+field('sale','Примерка → покупка, %')+field('contribution','Вклад с покупки, BYN',100000)}</div><p>Вклад — выручка с покупки минус себестоимость, переменные расходы, доставка и ожидаемые возвраты.</p><div id="economics">${economics()}</div>`),
 block('Районный тест',`<div class="formGrid">${field('mix','Доля бюджета, %')}</div><div id="zoneCalc">${zoneSummary()}</div><p>CTR — доля кликов в показах. Меняйте цену клика после сверки с прогнозами площадок. Ставки не включают дополнительные сборы.</p><a class="textAction" href="#results">Сверить с фактом ${icon('next')}</a>`))+
 note('SEO, AEO и GEO моделируются отдельно после разрешения индексации. B2B учитывается по компаниям и пилотам. Эти показатели не складываются с платными лидами.')
}
function zonePicker(){return `<label class="field"><span>Район</span><select id="district">${rows(stats.map(a=>`<option value="${a.id}" ${a===current()?'selected':''}>${a.name}</option>`))}</select></label>`}
function organicSummary(){
 const [sessions,cr,ai,aiRate]=state.organic
 return `<p class="notice">После открытия индексации при заданных допущениях за месяц из поиска — <strong>${num(sessions*cr/100,1)}</strong> лида, по отдельным переходам от ассистентов — <strong>${num(ai*aiRate/100,1)}</strong>. В платный план не входят.</p>`
}
const checks=['Сверить название, адрес, этаж и часы в Galileo, Яндекс Картах, профиле Google и на сайте.','Проверить видимый текст о примерке и возвратах и отметить дату последней сверки.','После подтверждения реальных цен и наличия проверить данные Product и предложения Offer.','После отдельного решения владельца проверить индексирование публичных страниц. Оставить /admin закрытым от индексации.','Протестировать десять реальных вопросов в поиске и ассистентах. Записать дату, ответ, источник и ошибки.']
function checklist(items,key,prefix=''){
 return `<div class="checklist">${rows(items.map((x,i)=>`<label><input type="checkbox" data-check="${key}.${prefix}${i}" ${state[key][prefix+i]?'checked':''}/><span>${x}</span></label>`))}</div>`
}
function renderSearch(){
 const p=persona()
 return head('SEO, AEO и GEO','Поисковые запросы, прямые ответы и упоминания бренда в ИИ-сервисах.')+
 note('На витрине стоит noindex. Материалы можно подготовить сейчас. Прогноз органики ниже рассчитан на будущий месяц после разрешения индексации. Страница маркетинга настройки сайта не меняет.')+
 segments()+`<div class="trio search">
 ${block('SEO',`<small>Обычный поиск</small><h3>«${p.search}»</h3><p>Задача категории — показать ассортимент и направить к примерке. Не дублировать заголовок статьи.</p>${external('../'+p.page,'Открыть категорию')}`)}
 ${block('AEO',`<small>Короткий ответ</small><h3>${p.question}</h3><p>${p.answer}</p>${btn('copyAnswer',icon('copy',15)+' Копировать ответ','textAction')}`)}
 ${block('GEO',`<small>Генеративный поиск</small><h3>Может ли ассистент назвать источник?</h3><p>В статье связать совет с конкретной моделью, видео, адресом и проверяемыми условиями. Проверить, ссылается ли ответ на эту страницу.</p>${external('../journal/'+p.article+'/','Статья журнала')}`)}
 </div>`+
 block('Поисковые намерения',`<div class="queryList">${rows(personas.map(x=>`<div><div><strong>${x.search}</strong><p>${x.question}</p></div>${external('../'+x.page,'Категория')}${external('../journal/'+x.article+'/','Журнал')}</div>`))}<div><div><strong>Где примерить MI.RA.CH. в Минске?</strong><p>ТРЦ Galileo, ул. Бобруйская, 6, 3-й этаж. Ежедневно с 10 до 22 часов. Сверить наличие перед поездкой.</p></div>${external('../#boutique-banner','Адрес')}${external('../journal/gde-kupit-v-minske/','Маршрут')}</div></div><p>Это кластеризация по смыслу. Частотность фраз нужно получить в Wordstat и Планировщике Google.</p>`)+
 box(block('Проверки перед запуском',`<p>В исходной витрине есть ClothingStore, карточки Product, категории и журнал. Сверять после изменений. Отметки хранятся на устройстве.</p>${checklist(checks,'checks')}`),
 block('Отдельный сценарий органики',`<div class="formGrid">${field('organic.0','Сеансы из поиска',1000000,0,1)+field('organic.1','В лид, %')+field('organic.2','Сеансы от ИИ',1000000,0,1)+field('organic.3','В лид, %')}</div><div id="organic">${organicSummary()}</div><p>Сеансы от ассистентов учитывать только по различимым источникам переходов. AI-ответы в самом поиске могут пересекаться с SEO. Упоминание без клика не считается лидом.</p>${source(9)}`))+
 block('Журнал видимости в ИИ',`<p>Повторяйте одинаковые вопросы в выбранной системе. Ответы могут меняться. Доля ответов со ссылкой характеризует только эту серию проверок.</p>
 <form id="visibility"><div class="formGrid wide"><label class="field"><span>Вопрос</span><select name="topic">${rows([...personas.map(x=>x.question),'Где находится MI.RA.CH. в Минске?'].map((x,i)=>`<option value="${i}" ${i===state.segment?'selected':''}>${x}</option>`))}</select></label>
 <label class="field"><span>Сервис</span><select name="engine"><option>Google</option><option>Яндекс</option><option>ChatGPT</option><option>Gemini</option><option>Perplexity</option></select></label>
 <label class="field"><span>Наблюдение</span><select name="found"><option>Бренд не назван</option><option>Есть упоминание</option><option>Есть ссылка на сайт</option><option>Ошибка в ответе</option></select></label></div><button class="outline">Записать проверку</button></form>
 <div id="logs">${logList()}</div>`)
}
function logList(){
 const a=state.tests
 return `<p>Проверок · ${a.length} &nbsp; Со ссылкой · ${a.length?num(a.filter(x=>x.found==='Есть ссылка на сайт').length/a.length*100,1)+'%':'—'}</p>`+a.slice(0,12).map((x,i)=>`<div class="log"><span>${esc(x.date)} · ${esc(x.engine)} · ${esc(x.found)}<small>${esc(x.question)}</small></span><button class="sq" aria-label="Удалить проверку" data-remove="${i}">${icon('x')}</button></div>`).join('')
}
const stages=['Идея','Оценено','Связались','Встреча','Пилот','Пауза']
function pitch(i){
 const [name,,,idea]=partners[i]
 return `Здравствуйте, команда ${name}! Мы представляем минский бутик женской одежды MI.RA.CH. в ТРЦ Galileo. Предлагаем обсудить небольшой совместный проект. ${idea} Со своей стороны подготовим подборку вещей и разбор сочетаний. Предлагаем заранее согласовать формат, бюджет и удобное время. С кем можно обсудить пилот?`
}
function bizSummary(){
 const [n,a,b,c,d]=state.business, replies=n*a/100,runs=replies*b/100
 return `<div class="metricRow">${stat('Ответы',num(replies,1))}${stat('Пилоты',num(runs,1))}${stat('Личные заявки',num(runs*c*d/100,1))}</div><p>Пилоты = контакты × доля ответов × переход к пилоту. Личные заявки = пилоты × участницы × доля заявок. Это будущий сценарий без подтверждённых партнёрств.</p>`
}
function renderBiz(){
 return head('Партнёрства B2B','Пилот для офисов и деловых сообществ Минска. Примерка по желанию участниц.')+
 `<section class="card inset dark"><div class="over">Первый пилот</div><h2>Один обеденный перерыв. Три образа.</h2><p>Собрать 6–8 участниц в переговорной, показать деловую капсулу и предложить индивидуальное время в бутике. Сначала согласовать площадку, расходы и доступные размеры. Обмениваться только итоговыми числами.</p><div class="buttons">${btn('bizCopy',icon('copy')+' Скопировать план встречи','outline')}${btn('bizCsv',icon('down')+' Статусы CSV','outline')}</div></section>`+
 `<div class="columns">${rows(partners.map(([name,type,decision,idea,url],i)=>`<section class="card inset partner"><div class="between"><div><small>${type}</small><h2>${external(url,name)}</h2></div>
 <select aria-label="Статус ${name}" data-partner="${i}">${rows(stages.map((s,k)=>`<option value="${k}" ${state.stages[i]===k?'selected':''}>${s}</option>`))}</select></div><h3>Кому предложить · ${decision}</h3><p>${idea}</p><button class="textAction" data-pitch="${i}">Текст предложения ${icon('next')}</button></section>`))}</div>`+
 note('Организации приведены как кандидаты по открытым страницам. Подтвердите актуальность площадок, интерес и порядок обращения. Из кабинета письма не отправляются.')+
 block('Воронка B2B на месяц',`<div class="formGrid wide">${rows(['Организаций','Ответили, %','Ответ → пилот, %','Участниц на пилот','Запросили примерку, %'].map((s,i)=>field('business.'+i,s,i===0||i===3?10000:100,0,1)))}</div><div id="bizSummary">${bizSummary()}</div>`)
}
const briefMeeting='0–5 мин. Собрать вопросы о дресс-коде.\n5–15 мин. Показать жилет, жакет и платье в движении.\n15–25 мин. Разобрать сочетания с базовыми вещами участниц.\n25–30 мин. Дать ссылку на подборку и возможность самостоятельно записаться в бутик. Через неделю сравнить число участниц, записей, визитов и покупок.'
const allTasks=weeks.reduce((n,w)=>n+w[2].length,0)
const taskCount=()=>Object.values(state.tasks).filter(Boolean).length
function progress(){
 return `<div class="between"><strong>Выполнено ${taskCount()} из ${allTasks}</strong>${btn('copyPlan',icon('copy')+' Копировать план','textAction')}</div><progress max="${allTasks}" value="${taskCount()}"></progress>`
}
const landing=(channel,content,slug=persona().page)=>{
 const u=new URL(slug,'https://bursh2025.github.io/mirach-store/')
 u.searchParams.set('utm_source',['google','instagram','yandex','partner'][channel])
 u.searchParams.set('utm_medium',['cpc','paid_social','cpc','referral'][channel])
 u.searchParams.set('utm_campaign','minsk_'+persona().id+'_'+current().id)
 u.searchParams.set('utm_content',content)
 return u.href
}
function renderPlan(){
 return head('План на 30 дней','От подготовки канала записи до решения о повторном тесте.')+segments()+
 `<div class="card inset" id="progress">${progress()}</div><div class="columns">${rows(weeks.map(([name,days,items],i)=>block(name,`<span class="over">${days}</span>${checklist(items,'tasks',i+'-')}`)))}</div>`+
 block('Ссылка для теста',`<p>Отдельная ссылка для каждого варианта. Метки помогают различать источники, но сами не собирают статистику.</p>
 <div class="formGrid wide">${zonePicker()}<label class="field"><span>Канал</span><select id="utmChannel">${rows([...channels,'Партнёр'].map((s,i)=>`<option value="${i}">${s}</option>`))}</select></label><label class="field"><span>Материал</span><select id="adFormat"><option value="fit_a">А · Посадка</option><option value="look_b">Б · Готовый образ</option></select></label></div>
 <pre id="linkValue">${esc(landing(0,'fit_a'))}</pre><div class="buttons">${btn('copyLink',icon('copy')+' Скопировать ссылку')+ask('Создай объявление для кампании','Написать креатив')}</div>`)+
 block('Как считать результат',list(['Открытие карточки и просмотр видео — сигналы интереса. Подтверждённое обращение хранить как отдельное событие.','Для каждого источника отмечать расходы, клики, уникальные обращения, состоявшиеся примерки и покупки за вычетом возвратов.','Выбрать одно правило атрибуции, например последний значимый переход за 7 дней. Удалять дубли до ввода сводных чисел.','Остановить расход при поломке записи. Если потрачены две предельные стоимости лида без заявок, проверить трафик и посадочную страницу. Это правило теста, не гарантия эффективности.']))
}
function measured(){
 return state.facts.map((r,i)=>{
  if(r.some(x=>x===''))return {message:'Ввод не завершён',i}
  const [cost,clicks,leads,visits,sales]=r
  if(clicks<leads||leads<visits||visits<sales)return {message:'Проверьте последовательность этапов',i}
  if(!clicks||!cost)return {message:'Недостаточно данных о расходах и кликах',i}
  // Beta-binomial smoothing with prior strength of 50 clicks around the planning rate.
  const rate=(leads+50*state.paid[i][2]/100)/(clicks+50)
  return {i,cost,clicks,leads,visits,sales,rate,quality:rate*clicks/cost,profit:sales*state.contribution-cost}
 })
}
function learn(){
 const a=measured(),list=a.filter(x=>x.clicks>=50)
 const best=list.sort((a,b)=>b.quality-a.quality)[0]
 if(!best||list.length<2||!best.leads)return {text:'Для сравнения заполните минимум два канала с 50 кликами каждый и хотя бы одним обращением у лидера. Пока данных мало, оставьте тестовые доли.'}
 const from=list.filter(r=>r!==best&&state.paid[r.i][0]>0).at(-1)
 if(!from||best.quality<=from.quality*1.1)return {text:'Нет убедительного преимущества по расчётной стоимости обращения. Сохраните доли и проверьте качество примерок.'}
 if(best.profit<0||!best.sales)return {text:channels[best.i]+' лидирует по оценке обращений на рубль, но пока не подтвердил окупаемость продажами. Не увеличивайте расходы до проверки визитов и возвратов.'}
 const move=Math.min(Math.floor(state.paid[from.i][0]*.15),1000000-state.paid[best.i][0])
 if(move<1)return {text:'Нет доступного бюджета для переносов в пределах модели.'}
 return {text:`В следующем тесте попробуйте перенести ${money(move)} из ${channels[from.i]} в ${channels[best.i]}. ${from.quality?'Оценка обращений на рубль выше на '+num((best.quality/from.quality-1)*100)+'%.':'У второго канала пока нет обращений.'} Сравните результат при одинаковых креативах. Выборка не доказывает превосходство канала.`,from:from.i,to:best.i,move}
}
function factSummary(){
 const suggestion=learn()
 return `<div class="tableWrap"><table><thead><tr><th>Источник</th><th>За лид</th><th>За визит</th><th>За покупку</th><th>Вклад после рекламы</th></tr></thead><tbody>${rows(measured().map(x=>`<tr><th>${channels[x.i]}</th>${x.message?`<td colspan="4">${x.message}</td>`:`<td>${money(x.cost/x.leads)}</td><td>${money(x.cost/x.visits)}</td><td>${money(x.cost/x.sales)}</td><td>${money(x.profit)}</td>`}</tr>`))}</tbody></table></div>
 <h3>Совет по распределению бюджета</h3><p>${suggestion.text}</p>${suggestion.move?btn('shift','Перенести в прогноз','primary'):''}`
}
function renderResults(){
 return head('Результаты','Введите сводные числа за один и тот же 30-дневный период. Поля без наблюдений оставьте пустыми.')+
 note('Только на этом устройстве. Страница публичная, без авторизации. Не вводите персональные и конфиденциальные данные. Для переноса используйте выгрузку отчёта.')+
 `<div class="trio">${rows(channels.map((c,i)=>`<section class="card inset channel" style="--brand:${cc[i]}"><h3>${c}</h3><div class="formGrid">${rows(['Расход, BYN','Клики','Лиды','Примерки','Покупки'].map((l,k)=>field('facts.'+i+'.'+k,l,10000000,0,k?1:.01)))}</div></section>`))}</div>`+
 block('Стоимость результата',`<div id="factSummary">${factSummary()}</div><p>Вклад с покупки берём из раздела «Прогноз лидов». Для планирования сглаживаем долю заявок с учётом исходной гипотезы и 50 условных кликов. Порог в 50 реальных кликов и шаг в 15% бюджета донора — правила пилота.</p>`)+
 block('Данные браузера',`<p>Записи не отправляются на сервер, не синхронизируются между устройствами и могут исчезнуть при очистке данных сайта. Отчёт содержит введённые показатели.</p><div class="buttons">${btn('export',icon('down')+' Скачать отчёт')+btn('erase','Сбросить мои данные','textAction')}</div>`)
}
function renderSources(){
 return lead('Источники и методика','Исследование на 29 декабря 2026 года. Даты наблюдений и границы применимости даны отдельно.')+
 block('Как читать карту',`<p>На карте ${num(sum(stats,x=>x.pop))} жителей по сводке на 1 января 2026 года. Привязка зданий и станций основана на снимке OSM от 29 декабря 2026 года.</p>
 <p>Показаны только основные территории девяти районов. Удалённая территория аэропорта не отображается. Геометрия упрощена. Значок Galileo отмечает ориентир. Линии метро соединяют станции схематично.</p>
 <p>Учтено ${sum(stats,x=>x.points.length)} объектов типа way с меткой building=office по центру ограничивающего прямоугольника. В выборке ${sum(stats,x=>x.stations.length)} точек станций метро. Пересадки считаются по отдельным станциям. Границы, неполное покрытие OSM и расположение входов влияют на результат. Количество меток не показывает число работников или пассажиропоток.</p>
 <p>Индекс — взвешенная сумма трёх показателей, делённых на максимум по каждому столбцу, в шкале 0–100. Веса экспертные. Расчёт помогает выбрать первый тест без оценки достатка и индивидуальных характеристик.</p>
 <div class="buttons">${btn('weights','Изменить веса')+btn('geo','Геоданные JSON')}${external('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}</div>`)+
 block('Публикации и документация',`<div class="sources">${rows(sources.map(([name,who,what,url])=>`<div><h3>${external(url,name)}</h3><small>${who}</small><p>${what}</p></div>`))}</div>`)+
 block('Ограничения исследования',`<p>Данные о реальных продажах, ценах магазина, объявлениях и клиентской базе не использовались. Ориентиры конкурентов и ссылки на партнёров размещены рядом с соответствующими примерами. Перепроверьте их перед запуском. Прогнозные числа не берутся из кабинетов площадок.</p><p>AI-маркетолог использует локальную модель классификации вопросов, базу исследования и статистическую оценку эффективности. Ответы составляются из проверяемых блоков. Это узкоспециализированный инструмент без внешней языковой модели, доступа к счетам и отправки сообщений.</p>`)
}

function sampleKey(d){return persona().id+'-'+d.id}
function actual(d){return state.observed[sampleKey(d)]}
function sampleCard(d){
 const a=actual(d)
 return `<div class="reachPanel observed">
 <strong>${a?'Охват Meta · '+num(a[1]):'Замера пока нет'}</strong>
 ${a?`<p>Расход ${money(a[0])} · лидов ${num(a[2])} · визитов ${num(a[3])}. Стоимость лида · ${money(a[0]/a[2])}</p>`:''}
 <small>План · ${num(reach(d))} аккаунтов на 30 дней</small>
 ${btn('sample',a?'Изменить замер':'Внести замер','textAction')}</div>`
}
function openSample(){
 const d=current(),a=actual(d),p=persona()
 openPanel('Замер по району',`<p>${d.name} район · ${p.label}. Один 30-дневный период, один сегмент, только Meta. Введите агрегированные данные из одной группы объявлений. Для сравнения районов используйте одинаковые даты.</p>
 <form id="sampleForm"><div class="formGrid">${rows(['Расход, BYN','Охват, аккаунты','Лиды','Примерки'].map((l,i)=>`<label class="field"><span>${l}</span><input type="number" inputmode="decimal" min="0" max="10000000" step="${i?1:.01}" value="${a?a[i]:''}" name="value" required/></label>`))}</div>
 <p>Проверяйте доступность отчёта по выбранной зоне. Если площадка не разделяет районы, оставьте замер пустым. Новая запись заменяет прежнюю. Общая воронка раздела «Результаты» не меняется.</p>
 <div class="buttons"><button class="primary">Сохранить замер</button>${a?btn('clearSample','Удалить замер','textAction'):''}</div>
 </form>`)
}
function sampleTable(){
 return block('Замеры районов · Meta',`<p>${persona().name} · сравнение расходов и обращений за сопоставимые 30 дней. Охваты могут пересекаться. Тире означает, что наблюдений нет.</p>
 <div class="tableWrap"><table><thead><tr><th>Район</th><th>План охвата</th><th>Факт</th><th>BYN</th><th>Лиды</th><th>Визиты</th><th>BYN / лид</th></tr></thead>
 <tbody>${rows(ranking(score).map(d=>{const a=actual(d);return `<tr><th><button data-measure="${d.id}" class="textAction">${d.name} ${icon('plus',14)}</button></th><td>${num(reach(d))}</td>${a?rows([a[1],a[0],a[2],a[3],a[0]/a[2]].map(n=>`<td>${num(n,2)}</td>`)):'<td colspan="5">—</td>'}</tr>`}))}</tbody></table></div>`)
}

function campaign(i){
 const p=persona(),d=current()
 const article=inventory[p.items[0]].name
 const concepts=[
  ['Визит из поиска','Разделить общие запросы и бренд MI.RA.CH. Для локального теста проверить настройку присутствия и исключения регионов.',p.search,`${p.cta} в Минске. Посмотрите посадку на видео. Бутик MI.RA.CH. в ТРЦ Galileo, 3-й этаж.`,'Запросы с покупкой, категория с конкретным фасоном и городом. Проверить нерелевантные запросы «выкройка» и «прокат».','https://support.google.com/google-ads/answer/1722043?hl=ru'],
  ['Видео в Instagram','Две версии вертикального ролика. Менять только открывающий кадр. Географию сверить с доступными настройками аудитории.',p.idea,`${article} в движении. ${p.cta} и примерить в Galileo, 3-й этаж. MI.RA.CH. · Минск.`,p.shot,'https://en-gb.facebook.com/business/ads/'],
  ['Горячий спрос по району','Проверить настройки региона и расширенного геотаргетинга. Поиск и сети измерять раздельно.',`${article} в Минске · MI.RA.CH.`,`${p.cta}. Рядом с вокзалом. Смотрите детали кроя до поездки в Galileo.`,`Проверить группу «${p.search}» и отдельное сочетание с «примерка». Для сравнения оставить одинаковые часы показа.`,'https://yandex.ru/support/direct/ru/efficiency/geotargeting?lang=ru']
 ]
 const [title,geo,headline,body,idea,ref]=concepts[i]
 return {title,ref,text:`${channels[i]} · ${p.label}\n${d.name} район · ${d.spot}\n\n${geo}\n${idea}\n\nЗаголовок\n${headline}\n\nТекст\n${body}\n\n${landing(i,'fit_a')}\n\nКритерий пилота — состоявшаяся примерка. До запуска подтвердить наличие, запись, требования площадки и оплату. Ограничение расходов для первого этапа — до ${money(state.paid[i][0]*.2)} из плана канала.`}
}
function openCampaign(i){
 const a=campaign(i)
 openPanel(a.title,`<pre>${esc(a.text)}</pre><div class="buttons"><button class="primary" data-copyad="${i}">${icon('copy')} Копировать бриф</button>${external(a.ref,'Справка площадки')}</div>`)
}
