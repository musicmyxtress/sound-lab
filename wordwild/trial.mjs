import {Game as OriginalGame,editType,addedCategories,Lexicon,starters,spellingCategories} from './wordsmith.mjs?v=25'

const pacing={first:100,step:50,wild:10}
const goalFor=d=>pacing.first+pacing.step*d.round
const wildCost=d=>pacing.wild*(d.wild+1)
const shop={
  substitution:['Substitution',0,'Replace one letter.',0],
  deletion:['End deletion',100,'Remove the last letter. CART becomes CAR.',0],
  prefix:['Beginning addition',175,'Add a letter at the beginning. PIN becomes SPIN.',0],
  trim:['Beginning deletion',225,'Remove the first letter. SPIN becomes PIN.',1],
  suffix:['End addition',275,'Add a letter at the end. PIN becomes PINE.',1],
  reverse:['Full reversal',325,'Reverse all letters. LIVE becomes EVIL.',2],
  cut:['Middle deletion',400,'Remove one interior letter. PAIN becomes PIN.',3],
  insert:['Middle addition',500,'Insert one interior letter. PIN becomes PAIN.',4],
  adjacent:['Adjacent swap',650,'Swap two neighboring letters. FORM becomes FROM.',5],
  front:['Beginning extraction',800,'Keep a prefix and drop at least two letters. HEART becomes HE.',6],
  back:['End extraction',800,'Keep a suffix and drop at least two letters. HEART becomes ART.',6],
  compound:['Compound crafting',1100,'Join two owned words. Repeats allowed.',7],
  inner:['Middle extraction',1300,'Keep a continuous interior word. HEART becomes EAR.',8],
  turn:['Rotation',1500,'Move a prefix to the end. EAT becomes ATE.',9],
  swap:['Any swap',1900,'Exchange two letters. SALT becomes LAST.',10],
  extendLeft:['Beginning extension',2400,'Add at least two letters before a word of four or more letters.',11],
  extendRight:['End extension',2700,'Add at least two letters after a word of four or more letters.',12],
  anagram:['Anagrams',3500,'Rearrange all letters.',13],
  embedding:['Embedding',5000,'Keep four or more letters intact inside a word at least two letters longer.',15]
}
const allowed=(d,k)=>shop[k][3]<=d.level
const autoCost=k=>1+Math.floor(shop[k][3]/3)
class Game extends OriginalGame{
  addMoves(w,k){
    if(['substitution','compound','anagram','embedding'].includes(k))return super.addMoves(w,k)
    const seen=new Set()
    const offer=x=>{
      if(!this.lex.words.has(x)||this.owned.has(x)||seen.has(x))return
      seen.add(x)
      if(!this.available.has(x))this.available.set(x,[])
      this.available.get(x).push({from:w,type:k})
    }
    const n=w.length
    if(k==='reverse')offer([...w].reverse().join(''))
    if(k==='trim')offer(w.slice(1))
    if(k==='deletion')offer(w.slice(0,-1))
    if(k.startsWith('extend'))for(const x of this.lex.embeddings(w)){
      if(k==='extendLeft'?x.endsWith(w):x.startsWith(w))offer(x)
    }
    for(let i=0;i<=n;i++){
      if(k==='prefix'&&i===0||k==='suffix'&&i===n||k==='insert'&&i>0&&i<n)
        for(const c of 'abcdefghijklmnopqrstuvwxyz')offer(w.slice(0,i)+c+w.slice(i))
      if(k==='cut'&&i>0&&i<n-1)offer(w.slice(0,i)+w.slice(i+1))
      if(k==='turn')offer(w.slice(i)+w.slice(0,i))
      if(k==='front'&&i<=n-2)offer(w.slice(0,i))
      if(k==='back'&&i>=2)offer(w.slice(i))
      if(k==='inner'&&i>0)for(let j=i+2;j<n;j++)offer(w.slice(i,j))
      if(k==='adjacent'||k==='swap')for(let j=i+1;j<n;j++){
        const a=[...w];a[i]=w[j];a[j]=w[i];offer(a.join(''))
        if(k==='adjacent')break
      }
    }
  }
}
export const format=n=>BigInt(n).toLocaleString('en-US')
export const goals=[]
function series(stat,verb,unit,thresholds,names){
  thresholds.forEach((target,i)=>goals.push({name:names[i],stat,target,
    description:verb+' '+format(target)+' '+unit+'.'}))
}
series('words','Collect','words',[100,500,1000,5000,10000],['Pocket Dictionary','Lexicon','Dictionary','Encyclopedia','Walking Dictionary'])
series('wins','Win','quests',[10,50,100,1000],['Adventurer','Pathfinder','Expedition Leader','Legendary Explorer'])
series('solved','Complete','field challenges',[10,50,100,1000],['Curious','Problem Solver','Lateral Thinker','Mastermind'])
series('ink','Hold','ink at once',[100,1000,10000,100000,1000000],['Full Inkwell','Calligrapher','Printing Press','Publishing Empire','Ink Tycoon'])
series('streak','Win','quests in a row',[5],['Calculated Risk'])
series('letters','Collect','different letters',[26],['Alphabet Soup'])
series('longest','Find a word with at least','letters',[15],['Sesquipedalian'])
series('reversals','Collect','reversed word pairs',[25],['Mirror Writing'])
for(const [stat,name,description] of [
  ['close','On Borrowed Time','Win on the last move.'],
  ['together','Overachiever','Win a quest and complete a challenge in one move.'],
  ['loss','Bankrupt','Lose at least 1,000 ink in a single quest.'],
  ['recovery','Phoenix','Reach 1,000 ink after losing a quest.'],
  ['minimal','Minimalist','Collect 100 words with substitution alone.']
])goals.push({stat,name,description,target:1})

