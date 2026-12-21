import {speechGroups} from './speech.mjs?v=19'

const speech=new Map()
const names=['noun','verb','adjective','adverb']
for(const [mask,words] of Object.entries(speechGroups)){
  const readings=names.filter((_,i)=>mask&(1<<i))
  for(const w of words.split(' '))speech.set(w,readings)
}
// Closed classes, common inflections and corrections for uncommon senses.
const common={
  article:'the',
  determiner:'this that these those some any every each either neither both many much few several enough such all another other more most less least your their our its her his whose',
  pronoun:'she him her you they them his hers ours yours theirs who whom whose what which anyone everyone someone nobody somebody anybody everybody nothing something anything everything myself yourself herself himself itself ourselves yourselves themselves this that these those each either neither both none',
  preposition:'for from with without through into onto about against among along across around over under between behind beside below above within beyond beneath near upon off after before during since until past toward towards inside outside like except despite',
  conjunction:'and but nor yet for though although because while when whenever unless until whether since before after once that than whereas',
  interjection:'ouch wow alas aha hooray hurrah hey oops ugh yikes gosh whoa whew hello bravo',
  verb:'eats ate eating eaten feels walks runs goes does makes says has had was are were been being did done went saw came took gave knew could would should shall must might kick feel blot light',
  noun:'walks runs saw kick feel blot light soaps rider people debt',
  adjective:'light male female quick',
  adverb:'light'
}
const overrides=new Map()
for(const [part,list] of Object.entries(common))for(const w of list.split(' ')){
  if(!overrides.has(w))overrides.set(w,new Set())
  overrides.get(w).add(part)
}
for(const [w,parts] of overrides)speech.set(w,[...parts])

// Curated examples plus narrow spelling families. Avoid guessing from
// every final e, vowel pair or gh (compare "eight" and "laugh").
const silent=new Set(('people debt debts debtor debtors doubt doubts doubted doubtful subtle subtly climb climbs climbed climbing comb combs combed combing crumb crumbs dumb numb thumb thumbs lamb lambs limb limbs tomb tombs bomb bombs womb plumber plumbing autumn column columns hymn hymns solemn muscle muscles scissors scent scene science listen listens listening listened whistle whistles whistling castle castles hustle bustle fasten soften Christmas ballet buffet honest honesty honor honors hour hours heir heirs ghost ghosts rhyme rhythm island islands aisle aisles sword swords answer answers answered answering two whole who whom whose wrong write wrote wrist half halves calf calves calm palm palms salmon yolk walk walks walked walking talk talks talked talking chalk folk yolks would could should receipt receipts cupboard corps coup yacht sign signs signed design foreign reign high sigh thigh though through daughter daughters bought brought thought thoughts fought caught taught drought neighbor neighbors weigh weighs weight weights sleigh height straight business Wednesday handsome sandwich').toLowerCase().split(' '))
export function characteristics(w,words){
  const result=[]
  if(/^(kn|wr|gn(?!occhi)|ps(?!st|haw)|pn)/.test(w)||/ight|eigh/.test(w)||silent.has(w))result.push('silent letter')
  if(/(.)\1/.test(w))result.push('double letter')
  if(w[0]===w.at(-1))result.push('circular')
  if([...w].every((c,i)=>!i||w[i-1]<=c))result.push('alphabetical')
  if([...w].every((c,i)=>!i||w[i-1]>=c))result.push('reverse alphabetical')
  if(w.length>=3){
    const reversed=[...w].reverse().join('')
    if(reversed===w)result.push('palindrome')
    else if(words.has(reversed))result.push('reversible')
    if(w.length%2===0){
      const letters=new Set(w)
      if(letters.size*2===w.length&&[...letters].every(c=>w.indexOf(c)!==w.lastIndexOf(c)))result.push('perfect pairs')
    }
    for(let i=2;i<w.length;i++){
      const start=w.charCodeAt(i-2)
      if(w.charCodeAt(i-1)===start+1&&w.charCodeAt(i)===start+2){
        result.push('alphabet run')
        break
      }
    }
    if(/[aeiou]{3}/.test(w))result.push('triple vowel')
    if(w.length>=4&&words.has(w.slice(1))&&words.has(w.slice(0,-1)))result.push('double-ended')
  }
  return result
}
const pick=list=>list[Math.floor(Math.random()*list.length)]
export const kinds=['initial','last','category','part']
export function clueFor(lex,w,kind){
  if(kind==='initial')return {initial:w[0]}
  if(kind==='last')return {last:w.at(-1)}
  if(kind==='part'){
    const parts=speech.get(w)
    if(parts)return {part:pick(parts)}
    return
  }
  const tags=lex.tags.get(w)?.filter(c=>c!==w)
  const forms=lex.spellingFor(w)
  if(tags?.length&&(!forms.length||Math.random()<.5))return {tag:pick(tags)}
  if(forms.length)return {form:pick(forms)}
}
export function describe(q){
  if(q.initial)return 'starting with '+q.initial.toUpperCase()
  if(q.last)return 'ending with '+q.last.toUpperCase()
  if(q.tag)return 'in the '+q.tag+' collection'
  if(q.part)return 'that can be used as '+(/^[aeiou]/.test(q.part)?'an ':'a ')+q.part
  return {
    palindrome:'that reads the same backward and forward',
    reversible:'that spells a different word backward',
    'perfect pairs':'in which every letter appears exactly twice',
    'alphabet run':'with three consecutive letters of the alphabet in order, side by side',
    'triple vowel':'with three vowels in a row',
    'double-ended':'that remains a word if you drop either the first or the last letter',
    'reverse alphabetical':'with its letters in reverse alphabetical order',
    alphabetical:'with its letters in alphabetical order',
    circular:'that starts and ends with the same letter',
    'double letter':'with a double letter',
    'silent letter':'with a silent letter'
  }[q.form]
}
