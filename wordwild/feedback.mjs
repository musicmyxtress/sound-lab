// Each note is [offset in seconds, frequency, decay in seconds].
const discovery=[[0,523.25,.17],[.075,783.99,.17]]
const reject=[[0,293.66,.11],[.075,220,.11]]
const flourish=[[0,659.25,.15],[.06,783.99,.15],[.12,987.77,.17],[.205,1318.51,.27]]
const fanfare=[[0,293.66,.22],[.115,440,.22],[.24,587.33,.35],[.24,739.99,.35],[.24,880,.35]]
let context
export function playCue(success,completed=false,unlocked=false){
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    if(context.state!=='running') context.resume().catch(()=>{})
    const start=context.currentTime+0.006
    function play(notes,delay,type,level){
      for(const [offset,hz,decay] of notes){
        const t=start+delay+offset
        const voice=context.createOscillator()
        const gain=context.createGain()
        voice.type=type
        voice.frequency.value=hz
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(level,t+0.005)
        gain.gain.exponentialRampToValueAtTime(0.0001,t+decay)
        voice.connect(gain).connect(context.destination)
        voice.start(t)
        voice.stop(t+decay+0.01)
      }
    }
    if(!success)return play(reject,0,'triangle',.1)
    if(completed)play(flourish,0,'sine',.078)
    if(unlocked)play(fanfare,completed ? .36 : 0,'triangle',.06)
    if(!completed&&!unlocked)play(discovery,0,'sine',.085)
  }catch{
    // The live region still works if audio is unavailable.
  }
}
