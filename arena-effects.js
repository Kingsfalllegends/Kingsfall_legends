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
  // Standalone transparent articulated vector avatars; no rectangular card backgrounds.
  function actorMarkup(kind, key, color) {
    const c=color, light='#ffe9b2', edge='#202031', shade='#30354b';
    if(kind==='dragon') return `
      <g stroke="${edge}" stroke-width="2.3" stroke-linejoin="round">
        <path d="M37 62Q20 78 8 65Q-2 53 16 53Q12 67 34 49" fill="${c}"/>
        <g data-joint="farWing"><path d="M47 48Q24 14 9 10L13 43 23 34 39 61Z" fill="${shade}" stroke="${c}"/><path d="M14 15L39 49 23 34" fill="none" stroke="${c}"/></g>
        <path d="M29 52Q34 34 57 37L74 43 76 60 59 69 37 66Z" fill="${c}"/>
        <path d="M41 62Q56 74 68 55L75 48 62 47Z" fill="${light}" opacity=".88"/>
        <path d="M40 61L32 75 43 76 48 65M58 62L60 76H72L67 62" fill="${c}"/>
        <g data-joint="wing"><path d="M46 51Q36 14 23 5Q47 6 65 21L57 29 81 39 65 43 61 59Z" fill="${c}"/><path d="M26 9L46 32 57 29M46 32L65 43M46 32L61 59" stroke="${light}" stroke-width="1.5" opacity=".8" fill="none"/></g>
        <g data-joint="head"><path d="M58 48L61 27 68 25 65 10 77 19 83 11 84 25 97 36 96 43 84 46 73 43 68 54Z" fill="${c}"/>
        <path d="M73 33L83 31 79 37Z" fill="#fff5a1"/><circle cx="79" cy="34" r="1.6" fill="#211626"/>
        <path d="M83 43L97 40 95 45 83 49Z" fill="${shade}"/>
        <g data-joint="jaw"><path d="M79 43L95 45 92 52 82 51 77 47Z" fill="${c}"/><path d="M86 46L90 49 92 46" fill="#fff2c2" stroke="none"/></g></g>
      </g>`;
    if(kind==='bird') return `<g stroke="${edge}" stroke-width="2.4" stroke-linejoin="round">
      <path d="M39 54L14 76 39 69 48 78 56 66 66 76 58 51Z" fill="${c}"/>
      <g data-joint="farWing"><path d="M46 48Q24 13 3 8L10 36 22 47 15 51 40 62Z" fill="${shade}" stroke="${c}"/><path d="M7 15L37 50" stroke="${c}"/></g>
      <path d="M36 53Q36 29 56 29Q70 28 76 45L61 63 47 65Z" fill="${c}"/>
      <g data-joint="wing"><path d="M49 51Q41 14 18 2Q46 3 76 21L67 29 85 35 65 46 60 61Z" fill="${c}"/><path d="M23 7L52 35 65 46M52 35L67 29" stroke="${light}" fill="none"/></g>
      <g data-joint="head"><path d="M61 35Q65 15 80 20L88 31 98 37 86 43 78 48Z" fill="${light}"/><path d="M86 31L98 37 86 41Z" fill="#e69a47"/><circle cx="81" cy="29" r="2.8" fill="${edge}"/></g>
      <path d="M48 62L45 72M57 62L57 72" stroke="${light}" stroke-width="3"/></g>`;
    if(kind==='scorpion') return `<g stroke="${edge}" stroke-width="2.2" stroke-linejoin="round">
      <g data-joint="tail"><path d="M42 54Q13 45 16 22Q20 6 36 14Q46 21 38 31" fill="none" stroke="${c}" stroke-width="11"/><path d="M38 31L30 21 44 24Z" fill="${light}"/></g>
      <g stroke="${c}" stroke-width="4" fill="none"><path d="M47 52L22 61 14 76M55 56L40 70 35 79M64 50L82 62 92 76M64 57L65 72 77 78"/></g>
      <ellipse cx="54" cy="51" rx="22" ry="15" fill="${c}"/><ellipse cx="69" cy="48" rx="12" ry="10" fill="${shade}"/><path d="M37 43L47 63M49 39L58 65" stroke="${light}" opacity=".55"/>
      <g data-joint="claw"><path d="M69 45L81 27 88 26 86 37 97 32 96 44 84 50Z M70 55L83 69 95 66 91 56 84 60Z" fill="${c}"/></g><circle cx="74" cy="45" r="2.5" fill="#fff3a0"/></g>`;
    if(kind==='serpent') return `<g stroke="${edge}" stroke-width="2.2" stroke-linejoin="round"><path d="M53 59Q16 49 13 66Q14 79 58 73Q92 77 87 62Q82 51 66 58" fill="none" stroke="${c}" stroke-width="14"/><g data-joint="head"><path d="M43 61Q25 37 36 19Q49 3 67 14Q89 27 76 50L62 64Z" fill="${c}"/><path d="M52 21L69 25 82 36 74 44 58 45Z" fill="${light}"/><path d="M72 38L84 41 93 39" stroke="#fd86a2" stroke-width="2" fill="none"/><circle cx="68" cy="30" r="2.6" fill="${edge}"/></g></g>`;
    if(kind==='wolf') return `<g stroke="${edge}" stroke-width="2.2" stroke-linejoin="round"><path d="M30 46Q10 35 3 49L22 58 33 55Z" fill="${c}"/><path d="M27 43Q43 30 66 40L74 58 58 65 31 62Z" fill="${c}"/><g data-joint="legs"><path d="M33 59L20 75H35L44 62M54 62L58 77H70L64 58" fill="${shade}"/></g><g data-joint="head"><path d="M60 40L60 15 74 27 83 17 89 39 99 48 90 55 74 55 65 51Z" fill="${c}"/><path d="M76 45L96 48 90 54 81 54Z" fill="${light}"/><circle cx="82" cy="38" r="2.7" fill="#fff5a1"/></g></g>`;
    if(kind==='spider') return `<g stroke="${edge}" stroke-width="2.4"><g data-joint="legs" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"><path d="M38 42L16 20 4 27M42 48L13 42 3 53M44 54L17 61 12 76M54 57L39 75 34 78M58 41L78 15 95 23M65 47L88 36 97 46M65 53L89 62 95 75M59 57L73 76 82 78"/></g><ellipse cx="42" cy="43" rx="22" ry="21" fill="${c}"/><ellipse cx="68" cy="48" rx="16" ry="14" fill="${shade}"/><path d="M37 29L47 42 36 56 30 42Z" fill="${light}"/><path d="M79 53L86 62M74 54L77 65" stroke="${light}" fill="none"/><circle cx="77" cy="43" r="3" fill="#ffb5fa"/><circle cx="69" cy="39" r="2" fill="#ffb5fa"/></g>`;
    if(kind==='siege') return `<g stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"><path d="M15 61H85L91 69H10Z" fill="${c}"/><circle cx="27" cy="70" r="10" fill="${shade}"/><circle cx="73" cy="70" r="10" fill="${shade}"/><path d="M33 61L50 31 70 61Z" fill="#a78b63"/><g data-joint="arm"><path d="M17 39L83 27 87 33 19 46Z" fill="${c}"/><path d="M76 27L93 15 96 24 83 35Z" fill="${light}"/><circle cx="88" cy="22" r="7" fill="${shade}"/></g></g>`;
    if(kind==='giant'||kind==='warrior'){
      const giant=kind==='giant', horns=/minotaur|titanbeast/.test(key||''), bow=/archer|crossbow|ballista/.test(key||''), spear=/spearman/.test(key||''), shield=/guardian|shieldbearer|knight/.test(key||'');
      return `<g stroke="${edge}" stroke-width="2.4" stroke-linejoin="round">
       <path d="M36 53L25 76H43L49 59 55 76H72L63 53Z" fill="${shade}"/>
       <path d="M${giant?22:34} 33L${giant?77:67} 33 69 57 32 57Z" fill="${c}"/>
       <path d="M35 38L64 38 59 52H41Z" fill="${light}" opacity=".7"/>
       <g data-joint="head">${horns?`<path d="M40 18Q24 12 24 3Q13 20 34 29M61 18Q78 12 80 3Q90 20 66 29" fill="${light}"/>`:''}<path d="M34 14L47 5 64 12 70 26 59 37H40L31 26Z" fill="${c}"/><path d="M36 22L61 22 58 27 40 27Z" fill="${shade}"/><path d="M42 24H46M54 24H58" stroke="#fff0a5"/></g>
       <path d="M33 35L19 49 29 63 41 48Z" fill="${c}"/>
       ${shield?`<path d="M11 36L31 32 38 42 33 59 23 66 13 57Z" fill="${shade}" stroke="${light}"/>`:''}
       <g data-joint="arm"><path d="M65 36L79 42 83 52 74 60 61 47Z" fill="${c}"/>
       ${bow?`<path d="M78 15Q104 38 78 66M78 15V66" stroke="${light}" stroke-width="3" fill="none"/><path d="M69 40H96L90 35M96 40L90 45" stroke="${light}" fill="none"/>`:giant?`<path d="M74 43L89 41 98 49 92 62 78 62 70 54Z" fill="${c}"/>`:spear?`<path d="M71 57L97 8" stroke="${light}" stroke-width="4"/><path d="M91 18L99 3 98 20Z" fill="${light}"/>`:`<path d="M77 46L94 10 98 6 99 16 84 49Z" fill="${light}"/><path d="M72 43L88 51" stroke="#e8b86c" stroke-width="4"/>`}</g></g>`;
    }
    return `<g fill="${c}" stroke="${light}" stroke-width="2"><path d="M50 8L87 40 50 72 13 40Z"/><circle cx="50" cy="40" r="15" fill="${shade}"/><path d="M50 25V55M35 40H65"/></g>`;
  }

  // Only approved, exact card-specific animated GLBs may enter the 3D layer.
  // Empty registry or a network/graphics error leaves the established 2D effects intact.
  let modelRegistry=Object.create(null), modelLayer=null, viewerPromise=null;
  const modelCache=new Map();
  const viewerURL='https://cdnjs.cloudflare.com/ajax/libs/model-viewer/4.1.0/model-viewer.min.js';
  function validModel(key,entry) {
    if(!/^[a-z0-9_]+$/.test(key)||!entry||typeof entry!=='object'||
       typeof entry.src!=='string'||!/^models\/[a-zA-Z0-9_/-]+\.glb$/.test(entry.src)||
       typeof entry.attack!=='string'||!entry.attack.trim()) return null;
    const orbit=typeof entry.orbit==='string'&&/^-?\d+(?:\.\d+)?deg \d+(?:\.\d+)?deg auto$/.test(entry.orbit)?entry.orbit:'90deg 75deg auto';
    const mouth=Array.isArray(entry.mouth)&&entry.mouth.length===2&&entry.mouth.every(v=>Number.isFinite(v)&&Math.abs(v)<=.5)?entry.mouth:[.32,-.06];
    return {src:'./'+entry.src,attack:entry.attack,orbit,mouth};
  }
  function ensureViewer() {
    if(customElements.get('model-viewer'))return Promise.resolve();
    if(!viewerPromise)viewerPromise=import(viewerURL).then(()=>customElements.whenDefined('model-viewer')).catch(e=>{viewerPromise=null;throw e;});
    return viewerPromise;
  }
  function ensureModelLayer(arena) {
    if(modelLayer?.isConnected)return modelLayer;
    for(const entry of modelCache.values())entry.el.remove();
    modelCache.clear();
    modelLayer=document.createElement('div');
    modelLayer.className='arena-models';
    modelLayer.setAttribute('aria-hidden','true');
    Object.assign(modelLayer.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'visible',zIndex:'9'});
    arena.append(modelLayer);
    return modelLayer;
  }
  async function warmModel(key) {
    const config=modelRegistry[key];
    if(!config||modelCache.has(key)||!motionTime())return;
    try {
      await ensureViewer();
      if(modelCache.has(key)||!motionTime())return;
      const arena=document.querySelector('.arena');
      if(!arena)return;
      const layer=ensureModelLayer(arena);
      // At most two GPU actors, and never evict a model during an attack.
      if(modelCache.size>=2){
        const idle=[...modelCache.entries()].find(([,v])=>!v.inUse);
        if(!idle)return;
        idle[1].el.remove();modelCache.delete(idle[0]);
      }
      const el=document.createElement('model-viewer'), entry={el,config,ready:false,inUse:false,failed:false};
      modelCache.set(key,entry);
      el.setAttribute('aria-hidden','true');el.setAttribute('tabindex','-1');
      el.setAttribute('loading','eager');el.setAttribute('interaction-prompt','none');
      el.setAttribute('disable-zoom','');el.setAttribute('disable-pan','');
      el.setAttribute('camera-orbit',config.orbit);el.setAttribute('animation-name',config.attack);
      el.setAttribute('animation-crossfade-duration','0');
      el.setAttribute('shadow-intensity','0');el.setAttribute('exposure','1.05');
      Object.assign(el.style,{position:'absolute',left:'0',top:'0',width:'144px',height:'144px',opacity:'0',pointerEvents:'none',background:'transparent',transformOrigin:'50% 50%'});
      el.style.setProperty('--poster-color','transparent');
      el.addEventListener('load',()=>{
        if(modelCache.get(key)!==entry)return;
        if(!el.availableAnimations?.includes(config.attack)){entry.failed=true;return;}
        el.pause();el.currentTime=0;entry.ready=true;
      });
      el.addEventListener('error',()=>{entry.ready=false;entry.failed=true;el.style.opacity='0';});
      layer.append(el);el.setAttribute('src',config.src);
    }catch(_){/* Visual-only optional dependency; never block match flow. */}
  }
  async function initModels() {
    try {
      const response=await fetch('./models/manifest.json',{cache:'no-cache'});
      if(!response.ok)return;
      const data=await response.json();
      if(!data||data.version!==1||!data.cards||typeof data.cards!=='object')return;
      for(const [key,entry] of Object.entries(data.cards)){
        const valid=validModel(key,entry);if(valid)modelRegistry[key]=valid;
      }
      const first=Object.keys(modelRegistry).sort((a,b)=>(a==='dragon'?-1:b==='dragon'?1:0))[0];
      if(first)void warmModel(first);
    }catch(_){/* Missing manifest, CDN or WebGL: retain 2D. */}
  }
  function releaseActor(a) {
    if(a.model){a.model.el.style.opacity='0';a.model.el.pause?.();a.model.inUse=false;}
    else a.el.remove();
  }


  // 2D actors are the painted pixels from the actual cards, never replacement cartoons.
  let spriteRegistry=Object.create(null), spriteImages=new Map();
  const spriteURL=file=>'./models/sprites/'+file;
  const spriteFile=(key,file)=>typeof file==='string'&&file.startsWith(key+'-')&&/^[a-z0-9_-]+\.webp$/.test(file);
  const point=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
  function validSprite(key,c) {
    if(!/^[a-z0-9_]+$/.test(key)||!c||!spriteFile(key,c.body)||!Array.isArray(c.parts))return null;
    return {body:c.body,face:[-1,0,1].includes(c.face)?c.face:0,mouth:point(c.mouth)?c.mouth:null,
      parts:c.parts.filter(p=>p&&['wing','jaw','tail','claw','arm','legs'].includes(p.name)&&spriteFile(key,p.src)&&point(p.pivot))};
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
        for(const p of cfg.parts.filter(p=>p.name==='wing'))joints[p.name]=addPaintedImage(el,p.src,p.name);
        const body=addPaintedImage(el,cfg.body,'body');
        for(const p of cfg.parts.filter(p=>p.name!=='wing'))joints[p.name]=addPaintedImage(el,p.src,p.name);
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
    const melee=mode==='point'&&targets.length===1&&(
      ['wolf','giant','scorpion','spider','serpent'].includes(kind)||(kind==='warrior'&&!['arrow','rune','storm','flame','frost','venom'].includes(style.motif))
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
        const angles={wing:flap*1.25,jaw:hit*16*direction,tail:-hit*26,claw:hit*20,arm:hit*35,legs:Math.sin(t*35)*8};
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
