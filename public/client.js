function syncArticleLanguageAnchors(){
  const fragment=location.hash;
  for(const link of document.querySelectorAll('[data-article-language]')){
    const target=new URL(link.href);
    target.hash=/^#(?:section-[1-9][0-9]*|sources|map(?:-library|-topics)?|tracked|dossier|story-tracker|releases|ranked-repo-[0-9]+|search|updates|developments|event-[a-z0-9-]+|paper-practice|practice-[a-z0-9-]+|dossiers|paths|lab-method|radar|signal-(?:play|topics)|discussion|comment-[0-9]+|interests|inference-cost-explorer|agent-permissions-explainer|context-budget|agent-reliability|local-ai-queue|optical-computing|memory-movement)$/.test(fragment)?fragment:'';
    link.href=target.href;
  }
}
syncArticleLanguageAnchors();
window.addEventListener('hashchange',syncArticleLanguageAnchors);

document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-site-language]');
  if(!link||link.hasAttribute('aria-current')||link.hasAttribute('data-contribution-language')||
    event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  document.cookie='postlogic-language='+link.hreflang+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
});

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const storage = {
  read(key) {
    try {const value=JSON.parse(localStorage.getItem('postlogic:'+key));return Array.isArray(value)?value.filter(x=>typeof x==='string'):[];}
    catch {return [];}
  },
  write(key,value) {
    try {localStorage.setItem('postlogic:'+key,JSON.stringify(value));return true;} catch {return false;}
  }
};
const saved = new Set(storage.read('saved'));
const followed = new Set(storage.read('followed'));
window.addEventListener('postlogic-interests',event=>{
  followed.clear();
  for(const id of event.detail)if(id.startsWith('topic:'))followed.add(id.slice(6));
  personal();
});
const needsLibrary=$('[data-graph], [data-topic-feed], [data-saved-list]');
const isGerman=document.documentElement.lang==='de';
const isGermanMap=isGerman&&Boolean($('[data-graph]'));
const isGermanReading=isGerman&&Boolean($('[data-saved-list]'));
const library=needsLibrary?fetch(isGermanMap?'/de/api/map':isGermanReading?'/de/api/library':'/api/library').then(r=>r.ok?r.json():null).catch(()=>null) : Promise.resolve(null);
function updateBookmarks() {
  const de=document.documentElement.lang==='de';
  $$('[data-save]').forEach(button=>{
    const active=saved.has(button.dataset.save);
    const label=de?(active?'Vormerkung entfernen: ':'Beitrag merken: '):(active?'Remove saved story: ':'Save ');
    button.setAttribute('aria-pressed',String(active));
    button.setAttribute('aria-label',label+button.dataset.title);
    button.title=de?(active?'Auf diesem Gerät gespeichert':'Auf diesem Gerät speichern'):(active?'Saved on this device':'Save on this device');
  });
}
function toList(target,items) {
  target.replaceChildren(...items.map(a=>{
    const li=document.createElement('li');
    const link=document.createElement('a');
    link.href=a.href??'/article/'+a.slug;
    if(a.lang)link.hreflang=a.lang;
    link.textContent=a.title+(isGermanReading&&a.lang==='en'?' (Englisch)':'');
    li.append(link);
    return li;
  }));
}
async function personal() {
  const box=$('[data-saved-list]');
  if (!box) return;
  const data=await library;
  if (!data) { $('[data-saved-empty]').textContent=isGermanReading?'Die Leseliste konnte nicht geladen werden.':'The reading list could not be loaded.';return; }
  const stories=data.articles.filter(a=>saved.has(a.slug));
  toList(box,stories);
  $('[data-saved-empty]').hidden=stories.length>0;
  if(stories.length) for(const [index,li] of [...box.children].entries()) {
    const button=document.createElement('button');
    button.type='button';button.className='pill';button.textContent=isGermanReading?'Entfernen':'Remove';
    button.setAttribute('aria-label',(isGermanReading?'Entfernen: ':'Remove ')+stories[index].title);
    button.addEventListener('click',()=>{saved.delete(stories[index].slug); storage.write('saved',[...saved]); personal();});
    li.append(' ',button);
  }
  const feed=$('[data-topic-feed]');
  if(!feed)return;
  const picks=data.articles.filter(a=>a.tags.some(t=>followed.has(t)));
  toList(feed,picks);
  if (!picks.length) {const li=document.createElement('li');li.textContent='Select a topic to build your feed.';feed.append(li);}
}
updateBookmarks();personal();
for(const button of $$('[data-save]')) button.addEventListener('click',()=>{
  const {save:id}=button.dataset;
  if(saved.has(id)) saved.delete(id); else saved.add(id);
  const persisted=storage.write('saved',[...saved]);
  updateBookmarks();
  if(!persisted)button.title=document.documentElement.lang==='de'?'Der Browserspeicher ist nicht verfügbar. Die Vormerkung gilt nur auf dieser Seite.':'Browser storage is unavailable. This bookmark lasts until you leave the page.';
});
for(const input of $$('[data-follow]')) {
  input.checked=followed.has(input.dataset.follow);
  input.addEventListener('change',()=>{
    if(input.checked) followed.add(input.dataset.follow); else followed.delete(input.dataset.follow);
    storage.write('followed',[...followed]);personal();
  });
}

