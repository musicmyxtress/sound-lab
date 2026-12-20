import {shop,goals,percentage,canBuy,format} from './economy.mjs?v=5'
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
export const deadline=q=>q.target+', '+q.left+(q.left===1?' move':' moves')+' left'
export function panels(d,life,handlers){
  const active=d.board.find(q=>q.target===d.active)
  $('balance').textContent=format(d.ink)+' ink'
  $('active').hidden=!active
  $('active').textContent=active?'Active quest: '+deadline(active)+'. '+format(d.ink)+' ink at risk.':''
  $('questTitle').textContent='Quest board · '+d.wins+' won, '+d.losses+' lost'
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
  $('wares').replaceChildren(...Object.entries(shop).map(([id,[name,cost,rule,gate]])=>{
    const owned=d.skills.includes(id)
    const item=section(name+(owned?' · Owned':''))
    item.append(node('p',rule))
    if(!owned){
      item.append(node('p','Requires '+format(cost)+' ink'+(gate?' and the '+gate+' achievement':'')+'.'))
      if(gate)item.append(node('p',gate+' progress: '+percentage(goals.find(g=>g.name===gate),d,d.earned)+'%.'))
      const button=node('button','Buy '+name+' for '+format(cost)+' ink')
      button.disabled=!canBuy(d,id)
      button.onclick=()=>handlers.purchase(id)
      item.append(button)
    }
    return item
  }))
  for(const [id,stats] of [['worldGoals',d],['lifeGoals',life]]){
    const scope=id==='worldGoals'?'World':'Lifetime'
    $(id+'Title').textContent=scope+' achievements · '+stats.earned.length+' of '+goals.length
    $(id).replaceChildren(...goals.map(g=>{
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
