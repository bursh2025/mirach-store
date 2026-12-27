// The static composition is the final frame. Play the reveal only when the
// two images are ready, and never hold up product navigation for the intro.
function startPremiere(root) {
  const replay=root.querySelector('.premiere-play')
  const last=root.querySelector('.projection').lastElementChild
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const key='mirach:premiere:8'
  let timer
  function state(busy){
    root.toggleAttribute('data-busy',busy)
    replay.title=busy?'Пропустить показ':'Повторить показ'
    replay.setAttribute('aria-label',replay.title)
  }
  function finish(){
    clearTimeout(timer)
    root.removeAttribute('data-playing')
    state(false)
  }
  function show(){
    clearTimeout(timer)
    state(true)
    root.setAttribute('data-playing','')
    try{sessionStorage.setItem(key,'1')}catch{}
    timer=setTimeout(finish,4200)
  }
  last.addEventListener('animationend',finish)
  replay.addEventListener('click',()=>root.hasAttribute('data-busy')?finish():show())
  document.addEventListener('click',event=>{
    if(root.hasAttribute('data-busy')&&!replay.contains(event.target))finish()
  },true)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()})
  reduced.addEventListener('change',finish)
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)finish()}).observe(root)
  root.dataset.ready=''
  let play=!location.hash&&!reduced.matches&&!navigator.connection?.saveData
  try{
    play &&= !sessionStorage.getItem(key)||new URLSearchParams(location.search).has('show')
  }catch{}
  if(!play)return
  state(true)
  const model=new Image()
  model.src='premiere/stars.webp'
  timer=setTimeout(finish,5000)
  Promise.all([model.decode(),root.querySelector('.backdrop').decode()]).then(()=>{
    if(!root.hasAttribute('data-busy')||root.hasAttribute('data-playing'))return
    if(window.scrollY>80||document.hidden)return finish()
    show()
  }).catch(finish)
}
startPremiere(document.querySelector('.runway'))
