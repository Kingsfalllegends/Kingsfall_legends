/* Kingsfall Legends — original rules engine */
const Engine=(function createEngine(){
 const realms=[{name:"Ember",color:"#e99a5c",dark:"#48231c",desc:"Pressure · fire · haste",symbol:"flame"},{name:"Verdant",color:"#9bc89c",dark:"#1c392d",desc:"Growth · healing · endurance",symbol:"leaf"},{name:"Tide",color:"#83c7df",dark:"#18344c",desc:"Knowledge · frost · wards",symbol:"wave"},{name:"Umbral",color:"#c1a0e8",dark:"#352440",desc:"Sacrifice · curses · control",symbol:"moon"}];
 // id, name, realm, cost, attack, health, effect, strength, art
 const raw=[
 ["spark","Cinder Imp",0,1,1,2,"haste",0,"imp"],["hound","Ash Hound",0,2,3,2,"",0,"hound"],["duelist","Sunsteel Duelist",0,2,2,3,"haste",0,"knight"],["wyvern","Furnace Wyvern",0,4,5,3,"",0,"dragon"],["phoenix","Crimson Phoenix",0,5,4,5,"haste",0,"bird"],["titan","Molten Colossus",0,7,7,7,"ward",0,"golem"],["bolt","Ember Lance",0,2,0,0,"damage",3,"bolt"],["eruption","Caldera",0,5,0,0,"sweep",3,"volcano"],
 ["seed","Mossling",1,1,1,3,"",0,"plant"],["stag","Briar Stag",1,2,2,4,"",0,"stag"],["keeper","Grove Keeper",1,3,2,5,"healCore",2,"druid"],["bear","Ironbark Bear",1,4,3,6,"ward",0,"bear"],["hydra","Root Hydra",1,5,5,5,"grow",1,"hydra"],["ancient","Worldroot Ancient",1,7,6,9,"",0,"tree"],["bloom","Wild Bloom",1,2,0,0,"buff",2,"bloom"],["renew","Spring Covenant",1,3,0,0,"heal",5,"spring"],
 ["sprite","Mist Sprite",2,1,1,2,"ward",0,"sprite"],["ray","Glassfin Ray",2,2,2,3,"ward",0,"ray"],["scribe","Pearl Archivist",2,3,2,3,"draw",1,"mage"],["serpent","Glacier Serpent",2,4,4,4,"",0,"serpent"],["oracle","Storm Oracle",2,5,3,6,"draw",2,"oracle"],["leviathan","Abyssal Leviathan",2,7,7,6,"ward",0,"leviathan"],["frost","Winter Seal",2,2,0,0,"freeze",1,"snow"],["insight","Deep Memory",2,3,0,0,"draw",3,"book"],
 ["wisp","Grave Wisp",3,1,2,1,"",0,"wisp"],["raven","Dusk Raven",3,2,2,2,"drain",1,"raven"],["stalker","Hollow Stalker",3,3,3,3,"haste",0,"assassin"],["witch","Veil Witch",3,4,3,4,"drain",2,"witch"],["lich","Eclipse Lich",3,5,4,5,"draw",1,"lich"],["reaper","Last Reaper",3,7,7,5,"haste",0,"reaper"],["hex","Withering Hex",3,2,0,0,"weaken",2,"hex"],["void","Oblivion Gate",3,5,0,0,"destroy",0,"gate"]
 ];
 const cards=Object.fromEntries(raw.map(([id,name,realm,cost,atk,hp,effect,power,art])=>[id,{id,name,realm,cost,atk,hp,effect,power,art,kind:hp?"unit":"spell"}]));
 const rows=[{name:"Frontline",indices:[0,1,2,3,4],hint:"Melee · shields"},{name:"Midline",indices:[5,6,7,8,9],hint:"Ranged · precision"},{name:"Backline",indices:[10,11,12],hint:"Support · +1 attack"}];
 const supports=new Set(["keeper","scribe","oracle","witch","lich","seed"]);
 const ranged=new Set(["spark","wyvern","phoenix","ray","sprite","raven","wisp","serpent"]);
 for(const c of Object.values(cards))if(c.kind==="unit")c.row=supports.has(c.id)?2:ranged.has(c.id)?1:0;
 // Rear left covers lanes 1–2, center covers lane 3, right covers lanes 4–5.
 const rear=l=>l<2?10:l===2?11:12;
 function foremost(p,l){return [l,l+5,rear(l)].find(k=>p.board[k])??-1}
 function rowOf(l){return l<5?0:l<10?1:2}
 const descriptions={haste:"Can attack on the turn summoned.",ward:"Negates the first instance of damage.",healCore:"On summon: restore 2 life.",draw:"Draw % cards.",grow:"After attacking, gain +1/+1.",damage:"Deal % damage to an enemy unit.",sweep:"Deal % damage to all enemy units.",buff:"Give an allied unit +%/+% (and heal it by %).",heal:"Restore % life.",freeze:"An enemy unit skips its next attack.",drain:"On summon: steal % life from the enemy.",weaken:"Reduce an enemy unit’s attack by % (min. 0).",destroy:"Destroy an enemy unit."};
 function desc(c){return (descriptions[c.effect]||"No special ability.").replaceAll("%",c.power)+(c.row===2?" Supports its lanes with +1 attack; does not attack.":c.row===1?" Ranged attacks avoid retaliation.":"") }
 const chapters=["Ashen Frontier","The Emerald March","Glasswater Coast","Veil of Dusk","Broken Citadel","The Wild Crown","Frostbound Reach","Nightfall Court","The Shattered Throne","Eternal Sovereign"];
 const bosses=["The Cinder Lord","Queen of Thorns","The Drowned King","The Pale Regent","Iron Sovereign","Heart of the Wild","The Winter Oracle","Queen of Night","The Usurper","The Last Sovereign"];
 function levelInfo(n){n=Math.max(1,Math.min(100,n));let ch=Math.floor((n-1)/10);return {n,ch,title:n%10===0?bosses[ch]:chapters[ch]+" · "+((n-1)%10+1),boss:n%10===0,mistake:.85*(100-n)/99,depth:1+Math.floor((n-1)/34),width:1+Math.floor((n-1)/20),realms:[ch%4,(ch+1+Math.floor((n-1)%10/4))%4].map((x,i,a)=>i&&x===a[0]?(x+1)%4:x)}}
 function shuffle(a,rng=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function defaultDeck(a=0,b=1){return Object.values(cards).filter(c=>c.realm===a||c.realm===b).flatMap(c=>Array(c.cost<=3?2:1).fill(c.id))}
 function validDeck(d){return Array.isArray(d)&&d.length===24&&d.every(id=>cards[id])&&Object.values(d.reduce((a,id)=>(a[id]=(a[id]||0)+1,a),{})).every(n=>n<=2)&&d.filter(id=>cards[id].kind==="unit").length>=12}
 function starter(a=0,b=1){let d=defaultDeck(a,b);while(d.length>24){let i=d.findIndex(id=>cards[id].kind==="spell"&&d.filter(x=>x===id).length===2);if(i<0)i=d.findIndex(id=>d.filter(x=>x===id).length===2&&cards[id].cost===1);if(i<0)i=d.length-1;d.splice(i,1)}while(d.length<24){let c=Object.values(cards).find(c=>(c.realm===a||c.realm===b)&&d.filter(x=>x===c.id).length<2);d.push(c.id)}return d}
 function side(deck,rng){return {life:24,energy:0,max:0,hand:[],deck:shuffle(deck,rng),board:Array(13).fill(null),discard:[],fatigue:0}}
 function clone(s){return JSON.parse(JSON.stringify(s))}
 function log(s,t){s.log.push(t);if(s.log.length>30)s.log.shift()}
 function check(s){if(s.p[0].life<=0&&s.p[1].life<=0)s.winner=2;else if(s.p[0].life<=0)s.winner=1;else if(s.p[1].life<=0)s.winner=0;return s.winner!==null}
 function draw(s,i,count){let p=s.p[i];while(count--&&!check(s)){if(!p.deck.length){p.life-=++p.fatigue;log(s,"Fatigue deals "+p.fatigue+" damage.");continue}let id=p.deck.pop();if(p.hand.length<8)p.hand.push(id);else p.discard.push(id)}check(s)}
 function begin(s,i,first=false){s.turn=i;s.p[i].max=Math.min(10,s.p[i].max+1);s.p[i].energy=s.p[i].max;s.p[i].board.forEach(u=>{if(u)u.ready=true});if(!first)draw(s,i,1)}
 function newGame(n,deck=starter(),rng=Math.random){const info=levelInfo(n);let s={level:info.n,turn:0,round:1,winner:null,log:[],p:[side(validDeck(deck)?deck:starter(),rng),side(starter(...info.realms),rng)]};draw(s,0,5);draw(s,1,5);begin(s,0,true);log(s,"The duel begins.");return s}
 function kill(p,l){let u=p.board[l];if(u){p.discard.push(u.id);p.board[l]=null}}
 function hit(p,l,n){let u=p.board[l];if(!u||n<=0)return;if(u.ward){u.ward=false;return}u.hp-=n;if(u.hp<=0)kill(p,l)}
 function targets(c,p,q){if(c.kind==="unit")return rows[c.row].indices.filter(i=>!p.board[i]);if(c.effect==="buff")return p.board.flatMap((u,i)=>u?[i]:[]);if(["damage","freeze","weaken","destroy"].includes(c.effect))return q.board.flatMap((u,i)=>u?[i]:[]);return [-1]}
 function legal(s){if(s.winner!==null)return [];let p=s.p[s.turn],q=s.p[1-s.turn],a=[{type:"end"}];p.hand.forEach((id,h)=>{let c=cards[id];if(c.cost<=p.energy)targets(c,p,q).forEach(l=>a.push({type:"play",h,l}))});return a}
 function apply(s,a){if(s.winner!==null||!a)return false;let i=s.turn,p=s.p[i],q=s.p[1-i];
 if(a.type==="end"){for(let l=0;l<10;l++){let u=p.board[l];if(!u||!u.ready)continue;if(u.frozen){u.frozen=false;continue}let lane=l%5,k=foremost(q,lane),v=k<0?null:q.board[k],support=p.board[rear(lane)],atk=Math.max(0,u.atk-(l>=5?1:0))+(support&&support.ready&&!support.frozen?1:0);if(v){let ret=l<5&&k<10?v.atk:0;hit(q,k,atk);hit(p,l,ret);log(s,cards[u.id].name+" attacks lane "+(lane+1)+" for "+atk+".")}else {q.life-=atk;log(s,cards[u.id].name+" strikes for "+atk+".")}if(p.board[l]&&cards[u.id].effect==="grow"){u.atk++;u.hp++;u.maxHp++}if(check(s))return true}for(let l=10;l<13;l++){let u=p.board[l];if(u&&u.ready&&u.frozen)u.frozen=false}if(i===1)s.round++;begin(s,1-i);return true}
 if(a.type!=="play"||!Number.isInteger(a.h)||!Number.isInteger(a.l))return false;
 let c=cards[p.hand[a.h]];if(!c||c.cost>p.energy||!targets(c,p,q).includes(a.l))return false;
 p.energy-=c.cost;p.hand.splice(a.h,1);let l=a.l;log(s,(i?"Rival":"You")+" played "+c.name+".");
 if(c.kind==="unit"){p.board[l]={id:c.id,atk:c.atk,hp:c.hp,maxHp:c.hp,ready:c.effect==="haste",ward:c.effect==="ward",frozen:false};if(c.effect==="healCore")p.life=Math.min(24,p.life+c.power);if(c.effect==="draw")draw(s,i,c.power);if(c.effect==="drain"){q.life-=c.power;p.life=Math.min(24,p.life+c.power)}}
 else {p.discard.push(c.id);switch(c.effect){case"damage":hit(q,l,c.power);break;case"sweep":for(let k=0;k<13;k++)hit(q,k,c.power);break;case"buff":p.board[l].atk+=c.power;p.board[l].maxHp+=c.power;p.board[l].hp+=c.power;break;case"heal":p.life=Math.min(24,p.life+c.power);break;case"freeze":q.board[l].frozen=true;break;case"draw":draw(s,i,c.power);break;case"weaken":q.board[l].atk=Math.max(0,q.board[l].atk-c.power);break;case"destroy":kill(q,l);break}}
 check(s);return true}
 function evaluate(s,i){if(s.winner!==null)return s.winner===2?0:s.winner===i?10000:-10000;let p=s.p[i],q=s.p[1-i];function score(a,b){let v=a.life*1.6+a.hand.length*.7+a.deck.length*.04;for(let l=0;l<13;l++){let u=a.board[l];if(!u)continue;let lane=l%5,k=l<10?foremost(b,lane):-1,o=k>=0?b.board[k]:null;let power=l<5?u.atk:l<10?Math.max(0,u.atk-1):0;let coverage=l>=10?[0,1,2,3,4].filter(x=>rear(x)===l).reduce((n,x)=>n+Number(!!a.board[x])+Number(!!a.board[x+5]),0):0;v+=power*1.5+u.hp*.85+(u.ward?1.3:0)-(u.frozen?1.5:0)+(o?Math.min(power,o.hp)*.2:power*.8)+(l>=10?1+coverage*1.25:0)}return v}return score(p,q)-score(q,p)}
 function afterEnd(s){let t=clone(s);apply(t,{type:"end"});return t}
 function choose(s,rng=Math.random){let a=legal(s);if(!a.length)return null;let cfg=levelInfo(s.level),i=s.turn;if(rng()<cfg.mistake)return a[Math.floor(rng()*a.length)];
 let nodes=[{s,first:null}],best={score:-Infinity,a:{type:"end"}};for(let d=0;d<cfg.depth;d++){let next=[];for(let node of nodes){for(let action of legal(node.s)){let t=clone(node.s);apply(t,action);let first=node.first||action;let ended=action.type==="end"||t.winner!==null;let projected=ended?t:afterEnd(t);let v=evaluate(projected,i);if(s.level>=70&&projected.winner===null){let counter=afterEnd(projected);v=v*.75+evaluate(counter,i)*.25}if(v>best.score){best={score:v,a:first}}if(!ended)next.push({s:t,first,score:v})}}next.sort((a,b)=>b.score-a.score);nodes=next.slice(0,cfg.width);if(!nodes.length)break}return best.a}
 return {realms,cards,rows,chapters,bosses,desc,levelInfo,starter,validDeck,newGame,legal,apply,choose,clone};
})();
if(typeof module!=='undefined')module.exports=Engine;
