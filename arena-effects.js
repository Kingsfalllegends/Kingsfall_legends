/* Painted on demand, in arena coordinates. The renderer never advances the match. */
const ArenaEffects = (() => {
  const motifs = {
    flame: ['#ff9149', 'M-12 5Q-16-3-7-13Q-9-5-3-4Q3-10 2-17Q17-5 12 6Q8 17-2 14Q-9 13-12 5Z'],
    frost: ['#9de8ff', 'M0-15L7-2L0 15L-7-2Z M-12 1L0 7L12 1 M0-12V12'],
    storm: ['#c5b2ff', 'M3-16L-10 2H-1L-5 16L11-5H2Z'],
    venom: ['#b2ed71', 'M0-15Q3-9 9 0Q15 13 1 15Q-11 15-10 5Q-9-1 0-15Z M-5 4Q-7 9-2 10'],
    claw: ['#ceb9fb', 'M-15 9Q-6-4-1-12Q-2-2-10 10Z M-5 12Q5-3 9-12Q8 1 0 12Z M6 13Q13 3 16-6Q16 6 10 13Z'],
    stone: ['#dfbe89', 'M-13 3L-9-10L4-14L14-4L11 9L0 14L-11 11Z M-9-10L-1-2L4-14 M-1-2L11 9 M-1-2L-11 11'],
    web: ['#e1b4fa', 'M0-15V15 M-13-8L13 8 M-13 8L13-8 M0-11L10-6L10 6L0 11L-10 6L-10-6Z M0-5L5-3V3L0 5L-5 3V-3Z'],
    arrow: ['#f4d296', 'M-16 0H14 M6-5L15 0L6 5 M-13-4L-8 0L-13 4 M-18-4L-13 0L-18 4'],
    steel: ['#f4d9ac', 'M-9 6L7-11L15-15L12-6L-5 10Z M-12 3L-2 13 M-8 8L-14 14'],
    ward: ['#abe9fa', 'M0-14L12-9L10 3Q8 10 0 15Q-10 8-11 2L-12-9Z M-5 0L-1 5L6-5'],
    bloom: ['#abf7aa', 'M-10 10Q-16-9 11-13Q15 8-10 10Z M-13 14Q-3 2 7-7'],
    heal: ['#95f4c0', 'M-4-13H4V-4H13V4H4V13H-4V4H-13V-4H-4Z'],
    rune: ['#e0b3ff', 'M0-14L12 0L0 14L-12 0Z M0-8L6 0L0 8L-6 0Z'],
    veil: ['#d3b5f6', 'M-15 0Q0-17 15 0Q0 17-15 0Z M4 0A4 4 0 1 1-4 0A4 4 0 1 1 4 0Z'],
    sun: ['#ffdd82', 'M7 0A7 7 0 1 1-7 0A7 7 0 1 1 7 0Z M0-16V-10 M0 10V16 M10 0H16 M-16 0H-10 M8-8L12-12 M-12 12L-8 8 M8 8L12 12 M-12-12L-8-8'],
    tide: ['#91dfed', 'M-15-1Q-9-9-2-2T14-3 M-15 6Q-8-2 0 5T15 4'],
    snare: ['#d9b786', 'M-13-8L-7 5L0-4L7 5L13-8L10 12H-10Z'],
    stride: ['#afe5db', 'M-14-10L-3 0L-14 10 M-2-10L9 0L-2 10'],
    ritual: ['#fa9fb0', 'M0-14L14 10H-14Z M0-6V3 M0 6V7'],
    wing: ['#ffe2ac', 'M-10 12Q-8-4 14-14Q14 2 4 6L-1 6L2 9Z M-12 14L8-7'],
  };
  const groups = {
    flame: 'dragon fire phoenix volcanicgolem infernodragon flamesword heatwave',
    frost: 'ice crystaldragon crystalgolem diamonddragon frozen frostspear',
    storm: 'eagle stormeagle thunderdragon skyserpent storm',
    venom: 'scorpion cobra royalscorpion acidscorpion basilisk hydra venomfang venomclaw parasite plague plagueseal curseapple',
    claw: 'wolf spectralwolf bloodwolf assassin berserker',
    stone: 'golem minotaur titanbeast armoredminotaur berserkminotaur catapult ram stoneskin highground narrowpass ruins',
    web: 'spider spiderqueen nightmarespider venomterror silkhydra magicweb',
    arrow: 'archer crossbow spearman ballista',
    steel: 'swordsman knight guardian shieldbearer warcry battlefury furyamulet mobilization openbattle',
    ward: 'mirror shield ironarmor divineprotection fortification dome fairy veiledreprisal',
    bloom: 'milk butcher druid goldapple alchemist charm falseharvest vitality',
    heal: 'doctor engineer healingpotion shadowrebirth',
    rune: 'battlemage runesmith spellbreaker arcanetower severenchantment siegesigil fusionseal unstablecore dragonblessing energyreserve energythief celestialdragon',
    veil: 'fog falsetrap falseritual falseorders phantomwarrior falseweakness spy counterintelligence falsecommand tacticalforesight brokenformation scout patienthunter ambush illusionswap hiddenreserve owl',
    sun: 'solareagle solarphoenix sunhorn solardragon laststand',
    tide: 'rain wetlands manatide',
    snare: 'trap swamp cage chain supplycut saboteur',
    stride: 'potion fieldrotation',
    ritual: 'witch bloodrage bloodaltar soulburst cursedoffering lastoffering',
    wing: 'darkphoenix moonwing eclipse',
  };
  const byKey = new Map(Object.entries(groups).flatMap(([motif, ids]) =>
    ids.split(' ').map(id => [id, motif])));
  const paths = new Map();
  function profile(key, override) {
    const id = fusionTarget[key] || evolutionTarget[key] || key;
    const motif = override || byKey.get(id) || byKey.get(familyOf[id]) || 'rune';
    return {motif, color: motifs[motif][0], stage: stageOf[id] ?? 1, key:id, family:familyOf[id]};
  }

  let canvas, frame = 0, scenes = [];
  const tau = Math.PI * 2;

  // Presentation-only actors. These never read or write HP, turns, or legal moves.
  const svgNS = 'http://www.w3.org/2000/svg';
  const actorLayerClass = 'arena-actors';
  let actorLayer = null, actors = [];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = x => { x=clamp(x,0,1); return x*x*(3-2*x); };
  const motionKind = (key, family, motif) => {
    const k=String(key||''), f=String(family||'');
    if (/dragon/.test(k)||['dragon','fire','ice'].includes(k)||f==='dragon') return 'dragon';
    if (/scorpion/.test(k)||f==='scorpion') return 'scorpion';
    if (/eagle|phoenix|moonwing|skyserpent/.test(k)||['eagle','phoenix'].includes(f)) return 'bird';
    if (/wolf/.test(k)||f==='wolf') return 'wolf';
    if (/spider|silkhydra|venomterror/.test(k)||f==='spider') return 'spider';
    if (/cobra|basilisk|hydra/.test(k)||f==='cobra') return 'serpent';
    if (/golem|minotaur|titanbeast/.test(k)||['golem','minotaur'].includes(f)) return 'giant';
    if (/catapult|ballista|arcanetower|^ram$/.test(k)) return 'siege';
    return ['steel','arrow','claw','ward','stone','rune','flame','frost','storm','venom'].includes(motif)?'warrior':'symbol';
  };
  function releaseActor(a){a.el.remove();}
  // 2D actors are the painted pixels from the actual cards, never replacement cartoons.
  let spriteRegistry=Object.create(null), spriteImages=new Map();
  const spriteURL=file=>'./models/sprites/'+file;
  const spriteFile=(key,file)=>typeof file==='string'&&file.startsWith(key+'-')&&/^[a-z0-9_-]+\.webp$/.test(file);
  const point=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
  function validSprite(key,c) {
    if(!/^[a-z0-9_]+$/.test(key)||!c||!spriteFile(key,c.body)||!Array.isArray(c.parts))return null;
    return {body:c.body,face:[-1,0,1].includes(c.face)?c.face:0,mouth:point(c.mouth)?c.mouth:null,
      parts:c.parts.filter(p=>p&&['wing','farWing','jaw','tail','claw','arm','legs'].includes(p.name)&&spriteFile(key,p.src)&&point(p.pivot))};
  }
  function loadSprite(file){
    if(spriteImages.has(file))return spriteImages.get(file);
    const img=new Image(), record={img,ready:false};
    record.promise=new Promise(resolve=>{
      img.onload=()=>{record.ready=true;resolve(true);};
      img.onerror=()=>resolve(false);
      img.src=spriteURL(file);
    });
    spriteImages.set(file,record);return record;
  }
  async function initSprites(){
    try{
      const response=await fetch('./models/sprites/manifest.json',{cache:'no-cache'});
      if(!response.ok)return;
      const data=await response.json();
      if(data?.version!==1||!data.cards)return;
      for(const [key,c] of Object.entries(data.cards)){const v=validSprite(key,c);if(v)spriteRegistry[key]=v;}
      // Prioritize dragons, then preload remaining small same-origin image files in batches.
      const keys=Object.keys(spriteRegistry).sort((a,b)=>Number(/dragon|^fire$|^ice$/.test(b))-Number(/dragon|^fire$|^ice$/.test(a)));
      const files=keys.flatMap(k=>[spriteRegistry[k].body,...spriteRegistry[k].parts.map(p=>p.src)]);
      for(let i=0;i<files.length;i+=6)await Promise.all(files.slice(i,i+6).map(f=>loadSprite(f).promise));
    }catch(_){/* No network or missing sprites: original card portrait or elemental effects. */}
  }
  function addPaintedImage(el,file,name){
    const node=document.createElementNS(svgNS,'image');
    node.setAttribute('href',spriteURL(file));node.setAttribute('x','0');node.setAttribute('y','0');
    node.setAttribute('width','100');node.setAttribute('height','100');
    if(name)node.setAttribute('data-joint',name);
    el.append(node);return node;
  }
  function paintedActor(arena,style,size,source) {
    const cfg=spriteRegistry[style.key];
    if(cfg){
      const files=[cfg.body,...cfg.parts.map(p=>p.src)];
      files.forEach(loadSprite);
      if(files.every(file=>spriteImages.get(file)?.ready)){
        const el=document.createElementNS(svgNS,'svg'), joints={};
        el.setAttribute('viewBox','0 0 100 100');
        for(const p of cfg.parts.filter(p=>['wing','farWing','tail'].includes(p.name)))joints[p.name]=addPaintedImage(el,p.src,p.name);
        const body=addPaintedImage(el,cfg.body,'body');
        for(const p of cfg.parts.filter(p=>!['wing','farWing','tail'].includes(p.name)))joints[p.name]=addPaintedImage(el,p.src,p.name);
        return {el,joints,painted:cfg,body,portrait:false};
      }
    }
    // Preserve the actual art even when the cutout has not loaded. Never display a different vector creature.
    const picture=source?.querySelector('.unit > .fighter-art,.unit > .evolution-art,.unit > .thunder-hero-art,.unit > .warrior-art,.unit > .siege-art,.unit > .tactics-art');
    if(!picture||typeof getComputedStyle!=='function')return null;
    const cs=getComputedStyle(picture);
    if(cs.display==='none'||cs.backgroundImage==='none')return null;
    const el=document.createElement('div');
    Object.assign(el.style,{backgroundImage:cs.backgroundImage,backgroundPosition:cs.backgroundPosition,backgroundSize:cs.backgroundSize,backgroundRepeat:'no-repeat',borderRadius:'9%',boxShadow:'0 0 12px '+style.color+'55'});
    return {el,joints:{},painted:null,portrait:true};
  }

  function ensureActorLayer(arena) {
    if(actorLayer?.isConnected) return actorLayer;
    actorLayer=document.createElement('div');
    actorLayer.className=actorLayerClass;
    actorLayer.setAttribute('aria-hidden','true');
    Object.assign(actorLayer.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'visible',zIndex:'9'});
    arena.append(actorLayer);
    return actorLayer;
  }
  function makeActor(arena, style, from, targets, start, duration, mode, source=null) {
    if(!from||!targets.length) return null;
    const aim={x:targets.reduce((s,t)=>s+t.x,0)/targets.length,y:targets.reduce((s,t)=>s+t.y,0)/targets.length};
    const dx=aim.x-from.x,dy=aim.y-from.y,len=Math.hypot(dx,dy)||1;
    const kind=motionKind(style.key,style.family,style.motif);
    const melee=['point','tracking','ambush','ritualpoint'].includes(mode)&&targets.length===1&&(
      ['wolf','giant','scorpion','spider','serpent'].includes(kind)||style.key==='ram'||(kind==='warrior'&&!['arrow','rune','storm','flame','frost','venom'].includes(style.motif))
    );
    const face=dx<0?-1:1, tilt=clamp(Math.atan2(dy,Math.max(1,Math.abs(dx)))*180/Math.PI,-38,38);
    const size=clamp(from.radius*(2.3+.38*style.stage),42,112);
    const art=paintedActor(arena,style,size,source);
    if(!art)return null;
    const {el,joints,painted,portrait,body}=art;
    const facing=painted?.face||({wolf:1,serpent:1,bird:1}[kind]||0);
    const mirror=facing?face*facing:1;
    el.setAttribute('aria-hidden','true');el.setAttribute('focusable','false');
    Object.assign(el.style,{position:'absolute',left:'0',top:'0',width:size+'px',height:size+'px',overflow:'visible',pointerEvents:'none',transformOrigin:'50% 50%',opacity:'0',filter:'drop-shadow(0 3px 4px #000b) drop-shadow(0 0 4px '+style.color+'66)',willChange:'transform, opacity'});
    ensureActorLayer(arena).append(el);
    const a={el,joints,kind,style,from,aim,dx,dy,len,face,mirror,tilt,size,melee,start,duration,painted,portrait,body};
    actors.push(a);return a;
  }
  function joint(a,name,angle,x,y) {
    a.joints[name]?.setAttribute('transform','rotate('+angle+' '+x+' '+y+')');
  }
  function actorPose(a,t) {
    const enter=ease(t/.22), leave=ease((t-.79)/.21);
    const advance=a.melee?(ease((t-.23)/.33)-ease((t-.62)/.30))*Math.max(0,Math.min(a.len*.80,a.len-12)):Math.min(a.len*.12,16)*Math.sin(Math.PI*clamp((t-.15)/.70,0,1));
    const scale=.46+(.80+.06*a.style.stage)*enter-.78*leave;
    const lift=(a.kind==='dragon'||a.kind==='bird'?22:8)*Math.sin(Math.PI*clamp(t,0,1));
    return {x:a.from.x+a.dx/a.len*advance,y:a.from.y+a.dy/a.len*advance-lift,scale:Math.max(.22,scale),opacity:clamp(enter*(1-leave),0,1)};
  }
  function renderActor(a,t) {
    const p=actorPose(a,t), flap=Math.sin(t*Math.PI*8)*19*Math.sin(Math.PI*t), hit=Math.sin(Math.PI*clamp((t-.24)/.42,0,1));
    a.el.style.opacity=String(p.opacity);
    const tilt=a.tilt*a.face;
    const squash=a.melee?1-.12*Math.sin(Math.PI*clamp((t-.18)/.5,0,1)):1;
    a.el.style.transform='translate('+p.x+'px,'+p.y+'px) translate(-50%,-50%) rotate('+tilt+'deg) scaleX('+a.mirror+') scale('+p.scale+','+(p.scale*squash)+')';
    if(a.painted){
      for(const part of a.painted.parts){
        const [x,y]=part.pivot.map(n=>n*100);
        const direction=a.painted.face||1;
        const angles={wing:flap*1.25,farWing:-flap*.95,jaw:hit*16*direction,tail:-hit*26,claw:hit*20,arm:hit*35,legs:Math.sin(t*35)*8};
        joint(a,part.name,angles[part.name]||0,x,y);
      }
      // Whole-body breathing / recoil is independent of wing and jaw hinges.
      if(a.body)a.body.setAttribute('transform','translate(0 '+(-hit*1.7)+')');
    }
  }
  function actorOrigin(a,t) {
    const p=actorPose(a,t), angle=a.tilt*a.face*Math.PI/180;
    const mouth=a.painted?.mouth;
    const x=mouth?(mouth[0]-.5)*a.mirror:.30*a.face;
    const y=mouth?mouth[1]-.5:-.08;
    return {x:p.x+(x*Math.cos(angle)-y*Math.sin(angle))*a.size*p.scale,
            y:p.y+(x*Math.sin(angle)+y*Math.cos(angle))*a.size*p.scale};
  }

  function actorFlight(ctx,s,t) {
    const a=s.actor;
    if(t<.23||t>.94)return;
    const p=clamp((t-.23)/.66,0,1), origin=actorOrigin(a,t);
    if(a.melee) {
      if(p<.36||p>.82)return;
      const r=12+24*ease((p-.36)/.46), q=1-Math.abs(p-.59)/.23;
      ctx.globalAlpha=clamp(q,0,1);
      const angle=Math.atan2(a.dy,a.dx);
      ctx.beginPath();ctx.arc(s.to.x,s.to.y,r,angle-1.6,angle+.85);
      ctx.lineWidth=5;ctx.strokeStyle=s.style.color;ctx.stroke();
      ctx.beginPath();ctx.arc(s.to.x,s.to.y,r-4,angle-1.5,angle+.75);
      ctx.lineWidth=2;ctx.strokeStyle='#fff5de';ctx.stroke();
      return;
    }
    if(a.kind==='dragon'&&s.style.motif==='flame') {
      // A widening, animated flame stream originates at the moving jaw, not the card centre.
      const dx=s.to.x-origin.x,dy=s.to.y-origin.y,dist=Math.hypot(dx,dy)||1;
      const progress=ease(p), head=clamp(progress*1.35,0,1), tail=clamp((progress-.65)*2.8,0,1);
      const fade=clamp(Math.min(p*7,(1-p)*6),0,1);
      for(let j=0;j<20;j++){
        const v=tail+(head-tail)*j/19, wave=Math.sin(j*2.7+t*36), spread=(3+v*12)*(0.8+a.style.stage*.1);
        const x=origin.x+dx*v-dy/dist*wave*spread*.65,y=origin.y+dy*v+dx/dist*wave*spread*.65;
        const rad=Math.max(1.4,(2+v*7)*(1-.35*j/20));
        ctx.globalAlpha=fade*(.35+.55*(1-j/28));
        ctx.beginPath();ctx.arc(x,y,rad,0,tau);ctx.fillStyle=j%3===0?'#fff3a1':j%3===1?'#ffac49':'#ff6238';ctx.fill();
      }
      ctx.globalAlpha=fade;return;
    }
    // Preserve the established elemental projectile art, timed after emergence.
    const from=actorOrigin(a,.34);
    flight(ctx,{...s,from},.30+.70*p);
  }

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    scenes = [];
    for(const a of actors)releaseActor(a);
    actors=[];
    actorLayer?.remove();actorLayer=null;
    canvas?.remove();
    canvas = null;
  }
  function line(ctx, points, color, width) {
    ctx.beginPath();
    for (const [i, pt] of points.entries()) {
      if (i) ctx.lineTo(...pt);
      else ctx.moveTo(...pt);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function ring(ctx, x, y, radius, color, width, end = tau) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, end);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function symbol(ctx, style, x, y, size, angle = 0) {
    const {motif, color} = style;
    if (!paths.has(motif)) paths.set(motif, new Path2D(motifs[motif][1]));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.shadowColor = color;
    ctx.shadowBlur = 5;
    ctx.strokeStyle = '#fff6dc';
    ctx.fillStyle = color + '88';
    ctx.lineWidth = 1.65;
    ctx.fill(paths.get(motif));
    ctx.stroke(paths.get(motif));
    ctx.restore();
  }
  function flight(ctx, s, t) {
    const {from, to, style} = s;
    const x = from.x, y = from.y;
    const power = .82 + style.stage * .10;
    if (t < .3) {
      const windup = t / .3;
      ring(ctx, x, y, 4 + windup * 15 * power, style.color, 2.5);
      symbol(ctx, style, x, y, (.4 + .45 * windup) * power);
      return;
    }
    const p = Math.min(1, (t - .3) / .70);
    const dx = to.x - x, dy = to.y - y, angle = Math.atan2(dy, dx);
    const arc = s.mode === 'tracking' ? 32 : style.motif === 'stone' ? 21 : 0;
    const at = v => [x + dx*v - Math.sin(Math.PI*v)*arc*Math.sin(angle),
                     y + dy*v + Math.sin(Math.PI*v)*arc*Math.cos(angle)];
    const [ex, ey] = at(p);
    if (style.motif === 'storm') {
      const points = [at(0)];
      for (let j=1; j<9; j++) {
        const [px,py]=at(p*j/9), d=Math.sin(j*13.7 + Math.floor(p*5))*11;
        points.push([px-d*Math.sin(angle),py+d*Math.cos(angle)]);
      }
      points.push([ex,ey]);
      line(ctx, points, style.color+'99', 6);
      line(ctx, points, '#fff3ff', 1.8);
      const [bx,by]=points[5];
      line(ctx, [[bx,by],[bx+8,by-9],[bx+16,by-7]], style.color, 1.4);
    } else {
      for (let j=6; j>0; j--) {
        const a=at(Math.max(0,p-j*.032)), b=at(Math.max(0,p-(j-1)*.032));
        ctx.globalAlpha=(7-j)/8;
        line(ctx,[a,b],style.color,(style.motif==='flame'?4:1.6)*(7-j)*power);
        if (style.motif==='venom' || style.motif==='flame' || style.motif==='frost')
          ring(ctx,a[0]+Math.sin(j*4)*6,a[1]+Math.cos(j*2)*4,j*.65,style.color,1.5);
      }
    }
    ctx.globalAlpha=1;
    symbol(ctx,style,ex,ey,power,style.motif==='arrow'?angle:0);
  }
  function burst(ctx,s,t) {
    const {style,to}=s, {x,y}=to;
    const eased=1-(1-t)**2, size=Math.min(34,to.radius)*(.83+style.stage*.06);
    ctx.globalAlpha=Math.min(1,t*12,(1-t)*3);
    const r=5+size*eased;
    ring(ctx,x,y,r,style.color,2.4-1.6*t);
    if(style.motif==='stone'||style.motif==='tide'||style.motif==='sun') ring(ctx,x,y,r*.68,style.color,1.3);
    for(let i=0;i<8;i++){
      const a=i*tau/8+.15, dx=Math.cos(a),dy=Math.sin(a);
      if(style.motif==='venom'||style.motif==='bloom') ring(ctx,x+dx*r,y+dy*r,2+(i%3),style.color,1.4);
      else line(ctx,[[x+dx*r*.77,y+dy*r*.77],[x+dx*(r+4),y+dy*(r+4)]],style.color,1.6);
    }
    symbol(ctx,style,x,y,Math.min(1.15,size/21)*(.70+.40*Math.sin(Math.PI*t)));
  }
  function draw(now) {
    frame=0;
    const ctx=canvas?.getContext('2d');
    if (!ctx || !motionTime()) { clear(); return; }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    scenes=scenes.filter(s=>now<s.start+s.duration);
    actors=actors.filter(a=>{if(now>=a.start+a.duration){releaseActor(a);return false;}renderActor(a,clamp((now-a.start)/a.duration,0,1));return true;});
    for(const s of scenes){
      const t=Math.max(0,(now-s.start)/s.duration);
      ctx.save();
      ctx.lineCap=ctx.lineJoin='round';
      if(s.actor) actorFlight(ctx,s,t);
      else if(s.from) flight(ctx,s,t);
      else burst(ctx,s,t);
      ctx.restore();
    }
    if(scenes.length||actors.length) frame=requestAnimationFrame(draw);
    else clear();
  }
  function animate(style, targets, duration, source=null, mode='') {
    if(!duration || !targets.length) return;
    const arena=document.querySelector('.arena');
    if(!arena)return;
    if(!canvas){
      canvas=document.createElement('canvas');
      canvas.className='arena-particles';
      canvas.setAttribute('aria-hidden','true');
      arena.append(canvas);
    }
    const base=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    const w=Math.round(base.width*dpr), h=Math.round(base.height*dpr);
    if(!w||!h||!canvas.getContext('2d')) {clear();return;}
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    canvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    const anchor=el=>{
      const rect=el.getBoundingClientRect();
      return {...center(rect,base),radius:Math.min(rect.height,rect.width)*.50};
    };
    const from=source && anchor(source), start=performance.now();
    const destinations=targets.map(anchor);
    const actor=from&&mode?makeActor(arena,style,from,destinations,start,duration,mode,source):null;
    for(const to of destinations) scenes.push({style,from,to,mode,start,duration,actor});
    if(!frame) frame=requestAnimationFrame(draw);
  }
  if(typeof document!=='undefined'&&typeof window!=='undefined'&&typeof fetch==='function'&&typeof Image!=='undefined'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initSprites,{once:true});
    else queueMicrotask(initSprites);
  }
  return {profile, animate, clear};
})();
