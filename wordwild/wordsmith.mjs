// Pure game logic. The available map contains legal next moves, never guesses.
const key = w => [...w].sort().join('')
const push = (map,k,v) => {
  if (!map.has(k)) map.set(k,[])
  map.get(k).push(v)
}
export const starters = 'horse heel bark shoe barn stone light star sail bear coat moon seed wind bell rain book leaf song sand fire boat lake hand cake wave rose snow line road'.split(' ')
export const edits=['substitution','addition','deletion']
export function editType(from,to){
  return edits[from.length===to.length?0:from.length<to.length?1:2]
}
function* inside(w){
  for(let i=0;i<w.length-1;i++)
    for(let j=i+2;j<=w.length&&j-i<=w.length-2;j++)yield w.slice(i,j)
}
export class Lexicon {
  constructor({words,groups}) {
    this.words=new Set(words.split(' '))
    this.categories=Object.keys(groups).sort()
    this.tags=new Map()
    for(const c of this.categories) for(const w of groups[c].split(' ')) push(this.tags,w,c)
    this.grams=new Map()
    this.pairs=new Map()
    for(const w of this.words) {
      push(this.grams,key(w),w)
      for(let i=2;i<=w.length-2;i++){
        const a=w.slice(0,i),b=w.slice(i)
        if(this.words.has(a)&&this.words.has(b)){
          push(this.pairs,a,[a,b])
          if(a!==b) push(this.pairs,b,[a,b])
        }
      }
    }
  }
  embeddings(w){
    if(w.length<4)return []
    if(!this.longer){
      this.longer=new Map()
      for(const target of this.words)for(const piece of new Set(inside(target)))
        if(piece.length>=4&&this.words.has(piece))push(this.longer,piece,target)
    }
    return this.longer.get(w)||[]
  }
  mutations(w) {
    const found=new Set()
    const check=x=>{if(x!==w&&this.words.has(x))found.add(x)}
    for(let i=0;i<=w.length;i++){
      const left=w.slice(0,i),right=w.slice(i)
      check(left+right.slice(1))
      for(const letter of 'abcdefghijklmnopqrstuvwxyz'){
        check(left+letter+right)
        if(right)check(left+letter+right.slice(1))
      }
    }
    return found
  }
}
export class Game {
  constructor(lex,list,skills=[]){
    this.skills=new Set(skills)
    this.lex=lex
    this.owned=new Set(list)
    this.available=new Map()
    this.collections=new Map()
    for(const w of this.owned)this.expand(w)
  }
  expand(w){
    for(const type of this.skills)this.addMoves(w,type)
    for(const tag of this.lex.tags.get(w)||[])push(this.collections,tag,w)
  }
  addMoves(w,type){
    const offer=(target,from)=>{
      if(!this.owned.has(target))push(this.available,target,{type,from})
    }
    if(edits.includes(type))for(const x of this.lex.mutations(w)){
      if(editType(w,x)===type)offer(x,w)
    }
    if(type==='extraction')for(const x of new Set(inside(w))){
      if(this.lex.words.has(x))offer(x,w)
    }
    if(type==='embedding')for(const x of this.lex.embeddings(w))offer(x,w)
    if(type==='anagram')for(const x of this.lex.grams.get(key(w))||[])offer(x,w)
    if(type==='compound')for(const [a,b] of this.lex.pairs.get(w)||[]){
      if(this.owned.has(a)&&this.owned.has(b)){
        const target=a+b,from=a+' + '+b
        if(!this.available.get(target)?.some(m=>m.from===from))offer(target,from)
      }
    }
  }
  play(w){
    if(this.owned.has(w))return {error:w+' is already in this world.'}
    if(!this.lex.words.has(w))return {error:w+' is outside this word list.'}
    const moves=this.available.get(w)
    if(!moves)return {error:w+' is a word, but no unlocked move connects it to your inventory yet.'}
    this.available.delete(w)
    this.owned.add(w)
    this.expand(w)
    return {moves,tags:this.lex.tags.get(w)||[]}
  }
  learn(type){
    this.skills.add(type)
    for(const w of this.owned)this.addMoves(w,type)
  }
  matches(w,q){
    return w.length===q.length && (!q.tag||this.lex.tags.get(w)?.includes(q.tag)) &&
      (!q.initial||w.startsWith(q.initial)) &&
      this.available.get(w)?.some(m=>m.type===q.type && m.from===q.from)
  }
  challenge(previous,requireDifferent=false){
    let best=-Infinity,choice
    for(const [w,moves] of this.available){
      if(w===previous?.answer&&this.available.size>1)continue
      const tags=this.lex.tags.get(w)||[]
      for(const {type,from} of moves){
        const repeated=previous&&previous.type===type&&previous.from===from&&
          previous.length===w.length&&previous.tag===(tags.at(-1)||'')&&
          previous.initial===(tags.length?'':w[0])
        if(requireDifferent&&repeated)continue
        const score=(repeated?-20:0)+Math.random()*5+(tags.length?3:0)+(edits.includes(type)?0:3)-(w.endsWith('s')?1:0)
        if(score>best){
          best=score
          choice={answer:w,type,from,length:w.length,tag:tags.at(-1)||'',initial:tags.length?'':w[0]}
        }
      }
    }
    return choice
  }
}