// Reconstruct earned badges once using the collections in pre-cleanup saves.
function originalBadges(lex,words){
  const counts=new Map()
  for(const w of new Set(words)){
    for(const tags of [lex.tags,lex.removedTags]){
      for(const c of tags?.get(w)||[]){
        // Later additions receive their ink when this world opens.
        if(!addedCategories.includes(c))counts.set(c,(counts.get(c)||0)+1)
      }
    }
  }
  return [...counts.keys()].filter(c=>counts.get(c)>=3)
}
function record(d,w,owned){
  d.longest=Math.max(d.longest,w.length)
  d.alphabet=[...new Set(d.alphabet+w)].join('')
  const reverse=[...w].reverse().join('')
  if(w!==reverse&&owned.has(reverse))d.reversals++
}
// Keep credit for earlier discoveries without offering retired spellings as moves.
const discoveryCount=d=>d.words.length+(d.retiredCount||0)
export function migrate(d,lex){
  initialize(d,lex)
  const playable=d.words.filter(w=>lex.words.has(w))
  if(playable.length&&playable.length!==d.words.length){
    d.retiredCount=discoveryCount(d)-playable.length
    d.words=playable
  }
  // An obsolete quest cannot be won. Release it without settling the stake.
  if(d.active&&!lex.words.has(d.active))d.active=null
  d.board=d.board.filter(q=>lex.words.has(q.target))
}
function initialize(d,lex){
  // Earlier saves only recorded the overall total. Preserve it for achievements.
  d.solvedByLength??={}
  d.badges??=originalBadges(lex,d.words)
  if(d.skills)return
  const legacy=d.words.length>1
  d.skills=legacy?['substitution','addition','deletion']:['substitution']
  if(d.words.length>=6)d.skills.push('anagram')
  if(d.words.length>=12)d.skills.push('compound')
  Object.assign(d,{wins:0,streak:0,losses:0,earned:[],board:[],active:null,
    alphabet:'',reversals:0,longest:0})
  const seen=new Set()
  for(const w of d.words){record(d,w,seen);seen.add(w)}
  const badges=legacy?d.badges.length:0
  // Preserve the original credit for pre-shop saves.
  d.ink=String(d.words.slice(1).reduce((n,w)=>n+w.length,0)+5*d.solved+15*badges)
  if(d.q?.type==='mutation')d.q.type=editType(d.q.from,d.q.answer)
  award(d)
}
export function percentage(goal,stats,earned){
  if(earned.includes(goal.name))return 100
  const n=goal.stat==='words'?discoveryCount(stats):goal.stat==='letters'?stats.alphabet.length:stats[goal.stat]
  return Math.min(100,Math.floor(100*Number(n||0)/goal.target))
}
export function award(d){
  if(d.losses&&BigInt(d.ink)>=1000n)d.recovery=true
  if(discoveryCount(d)>=100&&d.skills.length===1)d.minimal=true
  const names=[]
  for(const g of goals)if(!d.earned.includes(g.name)&&percentage(g,d,d.earned)===100){
    names.push(g.name)
    d.earned.push(g.name)
  }
  return names
}
// Lifetime totals count each discovery in its own world. Balances are never pooled.
export function lifetime(worlds){
  const stats={words:{length:0},wins:0,solved:0,reversals:0,alphabet:'',earned:[]}
  for(const d of worlds){
    stats.words.length+=discoveryCount(d)
    for(const k of ['wins','solved','reversals'])stats[k]+=d[k]
    stats.alphabet=[...new Set(stats.alphabet+d.alphabet)].join('')
    for(const {stat} of goals)if(!['words','letters','wins','solved','reversals'].includes(stat))
      stats[stat]=Math.max(stats[stat]||0,Number(d[stat]||0))
    stats.earned.push(...d.earned)
  }
  for(const g of goals)if(!stats.earned.includes(g.name)&&percentage(g,stats,stats.earned)===100)stats.earned.push(g.name)
  stats.earned=[...new Set(stats.earned)]
  return stats
}

const random=n=>Math.floor(Math.random()*n)
function pools(lex){
  if(!lex.bySize){
    lex.bySize=new Map()
    for(const w of lex.words){
      if(!lex.bySize.has(w.length))lex.bySize.set(w.length,[])
      lex.bySize.get(w.length).push(w)
    }
    lex.all=[...lex.words]
  }
  return lex.bySize
}
function rotate(d,game){
  if(!d.wild||d.cool||d.active)return
  const sizes=pools(game.lex)
  const blocked=new Set(d.board.map(q=>q.target))
  const typical=Math.round(d.words.reduce((n,w)=>n+w.length,0)/d.words.length)
  for(let i=0;i<5;i++){
    const old=d.board[i]
    if(old&&!game.available.has(old.target)&&!game.owned.has(old.target))continue
    const length=Math.max(3,[typical,typical+1,typical+2,typical+3+random(3),3+random(9)][i])
    const pool=sizes.get(length)||game.lex.all
    const start=random(pool.length)
    for(let j=0;j<pool.length;j++){
      const target=pool[(start+j)%pool.length]
      if(blocked.has(target)||game.owned.has(target)||game.available.has(target))continue
      const left=3+random(10)
      const rate=Math.min(500,150+25*d.total,120+Math.round(50*target.length/left))
      blocked.add(target)
      d.board[i]={target,left,rate}
      if(old)d.replaced=true
      break
    }
    if(old&&old===d.board[i])d.board[i]=null
  }
  d.board=d.board.filter(Boolean)
}
function tick(d,game,outcome){
  if(!d.wild||d.active)return
  if(outcome){
    d.cool=5*(d.wins+d.losses)
    d.board=[];d.age=0;d.replaced=false
    return ' Board closed for '+d.cool+' discoveries. '
  }
  if(d.cool){
    if(--d.cool)return
    rotate(d,game)
    return ' Quest board reopened. '
  }
  rotate(d,game)
  if(++d.age>=20){
    const refresh=!d.replaced
    d.age=0;d.replaced=false
    if(refresh){d.board=[];rotate(d,game);return ' Quest board refreshed. '}
  }
}
const badgeInk=15
function grantBadges(d,game,categories){
  const earned=categories.filter(c=>game.collections.get(c)?.length>=3&&!d.badges.includes(c))
  d.badges.push(...earned)
  return earned
}
export function openGame(d,lex){
  migrate(d,lex)
  const game=new Game(lex,d.words,d.skills)
  // Credit words collected before new categories were introduced, once per world.
  const retroactive=grantBadges(d,game,addedCategories)
  if(retroactive.length){
    d.ink=String(BigInt(d.ink)+BigInt(badgeInk*retroactive.length))
    award(d)
  }
  // Convert saved clues without billing for old hints or hiding revealed letters.
  if(d.q?.type){
    const q=d.q
    const hints=q.revealed?q.length:q.hints?q.hints+(q.initial?1:0):0
    d.q={answer:q.answer,length:q.length,from:q.from.split(' + ')[0],hints,revealed:!!q.revealed}
  }
  if(!d.q||!lex.words.has(d.q.from)||!game.matches(d.q.answer,d.q)){
    const carry=d.q?.hints||0
    d.q=game.challenge()
    if(d.q&&carry)d.q.hints=Math.min(carry,d.q.length-1-(d.q.initial||d.q.last?1:0))
  }else if((d.q.form&&!lex.spellingFor(d.q.answer).includes(d.q.form))||
    (d.q.tag?!lex.tags.get(d.q.answer)?.includes(d.q.tag):!(d.q.initial||d.q.last||d.q.form||d.q.part))){
    delete d.q.form
    delete d.q.tag
    d.q.initial=d.q.answer[0]
    if(d.q.initial&&d.q.hints&&!d.q.revealed)d.q.hints=Math.min(d.q.hints,d.q.length-2)
  }
  rotate(d,game)
  return game
}
export function boardOpen(d){
  return d.wild>0
}
export function accept(d,target){
  if(d.cool||!boardOpen(d)||d.active||BigInt(d.ink)<5n||!d.board.some(q=>q.target===target&&q.left>0))return false
  d.active=target
  return true
}
export function canBuy(d,type){
  const item=shop[type]
  return !!item&&allowed(d,type)&&!d.active&&!d.skills.includes(type)&&BigInt(d.ink)>=BigInt(item[1])
}
export function buy(d,game,type){
  if(!canBuy(d,type))return false
  d.ink=String(BigInt(d.ink)-BigInt(shop[type][1]))
  d.skills.push(type)
  game.learn(type)
  if(!d.q)d.q=game.challenge()
  rotate(d,game)
  return true
}
function lose(d){
  if(BigInt(d.ink)>=1000n)d.loss=true
  d.ink='0'
  d.streak=0
  d.losses++
  d.active=null
}
export function lengthCount(d,length){
  return d.solvedByLength[length]??0
}
export function discover(d,game,w){
  const match=game.matchingMove(w,d.q)
  const solved=!!match
  const result=game.play(w)
  if(result.error)return result
  const credited=solved&&!d.q.revealed
  const move=match||result.moves[0]
  d.words.push(w)
  record(d,w,game.owned)
  const bonus=credited?lengthCount(d,w.length)+1:0
  if(credited){
    d.solved++
    d.solvedByLength[w.length]=bonus
  }
  if(solved||!d.q)d.q=game.challenge(d.q)
  const badges=grantBadges(d,game,result.tags)
  const gain=w.length*(1+d.points)+bonus+badgeInk*badges.length
  d.ink=String(BigInt(d.ink)+BigInt(gain))
  const earned=award(d)
  let outcome=''
  
  const active=d.board.find(q=>q.target===d.active)
  const stake=d.ink
  if(active){
    active.left--
    if(w===active.target){
      d.close=active.left===0
      d.together=credited
      d.wins++
      d.streak++
      d.ink=String(BigInt(d.ink)*BigInt(active.rate)/100n)
      outcome='win'
      d.active=null
    }else if(active.left===0||!game.available.size){
      active.left=0
      lose(d)
      outcome='loss'
    }
  }
  earned.push(...award(d))
  const balance=d.ink
  const note=(tick(d,game,outcome)||'')+collectAuto(d,game)+
    (d.words.length===goalFor(d)?' Prestige available. ':'')+
    (d.phrase&&!d.found.includes(w)&&tokens(d.phrase).includes(w)?' Mystery phrase updated. ':'')+phraseUpdate(d,game)
  return {balance,note,credited,solved,move,gain,bonus,earned,outcome,stake,badges,tags:result.tags}
}

