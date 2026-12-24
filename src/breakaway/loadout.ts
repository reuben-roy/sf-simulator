export const weaponsList=['rocket','machine','scatter'] as const
export type Weapon=typeof weaponsList[number]
export const arsenal={
  rocket:{name:'Rocket launcher',slot:1,capacity:Infinity,interval:.825,reload:0},
  machine:{name:'Machine gun',slot:2,capacity:45,interval:.08333,reload:1.35},
  scatter:{name:'Scattergun',slot:3,capacity:6,interval:.634,reload:1.59},
}

export function nextWeapon(current:Weapon){
  return weaponsList[arsenal[current].slot%weaponsList.length]
}

function magazine(weapon:Weapon){
  return {rounds:arsenal[weapon].capacity,reload:0,delay:0}
}

// The run clock stops in menus. The three magazines and action timers stay
// independent across a weapon swap, a turret ride or a trip across the city.
export class Loadout {
  selected:Weapon='rocket'
  private slots={rocket:magazine('rocket'),machine:magazine('machine'),scatter:magazine('scatter')}
  get rounds(){return this.slots[this.selected].rounds}
  get reload(){return this.slots[this.selected].reload}
  get reloadFraction(){return this.reload/Math.max(.001,arsenal[this.selected].reload)}
  get gauge(){
    if(this.reload>0)return 1-this.reloadFraction
    if(this.selected==='rocket')return 1-Math.max(0,this.slots.rocket.delay)/arsenal.rocket.interval
    return this.rounds/arsenal[this.selected].capacity
  }
  reset(){
    this.selected='rocket'
    for(const weapon of weaponsList)this.slots[weapon]=magazine(weapon)
  }
  pull(){
    const spec=arsenal[this.selected],m=this.slots[this.selected]
    if(m.delay>0||m.reload>0)return false
    m.delay+=spec.interval
    if(Number.isFinite(spec.capacity)&&--m.rounds===0)m.reload=spec.reload
    return true
  }
  step(dt:number){
    let loaded=false
    for(const weapon of weaponsList){
      const m=this.slots[weapon]
      // Carry the fractional frame into the next automatic round, but never
      // save up shots while idle. The game caps a tick below the fire interval.
      m.delay=m.delay>0?m.delay-dt:0
      if(m.reload<=0)continue
      m.reload=Math.max(0,m.reload-dt)
      if(m.reload===0){
        m.rounds=arsenal[weapon].capacity
        if(weapon===this.selected)loaded=true
      }
    }
    return loaded
  }
}