const mapSearch=$('[data-map-search]');
if(mapSearch){
  const index=$('[data-map-library-index]');
  const openIndex=()=>{index.open=true;};
  $('a[href="#map-library"]').addEventListener('click',openIndex);
  if(location.hash==='#map-library')openIndex();
  const input=$('#map-search',mapSearch);
  const feedback=$('[data-map-search-status]',mapSearch);
  const groups=$$('[data-map-group]').map(group=>({
    group,topic:$('summary span',group).textContent.toLowerCase(),entries:$$('[data-map-entry]',group),
  }));
  let openBeforeSearch=null;
  mapSearch.hidden=false;
  input.addEventListener('input',()=>{
    const words=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if(words.length&&!openBeforeSearch)openBeforeSearch=new Set(groups.filter(({group})=>group.open).map(({group})=>group));
    const matches=new Set();
    for(const {group,topic,entries} of groups){
      for(const row of entries){
        const content=topic+' '+row.textContent.toLowerCase();
        row.hidden=words.some(word=>!content.includes(word));
        if(!row.hidden)matches.add($('a',row).href);
      }
      const matching=entries.filter(row=>!row.hidden).length;
      group.hidden=matching===0;
      if(words.length)group.open=matching>0;
      else if(openBeforeSearch)group.open=openBeforeSearch.has(group);
    }
    if(!words.length)openBeforeSearch=null;
    feedback.textContent=words.length?(isGermanMap?(matches.size?`${matches.size} Treffer`:'Keine Treffer im Kartenverzeichnis.'):(matches.size?`${matches.size} ${matches.size===1?'match':'matches'}`:'No matches in the map library.')):'';
  });
}