export const skipPrice=d=>BigInt(d.skips??0)+1n
export function skipChallenge(d,game){
  const cost=skipPrice(d)
  if(!d.q)return {error:'There is no challenge to skip.'}
  if(BigInt(d.ink)<cost)return {error:'You need '+format(cost)+' ink to skip. You have '+format(d.ink)+'.'}
  const next=game.challenge(d.q,true)
  if(!next)return {error:'No different challenge available. No ink spent.'}
  d.q=next
  d.ink=String(BigInt(d.ink)-cost)
  d.skips=String(cost)
  return {cost}
}

export const hintPrice=d=>BigInt(d.hintsUsed??0)+1n
export const shownLetters=q=>(q.hints||0)+(q.initial||q.last?1:0)
export function takeHint(d){
  const q=d.q
  if(!q||q.revealed)return {error:'No further hints available.'}
  const cost=hintPrice(d)
  if(BigInt(d.ink)<cost)return {error:'You need '+format(cost)+' ink for this hint. You have '+format(d.ink)+'.'}
  q.hints=(q.hints||0)+1
  q.revealed=shownLetters(q)>=q.length
  d.ink=String(BigInt(d.ink)-cost)
  d.hintsUsed=String(cost)
  return {cost}
}

const phrases=[
  'Do not judge a book by its cover.',
  'All that glitters is not gold.',
  'A bird in the hand is worth two in the bush.',
  'The early bird catches the worm.',
  'Every cloud has a silver lining.',
  'Better late than never.',
  'When it rains, it pours.',
  'Out of sight, out of mind.',
  'Where there is smoke, there is fire.',
  'A stitch in time saves nine.',
  'A penny for your thoughts.',
  'You cannot teach an old dog new tricks.',
  'Barking up the wrong tree.',
  'Let sleeping dogs lie.',
  'The grass is always greener on the other side.',
  'Hit the nail on the head.',
  'Break the ice.',
  'As light as a feather.',
  'The last straw.',
  'A rising tide lifts all boats.',
  'The apple does not fall far from the tree.',
  'Once in a blue moon.',
  'Make hay while the sun shines.',
  'The best things in life are free.',
  'The truth will set you free.',
  'No use crying over spilled milk.',
  'Two heads are better than one.',
  'The show must go on.',
  'Easy come, easy go.',
  'Time flies when you are having fun.',
  'Slow and steady wins the race.',
  'You reap what you sow.',
  'Love is patient, love is kind.',
  'Every dog has its day.',
  'Do not put all your eggs in one basket.',
  'The light at the end of the tunnel.',
  'A piece of cake.'
]
const tokens=s=>s.toLowerCase().match(/[a-z]+/g)
function phraseUpdate(d,g){
  if(d.wild<2)return ''
  let note=''
  d.found??=[]
  if(d.phrase){
    d.found=[...new Set([...d.found,...tokens(d.phrase).filter(w=>g.owned.has(w))])]
  }
  if(d.phrase&&tokens(d.phrase).every(w=>d.found.includes(w))){
    d.hall.push(d.phrase)
    note=' Hall of Phrases! '+d.phrase+' '
    d.phrase=null
  }
  if(!d.phrase){
    const choices=[]
    for(const s of phrases){
      const words=[...new Set(tokens(s))]
      if(d.hall.includes(s)||!words.every(w=>g.lex.words.has(w)))continue
      const n=words.filter(w=>g.owned.has(w)).length
      if(n<words.length)choices.push({s,score:d.hard?n:n===0?100:Math.max(0,n-2)})
    }
    const best=Math.min(...choices.map(x=>x.score))
    const pool=choices.filter(x=>x.score===best)
    d.phrase=pool.length?pool[random(pool.length)].s:null
    d.found=d.phrase?tokens(d.phrase).filter(w=>g.owned.has(w)):[]
    d.clues={}
  }
  return note
}
function collectAuto(d,g){
  let note=''
  for(const k of Object.keys(shop))if(d.auto[k]&&buy(d,g,k))note+=shop[k][0]+' purchased. '
  return note
}
const $=id=>document.getElementById(id)
function node(tag,text){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  return el
}
function section(title){
  const el=node('section')
  el.append(node('h3',title))
  return el
}
export const deadline=q=>q.target+', '+q.left+(q.left===1?' move':' moves')+' left, '+(q.rate/100)+' times ink'
export function panels(d,life,handlers){
  const active=d.board.find(q=>q.target===d.active)
  $('balance').textContent=format(d.ink)+' ink'
  $('active').hidden=!active
  $('active').textContent=active?'Active quest: '+deadline(active)+'. '+format(d.ink)+' ink at risk.':''
  $('questRecord').textContent=(d.cool?'Closed for '+d.cool+' more discoveries. ':'')+'Quests · '+d.wins+' won, '+d.losses+' lost'
  $('offers').replaceChildren(...d.board.map(q=>{
    const li=node('li')
    if(active||BigInt(d.ink)<5n)li.append(node(q===active?'strong':'span',(q===active?'Active: ':'')+deadline(q)))
    else{
      const button=node('button','Accept '+deadline(q))
      button.onclick=()=>handlers.request(q)
      li.append(button)
    }
    return li
  }))
  $('shopTitle').textContent='Ability shop · '+format(d.ink)+' ink'
  $('lock').textContent=active?'Purchases locked until your active quest ends.':'Purchases last for this world.'
  $('wares').replaceChildren(...Object.entries(shop).filter(([k])=>allowed(d,k)).map(([id,[name,cost,rule]])=>{
    const owned=d.skills.includes(id)
    const item=section(name+(owned?' · Owned':''))
    item.append(node('p',rule))
    if(!owned){
      item.append(node('p','Requires '+format(cost)+' ink'+'.'))
      const button=node('button','Buy '+name+' for '+format(cost)+' ink')
      button.disabled=!canBuy(d,id)
      button.onclick=()=>handlers.purchase(id)
      item.append(button)
    }
    return item
  }))
  for(const [id,stats] of [['worldGoals',d],['lifeGoals',life]]){
    const visible=goals.filter(g=>d.wild||!['wins','streak','close','together','loss','recovery'].includes(g.stat))
    const scope=id==='worldGoals'?'World':'Lifetime'
    $(id+'Title').textContent=scope+' achievements · '+visible.filter(g=>stats.earned.includes(g.name)).length+' of '+visible.length
    $(id).replaceChildren(...visible.map(g=>{
      const unlocked=stats.earned.includes(g.name)
      const percent=percentage(g,stats,stats.earned)
      const item=section(g.name+(unlocked?' · Earned':''))
      if(unlocked)item.append(node('p',g.description))
      else{
        const row=node('div')
        row.className='row'
        const bar=node('progress')
        bar.max=100
        bar.value=percent
        bar.setAttribute('aria-label',scope+' · '+g.name)
        bar.setAttribute('aria-valuetext',percent+' percent')
        const number=node('span',percent+'%')
        number.setAttribute('aria-hidden','true')
        row.append(bar,number)
        item.append(row)
      }
      return item
    }))
  }
}

