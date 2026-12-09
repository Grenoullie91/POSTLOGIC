import {citation,readCollections,validCollectionName,validSlug} from './reading-model.mjs';

const key='postlogic:collections';
const de=document.documentElement.lang==='de';
const copy=de?{
  unavailableStorage:'Der Browserspeicher ist nicht verfügbar. Die Sammlungen wurden nicht geändert.',
  newCollection:'Neue Sammlung',unavailable:'Artikel nicht verfügbar',remove:'Entfernen',removeFrom:'entfernen aus',
  delete:'Sammlung löschen',chooseBoth:'Wähle einen Artikel und gib der Sammlung einen Namen.',
  limit:'Du kannst bis zu 24 Sammlungen mit jeweils 40 Artikeln speichern.',saved:'Gespeichert in',
  replace:'Die in diesem Browser gespeicherten Sammlungen ersetzen?',imported:'Sammlungen importiert.',
  invalid:'Ungültige Sammlungsdatei. Die Sammlungen wurden nicht geändert.',choose:'Artikel wählen',
  loadError:'Die Liste der veröffentlichten Artikel konnte nicht geladen werden.',
}:{
  unavailableStorage:'Browser storage is unavailable. The collections were not changed.',
  newCollection:'New collection',unavailable:'Unavailable article',remove:'Remove',removeFrom:'remove from',
  delete:'Delete collection',chooseBoth:'Choose an article and enter a collection name.',
  limit:'Up to 24 collections and 40 articles per collection can be stored.',saved:'Saved to',
  replace:'Replace the collections stored in this browser?',imported:'Collections imported.',
  invalid:'Invalid collection file. No collections were changed.',choose:'Choose an article',
  loadError:'The public article list is temporarily unavailable.',
};
const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem(key,value);return true;}catch{return false;}};
const node=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
const panel=document.querySelector('[data-collection-panel]');
if(panel){
  let collections=[];
  let library=[];
  const form=panel.querySelector('form');
  const status=panel.querySelector('[role=status]');
  const names=panel.querySelector('[name=collection]');
  const stories=panel.querySelector('[name=article]');
  const sections=panel.querySelector('[data-collection-list]');
  try{collections=readCollections(read(key,'{"v":1,"collections":[]}'));}catch{}
  function commit(candidate){
    if(!save(key,JSON.stringify({v:1,collections:candidate}))){
      status.textContent=copy.unavailableStorage;
      return false;
    }
    collections=candidate;
    render();
    return true;
  }
  function render(){
    names.replaceChildren(new Option(copy.newCollection,''),...collections.map(entry=>new Option(entry.name,entry.name)));
    const publicStories=new Map(library.map(article=>[article.slug,article]));
    sections.replaceChildren(...collections.map(entry=>{
      const section=node('section');
      const heading=node('h3',entry.name),list=node('ul');
      for(const slug of entry.slugs){
        const article=publicStories.get(slug),li=node('li');
        if(article){
          const a=node('a',article.title);a.href=article.href??'/article/'+article.slug;if(article.lang)a.hreflang=article.lang;li.append(a);
        }else li.append(node('span',copy.unavailable));
        const remove=node('button',copy.remove);
        remove.type='button';remove.className='pill';
        remove.setAttribute('aria-label',(de?(article?.title??copy.unavailable)+' '+copy.removeFrom:copy.remove+' '+(article?.title??copy.unavailable)+' from')+' '+entry.name);
        remove.onclick=()=>{if(commit(collections.map(e=>e===entry?{...e,slugs:e.slugs.filter(x=>x!==slug)}:e)))names.focus();};
        li.append(' ',remove);list.append(li);
      }
      const clear=node('button',copy.delete);
      clear.type='button';clear.className='pill';clear.setAttribute('aria-label',copy.delete+': '+entry.name);
      clear.onclick=()=>{if(commit(collections.filter(e=>e!==entry)))names.focus();};
      section.append(heading,list,clear);
      return section;
    }));
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const name=names.value||form.elements.collectionName.value.trim();
    const slug=stories.value;
    if(!validCollectionName(name)||!validSlug(slug)||!library.some(a=>a.slug===slug)){
      status.textContent=copy.chooseBoth;return;
    }
    const existing=collections.find(entry=>entry.name===name);
    if((!existing&&collections.length>=24)||(existing?.slugs.length>=40&&!existing.slugs.includes(slug))){
      status.textContent=copy.limit;return;
    }
    const next=existing?collections.map(entry=>entry===existing?{...entry,slugs:[...new Set([...entry.slugs,slug])]}:entry):
      [...collections,{name,slugs:[slug]}];
    if(commit(next)){names.value=name;status.textContent=copy.saved+' '+name+'.';}
  });
  panel.querySelector('[data-collection-export]').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({v:1,collections},null,2)],{type:'application/json'}));
    const a=node('a');a.href=url;a.download='postlogic-collections.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  panel.querySelector('[data-collection-import]').onchange=async event=>{
    const file=event.target.files?.[0];
    if(!file)return;
    try{
      if(file.size>180000)throw Error();
      const incoming=readCollections(await file.text());
      if(confirm(copy.replace)&&commit(incoming))status.textContent=copy.imported;
    }catch{status.textContent=copy.invalid;}
    finally{event.target.value='';}
  };
  render();
  panel.hidden=false;
  fetch(de?'/de/api/library':'/api/library').then(r=>r.ok?r.json():Promise.reject()).then(data=>{
    library=data.articles.filter(a=>validSlug(a.slug));
    stories.replaceChildren(new Option(copy.choose,''),...library.map(a=>new Option(a.title,a.slug)));
    render();
  }).catch(()=>{status.textContent=copy.loadError;});
}

const page=document.querySelector('[data-reading-id]');
if(page){
  const button=page.querySelector('[data-cite]');
  if(button){
    const text=page.querySelector('[data-cite-text]');
    text.value=citation({
      title:page.dataset.title,author:page.dataset.author,published:page.dataset.published,
      updated:page.dataset.updated,url:page.dataset.canonical
    },new Date().toISOString().slice(0,10));
    button.onclick=async ()=>{
      try{await navigator.clipboard.writeText(text.value);page.querySelector('[data-cite-status]').textContent='Citation copied.';}
      catch{text.focus();text.select();}
    };
  }
  const position=page.querySelector('[data-reading-position]');
  if(position){
    const storageKey='postlogic:position:'+page.dataset.readingId;
    const sections=[...page.querySelectorAll('.prose > section[id^="section-"]')];
    const saved=read(storageKey,'');
    const resume=position.querySelector('[data-resume]');
    if(sections.some(section=>section.id===saved)){resume.href='#'+saved;resume.hidden=false;}
    position.querySelector('button').onclick=()=>{
      const section=sections.filter(section=>section.getBoundingClientRect().top<=128).at(-1)??sections[0];
      if(!section)return;
      if(save(storageKey,section.id)){
        resume.href='#'+section.id;
        resume.hidden=false;
        position.querySelector('[role=status]').textContent='Reading position saved.';
      }else position.querySelector('[role=status]').textContent='Browser storage is unavailable.';
    };
    position.hidden=false;
  }
}