const graph=$('[data-graph]');
if(graph) {
  const svg=$('.network',graph);
  const allNodes=$$('[data-node]',graph);
  const allEdges=$$('[data-edge]',graph);
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const veryLight=navigator.hardwareConcurrency>0 && navigator.hardwareConcurrency<4 || navigator.deviceMemory>0 && navigator.deviceMemory<4;
  const fallback=typeof svg.createSVGPoint!=='function'||new URLSearchParams(location.search).get('graphics')==='off';
  const detail=$('[data-map-detail]');

  let updateSelection=()=>{};
  const paint=(id=null)=>{
    updateSelection(id);
    const selected=id??'computing';
    library.then(data=>{
      if(!data || selected!==selection) return;
      if (selected.startsWith('story-')) {
        const article=data.articles.find(a=>a.slug===selected.slice(6));
        if(article){
          const names=article.tags.map(key=>data.topics[key]?.name).filter(Boolean);
          detail.textContent=[article.title,...names].join(' · ');
        }
        return;
      }
      if(selected.startsWith('repo-')) {
        const project=data.repositories?.find(p=>String(p.id)===selected.slice(5));
        if(project) detail.textContent=project.name+(project.description?' · '+project.description:'');
        return;
      }
      const connections=data.edges.filter(e=>e.from===selected||e.to===selected);
      const connectedTopic=connections[0] && (connections[0].from===selected?connections[0].to:connections[0].from);
      detail.textContent=id&&connectedTopic
        ? data.topics[selected].description+(isGermanMap?' Entdecke die Verbindung zu ':' Explore its connection to ')+data.topics[connectedTopic].name+'.'
        : data.topics[selected].description;
    });
    selection=selected;
  };
  let selection='computing';
  if(fallback) {
    graph.classList.add('no-svg');
    svg.hidden=true;
    $('#map-topics').open=true;
    $('.interaction-tip').textContent=isGermanMap?'Den Themenindex verwenden':'Use the topic index';
  } else {
    const rotation=$('[data-map-rotation]');
    const tip=$('.interaction-tip');
    const camera=$('[data-map-camera]',graph);
    const gizmo=$('[data-map-gizmo]',camera);
    const axes=$$('.map-axis',gizmo).map(axis=>({line:$('line',axis),label:$('text',axis)}));
    camera.hidden=false;
    const centerX=515, centerY=225;
    // Depth is visual only. The editorial coordinates and edges still come from the catalog.
    const positions=new Map(allNodes.map((node,index)=>{
      const element=$('.node-position',node);
      const {e:x,f:y}=element.transform.baseVal.getItem(0).matrix;
      const label=$('text',node);
      const z=Math.sin(index*2.39996)*Math.sqrt(Math.max(0,325**2-(x-centerX)**2))*.9;
      return [node.dataset.node,{node,element,label,x,y,z,
        journal:node.classList.contains('node-journal'),featured:node.classList.contains('node-featured'),
        hub:node.classList.contains('node-hub')}];
    }));
    const paths=allEdges.map(edge=>{
      const [from,to]=edge.dataset.edge.split(' ');
      return {edge,from:positions.get(from),to:positions.get(to), ids:[from,to]};
    });
    const bounds=svg.viewBox.baseVal;
    const wide={box:'0 -141 1040 732',x:1,y:1};
    const tablet={box:'125 -88 780 624',x:.88,y:1.24};
    const portrait={box:'205 -176 620 800',x:.67,y:1.6};
    let projection=wide;
    const points=[...positions.values()];
    const central=positions.get('computing');
    const frameInterval=points.length>60?66:veryLight||points.length>32?34:0;
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    const gap=34;
    let activeNode=null, visiblePaths=[], compact=false, touchSelection=null;

    function chooseEdges() {
      const budget=compact?12:19;
      const connected=new Set();
      const overview=new Set();
      const degree=new Map();
      // Start with edges that bring in a new node, then use the remaining budget.
      const ordered=paths.filter(path=>!path.edge.classList.contains('journal-edge'))
        .sort((a,b)=>Math.hypot(a.from.x-a.to.x,a.from.y-a.to.y)-Math.hypot(b.from.x-b.to.x,b.from.y-b.to.y));
      for(const path of ordered) {
        if(overview.size>=budget) break;
        if(path.ids.every(id=>degree.has(id))) continue;
        overview.add(path);
        for(const id of path.ids) degree.set(id,true);
      }
      for(const path of ordered) {
        if(overview.size>=budget) break;
        overview.add(path);
      }
      const selected=new Set(activeNode?paths.filter(path=>path.ids.includes(activeNode)):[]);
      for(const path of selected) for(const id of path.ids) connected.add(id);
      visiblePaths=paths.filter(path=>{
        const active=selected.has(path);
        const shown=active||(!activeNode&&(overview.has(path)||path.edge.classList.contains('primary-edge')));
        path.edge.classList.toggle('edge-hidden',!shown);
        path.edge.classList.toggle('is-active',active);
        return shown;
      });
      for(const [id,p] of positions) {
        p.node.classList.toggle('is-active',id===activeNode);
        p.node.classList.toggle('is-near',connected.has(id));
      }
    }

    function measureLabels() {
      for(const p of points) {
        const {width,height}=p.label.getBBox();
        p.w=width;p.h=height;
      }
    }

    function arrangeLabels() {
      const space=7;
      const left=bounds.x+space,right=bounds.x+bounds.width-space;
      const top=bounds.y+space,bottom=bounds.y+bounds.height-space;
      const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
      const occupied=points.map(p=>{
        const radius=p.hub?17:p.journal?6:10;
        return {x:p.u-radius,y:p.v-radius,w:radius*2,h:radius*2,journalMarker:p.journal};
      });
      const first=positions.get(activeNode);
      const priorities=first&&first!==central?[first,central]:[central];
      const ordered=[...priorities,...points.filter(p=>p.hub&&!priorities.includes(p)),
        ...points.filter(p=>!p.hub&&!priorities.includes(p))];
      const budget=compact?10:projection===wide?30:21;
      let placed=0;
      for(const p of ordered) {
        if(!p.w) continue;
        if(p.journal&&!p.featured&&p!==first){p.label.classList.add('label-hidden');continue;}
        if(placed>=budget){p.label.classList.add('label-hidden');continue;}
        const w=p.w*p.scale+10,h=p.h*p.scale+8;
        const offset=p.hub?23:p.journal?12:14;
        const options=[[0,offset],[0,-offset-h],[offset+w/2,-h/2],[-offset-w/2,-h/2]];
        if(p.hub)options.push([w/3,offset+12],[-w/3,offset+12],[w/3,-offset-h-12],[-w/3,-offset-h-12]);
        const indices=options.map((_,i)=>i);
        const choices=p.placement===undefined?indices:[p.placement,...indices.filter(i=>i!==p.placement)];
        const choice=choices.find(i=>{
          const [dx,dy]=options[i];
          const box={x:p.u+dx-w/2,y:p.v+dy,w,h};
          if(box.x<left||box.y<top||box.x+w>right||box.y+h>bottom||
            occupied.some(other=>(!p.hub||!other.journalMarker)&&intersects(box,other)))return false;
          occupied.push(box);
          return true;
        });
        p.label.classList.toggle('label-hidden',choice===undefined);
        if(choice===undefined) continue;
        placed++;
        p.placement=choice;
        const [dx,dy]=options[choice];
        p.label.setAttribute('x',(dx/p.scale).toFixed(2));
        p.label.setAttribute('y',((dy+h-6)/p.scale).toFixed(2));
      }
    }
    let visible=true, hoveredNode=null, manualPause=!pointer.matches;
    let frame=0, lastTime=0, lastPaint=0, angle=0, pitch=0;
    let drag=null;

    function drawCompass() {
      const cos=Math.cos(angle+.55), sin=Math.sin(angle+.55);
      const tiltCos=Math.cos(pitch-.37), tiltSin=Math.sin(pitch-.37);
      const directions=[[cos,sin*tiltSin],[0,-tiltCos],[sin,-cos*tiltSin]];
      axes.forEach(({line,label},index)=>{
        const [x,y]=directions[index];
        line.setAttribute('x2',30+x*17);
        line.setAttribute('y2',30+y*17);
        label.setAttribute('x',30+x*23);
        label.setAttribute('y',30+y*23);
      });
    }

    function draw() {
      const cos=Math.cos(angle), sin=Math.sin(angle);
      const tiltCos=Math.cos(pitch), tiltSin=Math.sin(pitch);
      const clampX=x=>clamp(x,bounds.x+43,bounds.x+bounds.width-43);
      const clampY=y=>clamp(y,bounds.y+42,bounds.y+bounds.height-42);
      for(const point of points) {
        const x=point.x-centerX;
        const y=point.y-centerY;
        const yawDepth=point.z*cos-x*sin;
        const depth=yawDepth*tiltCos+y*tiltSin;
        const projectedY=y*tiltCos-yawDepth*tiltSin;
        point.scale=1+(depth-point.z)*.00035;
        point.u=clampX(centerX+(x*cos+point.z*sin)*point.scale*projection.x);
        point.v=clampY(centerY+(projectedY*point.scale+(depth-point.z)*.11)*projection.y);
      }
      // Resolve projected marker collisions rather than letting targets pile up
      // at edge-on angles. The authored coordinates remain the resting pose.
      for(let pass=0;pass<4;pass++) {
        for(let i=0;i<points.length;i++) for(let j=i+1;j<points.length;j++) {
          const a=points[i],b=points[j];
          const separation=a.journal&&b.journal?18:a.journal||b.journal?25:gap;
          const dx=b.u-a.u,dy=b.v-a.v;
          const distance=Math.hypot(dx,dy);
          if(distance>=separation) continue;
          const push=(separation-distance)*.5;
          const x=distance?dx/distance:1,y=distance?dy/distance:0;
          a.u=clampX(a.u-x*push);a.v=clampY(a.v-y*push);
          b.u=clampX(b.u+x*push);b.v=clampY(b.v+y*push);
        }
      }
      for(const p of points) p.element.setAttribute('transform',`translate(${p.u} ${p.v}) scale(${p.scale})`);
      arrangeLabels();
      drawCompass();
      for(const {edge,from,to} of visiblePaths) {
        const start=`M${from.u} ${from.v}`;
        edge.setAttribute('d',edge.classList.contains('article-edge')
          ? `${start} L${to.u} ${to.v}`
          : `${start} Q${(from.u+to.u)/2} ${(from.v+to.v)/2-12} ${to.u} ${to.v}`);
      }
    }
    function rotate(now) {
      if(lastTime) angle=(angle+Math.min(now-lastTime,60)*Math.PI*2/48000)%(Math.PI*2);
      lastTime=now;
      if(now-lastPaint>=frameInterval) {draw();lastPaint=now;}
      frame=requestAnimationFrame(rotate);
    }
    function sync() {
      const reduced=motion.matches;
      const active=visible&&!document.hidden&&!reduced&&!manualPause&&!hoveredNode&&!drag&&!svg.contains(document.activeElement)&&!camera.contains(document.activeElement);
      graph.dataset.motion=reduced?'reduced':active?'rotating':'paused';
      rotation.hidden=reduced;
      rotation.textContent=isGermanMap?(manualPause?'Drehung fortsetzen':'Drehung anhalten'):(manualPause?'Resume rotation':'Pause rotation');
      tip.textContent=isGermanMap?(pointer.matches?(reduced?'Zum Anzeigen fokussieren · Zum Öffnen auswählen':'Verbindungen beim Darüberfahren · Zum Öffnen auswählen'):'Verbindungen antippen · Erneut tippen zum Öffnen'):(pointer.matches?(reduced?'Focus to reveal connections · Select to open':'Hover to reveal connections · Select to open'):'Tap to reveal connections · Tap again to open');
      if(active && !frame) frame=requestAnimationFrame(rotate);
      if(!active && frame) {cancelAnimationFrame(frame);frame=0;lastTime=0;}
    }
    function updateMotion() {
      if(motion.matches) {angle=0;pitch=0;draw();}
      sync();
    }
    if('IntersectionObserver' in window) {
      new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(graph);
    }
    rotation.addEventListener('click',()=>{manualPause=!manualPause;sync();});
    motion.addEventListener('change',updateMotion);
    document.addEventListener('visibilitychange',sync);
    function setView(yaw,tilt) {
      angle=yaw%(Math.PI*2);
      pitch=clamp(tilt,-.88,.88);
      manualPause=true;
      draw();
      sync();
    }
    function finishDrag(ev) {
      if(drag?.id!==ev.pointerId) return;
      drag=null;
      delete graph.dataset.dragging;
      sync();
    }
    graph.addEventListener('pointerdown',ev=>{
      if(!ev.isPrimary||ev.button!==0||drag||ev.target.closest('button,.node')) return;
      if(ev.pointerType==='touch'&&!gizmo.contains(ev.target)) return;
      drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
      graph.setPointerCapture(ev.pointerId);
      graph.dataset.dragging='';
      paint();
      sync();
    });
    graph.addEventListener('pointermove',ev=>{
      if(drag?.id!==ev.pointerId) return;
      const dx=ev.clientX-drag.x, dy=ev.clientY-drag.y;
      if(!dx&&!dy) return;
      drag.x=ev.clientX;
      drag.y=ev.clientY;
      setView(angle+dx*.009,pitch+dy*.009);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) {
      graph.addEventListener(event,finishDrag);
    }
    const keyRotation={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]};
    gizmo.addEventListener('keydown',ev=>{
      const delta=Object.hasOwn(keyRotation,ev.key)?keyRotation[ev.key]:null;
      if(ev.key!=='Home'&&!delta) return;
      ev.preventDefault();
      if(delta) setView(angle+delta[0],pitch+delta[1]);
      else setView(0,0);
    });
    camera.addEventListener('focusin',sync);
    camera.addEventListener('focusout',()=>queueMicrotask(sync));
    svg.addEventListener('focusin',sync);
    svg.addEventListener('focusout',()=>queueMicrotask(sync));
    allNodes.forEach(node=>{
      node.addEventListener('pointerenter',ev=>{
        if(ev.pointerType!=='mouse'||drag) return;
        hoveredNode=node;
        paint(node.dataset.node);
        sync();
      });
      node.addEventListener('pointerleave',ev=>{
        if(ev.pointerType!=='mouse'||hoveredNode!==node) return;
        hoveredNode=null;
        const focused=svg.contains(document.activeElement)?document.activeElement.closest('[data-node]'):null;
        paint(focused?.dataset.node);
        sync();
      });
      node.addEventListener('focus',()=>paint(node.dataset.node));
      node.addEventListener('blur',()=>paint(hoveredNode?.dataset.node));
      node.addEventListener('click',ev=>{
        if(ev.pointerType!=='touch'||touchSelection===node.dataset.node&&activeNode===touchSelection)return;
        ev.preventDefault();
        touchSelection=node.dataset.node;
        paint(touchSelection);
      });
    });
    const librarySummary=$('#map-library > details > summary');
    function fitStage() {
      const stage=graph.getBoundingClientRect();
      const before=stage.top+window.scrollY;
      const after=librarySummary.getBoundingClientRect().bottom-stage.bottom;
      const height=Math.floor(window.innerHeight-before-after-8);
      graph.style.setProperty('--map-available-height',`${height}px`);
    }
    function refreshLayout() {
      compact=graph.clientWidth<500;
      projection=innerWidth>800?wide:innerWidth<=540?portrait:tablet;
      if(svg.getAttribute('viewBox')!==projection.box)svg.setAttribute('viewBox',projection.box);
      measureLabels();
      chooseEdges();
      draw();
    }
    updateSelection=id=>{activeNode=id;chooseEdges();draw();};
    if('ResizeObserver' in window) new ResizeObserver(refreshLayout).observe(svg);
    window.addEventListener('resize',fitStage);
    document.fonts?.ready.then(()=>{
      fitStage();
      refreshLayout();
    });
    fitStage();
    refreshLayout();
    updateMotion();
  }
}