import {describe} from "./clues.mjs?v=23"
import {playCue,setVolume} from './feedback.mjs?v=16'
const say=(id,msg)=>{$(id).textContent=msg}
const prefix='wordwild-trial:v1:'
const historyKey='wordwild-trial:past-progress'
let historyTotals=null
const snapshots=new Map()
function allTime(){
  const list=Object.values(worlds).flatMap(d=>d.past?[d,d.past]:[d])
  if(historyTotals)list.push(historyTotals)
  return lifetime(list)
}
let lex,game,data,worlds={},page=40,life,pending
// Guided worlds keep a private checklist. Ordinary worlds share browser preferences.
const tips=new Set()
const tipKey='wordwild-trial:tutorials'
function seenTip(key){
  return data.tutorials ? data.tutorials.includes(key) : tips.has(key)
}
function rememberTip(...keys){
  if(data.tutorials){
    for(const key of keys)if(!seenTip(key))data.tutorials.push(key)
    persist()
    return
  }
  for(const key of keys)tips.add(key)
  try{localStorage.setItem(tipKey,JSON.stringify([...tips]))}catch{}
}
function loadTips(){
  try{for(const key of JSON.parse(localStorage.getItem(tipKey)||'[]'))tips.add(key)}catch{}
  for(const d of Object.values(worlds)){
    if(d.tutorials)continue
    if(d.words.length>1){tips.add('ink');tips.add('substitution')}
    if(BigInt(d.ink)>=BigInt(shop.deletion[1])||boardOpen(d))tips.add('shop')
    if(d.skills.length>1)tips.add('purchase')
    if(d.active||d.wins||d.losses)tips.add('quests')
  }
}
// A move can unlock multiple goals and the same goal in both scopes.
function showAwards(worldNames,lifetimeNames,focus,after){
  const names=new Set([...worldNames,...lifetimeNames])
  if(!names.size){after();return}
  const dialog=$('achievements')
  say('awardTitle',names.size===1?'Achievement unlocked!':names.size+' achievements unlocked!')
  const list=$('awardList')
  list.replaceChildren()
  for(const name of names){
    const heading=document.createElement('h3')
    heading.textContent=name
    const scope=worldNames.includes(name)?
      (lifetimeNames.includes(name)?'World and lifetime':'World'):'Lifetime'
    const text=document.createElement('p')
    text.textContent=scope+'. '+goals.find(g=>g.name===name).description
    list.append(heading,text)
  }
  dialog.onclose=()=>{
    focus.focus()
    after()
  }
  dialog.showModal()
  dialog.scrollTop=0
}
function explain(key,title,body,focus,announcement=''){
  const dialog=$('tutorial')
  say('tipTitle',title)
  say('tipText',body)
  dialog.onclose=()=>{
    if(key)rememberTip(...(Array.isArray(key)?key:[key]))
    focus.focus()
    if(announcement)say('status',announcement)
  }
  dialog.showModal()
  dialog.scrollTop=0
}
const questLesson='Choose a word you can’t reach yet. For example, to reach LAME from CAKE, enter LAKE, then LAME. After acceptance each discovery uses a move. Win the listed multiplier or lose your balance. Run out of moves and you lose all your ink. Quests are optional.'
const reviews=[
  'Substitution lets you change one letter in a word you own. For example, CAKE becomes LAKE. Activate a collected word for its definition. Every new word stays available. Each word length earns its own challenge bonuses. Your first four-letter answer earns 1 extra ink, your second earns 2, and your first five-letter answer still earns 1.',
  'Open the Ability shop below the entry field. End deletion costs '+format(shop.deletion[1])+' ink. You can buy it when you have enough, or save for a different ability. Purchases last for this world.',
  'After buying an ability, use it on any word you own. With End deletion, CART becomes CAR. Enter CAR in the same field you normally use.',
  questLesson+' You need at least five ink to accept. You can take one quest at a time. The shop closes until it ends.'
]
Array.from($('lessons').children).forEach((button,i)=>{
  button.onclick=()=>explain(null,button.textContent,reviews[i],button)
})
const spellingLessons={
  alphabetical:'Letters stay in alphabetical order, as in blot. Repeats are allowed, as in bee.',
  'reverse alphabetical':'Letters go backward through the alphabet, as in wrong. Repeats are allowed, as in spoon.',
  circular:'The first and last letters match. Kick starts and ends with K.',
  'double letter':'The same letter appears twice in a row, like the two O’s in food.',
  'silent letter':'A letter is written but not pronounced, like the B in debt.',
  palindrome:'The word reads the same backward and forward, like level.',
  reversible:'Reading the word backward gives a different word. Drawer becomes reward.',
  'perfect pairs':'Every letter appears exactly twice. In noon, both N and O appear twice. The matching letters can be apart.',
  'alphabet run':'Three consecutive letters of the alphabet appear side by side in order. Study starts with S, T, U.',
  'triple vowel':'Three vowels appear in a row. Quiet contains U, I, E. The game counts A, E, I, O and U as vowels.',
  'double-ended':'Dropping either end leaves a word of at least three letters. Drop the first letter of charm to get harm, or the last to get char.'
}
const lessonTitle=c=>c[0].toUpperCase()+c.slice(1)
const spellingKey=c=>'spelling:'+c
for(const c of [...spellingCategories].sort()){
  const button=document.createElement('button')
  button.textContent=lessonTitle(c)
  button.onclick=()=>explain(null,button.textContent,spellingLessons[c],button)
  $('spellingLessons').append(button)
}
function setBoard(expanded){
  $('questContent').hidden=!expanded
  $('questTitle').setAttribute('aria-expanded',String(expanded))
  say('questTitle',expanded?'Close quest board':'Open quest board')
}
function closeBoard(){
  setBoard(false)
  $('questTitle').focus()
}
$('closeBoard').onclick=closeBoard
$('questContent').onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();closeBoard()}
}
$('questTitle').onclick=()=>{
  const expanding=$('questContent').hidden
  setBoard(expanding)
  if(!expanding||seenTip('quests'))return
  explain('quests','How quests work',
    questLesson,
    $('questTitle'))
}
function persist(){
  try{
    const current=JSON.stringify(data)
    if(snapshots.has(data.id)&&localStorage.getItem(prefix+data.id)!==snapshots.get(data.id)){
      say('save','This world changed in another tab. Reload to use the latest saves.')
      return
    }
    localStorage.setItem(prefix+data.id,current)
    snapshots.set(data.id,current)
    localStorage.setItem('wordwild-trial:active',data.id)
    if($('save').textContent)say('save','')
  }catch{say('save','Storage unavailable or full. This session may be lost when you close the page.')}
  $('world').replaceChildren(...Object.values(worlds).map((d,i)=>new Option(
    (i+1)+'. '+d.words[0]+' · '+d.words.length+(d.words.length===1?' word':' words')+(d.tutorials?' · tutorials':'')+(d===data?' · current':''),d.id,false,d===data)))
}
function start(guided=false){
  let stamp=Date.now()
  while(worlds['w'+stamp])stamp++
  const d={id:'w'+stamp,words:[starter()],solved:0,level:0,points:0,round:0,wild:0,total:0,age:0,cool:0,auto:{},hall:[]}
  if(guided)d.tutorials=[]
  worlds[d.id]=d
  openWorld(d)
}
function openWorld(d){
  data=d
  say('worldStatus','')
  setBoard(false)
  for(const section of document.querySelectorAll('#game > details'))section.open=false
  game=openGame(d,lex)
  phraseUpdate(d,game)
  life=allTime()
  $('search').value=$('guess').value=''
  page=40
  render()
  say('status','')
}
const sortWords=$('sortWords')
const sortKey='wordwild-trial:inventorySort'
const orderLabels={latest:'latest first',alpha:'alphabetical',length:'shortest first, then alphabetical'}
try{
  const saved=localStorage.getItem(sortKey)
  if(Object.hasOwn(orderLabels,saved))sortWords.value=saved
}catch{}
sortWords.onchange=()=>{
  try{localStorage.setItem(sortKey,sortWords.value)}catch{}
  page=40
  inventory()
}
$('inventory').ontoggle=inventory
// Fetch only the alphabetical group needed. No player words leave the browser.
const glossary=new Map()
const builtIn={
  yea:'Yes. A vote in favor of something.',
  hook:'A curved piece used to hang, catch, or hold something.',
  book:'A set of pages bound together, or a written work. To reserve something.',
  cook:'To prepare food using heat, or someone who prepares food.',
  look:'To direct your attention or gaze toward something.',
  took:'Past tense of take. To have picked up or carried something away.'
}
async function meaning(w){
  if(Object.hasOwn(builtIn,w))return builtIn[w]
  const part=(w.charCodeAt(0)-97)%5
  if(!glossary.has(part)){
    const controller=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),10000)
    try{
      const response=await fetch('./gloss1-'+part+'.json',{signal:controller.signal})
      if(!response.ok)throw Error('Unavailable')
      const {entries}=await response.json()
      const compressed=Uint8Array.from(atob(entries),c=>c.charCodeAt(0))
      let bytes
      if(typeof gunzipSync==='function')bytes=gunzipSync(compressed)
      else bytes=new Uint8Array(await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      glossary.set(part,JSON.parse(new TextDecoder().decode(bytes)))
    }finally{clearTimeout(timeout)}
  }
  const dict=glossary.get(part)
  return Object.hasOwn(dict,w)?dict[w]:null
}
let lookupId=0
async function define(w,origin){
  const dialog=$('definition'),id=++lookupId
  say('term',w)
  const link=$('further')
  link.hidden=true
  say('meaning','Looking up…')
  dialog.onclose=()=>{lookupId++;if(origin.isConnected)origin.focus()}
  dialog.showModal()
  dialog.scrollTop=0
  let text,failure
  try{text=await meaning(w)}catch{failure='Definitions could not load. Try again when connected.'}
  if(id!==lookupId||!dialog.open)return
  say('meaning',text||failure||'No entry in the game dictionary.')
  if(!text){
    link.href='https://en.wiktionary.org/wiki/'+encodeURIComponent(w)+'#English'
    link.hidden=false
  }
}
function wordButton(w){
  const button=node('button',w)
  button.type='button'
  button.className='word'
  button.setAttribute('aria-haspopup','dialog')
  button.onclick=()=>define(w,button)
  return button
}
$('last').onclick=()=>define(data.words.at(-1),$('last'))
function intro(){
  if(data.words.length!==1||seenTip('substitution'))return
  const w=data.words[0]
  explain('substitution','Your first word is '+w,'Substitution lets you change one letter in any word you own. For example, book becomes cook. Enter a new word or try the field challenge. Activate the latest word or an inventory word for its definition.',$('guess'))
}

