// The runway carries free-standing metal letters. On the narrower plinth the
// inscription is fixed to the stone, so only its relief and the lighting change.
function createLetters(root) {
  const sign=root.querySelector('.goldMark')
  const spark=sign.querySelector('.spark')
  const wide=matchMedia('(min-aspect-ratio:6/5)')
  const delays=[0,.063,.17,.19,.249,.36,.38,.45,.58]
  const letters=Array.from(sign.querySelectorAll('.ingot'),(node,i)=>({
    node, delay:delays[i], dot:node.parentNode.classList.contains('pearl'),
    middle: +node.dataset.width/2, x:+node.dataset.x, i,
    contact:node.previousElementSibling, polish:node.querySelector('.polish'),
    gradient:sign.querySelector('#light-'+i)
  }))
  const arc=x=>x>0&&x<1?4*x*(1-x):0
  const clamp=x=>Math.min(1,Math.max(0,x))
  let height, last
  function resize(){
    height=sign.parentElement.clientHeight*192/sign.clientHeight
    const t=last
    last=undefined
    if(t!==undefined)draw(t)
  }
  function draw(t){
    t=Math.min(2.65,Math.max(0,t))
    if(t===last || !Number.isFinite(height)) return
    last=t
    const desktop=wide.matches
    const sweep=desktop?t-1.10:t-.85
    // A pin of light on the last bead follows the reflection off the metal.
    const phase=clamp((sweep-(desktop ? .82:.91))/.46)
    const size=Math.sin(Math.PI*phase)
    spark.setAttribute('opacity',size)
    spark.setAttribute('transform','translate('+(desktop?944:1060)+' 162) scale('+
      (size*(desktop?1.12:1.55))+' '+(size*(desktop?1.12:2.48))+')')
    for(const {node,delay,dot,middle,contact,polish,gradient,x,i} of letters){
      const time=t-delay-(desktop?0:.28)
      const glowX=desktop?1190*sweep-168-x:1230*sweep-248-x-(i-4)*29
      const lit=glowX>-155 && glowX<2*middle+240 && time>.35
      if(lit)gradient.setAttribute('gradientTransform','translate('+glowX+' 0)')
      polish.setAttribute('opacity',lit?'.91':'0')
      if(time<=0){
        node.style.visibility='hidden'
        contact.style.opacity=0
        continue
      }
      node.style.visibility=''
      if(desktop){
        const fall=dot ? .69:.64
        const progress=clamp(time/fall), impact=time-fall
        const lift=.82*height*(1-progress*progress)
          +(dot?54:7)*arc(impact/(dot ? .32:.17))
          +(dot?11:1)*arc((impact-(dot ? .32:.17))/.14)
        const drift=dot?(i===8?1:-1)*36*(1-clamp(impact/.42)):.018*lift
        node.setAttribute('transform','translate('+drift+' '+(-lift)+')')
        node.style.opacity=clamp(time*4)
        contact.style.opacity=clamp(1-lift/95)
      }else{
        const p=1-(1-clamp(time/.54))**3
        node.style.opacity=clamp(time/.37)
        node.setAttribute('transform','translate(0 '+(37*(1-p))+')')
      }
    }
  }
  resize()
  return {draw,resize}
}