const rocket=$('[data-assistant-rocket]');
if(rocket){
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const initialScroll=window.scrollY;
  const launch=()=>{
    if(Math.abs(window.scrollY-initialScroll)<12)return;
    window.removeEventListener('scroll',launch);
    if(!reducedMotion.matches)rocket.hidden=false;
  };
  window.addEventListener('scroll',launch,{passive:true});
  rocket.addEventListener('animationend',()=>{rocket.hidden=true;},{once:true});
  reducedMotion.addEventListener('change',()=>{
    if(reducedMotion.matches)rocket.hidden=true;
  });
}

const dialog=$('#assistant-dialog');
for(const trigger of $$('[data-ask]')) trigger.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||typeof dialog?.showModal!=='function') return;
  event.preventDefault();
  const context = new URL(trigger.href).searchParams.get('article') || '';
  const form=$('form.assistant-form',dialog);
  const hidden=$('input[name=article]',form);
  if(hidden.value!==context){
    hidden.value=context;$('.answer',form).replaceChildren();$('.feedback',form).textContent='';
    if($('.context',form)) $('.context',form).hidden=!context;
  }
  dialog.showModal();
  $('textarea',form).focus();
});
function renderCitations(container,data) {
  container.replaceChildren();
  if(data.text) {
    const p=document.createElement('p');p.textContent=data.text;container.append(p);
  }
  if(!Array.isArray(data.citations)||!data.citations.length) return;
  const heading=document.createElement('h3');
  heading.textContent=document.documentElement.lang==='de'?(data.mode==='live'?'Zitierte Beiträge':'Lesehinweise'):(data.mode==='live'?'Cited reading':'Suggested reading');
  const ol=document.createElement('ol');
  for(const item of data.citations) {
    if(!/^\/(?:(?:de\/)?article\/[a-z0-9-]+#section-\d+|topic\/[a-z-]+#dossier|path\/[a-z-]+|research#[a-z-]+|radar\/repos\/[a-z0-9-]+\/[a-z0-9._-]+)$/.test(item.href.toLowerCase())) continue;
    const li=document.createElement('li'), a=document.createElement('a');
    a.href=item.href;
    a.textContent='['+item.id+'] '+item.title+' — '+item.heading;
    li.append(a);
    for(const original of item.originals??[]) {
      if(!/^https:\/\//.test(original.href)) continue;
      const link=document.createElement('a');
      link.href=original.href; link.rel='noreferrer'; link.textContent=original.name;
      li.append(document.createTextNode(' · '),link);
    }
    ol.append(li);
  }
  if(ol.children.length) container.append(heading,ol);
}
const noticeForm=$('#site-notice');
if(noticeForm){
  const fields=noticeForm.elements;
  const reveal=(part,visible,required)=>{
    const row=noticeForm.querySelector('[data-notice-'+part+']');
    const input=row.querySelector('input');
    row.hidden=!visible;
    input.disabled=!visible;
    input.required=visible&&required;
  };
  const noticeFields=()=>{
    const type=fields.namedItem('type').value;
    const formal=['copyright','illegal'].includes(type);
    const except=type==='illegal'&&fields.namedItem('contactException').checked;
    reveal('name',formal&&!except,formal);
    reveal('contact',!except,formal||type==='privacy');
    reveal('faith',formal,formal);
    reveal('exception',type==='illegal',false);
    noticeForm.querySelector('[data-notice-contact] span').textContent=document.documentElement.lang==='de'?(formal||type==='privacy'?'E-Mail':'E-Mail (freiwillig für Rückfragen)'):(formal||type==='privacy'?'Email':'Email (optional for a reply)');
  };
  noticeForm.addEventListener('change',noticeFields);
  noticeForm.addEventListener('reset',()=>queueMicrotask(noticeFields));
  noticeFields();
}
for(const form of $$('form[data-action]')) form.addEventListener('submit',async ev=>{
  ev.preventDefault();
  const button=ev.submitter??$('button[type=submit],button.action',form);
  const feedback=$('.feedback',form);
  const responseBox=$('.answer',form);
  button.disabled=true;
  feedback.textContent=document.documentElement.lang==='de'?(responseBox?'Passende Belege werden gesucht …':'Wird gespeichert …'):(responseBox?'Looking for relevant evidence…':'Saving…');
  if(responseBox) responseBox.replaceChildren();
  try {
    const response=await fetch(form.dataset.action,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data=await response.json();
    feedback.textContent=data.error||data.message||'';
    if(responseBox) renderCitations(responseBox,data);
    if(response.ok&&form.id==='site-notice')form.reset();
    if(response.ok&&form.dataset.action==='/api/notices/admin')location.reload();
    if(response.ok&&form.id==='editorial-confirmation')location.reload();
    if(response.ok&&form.id==='comment-form') {
      form.reset();setReply(null);
    }
    if(response.ok&&form.dataset.action==='/moderation') {
      const row=form.closest('article');
      const p=$('article > p',row);
      const parts=p?.textContent.split(' · ');
      if(parts?.length===3){
        const link=p.querySelector('a');
        p.replaceChildren(link,' · '+new FormData(form).get('status')+' · '+parts[2]);
      }
    }
  } catch {
    feedback.textContent=document.documentElement.lang==='de'?'Die Anfrage konnte nicht abgeschlossen werden. Bitte versuche es erneut.':'The request could not be completed. Please try again.';
  } finally {button.disabled=false;}
});
function setReply(button) {
  const form=$('#comment-form');if(!form) return;
  $('input[name=parent]',form).value=button?.dataset.reply??'';
  const reply=$('.replying',form);
  reply.hidden=!button;
  $('span',reply).textContent=button?(document.documentElement.lang==='de'?'Antwort an ':'Replying to ')+button.dataset.replyName:'';
  if(button) $('#comment-text',form).focus();
}
$$('[data-reply]').forEach(b=>b.addEventListener('click',()=>setReply(b)));
$('[data-cancel-reply]')?.addEventListener('click',()=>setReply(null));
for(const button of $$('[data-copy]')) button.addEventListener('click',async ()=>{
  const feedback=$('.feedback',button.closest('.share'));
  const text=button.dataset.copy==='current' ? location.origin+location.pathname : button.dataset.copy;
  try {await navigator.clipboard.writeText(text);feedback.textContent='Copied to this device.';}
  catch {
    const field=document.createElement('textarea');
    field.value=text;field.setAttribute('aria-label','Text to copy');field.readOnly=true;
    feedback.replaceChildren('Select and copy the following text.',field);
    field.select();
  }
});
if(navigator.share) for(const button of $$('.native-share')) {
  button.hidden=false;
  button.addEventListener('click',()=>navigator.share({title:button.dataset.title,url:button.dataset.url}).catch(error=>{
    if(error.name!=='AbortError') $('.feedback',button.closest('.share')).textContent='Device sharing failed. Use Copy link instead.';
  }));
}

document.addEventListener('error', event=>{if(event.target instanceof HTMLImageElement && event.target.closest('.repo-avatar')) event.target.hidden=true;},true);
