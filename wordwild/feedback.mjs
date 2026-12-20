// Each note is [offset in seconds, frequency, decay in seconds].
const discovery=[[0,523.25,.27],[.09,783.99,.36]]
const reject=[[0,293.66,.11],[.075,220,.11]]
const flourish=[[0,659.25,.15],[.06,783.99,.15],[.12,987.77,.17],[.205,1318.51,.27]]
const fanfare=[[0,293.66,.22],[.115,440,.22],[.24,587.33,.35],[.24,739.99,.35],[.24,880,.35]]
let context
let volume=.75
export function setVolume(value){ volume=Math.max(.1,Math.min(1,value)) }
export function playCue(success,completed=false,unlocked=false,outcome="",achievement=false){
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
        gain.gain.linearRampToValueAtTime(level*volume*3.2,t+0.005)
        gain.gain.exponentialRampToValueAtTime(level*volume*1.25,t+decay*.34)
        gain.gain.exponentialRampToValueAtTime(0.0001,t+decay)
        voice.connect(gain).connect(context.destination)
        voice.start(t)
        voice.stop(t+decay+0.01)
      }
    }
    if(!success)return play(reject,0,'triangle',.1)
    if(completed)play(flourish,0,'sine',.078)
    if(unlocked)play(fanfare,completed ? .36 : 0,'triangle',.06)
    let offset=completed ? .34 : 0
    if(outcome==='win')play([[0,392,.22],[.08,493.88,.22],[.16,587.33,.2],[.28,783.99,.34],[.28,987.77,.34],[.28,1174.66,.34]],offset,'triangle',.065)
    if(outcome==='loss')play([[0,349.23,.22],[.14,311.13,.24],[.28,196,.38]],offset,'triangle',.082)
    if(achievement)play([[0,880,.22],[.09,1318.51,.2],[.18,1108.73,.25],[.27,1760,.35]],offset+(outcome ? .54 : 0),'sine',.063)
    if(!completed&&!unlocked&&!outcome&&!achievement)play(discovery,0,'sine',.14)
  }catch{
    // The live region still works if audio is unavailable.
  }
}
