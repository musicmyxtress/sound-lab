import {kinds,clueFor,characteristics} from './clues.mjs?v=23'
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
// Spelling dictionaries include abbreviated forms such as ll, ft and bk.
const shortWords=new Set('ab ad ah am an as at aw ax be bi by do eh em en er ex fa go ha he hi ho id if in is it la lo ma me mi mm mo mu my no nu of oh oi om on or ow ox pa pi re sh so ta ti to uh um up us we xi ya ye yo'.split(' '))
// Reviewed against ESDB abbreviation and Roman numeral labels, plus
// shorthand in this word list. Keep words with ordinary uses like cat and mix.
const shorthand=new Set(`abbr abbrev abbrevs acct adj adv advt aka amt ans approx arr asap assn assoc asst attn
atty aux avdp ave avg bbl bdrm biog biol bldg blvd bpm bps bxs cal capt cert certs chem
chg chge chm cir cit coll colloq com comm conj cont contd corp corr cpd cpl cps ctn ctr
cwt dbl dded dding dds deg dept diam dict diff dist div doz dpi dpt eccl ecol econ eds
educ elem elev emf enc encl ency equiv esp est etc excl exp ext fem flt fol foll fps freq
ftp ftpers ftping ftps furn fut fwd fwy gen geog geom gov govt hdqrs hgt hgwy hist hosp
hrs hwy ibid illus imper imperf inc incl incs ind inf inst instr int interj intrans ioctl
isl ital jct jun kph lat lbw liq ltd masc mdse meas mfg mfr mfrs mgr misc mks mos mpg mph
mtg mtge mun natl neg neut nos obj obs opp org orig pct phys pkg pkt pkwy poss ppm ppr
pref pres prob pron prov pvt qts qty ques quot rcpt recd reg rel resp riv rpm rps rte sch
sci secy sen seq shpt soc specif sqq ssh std subj supp suppl supt syn tbs tbsp tel terr
tnpk transl treas tsp tty ttys twp uhf ult univ usu val var vars vhf viz vlf vol vols wkly
wpm xor xref xrefs yrs
clii clix clvi clvii clxi clxii clxiv clxix clxvi clxvii iii lii lix lvi lvii lxi lxii
lxiv lxix lxvi lxvii vii viii xci xcii xciv xcix xcvi xcvii xii xiii xiv xix xvi xvii
xviii xxi xxii xxiii xxiv xxix xxv xxvi xxvii xxviii xxx xxxi xxxii xxxiii xxxiv xxxix
xxxv xxxvi xxxvii xxxviii`.split(/\s+/))
// The dictionary includes indirect associations and rare senses. Keep these
// playable, but exclude them from the specified collections and clues.
const exclusions={
  "animal": "animal beast beef biddy biped bloodsucker bot broody buckskin bycatch cackler charger chrysalis cows creature critter deathwatch defoliator dobbin dun entire ephemeral feeder female fetus firebird giant grubby human humankind humans instar mademoiselle male mankind marabout milker molter mount mouser neanderthal pacer pet placental pollinator prancer pumpkinseed purebred quadruped queen rasher reeve remount stablemate stayer stray young",
  "bird": "biddy bird broody cackler firebird marabout reeve",
  "fish": "beluga coney dolphin duckbill fingerling fish grubby hind mademoiselle pumpkinseed rasher",
  "building": "apiary architecture building carport dollhouse feedlot firetrap fleabag fleapit grill lunchroom resort rink stalls",
  "plant": "absinthe aquatic arbor bedder blackjack blinks bloomer calypso catgut chardonnay chatterbox cheat chess clocks diatom embryo everlasting flamboyant glad goldfields honeypot livelong medic mescal naiad neophyte ornamental pasturage pinwheel plant poke popcorn sallow samba sang simple snowball strangler thrift trumpets tuna waxwork weld zinfandel",
  "tree": "arbor blackjack flamboyant sallow samba tree",
  "clothing": "accessory bola clothing denim furnishing grizzle ironing laundry mending pinstripe pontifical reversible sackcloth scanty strapless threads topknot trappings turtle unmentionable washables wearable weeds wrapper",
  "musical instrument": "diapason pipework",
  "fruit": "achene acorn amaranth beechnut buckeye carob chickpea cling cob conker cottonseed delicious drupe flaxseed freestone fruit garbanzo goober linseed nut okra peanut rapeseed rye seed seedpod soy soybean walnut windfall",
  "sport": "bathe doubles ducking floating jumping plunge singles sport trolling",
  "food": "afters ail aliment biotin birdseed bitter bootleg breakfast brunch chyme clambake collation coloring colostrum comestible commissariat concoction cookout cud dainty diet dietary dinner drinkable eatable eats edible ensilage feed fixings folate food forage generic goody grist grub hay herbal inositol intoxicant kibble kosher lacing larder lunch luncheon marge meal mix mulligan multivitamin niacin nosh nourishment nutrient nutriment pabulum perishable philter pigswill porcupines potable potion potluck premix provender provisions ramekin ration refection refreshment repast retinol riboflavin rotgut roughage saute silage sling slop slops sour starches stinger stodge supper sustenance sweetening swill swizzle teatime thiamine tidbit tocopherol treat tuck varietal vegetarianism viand viands victual victuals vintage vitamin",
  "tool": "bender heckle sawmill smoother tool",
  "vehicle": "amphibian cockleshell dinky doodlebug eggbeater electric kamikaze limber missile nautilus shipwreck technical turbofan turbojet vehicle",
  "furniture": "fitment furniture lower platen settle upper",
  "color": "blackness bleach blondness blueness brownness color complementary complexion grayness hoariness inkiness mottle orangeness paleness pallidness pallor pinkness ruddiness sallowness tint wanness whiteness yellowness"
}
export const spellingCategories=[
  'alphabetical','circular','double letter','reverse alphabetical','silent letter',
  'palindrome','reversible','perfect pairs','alphabet run','triple vowel','double-ended'
]
// Curated everyday senses supplement the dictionary's original collections.
const extraGroups={
  "metal": "aluminum barium beryllium bismuth brass bronze cadmium calcium cesium chrome chromium cobalt copper gold iron iridium lead lithium magnesium manganese mercury molybdenum nickel palladium pewter platinum plutonium potassium radium rhodium silver sodium solder steel tin titanium tungsten uranium vanadium zinc zirconium",
  "machine": "blender boiler bulldozer calculator camera chainsaw clock combine compressor computer conveyor crane crusher dishwasher drill dryer dynamo elevator engine escalator excavator fan forklift freezer generator grinder harvester heater jackhammer lathe locomotive loom microwave mill mixer motor mower photocopier press printer projector pump refrigerator robot scanner snowblower tractor treadmill turbine typewriter washer winch",
  "fabric": "brocade burlap calico canvas cashmere chiffon chintz corduroy cotton damask denim felt flannel fleece gauze gingham jersey lace linen mesh muslin nylon organza polyester rayon satin silk spandex taffeta terrycloth tulle tweed twill velvet velveteen wool",
  "intangible": "admiration affection ambition anger anxiety awe beauty belief bravery calm chaos charity compassion confidence courage creativity curiosity despair dignity doubt dread duty empathy envy faith fear forgiveness freedom generosity grace gratitude grief guilt happiness hate hatred honesty honor hope humility idea imagination innocence inspiration intelligence jealousy joy justice kindness knowledge liberty loneliness love loyalty luck mercy nostalgia patience peace pride regret relief respect sadness shame sorrow sympathy trust truth wisdom wonder worry",
  "weather": "blizzard breeze chill cloud clouds cloudburst cyclone dew downpour drizzle drought flurry fog frost gale gust hail hailstorm haze heatwave humidity hurricane ice lightning mist monsoon rain rainbow rainfall rainstorm shower sleet snow snowfall snowstorm squall storm sunshine thunder thunderstorm tornado typhoon wind whirlwind",
  "natural feature": "arch atoll bank basin bay beach bluff bog boulder brook butte canyon cape cave cavern channel cliff coast cove crater creek delta desert dune estuary falls fjord forest geyser glacier gorge gulf hill hollow inlet island isle lagoon lake ledge marsh meadow mesa moor mountain oasis ocean peak peninsula plain plateau pond prairie ravine reef ridge river rock sea shore spring strait stream summit swamp valley volcano waterfall wetland woods"
}
export const addedCategories=[...spellingCategories,...Object.keys(extraGroups)]
export class Lexicon {
  // Keep spelling separate when picking a clue, but count all matches for badges.
  spellingFor(w){
    if(!this.forms.has(w))this.forms.set(w,characteristics(w,this.words))
    return this.forms.get(w)
  }
  collectionTags(w){
    return [...(this.tags.get(w)||[]),...this.spellingFor(w)]
  }
  constructor({words,groups}) {
    this.words=new Set(words.split(' ').filter(w=>w.length>2?!shorthand.has(w):shortWords.has(w)))
    this.categories=Object.keys(groups).sort()
    this.forms=new Map()
    this.tags=new Map()
    this.removedTags=new Map()
    for(const c of this.categories){
      const excluded=new Set(exclusions[c]?.split(' '))
      for(const w of groups[c].split(' '))push(excluded.has(w)?this.removedTags:this.tags,w,c)
    }
    for(const [c,list] of Object.entries(extraGroups)){
      for(const w of list.split(' '))if(this.words.has(w))push(this.tags,w,c)
    }
    this.categories.push(...addedCategories)
    this.categories.sort()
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
    this.owned=new Set(list.filter(w=>lex.words.has(w)))
    this.available=new Map()
    this.collections=new Map()
    for(const w of this.owned)this.expand(w)
  }
  expand(w){
    for(const type of this.skills)this.addMoves(w,type)
    for(const tag of this.lex.collectionTags(w))push(this.collections,tag,w)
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
    return {moves,tags:this.lex.collectionTags(w)}
  }
  learn(type){
    this.skills.add(type)
    for(const w of this.owned)this.addMoves(w,type)
  }
  matchingMove(w,q){
    if(!q||w.length<3||w!==q.answer||w.length!==q.length)return
    return this.available.get(w)?.find(m=>m.from===q.from||
      (m.type==='compound'&&m.from.split(' + ').includes(q.from)))
  }
  matches(w,q){return !!this.matchingMove(w,q)}
  challenge(previous,requireDifferent=false){
    // Pick the clue family before scoring targets. A word with many
    // categories or senses shouldn't tilt the odds toward that family.
    const pool=[...kinds]
    while(pool.length){
      const [kind]=pool.splice(Math.floor(Math.random()*pool.length),1)
      const q=this.chooseTarget(kind,previous,requireDifferent)
      if(q)return q
    }
  }
  chooseTarget(kind,previous,requireDifferent){
    let best=-Infinity,choice
    for(const [w,moves] of this.available){
      if(w.length<3)continue
      const clue=clueFor(this.lex,w,kind)
      if(!clue)continue
      for(const move of moves){
        const sources=move.type==='compound'?move.from.split(' + '):[move.from]
        for(const from of sources){
          if(!this.lex.words.has(from))continue
          const repeated=previous?.from===from&&previous.length===w.length&&
            Object.keys(clue).every(k=>previous[k]===clue[k])
          if(requireDifferent&&(repeated||w===previous?.answer))continue
          const score=(repeated?-20:0)+(previous?.answer===w?-20:0)+
            Math.random()*5+(edits.includes(move.type)?0:3)-(w.endsWith('s')?1:0)
          if(score>best){
            best=score
            choice={answer:w,from,length:w.length,...clue}
          }
        }
      }
    }
    return choice
  }
}