function inventory(){
  if(!$('inventory').open)return
  const filter=$('search').value.toLowerCase().trim()
  const order=sortWords.value
  // Sort only a copy. The saved sequence records discovery order.
  const list=data.words.filter(w=>w.includes(filter))
  if(order==='alpha')list.sort()
  else if(order==='length')list.sort((a,b)=>a.length-b.length||a.localeCompare(b,'en'))
  else list.reverse()
  say('results',list.length+(list.length===1?' match, ':' matches, ')+orderLabels[order]+'.')
  const content=document.createDocumentFragment()
  let group,letters
  for(const w of list.slice(0,page)){
    if(!group||(order==='length'&&letters!==w.length)){
      letters=w.length
      if(order==='length'){
        const title=document.createElement('h3')
        title.textContent=letters+' letters'
        content.append(title)
      }
      group=document.createElement('ul')
      group.setAttribute('role','list')
      content.append(group)
    }
    const item=document.createElement('li')
    const button=wordButton(w)
    const tags=lex.collectionTags(w)
    if(tags.length)button.append(node('span',', '+tags.join(', ')))
    item.append(button)
    group.append(item)
  }
  $('list').replaceChildren(content)
  $('more').hidden=page>=list.length
}
function challenge(){
  const q=data.q
  $('hint').disabled=$('skip').disabled=!q
  const cost=skipPrice(data)
  const low=BigInt(data.ink)<cost
  $('skip').setAttribute('aria-disabled',String(!q||low))
  say('skip','New challenge, '+format(cost)+' ink'+(low?' (not enough ink)':''))
  if(!q){say('clue','No challenge available yet. Discover more words or unlock an ability.');say('hintText','');say('hint','Hint');return}
  const detail=describe(q)
  say('clue','From '+q.from+', find a '+q.length+'-letter word '+detail+'.')
  const n=shownLetters(q)
  const price=hintPrice(data)
  const insufficient=BigInt(data.ink)<price
  say('hintText',q.revealed?'Answer: '+q.answer+'.':q.hints?'The answer starts with '+[...q.answer.slice(0,n-(q.last?1:0))].join(', ')+'.':'')
  if(q.revealed)$('hintText').replaceChildren('Answer ',wordButton(q.answer))
  const label=n===q.length-1?'Reveal answer':'Hint'
  say('hint',q.revealed?'Answer revealed':label+', '+format(price)+' ink'+(insufficient?' (not enough ink)':''))
  $('hint').setAttribute('aria-disabled',String(!!q.revealed||insufficient))
}
function render(){
  const n=data.words.length
  say('lastLabel',n===1?'Starting word':'Latest discovery')
  say('last',data.words.at(-1))
  say('stats',game.available.size+(game.available.size===1?' undiscovered combination':' undiscovered combinations'))
  const count=data.q?lengthCount(data,data.q.length):0
  say('tally',format(data.solved)+' completed overall'+(data.q?' · '+format(count)+' at this length · Next reward: '+format(count+1)+' bonus ink':''))
  say('learned','Your abilities: '+data.skills.map(id=>shop[id][0]).join(', ')+'.')
  $('questBoard').hidden=!boardOpen(data)
  progression()
  panels(data,life,{request,purchase})
  say('bag','Inventory ('+n+')')
  const badges=data.badges.length
  say('counts','Collections ('+badges+' of '+lex.categories.length+' badges)')
  $('groups').replaceChildren(...lex.categories.map(c=>{
    const p=document.createElement('p'), words=game.collections.get(c)||[]
    p.textContent=c+' · '+words.length+(data.badges.includes(c)?' · badge earned':' of 3')+
      (words.length?' — '+words.slice(-6).reverse().join(', '):'')
    return p
  }))
  challenge()
  inventory()
  persist()
}
const options=$('options')
$('menu').onclick=()=>{options.showModal();options.scrollTop=0}
$('back').onclick=()=>options.close()
const volume=$('volume')
function applyVolume(){
  const percent=volume.value+'%'
  volume.setAttribute('aria-valuetext',percent)
  say('level',percent)
  setVolume(Number(volume.value)/100)
}
try{volume.value=localStorage.getItem('wordwild-trial:volume')||'75'}catch{}
applyVolume()
volume.oninput=applyVolume
volume.onchange=()=>{
  try{localStorage.setItem('wordwild-trial:volume',volume.value)}catch{}
  if(audioOn())playCue(true)
}
$('preview').onclick=()=>playCue(true)
const sounds=$('sounds')
try{sounds.setAttribute('aria-pressed',String(localStorage.getItem('wordwild-trial:sounds')!=='off'))}catch{}
const audioOn=()=>sounds.getAttribute('aria-pressed')==='true'
$('preview').disabled=!audioOn()
sounds.onclick=()=>{
  sounds.setAttribute('aria-pressed',String(!audioOn()))
  $('preview').disabled=!audioOn()
  if(audioOn())playCue(true)
  try{localStorage.setItem('wordwild-trial:sounds',audioOn()?'on':'off')}catch{}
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
  if(!/^[a-z]{1,}$/.test(w)){rejectMove('Enter a word using letters only.');return}
  const result=discover(data,game,w)
  if(result.error){rejectMove(result.error);return}
  const {credited,solved,move,gain,earned,outcome,stake,tags}=result
  const previous=life
  life=allTime()
  const global=life.earned.filter(name=>!previous.earned.includes(name))
  if(audioOn())playCue(true,credited,false,outcome,earned.length+global.length>0)
  let msg=w+' by '+shop[move.type][0]+' from '+move.from+'. '+gain+' ink. '
  if(credited)msg='Challenge '+format(data.solved)+' complete! '+format(result.bonus)+' bonus ink. '+w+' by '+shop[move.type][0]+' from '+move.from+'. '+format(gain)+' ink total. '
  else if(solved)msg+='Revealed word added. '
  if(outcome==='win')msg='Quest won! Balance reached '+format(result.balance)+' ink. '+msg
  if(outcome==='loss')msg='Quest lost. Lost '+format(stake)+' ink. Balance zero. '+msg
  if(data.active)msg+=deadline(data.board.find(q=>q.target===data.active))+'. '
  for(const c of tags){
    const count=game.collections.get(c).length
    if(!data.badges.includes(c)||result.badges.includes(c))msg+=c+(count===3?' badge earned! ':', '+count+' of 3. ')
  }
  msg+=result.note
  const introduce=!data.challengeIntro
  data.challengeIntro=true
  render()
  if(data.q&&(solved||introduce)){
    msg+=(solved?'Next field challenge. ':'Optional field challenge for '+format(lengthCount(data,data.q.length)+1)+' bonus ink. ')+$('clue').textContent
  }
  showAwards(earned,global,$('guess'),()=>finishDiscovery(w,gain,msg,tags))
}
function finishDiscovery(w,gain,msg,tags){
  const fresh=tags.filter(c=>spellingCategories.includes(c)&&!seenTip(spellingKey(c)))
  const keys=fresh.map(spellingKey)
  const notes=fresh.map(c=>lessonTitle(c)+'. '+spellingLessons[c])
  let title='Spelling categories for '+w

  const affordable=BigInt(data.ink)>=BigInt(shop.deletion[1])
  if(!seenTip('ink')){
    const bonus=gain-w.length*(1+data.points)
    const explanation=w.toUpperCase()+' earned '+(w.length*(1+data.points))+' ink.'+
      (bonus?' You also earned '+bonus+' bonus ink.':'')+
      ' Spend ink in the Ability shop to unlock new ways to make words.'+
      (affordable?' You can already afford End deletion.':'')
    keys.push('ink')
    if(affordable)keys.push('shop')
    title='Your first ink'
    notes.unshift(explanation)
  }else if(affordable&&!seenTip('shop')&&!boardOpen(data)){
    keys.push('shop')
    title='You can afford an ability'
    notes.unshift('You have '+format(data.ink)+' ink. Open the Ability shop below the word field to buy End deletion for '+shop.deletion[1]+' ink, or save for another ability.')
  }
  if(notes.length){
    explain(keys,title,notes.join('\n\n'),$('guess'),msg)
  }else say('status',msg)
}
function request(q){
  pending=q
  const dialog=$('confirmQuest')
  dialog.returnValue='cancel'
  say('prompt','Accept '+deadline(q)+'?')
  say('risk','You have '+format(data.ink)+' ink. Your entire balance, including new earnings, will be multiplied by '+(q.rate/100)+' on success or drop to zero on failure. No purchases during the quest.')
  dialog.showModal()
}
$('confirmQuest').onclose=()=>{
  if($('confirmQuest').returnValue!=='accept'||!pending||!accept(data,pending.target))return
  setBoard(false)
  render()
  $('guess').focus()
  say('status','Quest accepted. '+deadline(pending)+'. '+format(data.ink)+' ink at risk.')
}
function purchase(id){
  const first=data.skills.length===1
  const count=game.available.size
  if(!buy(data,game,id))return
  $('shopTitle').closest('details').open=false
  life=allTime()
  render()
  if(audioOn())playCue(true,false,true)
  const msg=shop[id][0]+' unlocked! '+(game.available.size-count)+' new combinations. '+format(data.ink)+' ink left.'
  if(first&&!seenTip('purchase')){
    explain('purchase',shop[id][0]+' unlocked!',shop[id][2],
      $('guess'),msg)
  }else{
    $('guess').focus()
    say('status',msg)
  }
}
$('hint').onclick=()=>{
  const result=takeHint(data)
  if(result.error){say('status',result.error);return}
  life=allTime()
  render()
  const feedback=data.q.revealed?'Answer revealed. Enter '+data.q.answer+' to collect it without challenge credit.':$('hintText').textContent
  say('status','Spent '+format(result.cost)+' ink. '+format(data.ink)+' left. '+feedback)
}
$('skip').onclick=()=>{
  const skippedAnswer=data.q?.answer
  const result=skipChallenge(data,game)
  if(result.error){say('status',result.error);return}
  life=allTime()
  render()
  $('status').replaceChildren('Skipped ',wordButton(skippedAnswer),'. Spent '+format(result.cost)+' ink. '+format(data.ink)+' left. '+$('clue').textContent)
}
$('search').oninput=()=>{page=40;inventory()}
$('more').onclick=()=>{page+=40;inventory()}
function returnToWorld(){
  options.close()
  if(data.words.length===1&&!seenTip('substitution')){intro();return}
  $('guess').focus()
  say('status','Latest word. '+data.words.at(-1)+'. Field challenge. '+$('clue').textContent)
}
function newWorld(guided){
  const previous=life
  start(guided)
  const unlocked=life.earned.filter(name=>!previous.earned.includes(name))
  if(!unlocked.length){returnToWorld();return}
  options.close()
  if(audioOn())playCue(true,false,false,'',true)
  showAwards([],unlocked,$('guess'),returnToWorld)
}
$('guided').onclick=()=>newWorld(true)
$('create').onclick=()=>newWorld(false)
$('resume').onclick=()=>{openWorld(worlds[$('world').value]);returnToWorld()}
// Keep cumulative counters and earned achievements, never a deleted world's
// inventory, board, spendable ink or unfinished streak.
function archiveProgress(d){
  const stats=lifetime([historyTotals,d,d.past].filter(Boolean))
  const {words,wins,solved,reversals,alphabet,earned}=stats
  return {words,wins,solved,reversals,alphabet,earned}
}
const deleteDialog=$('deleteDialog')
$('world').onchange=()=>say('worldStatus','')
$('removeWorld').onclick=()=>{
  const select=$('world')
  const target=worlds[select.value]
  if(!target)return
  const label=select.selectedOptions[0].textContent
  const next=Object.values(worlds).filter(d=>d!==target).at(-1)
  const after=target!==data?'Your current world stays open.':next?
    'Your next world will open with '+next.words[0]+' as its starting word.':
    'This is your last save. A new world will start.'
  say('deleteDetails',label+'. Latest word: '+target.words.at(-1)+'. '+format(target.ink)+' ink.'+
    (target.active?' Active quest: '+target.active+'.':'')+' '+after+
    ' Lifetime achievements stay earned. This cannot be undone.')
  deleteDialog.returnValue='cancel'
  deleteDialog.onclose=()=>{
    if(deleteDialog.returnValue!=='delete')return
    try{
      if(!snapshots.has(target.id)||localStorage.getItem(prefix+target.id)!==snapshots.get(target.id)||
         localStorage.getItem(historyKey)!==(historyTotals?JSON.stringify(historyTotals):null)){
        say('worldStatus','Saves changed. Reload before deleting a world.')
        return
      }
      const updated=archiveProgress(target)
      localStorage.setItem(historyKey,JSON.stringify(updated))
      localStorage.removeItem(prefix+target.id)
      historyTotals=updated
    }catch{
      say('worldStatus','Could not update browser storage. Your world was not deleted.')
      return
    }
    snapshots.delete(target.id)
    delete worlds[target.id]
    if(target===data){
      if(next)openWorld(next)
      else start()
    }else{
      life=allTime()
      render()
    }
    select.focus()
    say('worldStatus','Deleted '+label+'. Now playing '+data.words[0]+', '+data.words.length+(data.words.length===1?' word.':' words.'))
  }
  deleteDialog.showModal()
}
function nextWorld(wild=false){
  const old=data
  if(old.active|| (wild?old.points<wildCost(old):old.words.length<goalFor(old)))return
  const points=wild?0:old.points+old.wild+1
  const level=old.wild+(wild?1:0)
  const previous=lifetime([old,old.past].filter(Boolean))
  const next={id:old.id,words:[starter()],solved:0,points,level:points,wild:level,
    round:wild?0:old.round+1,total:old.total+(wild?0:1),auto:old.auto,
    age:0,cool:0,past:previous,hall:old.hall,phrase:old.phrase,found:old.found,hard:old.hard,clues:old.clues,
    tutorials:old.tutorials,seenWild:old.seenWild}
  worlds[old.id]=next
  openWorld(next)
  $('guess').focus()
  say('status',(wild?'Wild level '+level+'. '+(level===1?'Quest board unlocked. ':level===2?'Mystery phrases unlocked. ':''):'Prestiged. ')+
    'Start with '+next.words[0]+'. '+goalFor(next)+' words to prestige. '+(points+1)+' ink per letter.')
  if(!wild&&points>=wildCost(next)&&!next.seenWild){
    next.seenWild=true; persist(); $('surprise').showModal()
  }
}
function starter(){
  const pool=starters.filter(s=>s!=='light'&&s!==data?.words[0])
  return pool[random(pool.length)]
}
function confirmReset(wild){
  const d=data
  const message=wild?
    'Go Wild? Spend all '+d.points+' prestige points. Your next world starts at '+pacing.first+' words and one ink per letter. Earn '+(d.wild+2)+' points per world.':
    'Prestige for '+(d.wild+1)+' points? Next goal is '+(goalFor(d)+pacing.step)+' words. You will earn '+(d.points+d.wild+2)+' ink per letter.'
  if(confirm(message+' This replaces this world, including its vocabulary, ink, abilities and challenge progress. Lifetime achievements and permanent purchases stay.'))nextWorld(wild)
}
$('reset').onclick=()=>confirmReset(false)
$('wild').onclick=()=>confirmReset(true)
$('firstWild').onclick=()=>{$('surprise').close();confirmReset(true)}
function progression(){
  const d=data
  const target=goalFor(d),ready=d.words.length>=target
  say('pace','World '+(d.round+1)+' · '+d.words.length+' of '+target+' words · '+(d.points+1)+' ink per letter')
  say('reset','Prestige for '+(d.wild+1)+' point'+(d.wild?'s':''))
  $('reset').hidden=!ready
  $('reset').disabled=!!d.active
  $('wild').hidden=!d.seenWild
  $('wild').disabled=!!d.active||d.points<wildCost(d)
  say('wild','Go Wild! Requires '+wildCost(d)+' points, spends all')
  $('perks').hidden=!d.total
  say('perkTitle','Prestige shop · '+d.points+' points'+(d.wild?' · Wild '+d.wild:''))
  $('buyers').replaceChildren()
  for(const [k,[name]] of Object.entries(shop)){
    if(k==='substitution'||(!allowed(d,k)&&!(k in d.auto)))continue
    const cost=autoCost(k),owned=k in d.auto
    const btn=node('button',name+' autobuyer'+(owned?'':', '+cost+' prestige point'+(cost===1?'':'s')))
    if(owned)btn.setAttribute('aria-pressed',String(d.auto[k]))
    btn.disabled=!!d.active||(!owned&&d.points<cost)
    btn.onclick=()=>{
      if(owned)d.auto[k]=!d.auto[k]
      else{
        if(!confirm('Permanently buy '+name+' autobuyer for '+cost+' points? Income falls to '+(d.points-cost+1)+' ink per letter. Your shop stays the same until reset. The buyer spends ordinary ink automatically.'))return
        d.points-=cost;d.auto[k]=true
      }
      const note=collectAuto(d,game)
      render();$('perkTitle').focus();say('status',name+' autobuyer '+(d.auto[k]?'on. ':'off. ')+note)
    }
    $('buyers').append(btn)
  }
  $('lessons').lastElementChild.hidden=!d.wild
  $('questTitle').textContent=d.cool?'Quest board closed, '+d.cool+' more discoveries':$('questContent').hidden?'Open quest board':'Close quest board'
  $('mystery').hidden=d.wild<2
  if(d.wild<2)return
  $('hard').checked=!!d.hard
  $('hall').replaceChildren(...d.hall.map(s=>node('li',s)))
  say('hallTitle','Hall of Phrases · '+d.hall.length)
  $('phraseHints').replaceChildren()
  if(!d.phrase){say('phrase','No unfinished phrases available.');return}
  let index=0
  const price=10*(1+Object.keys(d.clues).length)
  const masked=d.phrase.replace(/[a-z]+/gi,word=>{
    index++
    const w=word.toLowerCase(),i=index
    if(d.found.includes(w))return word
    if(d.clues[i])return w.length+' starting with '+w[0]
    const btn=node('button','Word '+i+' first letter, '+price+' ink')
    btn.disabled=!!d.active||BigInt(d.ink)<BigInt(price)
    btn.onclick=()=>{
      d.ink=String(BigInt(d.ink)-BigInt(price));d.clues[i]=true
      render();$('phrase').focus();say('status','Word '+i+' starts with '+w[0]+'.')
    }
    $('phraseHints').append(btn)
    return w.length
  })
  say('phrase',masked)
  $('phrase').setAttribute('aria-label',masked.replace(/\d+/g,n=>n+(n==='1'?' letter, ':' letters, ')))
}
$('hard').onchange=()=>{data.hard=$('hard').checked;persist()}

async function init(){
  const response=await fetch('./lexicon.bin')
  if(!response.ok)throw Error('Dictionary unavailable')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  lex=new Lexicon(await new Response(stream).json())
  lex.words.add('a');lex.words.add('i')
  let active
  try{
    for(const key of Object.keys(localStorage).sort()){
      if(key.startsWith(prefix)){
        const raw=localStorage.getItem(key)
        const d=JSON.parse(raw)
        snapshots.set(d.id,raw)
        migrate(d,lex)
        worlds[d.id]=d
      }
    }
    active=worlds[localStorage.getItem('wordwild-trial:active')]
    historyTotals=JSON.parse(localStorage.getItem(historyKey)||'null')
  }catch{}
  loadTips()
  active??=Object.values(worlds).at(-1)
  if(active)openWorld(active);else start()
  $('loading').hidden=true
  $('game').hidden=false
  $('menu').disabled=false
  intro()

}
init().catch(err=>{console.error(err);say('loading','Could not open the game. Reconnect and reload in a current browser.')})

