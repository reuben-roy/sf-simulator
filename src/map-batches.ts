// A yield is a safe place to stop tracing. A true value also means a
// complete layer is ready to paint, even if more detail is still pending.
export function drawMapBatches(work:Generator<boolean,void>, paint:(done:boolean)=>void) {
  let request=0
  function advance() {
    const deadline=performance.now()+4
    let redraw=!request
    do {
      const step=work.next()
      if(step.done){
        paint(true)
        return
      }
      redraw ||= step.value
    } while(performance.now()<deadline)
    if(redraw)paint(false)
    request=requestAnimationFrame(advance)
  }
  advance()
  return ()=>cancelAnimationFrame(request)
}
