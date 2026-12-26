// Included inside shop.js. Only the current page keeps the visitor's preferences.
const openStylist = (() => {
  const events = {wedding:'На свадьбу', evening:'На вечер', office:'В офис', day:'На каждый день'}
  const colors = {
    cherry:['Вишня','#82203a'], pearl:['Светлое','#f6e5cb'],
    sea:['Петроль','#1a535b'], neutral:['База','#483938']
  }
  // The earlier a look appears in an edit, the higher the preference.
  const edits = {
    wedding:['teal-scarf','plum-fringe','cappuccino-jumpsuit','coral-vest','bordeaux-gold','emerald-fringe','claret-vest','cocoa-maxi','lace-matinee'],
    evening:['noir-glow','bronze-suit','lace-matinee','bordeaux-gold','plum-fringe','ivory-mesh','emerald-fringe','cappuccino-jumpsuit','teal-scarf','white-dress','claret-vest','noir-beret','cocoa-courtyard','cocoa-maxi','navy-cape'],
    office:['graphite-suit','ivory-shirt','claret-vest','navy-cape','ivory-set','cocoa-courtyard','cocoa-maxi','teal-scarf'],
    day:['ivory-shirt','mint-dress','navy-cape','cocoa-maxi','coral-vest','ivory-set','white-dress','cocoa-courtyard','teal-scarf','noir-beret','claret-vest','graphite-suit']
  }
  const styles = {
    'Лаконично':['teal-scarf','claret-vest','cappuccino-jumpsuit','ivory-set','graphite-suit','ivory-shirt','navy-cape','lace-matinee'],
    'Яркий акцент':['coral-vest','emerald-fringe','ivory-mesh','plum-fringe','noir-glow','bordeaux-gold']
  }
  const advice = {
    'claret-vest':'Узкий пояс выделит талию. К винному жилету подойдёт молочный топ.',
    'plum-fringe':'Бахрома красиво движется при ходьбе. Добавьте гладкий клатч без декора.',
    'graphite-suit':'Затяните кулису на талии и добавьте светлую рубашку под жакет.',
    'ivory-mesh':'Сетку с мерцанием поддержат небольшие серебристые серьги.',
    'emerald-fringe':'Белый топ подчеркнёт цвет жакета, а тонкая цепочка дополнит вырез.',
    'ivory-set':'К квадратному вырезу подойдут короткое колье и жакет в тон.',
    'cocoa-maxi':'Длинная юбка вытягивает силуэт. Откройте запястья для тонкого браслета.',
    'navy-cape':'Наденьте кейп со светлым топом и широкими брюками с высокой талией.',
    'teal-scarf':'Перекиньте шарф через плечо, чтобы открыть линию шеи и показать серьги.',
    'coral-vest':'Сверкающие пуговицы уже привлекают внимание. Добавьте бежевые туфли.',
    'white-dress':'Подберите длину бретелей по фигуре и дополните образ яркими лодочками.',
    'cappuccino-jumpsuit':'Открытые плечи подчеркнут длинные серьги. На талию добавьте узкий ремень.',
    'noir-glow':'Мерцающая ткань хорошо сочетается с матовыми туфлями и клатчем.',
    'ivory-shirt':'Заправьте рубашку в прямые брюки и закатайте рукава до локтей.',
    'bordeaux-gold':'Золотистый отлив ткани подчеркнут небольшие серьги в тон.',
    'lace-matinee':'Кружевные рукава и высокий ворот оставьте открытыми. Добавьте клатч.',
    'cocoa-courtyard':'Завяжите бант сбоку и наденьте блузу с прямой тёмной юбкой.',
    'noir-beret':'К фактурной мини-юбке подойдут высокие сапоги и гладкая сумка.',
    'mint-dress':'Лёгкое плиссе на подоле дополните балетками и небольшой сумкой.',
    'bronze-suit':'Асимметричный топ с кружевом дополните лаконичными серьгами.'
  }
  const paletteOf = p => ['cherry','pearl','sea'][palettes.findIndex(t=>t.items.includes(p.id))] || 'neutral'
  const categories = [
    [/плать/,'Платья'], [/костюм|двойк/,'Костюмы'], [/комбинезон/,'Комбинезоны'],
    [/кейп|жакет/,'Жакеты'], [/рубаш|блуз/,'Блузы и рубашки'], [/комплект/,'Комплекты']
  ]
  const hues = [
    [/черн/,'Чёрный'], [/бел[аыоуе]/,'Белый'], [/молоч/,'Молочный'], [/изумруд/,'Изумрудный'],
    [/сливов/,'Сливовый'], [/винн/,'Винный'], [/бордо/,'Бордо'], [/коралл/,'Коралловый'],
    [/син[иьеяю]/,'Тёмно-синий'], [/шоколад/,'Шоколадный'], [/графит/,'Графитовый'],
    [/капучино/,'Капучино']
  ]
  const match = (text,rules) => rules.find(([pattern])=>pattern.test(text))?.[1] || ''
  const sameHue = (p,hue) => p.color===hue || (hue==='Белый'&&p.id==='ivory-shirt')
  function parse(text) {
    const raw=text.toLowerCase().replaceAll('ё','е')
    const exclude=raw.match(/(?:^|\s)(?:не(?: хочу)?|кроме|без)\s+[а-я-]+/g)||[]
    const t=exclude.reduce((s,word)=>match(word,hues)||match(word,categories)?s.replace(word,' '):s,raw)
    const avoid=match(exclude.join(' '),hues)
    const skip=match(exclude.join(' '),categories)
    const event=match(t,[[/свад|подружк[аи] невест/,'wedding'],[/офис|работ|делов|переговор/,'office'],
      [/вечер|ресторан|свидан|выпуск|торжеств|праздник|корпоратив|театр|день рожден/,'evening'],
      [/кажд|повседнев|прогул|город|выходн/,'day']])
    const palette=match(t,[[/светл|жемчуж/,'pearl'],[/вишн|красн/,'cherry'],[/петрол|зелен/,'sea'],[/нейтральн|базов/,'neutral']])
    const style=match(t,[[/элегант|лаконич|минимал|сдержан|строг/,'Лаконично'],[/ярк|эффектн|нарядн/,'Яркий акцент']])
    const budget=t.match(/(?:до|не дороже|максимум|бюджет|не больше)\s*[:—-]?\s*(\d{1,7})(?!\d)/)?.[1]
      || t.match(/(\d{1,7})\s*(?:byn|руб|р\.)/)?.[1] || ''
    const size=t.match(/(?:размер[а-я]*|разм\.?|р-р)\s*[:—-]?\s*(\d{2})(?!\d)/)?.[1]
      || t.match(/\b(\d{2})\s*(?:-?й\s*)?размер/)?.[1] || t.replace(/(?:до|бюджет)\s*\d+/g,'').match(/\b(44|46|48)\b(?!\s*(?:руб|byn))/)?.[1] || ''
    return {event,palette,budget,size,style,avoid,skip,category:match(t,categories),hue:match(t,hues)}
  }

  const blank=()=>({text:'',...parse('')})
  let state=blank(), results=false
  const group=(key,label,options)=>'<fieldset class="stylistGroup"><legend>'+label+'</legend><div>'+
    Object.entries(options).map(([v,name])=>'<button type="button" data-choice="'+key+'" value="'+esc(v)+'" aria-pressed="'+(state[key]===v)+'">'+
    (Array.isArray(name)?'<i style="background:'+name[1]+'"></i>'+name[0]:name)+'</button>').join('')+'</div></fieldset>'
  const hint=()=>[state.category,state.hue,state.style,state.avoid&&'Исключён цвет «'+state.avoid+'»',state.skip&&'Исключена категория «'+state.skip+'»'].filter(Boolean).join(' · ')

  function edit() {
    results=false
    openSheet('stylist','Стилист MI.RA.CH.',
      '<form class="stylistForm"><label for="stylistText">Какой образ вы ищете?</label>'+
      '<textarea id="stylistText" rows="2" maxlength="240" placeholder="На свадьбу, размер 46, до 500 BYN">'+esc(state.text)+'</textarea>'+
      '<div class="stylistHint" role="status"></div>'+
      group('event','Повод',events)+group('palette','Палитра',colors)+
      '<div class="stylistPair">'+group('size','Размер',Object.fromEntries(sizes.map(n=>[n,n])))+
      '<label>Цена до, '+esc(currency)+'<input type="number" inputmode="numeric" min="0" max="9999999" placeholder="Любая цена" value="'+state.budget+'"></label></div>'+
      '<div class="stylistActions"><button type="button" data-reset>Сбросить</button>'+
      '<button class="cta" type="submit">Подобрать '+icon('next',18)+'</button></div></form>')
    const form=$('.stylistForm',sheet), text=$('textarea',form), price=$('input',form)
    const choices=$$('[data-choice]',form)
    const sync=()=>{
      for (const b of choices) b.setAttribute('aria-pressed',String(state[b.dataset.choice]===b.value))
      const wrong=state.size && !sizes.includes(Number(state.size))
      $('.stylistHint',form).textContent=wrong?'Размер '+state.size+' вне линейки. Выберите '+sizes.join(', ')+'.':hint()
      $('button[type=submit]',form).disabled=!!wrong
    }
    for (const b of choices) b.onclick=()=>{
      const key=b.dataset.choice
      state[key]=b.value===state[key]?'':b.value
      if (key==='palette') state.hue=''
      sync()
    }
    text.oninput=()=>{
      const before=parse(state.text), next=parse(text.value)
      state.text=text.value
      for (const key of Object.keys(next)) {
        if (next[key] || before[key]) state[key]=next[key]
      }
      price.value=state.budget
      sync()
    }
    price.oninput=()=>{state.budget=price.value}
    $('[data-reset]',form).onclick=()=>{state=blank();edit()}
    form.onsubmit=e=>{e.preventDefault();show()}
    sync()
  }
  function show() {
    results=true
    const {event,palette,budget,size,category,hue,style,avoid,skip}=state
    if (state.text.trim() && !event && !palette && !budget && !size && !hint()) {
      $('.stylistHint',sheet).textContent='Уточните повод, тип одежды или цвет. Можно выбрать варианты ниже.'
      results=false
      return
    }
    const selected=edits[event]?.map(find).filter(Boolean) || products
    const picks=selected.filter(p=>
      (!category || p.category===category) &&
      (!hue || sameHue(p,hue)) && (!avoid || !sameHue(p,avoid)) && p.category!==skip &&
      (!palette || paletteOf(p)===palette) &&
      (!budget || p.price<=Number(budget)))
    if (style) picks.sort((a,b)=>Number(styles[style].includes(b.id))-Number(styles[style].includes(a.id)))
    const filters=[events[event],colors[palette]?.[0],hint(),size&&'Размер '+size,budget&&'До '+cash(+budget).replace(/ /g,'\u00a0')].filter(Boolean)
    const rows=picks.map((p,i)=>{
      const action=size?
        '<input type="hidden" data-size="'+size+'" aria-pressed="true"><button data-add="'+p.id+'" aria-label="В корзину · '+esc(p.name)+' · размер '+size+'">В корзину · '+size+' '+icon('bag',16)+'</button>':
        button('quick:'+p.id,'Выбрать размер '+icon('next',16),'','Выбрать размер · '+p.name)
      return '<article class="stylistPick"'+(i>=3?' hidden':'')+'><a href="'+entry(p)+'" aria-label="'+esc(p.name)+'">'+image(p)+'</a>'+
        '<div><a href="'+entry(p)+'">'+esc(p.name)+' '+icon('ne',14)+'</a><b>'+cash(p.price)+'</b>'+
        '<p>'+esc(advice[p.id]||p.description||p.color)+'</p>'+action+'</div></article>'
    }).join('')
    openSheet('stylist','Ваши образы',
      '<div class="stylistSummary"><span>'+esc(filters.join(' · ') || 'Из коллекции MI.RA.CH.')+'</span><button data-edit>Изменить</button></div>'+
      (picks.length?rows+(picks.length>3?'<button class="stylistMore">Ещё варианты '+icon('down',17)+'</button>':'')+
        '<p class="note">'+(provisional?'Цены предварительные. ':'')+'Наличие размера подтвердит бутик.</p>':
        '<p class="empty">Такого сочетания в подборке нет. Попробуйте изменить палитру, повод или бюджет.</p><button class="cta" data-edit>Изменить пожелания</button>'))
    for (const b of $$('[data-edit]',sheet)) b.onclick=edit
    const more=$('.stylistMore',sheet)
    if(more) more.onclick=()=>{
      const extra=$$('.stylistPick[hidden]',sheet)
      extra.slice(0,3).forEach(row=>row.hidden=false)
      if(extra.length<=3) more.hidden=true
    }
  }
  return ()=>results?show():edit()
})()
