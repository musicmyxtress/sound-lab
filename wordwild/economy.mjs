import {Game,editType,addedCategories} from './wordsmith.mjs?v=25'

export const shop={
  substitution:['Substitution',0,'Replace one letter.'],
  deletion:['Deletion',100,'Remove one letter.'],
  addition:['Addition',175,'Insert one letter anywhere.'],
  extraction:['Extraction',350,'Keep a continuous stretch of letters and remove at least two others.'],
  anagram:['Anagrams',850,'Rearrange all the letters, including reversals.'],
  compound:['Compound crafting',1700,'Join two owned words, in either order. You may reuse one twice.'],
  embedding:['Embedding',17000,'Keep a word of at least four letters intact inside a word at least two letters longer.','Pathfinder']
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
// Only inspect the current legal moves. No route search or feasibility scoring.
export function rotate(d,game){
  const bySize=pools(game.lex)
  const blocked=new Set(d.board.map(q=>q.target))
  const eligible=w=>!blocked.has(w)&&!game.owned.has(w)&&!game.available.has(w)
  function pick(){
    const sample=random(5)<3?d.words[random(d.words.length)].length:3+random(7)
    for(const list of [bySize.get(sample)||[],game.lex.all]){
      const start=random(list.length)
      for(let i=0;i<list.length;i++){
        const word=list[(start+i)%list.length]
        if(eligible(word))return word
      }
    }
  }
  for(let i=0;i<15;i++){
    const q=d.board[i]
    if(q&&(q.target===d.active||(q.left>0&&game.lex.words.has(q.target)&&!game.owned.has(q.target)&&!game.available.has(q.target))))continue
    const target=pick()
    if(target){
      blocked.add(target)
      d.board[i]={target,left:8+random(43)}
    }else d.board[i]=null
  }
  d.board=d.board.filter(Boolean)
}
const badgeInk=15
function grantBadges(d,game,categories){
  const earned=categories.filter(c=>game.collections.get(c)?.length>=3&&!d.badges.includes(c))
  d.badges.push(...earned)
  return earned
}
export function open(d,lex){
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
  return d.skills.length>1||!!d.active||d.wins+d.losses>0
}
export function accept(d,target){
  if(!boardOpen(d)||d.active||BigInt(d.ink)<5n||!d.board.some(q=>q.target===target&&q.left>0))return false
  d.active=target
  return true
}
export function canBuy(d,type){
  const item=shop[type]
  return !!item&&!d.active&&!d.skills.includes(type)&&BigInt(d.ink)>=BigInt(item[1])&&(!item[3]||d.earned.includes(item[3]))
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
  const gain=w.length+bonus+badgeInk*badges.length
  d.ink=String(BigInt(d.ink)+BigInt(gain))
  const earned=award(d)
  let outcome=''
  for(const q of d.board)q.left--
  const active=d.board.find(q=>q.target===d.active)
  const stake=d.ink
  if(active){
    if(w===active.target){
      d.close=active.left===0
      d.together=credited
      d.wins++
      d.streak++
      d.ink=String(BigInt(d.ink)*2n)
      outcome='win'
      d.active=null
    }else if(active.left===0||!game.available.size){
      active.left=0
      lose(d)
      outcome='loss'
    }
  }
  earned.push(...award(d))
  rotate(d,game)
  return {credited,solved,move,gain,bonus,earned,outcome,stake,badges,tags:result.tags}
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

