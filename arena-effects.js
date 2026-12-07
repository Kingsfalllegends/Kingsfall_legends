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
    return {motif, color: motifs[motif][0], stage: stageOf[id] ?? 1};
  }

  let canvas, frame = 0, scenes = [];
  const tau = Math.PI * 2;
  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    scenes = [];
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
    for(const s of scenes){
      const t=Math.max(0,(now-s.start)/s.duration);
      ctx.save();
      ctx.lineCap=ctx.lineJoin='round';
      if(s.from) flight(ctx,s,t);
      else burst(ctx,s,t);
      ctx.restore();
    }
    if(scenes.length) frame=requestAnimationFrame(draw);
    else clear();
  }
  function animate(style, targets, duration, source=null, mode='') {
    if(!duration || !targets.length) return;
    const arena=document.querySelector('.arena');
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
    for(const el of targets) scenes.push({style,from,to:anchor(el),mode,start,duration});
    if(!frame) frame=requestAnimationFrame(draw);
  }
  return {profile, animate, clear};
})();
