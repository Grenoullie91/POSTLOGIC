const formSelector='[data-contribution-form]';
let changing=false;

function update(form){
  const kind=form.elements.kind.value;
  form.querySelectorAll('[data-contribution-help]').forEach(p=>{p.hidden=p.dataset.contributionHelp!==kind;});
  form.querySelector('[data-contribution-repository]').hidden=kind!=='repository';
  for(const name of ['repository','relationship']){
    const field=form.elements[name];
    field.required=kind==='repository';
    field.disabled=kind!=='repository';
  }
}

function setup(){
  const form=document.querySelector(formSelector);
  if(!form)return;
  update(form);
  form.elements.kind.addEventListener('change',()=>update(form));
  document.getElementById('contribution-problem')?.focus();
}

document.addEventListener('click',async event=>{
  const link=event.target.closest('[data-contribution-language]');
  const current=document.querySelector(formSelector);
  if(!link||!current||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('aria-current'))return;
  event.preventDefault();
  if(changing)return;
  changing=true;
  const target=new URL(link.href);
  target.searchParams.set('kind',current.elements.kind.value);
  const toolbar=link.closest('.language-switch');
  const links=[...toolbar.querySelectorAll('[data-contribution-language]')];
  for(const item of links)item.setAttribute('aria-busy','true');
  try{
    const response=await fetch(target);
    if(!response.ok)throw Error('Language unavailable');
    const page=new DOMParser().parseFromString(await response.text(),'text/html');
    const next=page.querySelector('[data-contribution-page]');
    const nextForm=next?.querySelector(formSelector);
    const nextToolbar=page.querySelector('.language-switch');
    if(!nextForm||!nextToolbar)throw Error('Form unavailable');
    for(const field of current.elements){
      const other=nextForm.elements.namedItem(field.name);
      if(other&&field.name)other.value=field.value;
    }
    current.closest('[data-contribution-page]').replaceWith(next);
    toolbar.replaceWith(nextToolbar);
    const header=document.querySelector("header.topbar");
    const nextHeader=page.querySelector('header.topbar');
    if(header&&nextHeader){
      header.lang=nextHeader.lang;
      for(const selector of ['.brand','nav','.tools .icon-button','.tools [data-theme-switch]','.tools .ask']){
        const currentNodes=header.querySelectorAll(selector),nextNodes=nextHeader.querySelectorAll(selector);
        for(const [index,node] of currentNodes.entries()){
          const replacement=nextNodes[index];
          if(!replacement)continue;
          for(const attribute of ['aria-label','href','hreflang']){
            if(replacement.hasAttribute(attribute))node.setAttribute(attribute,replacement.getAttribute(attribute));
            else node.removeAttribute(attribute);
          }
          if(selector==='nav'||selector==='.tools .ask')node.replaceChildren(...replacement.childNodes);
        }
      }
      document.querySelector('.skip').textContent=page.querySelector('.skip').textContent;
    }
    const footer=page.querySelector('.footer');
    if(footer)document.querySelector('.footer')?.replaceWith(footer);
    const dialog=document.querySelector('#assistant-dialog'),replacementDialog=page.querySelector('#assistant-dialog');
    if(dialog&&replacementDialog){
      dialog.lang=replacementDialog.lang;
      dialog.querySelector('h2').textContent=replacementDialog.querySelector('h2').textContent;
      const languageForm=replacementDialog.querySelector('.assistant-form');
      dialog.querySelector('.assistant-form').replaceChildren(...languageForm.childNodes);
      for(const selector of ['[data-theme-switch]','form[method="dialog"] button']){
        dialog.querySelector(selector).setAttribute('aria-label',replacementDialog.querySelector(selector).getAttribute('aria-label'));
      }
    }
    document.documentElement.lang=page.documentElement.lang;
    document.title=page.title;
    document.querySelector('link[rel="canonical"]').href=page.querySelector('link[rel="canonical"]').href;
    history.replaceState(null,'',target.pathname+target.search);
    if(link.hasAttribute('data-site-language'))
      document.cookie='postlogic-language='+link.hreflang+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
    setup();
    nextToolbar.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
  }catch{
    let warning=current.querySelector('[data-language-error]');
    if(!warning){
      warning=document.createElement('p');
      warning.dataset.languageError='';
      warning.role='alert';
      current.prepend(warning);
    }
    warning.textContent=document.documentElement.lang==='de'?'Sprachwechsel nicht verfügbar. Ihre Angaben sind weiterhin im Formular.':'The language could not be changed. Your entries are still in the form.';
  }finally{
    for(const item of links)item.removeAttribute('aria-busy');
    changing=false;
  }
});
setup();
