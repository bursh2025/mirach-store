// The SVG is behind the model and doubles as the static wordmark without JS.
// Use its own coordinates for the fall so the camera never moves the landing point.
function createLetters(root) {
  const sign = root.querySelector('.projection')
  const model = root.querySelector('.mannequin')
  const span = sign.viewBox.baseVal.width
  const delays = [0,.052,.113,.161,.21,.272,.324,.37,.445]
  const letters = Array.from(sign.children, (node,i) => ({
    node, delay:delays[i], dot:node.localName==='circle'
  }))
  const arc = x => x>0 && x<1 ? 4*x*(1-x) : 0
  let height, last
  function resize() {
    if (!sign.clientWidth) return
    const unit = span/sign.clientWidth
    height = sign.parentElement.clientHeight*unit*.8
    // Keep the A between the trouser legs. Use the same height for all letters.
    const size = model.clientHeight*unit
    const sy = Math.min(1, (span/2-.175*size)/540)
    const groups = [
      [0,3,0,585,0,span/2-.175*size],
      [4,4,575,801,span/2-.082*size,span/2+.039*size],
      [5,8,799,1413,span/2+.155*size,span]
    ]
    for (const [first,end,left,right,start,stop] of groups) {
      const sx = Math.max(.64,Math.min(1,(stop-start)/(right-left)))
      const x = (start+stop-(left+right)*sx)/2
      for (let i=first;i<=end;i++) Object.assign(letters[i],{x,sx,sy})
    }
    const t=last
    last=undefined
    if(t!==undefined) draw(t)
  }

  function draw(t) {
    t = Math.max(0,Math.min(t,1.8))
    if (t===last || !height) return
    last=t
    for (const {node,x,sx,sy,delay,dot} of letters) {
      const time = t-delay
      if (time<=0) {
        node.style.visibility = 'hidden'
        continue
      }
      const fall = .79, bounce = dot ? .36 : .265
      const progress = Math.min(1,time/fall)
      const lift = (height+80)*(1-progress*progress)
        + (dot?55:33)*arc((time-fall)/bounce)
        + 5*arc((time-fall-bounce)/.11)
      node.style.visibility = ''
      node.style.opacity = Math.min(1,Math.max(0,(1-lift/height)*5))
      node.setAttribute('transform','translate('+(x-.064*lift)+' '+(222*(1-sy)-lift)+') scale('+sx+' '+sy+')')
    }
  }

  resize()
  return {draw,resize}
}
