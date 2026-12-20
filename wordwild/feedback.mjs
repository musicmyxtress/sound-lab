// Short, pitched cues leave the spoken result audible.
let context
export function playCue(success){
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    if(context.state!=='running') context.resume().catch(()=>{})
    const start=context.currentTime+0.006
    const notes=success?[523.25,783.99]:[293.66,220]
    notes.forEach((hz,i)=>{
      const t=start+i*0.075
      const voice=context.createOscillator()
      const gain=context.createGain()
      voice.type=success?'sine':'triangle'
      voice.frequency.value=hz
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(success?0.085:0.1,t+0.005)
      gain.gain.exponentialRampToValueAtTime(0.0001,t+(success?0.17:0.11))
      voice.connect(gain).connect(context.destination)
      voice.start(t)
      voice.stop(t+0.18)
    })
  }catch{
    // The live region still works if audio is unavailable.
  }
}
