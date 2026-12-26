// Inlined together with letters.js for the offline storefront.
function startPremiere(root) {
  const part = selector => root.querySelector(selector)
  const stage = part('.stage'), play = part('.premiere-play')
  const camera = part('.camera')
  const letters = createLetters(root), light = part('.limelight')
  const looks = [...root.querySelectorAll('[data-look]')]
  const glow = part('.runwayGlow')
  const wine = looks.findIndex(b=>b.dataset.look==='wine')
  const emerald = looks.findIndex(b=>b.dataset.look==='petrol')
  // The same photo under different lights. Only the background fades.
  const backdrop = part('.backdrop')
  const layers = looks.map((button,index)=>{
    if(index===wine) return backdrop
    const layer = backdrop.cloneNode()
    layer.classList.add(button.dataset.look)
    layer.style.opacity = 0
    camera.insertBefore(layer,light)
    return layer
  })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const seen = 'mirach:premiere:5'
  const clamp = n => Math.max(0, Math.min(1, n))
  function ease(t, start=0, end=1) {
    const x = clamp((t-start)/(end-start))
    return x*x*(3-2*x)
  }

  let look = wine, frame = 0, animation = null
  function dress(index) {
    if (index === look) return
    look = index
    root.dataset.palette = looks[index].dataset.look
    stage.dataset.quick = looks[index].dataset.product
    stage.setAttribute('aria-label','Выбрать размер · '+looks[index].getAttribute('aria-label'))
    looks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  }
  function lens(zoom, dropTime=2.2) {
    camera.style.transform = zoom===1?'':'scale('+zoom+')'
    letters.draw(dropTime)
  }
  function transition(from,to,offset) {
    const mix=ease(offset,-.35,.35)
    // Cut on matched poses. Keep the two silhouettes from overlapping.
    dress(offset<0?from:to)
    layers.forEach((layer,i)=>{
      if(i!==wine) layer.style.opacity=i===to?mix:i===from?1-mix:0
    })
    const pulse=Math.abs(offset)<.7?Math.exp(-((offset/.205)**2)):0
    light.style.opacity=.43+.42*pulse
    glow.style.opacity=.5*pulse
    if(pulse) glow.style.transform='translate3d('+(41*offset)+'%,0,0)'
  }
  function setBusy(busy) {
    root.toggleAttribute('data-busy',busy)
    const label = busy?'Пропустить показ':'Повторить показ'
    play.setAttribute('aria-label',label)
    play.title = label
    camera.style.willChange = busy?'transform':'auto'
  }
  function finish(index=look) {
    cancelAnimationFrame(frame)
    animation = null
    transition(look,index,1)
    lens(1)
    setBusy(false)
  }
  function tick(now) {
    if (!animation) return
    const {start,duration,render,end} = animation
    const t = Math.max(0,(now-start)/1000)
    if(t>=duration) { end();return }
    render(t)
    frame=requestAnimationFrame(tick)
  }
  function animate(duration,render,end) {
    cancelAnimationFrame(frame)
    animation = {duration,render,end,start:performance.now()}
    setBusy(true)
    tick(animation.start)
  }
  function change(index) {
    if (reduced.matches || index===look) return finish(index)
    const last = look
    animate(.82,t=>{
      const p=t/.82
      transition(last,index,t-.41)
      lens(1+.12*Math.sin(p*Math.PI))
    },()=>finish(index))
  }

  // One automatic change. The other swatches remain available by touch.
  function showFrame(t) {
    const zoom=1+.78*(1-ease(t,.02,1.91))
      +.515*(ease(t,2.4,4.18)-ease(t,4.18,5.95))
    transition(wine,emerald,t-2.24)
    lens(zoom,t-5.8)
  }
  function show() {
    animate(7.6,showFrame,()=>finish(emerald))
  }

  looks.forEach((button,index)=>button.addEventListener('click',()=>change(index)))
  play.addEventListener('click',()=>animation?finish():show())
  stage.addEventListener('click',leave)
  function leave() {
    if (animation) finish()
  }
  document.addEventListener('visibilitychange',()=>{if (document.hidden) leave()})
  reduced.addEventListener('change',leave)
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting) leave()}).observe(root)
  new ResizeObserver(()=>letters.resize()).observe(root)
  document.addEventListener('click',e=>{if(!root.contains(e.target)||e.target.closest('.discover')) leave()})
  // Run once per tab. ?show=1 is a repeatable preview link.
  let premiere=!location.hash && !reduced.matches && !navigator.connection?.saveData
  try {
    premiere &&= !sessionStorage.getItem(seen) || new URLSearchParams(location.search).has('show')
  } catch {}
  root.dataset.ready=''
  if (!premiere) finish()
  else {
    showFrame(0)
    const waiting = animation = {}
    setBusy(true)
    const figures = new Image()
    figures.src = 'premiere/stars.webp'
    const ready = [figures.decode(),backdrop.decode()]
    const timeout=setTimeout(()=>{if(animation===waiting) finish()},2600)
    Promise.all(ready).then(()=>{
      if(animation!==waiting) return
      if (window.scrollY>80||document.hidden) return finish()
      try {sessionStorage.setItem(seen,'1')} catch {}
      show()
    }).catch(()=>{if(animation===waiting) finish()}).finally(()=>clearTimeout(timeout))
  }
}
startPremiere(document.querySelector('.runway'))
