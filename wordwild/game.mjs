import {describe} from "./clues.mjs?v=23"
import {open as openGame,shop,goals,format,lengthCount,skipPrice,skipChallenge,hintPrice,shownLetters,takeHint,boardOpen,accept,buy,discover,lifetime,migrate} from './economy.mjs?v=23'
import {panels,deadline} from './panels.mjs?v=23'
import {playCue,setVolume} from './feedback.mjs?v=16'
import {Lexicon,starters,spellingCategories} from './wordsmith.mjs?v=23'
const $=id=>document.getElementById(id)
const say=(id,msg)=>{$(id).textContent=msg}
const prefix='wordwild:v1:'
const historyKey='wordwild:past-progress'
let historyTotals=null
const snapshots=new Map()
function allTime(){
  const list=Object.values(worlds)
  if(historyTotals)list.push(historyTotals)
  return lifetime(list)
}
let lex,game,data,worlds={},page=40,life,pending
// Guided worlds keep a private checklist. Ordinary worlds share browser preferences.
const tips=new Set()
const tipKey='wordwild:tutorials'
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
    if(d.words.length>1)tips.add('ink')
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
const questLesson='Choose a word you can’t reach yet. For example, to reach LAME from CAKE, enter LAKE, then LAME. Every discovery uses a move, even before you accept. Win and your ink doubles. Run out of moves and you lose all your ink. Quests are optional.'
const reviews=[
  'Change one letter in a word you own. For example, CAKE becomes LAKE. Enter LAKE to earn four ink, one per letter. Every new word stays available. Each word length earns its own challenge bonuses. Your first four-letter answer earns 1 extra ink, your second earns 2, and your first five-letter answer still earns 1.',
  'Open the Ability shop below the entry field. Deletion costs '+format(shop.deletion[1])+' ink. You can buy it when you have enough, or save for a different ability. Purchases last for this world.',
  'After buying an ability, use it on any word you own. With Deletion, FLAT becomes FAT. Enter FAT in the same field you normally use. Your first purchase opens the quest board.',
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
    localStorage.setItem('wordwild:active',data.id)
    if($('save').textContent)say('save','')
  }catch{say('save','Storage unavailable or full. This session may be lost when you close the page.')}
  $('world').replaceChildren(...Object.values(worlds).map((d,i)=>new Option(
    (i+1)+'. '+d.words[0]+' · '+d.words.length+(d.words.length===1?' word':' words')+(d.tutorials?' · tutorials':'')+(d===data?' · current':''),d.id,false,d===data)))
}
function start(guided=false){
  const choices=starters.filter(s=>s!==data?.words[0])
  let stamp=Date.now()
  while(worlds['w'+stamp])stamp++
  const d={id:'w'+stamp,words:[choices[Math.floor(Math.random()*choices.length)]],solved:0}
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
  life=allTime()
  $('search').value=$('guess').value=''
  page=40
  render()
  say('status','')
}
const sortWords=$('sortWords')
const sortKey='wordwild:inventorySort'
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
    item.textContent=[w,...lex.collectionTags(w)].join(', ')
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
  const label=n===q.length-1?'Reveal answer':'Hint'
  say('hint',q.revealed?'Answer revealed':label+', '+format(price)+' ink'+(insufficient?' (not enough ink)':''))
  $('hint').setAttribute('aria-disabled',String(!!q.revealed||insufficient))
}
function render(){
  const n=data.words.length
  say('lastLabel',n===1?'Starting word':'Latest discovery')
  say('last',data.words.at(-1))
  say('stats',n+(n===1?' word':' words')+' · '+game.available.size+(game.available.size===1?' undiscovered combination':' undiscovered combinations'))
  const count=data.q?lengthCount(data,data.q.length):0
  say('tally',format(data.solved)+' completed overall'+(data.q?' · '+format(count)+' at this length · Next reward: '+format(count+1)+' bonus ink':''))
  $('rules').hidden=data.skills.length>1
  say('rules','Replace one letter in any word you own.')
  say('learned','Your abilities: '+data.skills.map(id=>shop[id][0]).join(', ')+'.')
  $('questBoard').hidden=!boardOpen(data)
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
try{volume.value=localStorage.getItem('wordwild:volume')||'75'}catch{}
applyVolume()
volume.oninput=applyVolume
volume.onchange=()=>{
  try{localStorage.setItem('wordwild:volume',volume.value)}catch{}
  if(audioOn())playCue(true)
}
$('preview').onclick=()=>playCue(true)
const sounds=$('sounds')
try{sounds.setAttribute('aria-pressed',String(localStorage.getItem('wordwild:sounds')!=='off'))}catch{}
const audioOn=()=>sounds.getAttribute('aria-pressed')==='true'
$('preview').disabled=!audioOn()
sounds.onclick=()=>{
  sounds.setAttribute('aria-pressed',String(!audioOn()))
  $('preview').disabled=!audioOn()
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
  const result=discover(data,game,w)
  if(result.error){rejectMove(result.error);return}
  const {credited,solved,move,gain,earned,outcome,stake,tags}=result
  const previous=life
  life=allTime()
  const global=life.earned.filter(name=>!previous.earned.includes(name))
  if(audioOn())playCue(true,credited,false,outcome,earned.length+global.length>0)
  let msg=w+' by '+move.type+' from '+move.from+'. '+gain+' ink. '
  if(credited)msg='Challenge '+format(data.solved)+' complete! '+format(result.bonus)+' bonus ink. '+w+' by '+move.type+' from '+move.from+'. '+format(gain)+' ink total. '
  else if(solved)msg+='Revealed word added. '
  if(outcome==='win')msg='Quest won! Balance doubled to '+format(data.ink)+' ink. '+msg
  if(outcome==='loss')msg='Quest lost. Lost '+format(stake)+' ink. Balance zero. '+msg
  if(data.active)msg+=deadline(data.board.find(q=>q.target===data.active))+'. '
  for(const c of tags){
    const count=game.collections.get(c).length
    if(!data.badges.includes(c)||result.badges.includes(c))msg+=c+(count===3?' badge earned! ':', '+count+' of 3. ')
  }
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
    const bonus=gain-w.length
    const explanation=w.toUpperCase()+' earned '+w.length+' ink, one per letter.'+
      (bonus?' You also earned '+bonus+' bonus ink.':'')+
      ' Spend ink in the Ability shop to unlock new ways to make words.'+
      (affordable?' You can already afford Deletion.':'')
    keys.push('ink')
    if(affordable)keys.push('shop')
    title='Your first ink'
    notes.unshift(explanation)
  }else if(affordable&&!seenTip('shop')&&!boardOpen(data)){
    keys.push('shop')
    title='You can afford an ability'
    notes.unshift('You have '+format(data.ink)+' ink. Open the Ability shop below the word field to buy Deletion for '+shop.deletion[1]+' ink, or save for another ability. Your first purchase opens the quest board.')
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
  say('risk','You have '+format(data.ink)+' ink. Your entire balance, including new earnings, will double on success or drop to zero on failure. No purchases during the quest.')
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
  life=allTime()
  render()
  if(audioOn())playCue(true,false,true)
  const msg=shop[id][0]+' unlocked! '+(game.available.size-count)+' new combinations. '+format(data.ink)+' ink left.'
  if(first&&!seenTip('purchase')){
    const example={deletion:'FLAT becomes FAT.',addition:'LAME becomes BLAME.',
      extraction:'HEART contains ART.',anagram:'HORSE becomes SHORE.',
      compound:'FIRE and FLY make FIREFLY.',embedding:'LIGHT fits inside DELIGHT.'}
    explain('purchase',shop[id][0]+' unlocked!',shop[id][2]+' For example, '+example[id]+
      ' Use Open quest board above the shop to see available quests.',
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
  say('status','The skipped word was '+skippedAnswer+'. Spent '+format(result.cost)+' ink. '+format(data.ink)+' left. '+$('clue').textContent)
}
$('search').oninput=()=>{page=40;inventory()}
$('more').onclick=()=>{page+=40;inventory()}
function returnToWorld(){
  options.close()
  $('guess').focus()
  say('status','Play from '+data.words.at(-1)+'. Field challenge. '+$('clue').textContent)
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
  const stats=lifetime(historyTotals?[historyTotals,d]:[d])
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
async function init(){
  const response=await fetch('./lexicon.bin')
  if(!response.ok)throw Error('Dictionary unavailable')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  lex=new Lexicon(await new Response(stream).json())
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
    active=worlds[localStorage.getItem('wordwild:active')]
    historyTotals=JSON.parse(localStorage.getItem(historyKey)||'null')
  }catch{}
  loadTips()
  active??=Object.values(worlds).at(-1)
  if(active)openWorld(active);else start()
  $('loading').hidden=true
  $('game').hidden=false
  $('menu').disabled=false
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
      .then(()=>say('offline','Ready for offline play.')).catch(()=>say('offline','Offline installation unavailable.'))
  }
}
init().catch(err=>{console.error(err);say('loading','Could not open the game. Reconnect and reload in a current browser.')})

