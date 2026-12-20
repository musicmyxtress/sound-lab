import {playCue} from './feedback.mjs?v=3'
import {Lexicon,Game,starters} from './wordsmith.mjs?v=3'
const $=id=>document.getElementById(id)
const say=(id,msg)=>{$(id).textContent=msg}
const prefix='wordwild:v1:'
let lex,game,data,worlds={},page=40
function persist(){
  try{
    localStorage.setItem(prefix+data.id,JSON.stringify(data))
    localStorage.setItem('wordwild:active',data.id)
    say('save','Saved automatically in this browser. Starting a new world keeps this one.')
  }catch{say('save','Storage unavailable or full. This session may be lost when you close the page.')}
  $('world').replaceChildren(...Object.values(worlds).map((d,i)=>new Option(
    (i+1)+'. '+d.words[0]+' · '+d.words.length+(d.words.length===1?' word':' words'),d.id,false,d===data)))
}
function start(){
  const choices=starters.filter(s=>s!==data?.words[0])
  const d={id:'w'+Date.now(),words:[choices[Math.floor(Math.random()*choices.length)]],solved:0}
  worlds[d.id]=d
  openWorld(d)
}
function openWorld(d){
  data=d
  game=new Game(lex,d.words)
  if(!d.q||!game.matches(d.q.answer,d.q))d.q=game.challenge()
  $('search').value=$('guess').value=''
  page=40
  render()
  say('status',data.words.length===1?'Start with '+data.words[0]+'.':'World opened. '+data.words.length+' words. Latest discovery, '+data.words.at(-1)+'.')
}
function inventory(){
  const filter=$('search').value.toLowerCase().trim()
  const list=data.words.filter(w=>w.includes(filter)).reverse()
  say('results',list.length+' matches, newest first.')
  $('list').replaceChildren(...list.slice(0,page).map(w=>{
    const item=document.createElement('li')
    item.textContent=[w,...lex.tags.get(w)||[]].join(', ')
    return item
  }))
  $('more').hidden=page>=list.length
}
function challenge(){
  const q=data.q
  $('hint').disabled=$('skip').disabled=!q
  if(!q){say('clue','All available moves found.');say('hintText','');return}
  const rule={mutation:'Change, add or remove one letter in ',anagram:'Rearrange ',compound:'Join '}[q.type]
  say('clue',rule+q.from+' to make a '+q.length+'-letter word'+
    (q.tag?' in the '+q.tag+' collection.':' starting with '+q.initial.toUpperCase()+'.'))
  const n=q.hints||0
  say('hintText',n?'Starts with '+[...q.answer.slice(0,n+(q.initial?1:0))].join(', ')+'.':'')
  say('hint',n+(q.initial?1:0)>=q.length-1?'Reveal answer':'Hint')
  $('hint').disabled=n+(q.initial?1:0)>=q.length
}
function render(){
  const n=data.words.length
  say('lastLabel',n===1?'Starting word':'Latest discovery')
  say('last',data.words.at(-1))
  say('stats',n+(n===1?' word':' words')+' · '+game.available.size+(game.available.size===1?' undiscovered combination':' undiscovered combinations'))
  say('tally','Challenges completed: '+data.solved)
  say('rules',n<6?'Add, remove or replace one letter in any word you own. Anagrams unlock at 6 words.':
    n<12?'Change one letter, add or remove one, or rearrange a word. Crafting unlocks at 12 words.':
    'Change, add or remove a letter, rearrange a word, or join two words you own.')
  say('bag','Inventory ('+n+')')
  const badges=[...game.collections.values()].filter(a=>a.length>=3).length
  say('counts','Collections ('+badges+' of '+lex.categories.length+' badges)')
  $('groups').replaceChildren(...lex.categories.map(c=>{
    const p=document.createElement('p'), words=game.collections.get(c)||[]
    p.textContent=c+' · '+words.length+(words.length>=3?' · badge earned':' of 3')+
      (words.length?' — '+words.slice(-6).reverse().join(', '):'')
    return p
  }))
  challenge()
  inventory()
  persist()
}
const sounds=$('sounds')
try{sounds.setAttribute('aria-pressed',String(localStorage.getItem('wordwild:sounds')!=='off'))}catch{}
const audioOn=()=>sounds.getAttribute('aria-pressed')==='true'
sounds.onclick=()=>{
  sounds.setAttribute('aria-pressed',String(!audioOn()))
  if(audioOn())playCue(true)
  try{localStorage.setItem('wordwild:sounds',audioOn()?'on':'off')}catch{}
}
function rejectMove(reason){
  if(audioOn())playCue(false)
  say('status',reason)
}
$('entry').onsubmit=e=>{
  e.preventDefault()
  const w=$('guess').value.trim().toLowerCase()
  $('guess').value=''
  if(document.activeElement!==$('guess'))$('guess').focus()
  if(!/^[a-z]{2,}$/.test(w)){rejectMove('Enter at least two letters, without spaces.');return}
  const solved=data.q&&game.matches(w,data.q)
  const result=game.play(w)
  if(result.error){rejectMove(result.error);return}
  const credited=solved&&(!data.q.revealed||w!==data.q.answer)
  if(audioOn())playCue(true,credited,result.unlock)
  data.words.push(w)
  const move=solved?data.q:result.moves.at(-1)
  let msg=w+' by '+move.type+' from '+move.from+'. '
  if(solved){
    if(credited){
      data.solved++
      msg='Challenge '+data.solved+' complete! '+msg
    }
    else msg+='Revealed word added. '
    data.q=game.challenge(data.q)
  }
  if(result.unlock)msg+=result.unlock==='anagram'?'Anagrams unlocked! ':'Compound crafting unlocked! '
  for(const c of result.tags){
    const count=game.collections.get(c).length
    if(count<=3)msg+=c+(count===3?' badge earned! ':', '+count+' of 3. ')
  }
  render()
  say('status',msg+(solved&&data.q?'Next challenge. '+$('clue').textContent:''))
}
$('hint').onclick=()=>{
  const q=data.q
  q.hints=(q.hints||0)+1
  q.revealed=q.hints+(q.initial?1:0)>=q.length
  challenge();persist()
  say('status',q.revealed?'Answer revealed. Enter '+q.answer+' to collect it without challenge credit.':$('hintText').textContent)
}
$('skip').onclick=()=>{
  data.q=game.challenge(data.q)
  challenge();persist();say('status',$('clue').textContent)
}
$('search').oninput=()=>{page=40;inventory()}
$('more').onclick=()=>{page+=40;inventory()}
$('create').onclick=()=>{start();$('guess').focus()}
$('resume').onclick=()=>{openWorld(worlds[$('world').value]);$('guess').focus()}
async function init(){
  const response=await fetch('./lexicon.bin')
  if(!response.ok)throw Error('Dictionary unavailable')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  lex=new Lexicon(await new Response(stream).json())
  let active
  try{
    for(const key of Object.keys(localStorage).sort()){
      if(key.startsWith(prefix)){
        const d=JSON.parse(localStorage.getItem(key))
        worlds[d.id]=d
      }
    }
    active=worlds[localStorage.getItem('wordwild:active')]
  }catch{}
  active??=Object.values(worlds).at(-1)
  if(active)openWorld(active);else start()
  $('loading').hidden=true
  $('game').hidden=false
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
      .then(()=>say('offline','Ready for offline play.')).catch(()=>say('offline','Offline installation unavailable.'))
  }
}
init().catch(err=>{console.error(err);say('loading','Could not open the game. Reconnect and reload in a current browser.')})
