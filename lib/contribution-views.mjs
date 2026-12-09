import {esc} from './views.mjs';
import {fieldLimits,kinds,states} from './contributions.mjs';
import {contributionCopy} from '../content/contribution-copy.mjs';

export const contributionRoutes={en:'/contribute',de:'/de/contribute'};
const moderate='/moderation/contributions';
const stateLabels={received:'Received',review:'In review',changes:'Changes requested',accepted:'Accepted',declined:'Declined'};
const translationLabels={waiting:'Waiting for the local translation worker',running:'Translation in progress',
  review:'Translation needs editorial review',failed:'Translation failed',ready:'Translation reviewed'};
const selectOptions=(choices,current,empty)=> (empty?'<option value="">'+esc(empty)+'</option>':'')+
  Object.entries(choices).map(([v,label])=>'<option value="'+esc(v)+'"'+(current===v?' selected':'')+'>'+esc(label)+'</option>').join('');
const date=(value,lang='en')=>new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'}).format(new Date(value));

export function contributePage(lang,values,{error,field,ref}={}){
  const c=contributionCopy[lang],route=contributionRoutes[lang];
  if(ref)return '<div class="inner standard page-narrow prose" data-contribution-page><h1>'+esc(c.received)+'</h1><p>'+esc(c.saved)+'</p><p><strong>'+
    esc(ref)+'</strong></p><p><a href="'+route+'">'+esc(c.submitAgain)+'</a></p></div>';
  const invalid=name=>field===name?' aria-invalid="true" aria-describedby="contribution-problem"':'';
  const input=(name,label,{type='text',required=false,area=false,placeholder=''}={})=>{
    const props=' id="contribution-'+name+'" name="'+name+'" maxlength="'+fieldLimits[name]+'"'+(required?' required':'')+
      (placeholder?' placeholder="'+esc(placeholder)+'"':'')+invalid(name);
    return '<label for="contribution-'+name+'">'+esc(label)+'</label>'+
      (area?'<textarea rows="'+(name==='manuscript'?9:3)+'"'+props+'>'+esc(values[name])+'</textarea>':
        '<input type="'+type+'"'+props+' value="'+esc(values[name])+'"'+(name==='email'?' autocomplete="email"':name==='contact'?' autocomplete="name"':'')+'>');
  };
  return `<div class="inner standard page-narrow" data-contribution-page>
    <div class="page-intro"><h1>${esc(c.title)}</h1><p>${esc(c.heading)}</p></div>
    <div class="prose"><p>${esc(c.intro)}</p><p>${esc(c.invite)}</p><p>${esc(c.pitch)}</p></div>
    <form method="post" action="${route}" class="panel contribution-form" data-contribution-form>
      ${error?'<div class="contribution-error" id="contribution-problem" tabindex="-1" role="alert" autofocus><strong>'+esc(c.error)+'</strong><p>'+esc(c.errors[error])+'</p>'+
        (field?'<a href="#contribution-'+esc(field)+'">'+esc(c[field]??c.kind)+'</a>':'')+'</div>':''}
      <input type="hidden" name="token" value="${esc(values.token)}">
      <div hidden><input name="website" type="text" tabindex="-1" autocomplete="off"></div>
      <fieldset><legend>${esc(c.story)}</legend>
        <label for="contribution-kind">${esc(c.kind)}</label>
        <select id="contribution-kind" name="kind"${invalid('kind')}>${selectOptions(c.kinds,values.kind)}</select>
        ${kinds.map(kind=>'<p class="muted" data-contribution-help="'+kind+'"><strong>'+esc(c.kinds[kind])+'</strong> · '+esc(c.helps[kind])+'</p>').join('')}
        ${input('title',lang==='de'?'Titel':'Title',{required:true})}
        ${input('description',c.description,{required:true,area:true})}
        <div class="contribution-repository" data-contribution-repository>
          ${input('repository',c.repository,{type:'url',placeholder:'https://github.com/owner/project'})}
          <label for="contribution-relationship">${esc(c.relationship)}</label>
          <select id="contribution-relationship" name="relationship"${invalid('relationship')}>${selectOptions(c.roles,values.relationship,c.choose)}</select>
        </div>
        ${input('links',c.links+' · '+c.optional,{area:true})}<p class="muted">${esc(c.linkHelp)}</p>
        ${input('manuscript',c.manuscript+' · '+c.optional,{area:true})}
        <label for="contribution-source-language">${esc(c.sourceLanguage)}</label>
        <select id="contribution-source-language" name="sourceLanguage">${selectOptions({en:'English',de:'Deutsch'},values.sourceLanguage)}</select>
      </fieldset>
      <fieldset><legend>${esc(c.privacy)}</legend>
        ${input('contact',c.contact,{required:true})}
        ${input('email',c.email,{required:true,type:'email'})}
        <label for="contribution-language">${esc(c.language)}</label>
        <select id="contribution-language" name="language">${selectOptions({en:'English',de:'Deutsch'},values.language)}</select>
        <p>${esc(c.note)} <a href="/privacy#contributions" lang="${lang}">${esc(c.readPrivacy)}</a></p>
      </fieldset>
      <fieldset><legend>${esc(c.publicCredit)}</legend>
        ${input('credit',c.credit+' · '+c.optional)}
        ${input('affiliation',c.affiliation+' · '+c.optional)}
      </fieldset>
      <button class="action" type="submit">${esc(c.send)}</button>
    </form>
  </div>`;
}

export function contributionInbox(rows,{kind,status,archived,offset}){
  const query=new URLSearchParams({kind,status,...(archived&&{archive:'1'})});
  const page=delta=>moderate+'?'+query+'&offset='+(offset+delta);
  return `<div class="inner standard">
    <h1>Contributions</h1><p><a href="/moderation">Discussion moderation</a> · <a href="/moderation/translations">Translation queue</a></p>
    <form class="panel contribution-form" method="get" action="${moderate}">
      <label for="type-filter">Contribution type</label><select name="kind" id="type-filter">${selectOptions(contributionCopy.en.kinds,kind,'All types')}</select>
      <label for="status-filter">Status</label><select name="status" id="status-filter">${selectOptions(stateLabels,status,'All statuses')}</select>
      <label><input type="checkbox" name="archive" value="1"${archived?' checked':''}> Show archived submissions</label>
      <button class="action">Filter</button>
    </form>
    ${rows.length?'<ul class="brief-list">'+rows.slice(0,50).map(row=>'<li><a href="'+moderate+'/'+esc(row.ref)+'">'+esc(row.title)+'</a><span>'+
      esc(row.ref)+' · '+esc(contributionCopy.en.kinds[row.kind])+' · '+esc(stateLabels[row.status])+' · '+esc(date(row.received))+'</span></li>').join('')+'</ul>':'<p>No submissions match these filters.</p>'}
    <nav class="pills" aria-label="Inbox pages">${offset?'<a class="pill" href="'+esc(page(-50))+'">Previous</a>':''}
    ${rows.length>50?'<a class="pill" href="'+esc(page(50))+'">Next</a>':''}</nav></div>`;
}

export function contributionDetail(row,error=false){
  const {original:o,draft}=row,path=moderate+'/'+row.ref;
  const subject=(o.language==='de'?'Rückfrage zu Ihrer POSTLOGIC-Einreichung ':'Question about your POSTLOGIC submission ')+row.ref;
  const mailtoComponent=value=>encodeURIComponent(value).replace(/[!'()*]/g,char=>
    '%'+char.charCodeAt(0).toString(16).toUpperCase());
  const recipient=o.email.split('@').map(mailtoComponent).join('@');
  const reply='mailto:'+recipient+'?subject='+mailtoComponent(subject);
  const fields={Description:o.description,'Repository URL':o.repository,'Relationship to the repository':o.relationship,
    'Contact name':o.contact,Email:o.email,'Requested credit':o.credit,Affiliation:o.affiliation,
    'Submission language':o.sourceLanguage==='de'?'Deutsch':'English',
    'Reply language':o.language==='de'?'Deutsch':'English',Links:o.links,Manuscript:o.manuscript};
  return `<div class="inner standard page-narrow">
    <p><a href="${moderate}">Contribution inbox</a></p><h1>${esc(o.title)}</h1>
    <p>${esc(row.ref)} · ${esc(contributionCopy.en.kinds[row.kind])} · ${esc(stateLabels[row.status])} · ${esc(date(row.received))}${row.archived?' · Archived':''}</p>
    ${error?'<p role="alert" tabindex="-1" autofocus>Check the status and the length of the editorial fields.</p>':''}
    <section class="panel"><h2>Original submission</h2><dl class="contribution-original">${Object.entries(fields).filter(([,value])=>value).map(([label,value])=>
      '<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>').join('')}</dl>
    <a class="action" href="${esc(reply)}">Reply to the contributor</a></section>
    ${row.archived?'':`<form class="panel contribution-form" action="${path}" method="post"><h2>Editorial decision</h2>
      <p>Accepted opens a private working draft. Agree on the final content and public attribution before using the separate editorial publication workflow.</p>
      <label for="decision-status">Status</label><select id="decision-status" name="status">${selectOptions(stateLabels,row.status)}</select>
      <label for="editor-note">Internal note</label><textarea id="editor-note" name="note" rows="3" maxlength="4000"></textarea>
      <button class="action" name="action" value="decision">Save decision</button></form>`}
    ${draft&&!row.archived&&row.status==='accepted'?`<form class="panel contribution-form" action="${path}" method="post"><h2>Private working draft</h2>
      <p>The editor can edit this copy while the original above is preserved. Its translation is available only within the editorial workflow.</p>
      <label for="draft-title">Working title</label><input id="draft-title" name="title" maxlength="140" value="${esc(draft.title)}" required>
      <label for="draft-credit">Agreed public attribution</label><input id="draft-credit" name="credit" maxlength="140" value="${esc(draft.credit)}">
      <label for="draft-language">Text language</label><select id="draft-language" name="language">${selectOptions({en:'English',de:'Deutsch'},draft.language)}</select>
      <label for="draft-body">Working text (Markdown or plain text)</label><textarea id="draft-body" name="manuscript" rows="10" maxlength="12000" required>${esc(draft.text)}</textarea>
      <label><input type="checkbox" name="confirmed" value="yes"${draft.attribution_confirmed?' checked':''}> The contributor confirmed the final text and intended attribution</label>
      <button class="action" name="action" value="draft">Save private draft</button></form>`:''}
    ${row.translation?`<section class="panel contribution-original"><h2>Translation</h2>
      <p>${esc(translationLabels[row.translation.status])} · ${row.translation.target==='de'?'German':'English'}</p>
      <a href="/moderation/translations?id=${encodeURIComponent('guest:'+row.ref)}">Open translation review</a>
      ${row.translation.suggestion?'<dl><dt>Title</dt><dd>'+esc(row.translation.suggestion.title)+
        '</dd><dt>Working text</dt><dd>'+esc(row.translation.suggestion.manuscript)+'</dd></dl>':''}
      ${row.translation.status==='failed'?'<form method="post" action="'+path+'"><button class="pill" name="action" value="retry-translation">Retry translation</button></form>':''}</section>`:''}
    <section class="panel"><h2>History</h2><ol class="contribution-history">${row.history.map(e=>'<li><time datetime="'+esc(e.at)+'">'+esc(date(e.at))+
      '</time> · '+esc(stateLabels[e.status])+' · '+esc(e.action)+(e.note?'<p>'+esc(e.note)+'</p>':'')+'</li>').join('')}</ol></section>
    <form method="post" action="${path}"><button class="pill" name="action" value="${row.archived?'restore':'archive'}">${row.archived?'Restore to inbox':'Archive submission'}</button></form>
  </div>`;
}

export function translationBatch(publications=null,error=false){
  const destination='/moderation/translations?batch=1';
  return `<div class="inner standard page-narrow"><p><a href="/moderation/translations">Translation queue</a></p>
  <h1>Review a batch of article translations</h1>
  ${error?'<p role="alert">No changes were applied. Check the payload and current revisions.</p>':''}
  ${publications?.length?`<p>Reviewed items: ${publications.length}. The translations remain private until publication.</p>
    <ul>${publications.map(item=>`<li><a href="/moderation/translations?id=${encodeURIComponent(item.id)}">${esc(item.id)}</a></li>`).join('')}</ul>
    <form method="post" action="${destination}"><input type="hidden" name="payload" value="${esc(JSON.stringify(publications))}">
      <button class="action" name="action" value="publish-batch">Publish this reviewed batch</button></form>`:
    publications?'<p role="status">The reviewed batch was published.</p>':
    `<form method="post" class="contribution-form" action="${destination}">
      <label for="translation-batch">Reviewed article translations as JSON</label>
      <textarea id="translation-batch" name="payload" rows="10" required></textarea>
      <p>Use an array of up to 20 records, each with an article ID, the source revision and the full translation.</p>
      <button class="action" name="action" value="review-batch">Save article reviews</button></form>`}
  </div>`;
}

export function translationAdmin(jobs,entry,{status='',page=0,error=false,publishedPair=false}={}){
  const states={...translationLabels,waiting:'Waiting',running:'In progress'};
  const url='/moderation/translations';
  if(entry){
    const isPair=entry.visibility==='private'&&entry.id.startsWith('pair:');
    const publishable=entry.visibility==='public'&&entry.id.startsWith('article:');
    return `<div class="inner standard page-narrow"><p><a href="${url}">Translation queue</a></p>
      <h1>Review translation</h1><p>${esc(entry.id)} · ${esc(entry.lang.toUpperCase())} → ${esc(entry.target.toUpperCase())} · ${esc(states[entry.status])}</p>
      ${error?'<p role="alert">This revision changed or an input is missing. Check the original and the submitted text.</p>':''}
      <form class="contribution-form" method="post" action="${url}?id=${encodeURIComponent(entry.id)}">
      <input type="hidden" name="revision" value="${entry.revision}">
      ${Object.entries(entry.strings).map(([field,text],i)=>`<fieldset class="panel contribution-original">
        <legend>${esc(field)}</legend><blockquote>${esc(text)}</blockquote>
        <label for="translation-field-${i}">Translation</label>
        <textarea id="translation-field-${i}" name="field:${esc(field)}" rows="4" required>${esc(entry.translation[field]??'')}</textarea>
      </fieldset>`).join('')}
      <p>${isPair?'Saving a review prepares this exact pair for the regular signed publication.':'Saving a review records the translation against this source revision. It does not publish the content.'}</p>
      <button class="pill" name="action" value="draft">Save private draft</button>
      <button class="action" name="action" value="review">Save reviewed translation</button></form>
      ${isPair&&entry.reviewDigest?`<section class="panel"><h2>Prepare bilingual publication</h2>
      <p>The reviewed text is locked to this source version. The regular publisher still checks the article and its signatures before either edition goes live.</p>
      <form method="post" action="${url}?id=${encodeURIComponent(entry.id)}">
        <input type="hidden" name="revision" value="${esc(entry.revision)}"><input type="hidden" name="digest" value="${esc(entry.reviewDigest)}">
        <button class="action" name="action" value="prepare-pair">Prepare this reviewed pair</button></form></section>`:''}
      ${publishedPair?`<section class="panel"><h2>Withdraw the current bilingual edition</h2>
      <p>This hides both languages of this revision. An earlier valid edition can become visible again.</p>
      <form method="post" action="${url}?id=${encodeURIComponent(entry.id)}">
        <input type="hidden" name="revision" value="${esc(entry.revision)}">
        <button class="pill" name="action" value="withdraw-pair">Withdraw both languages</button></form></section>`:''}
      ${publishable&&!publishedPair&&(entry.reviewDigest||entry.publishedAt)?`<section class="panel"><h2>German publication</h2>
      <p>${entry.publishedAt?'A revision of this translation is public.':'The translation is private until it is published here.'}</p>
      <form method="post" action="${url}?id=${encodeURIComponent(entry.id)}">
        <input type="hidden" name="revision" value="${esc(entry.revision)}">
        <input type="hidden" name="digest" value="${esc(entry.reviewDigest??'')}">
        ${entry.reviewDigest?'<button class="action" name="action" value="publish">Publish reviewed translation</button>':''}
        ${entry.publishedAt?'<button class="pill" name="action" value="withdraw">Withdraw German publication</button>':''}
      </form></section>`:''}
      ${entry.status==='failed'?'<form method="post" action="'+url+'?id='+encodeURIComponent(entry.id)+'"><button class="pill" name="action" value="retry">Retry translation</button></form>':''}
      </div>`;
  }
  const filtered=jobs.filter(job=>!status||job.status===status),size=50;
  const link=p=>url+'?'+new URLSearchParams({status,page:String(p)});
  return `<div class="inner standard"><p><a href="${moderate}">Contribution inbox</a></p><h1>Translation queue</h1><p><a class="pill" href="/moderation/translations?batch=1">Review an article batch</a></p>
    <form class="panel contribution-form" method="get" action="${url}"><label for="translation-status">Status</label>
    <select name="status" id="translation-status">${selectOptions(states,status,'All statuses')}</select>
    <button class="action">Filter</button></form>
    <p>${filtered.length} matching records</p><ul class="brief-list">${filtered.slice(page*size,(page+1)*size).map(job=>
      '<li><a href="'+url+'?id='+encodeURIComponent(job.id)+'">'+esc(job.id)+'</a><span>'+
      esc(job.lang.toUpperCase()+' → '+job.target.toUpperCase()+' · '+states[job.status]+' · '+date(job.updated))+'</span></li>').join('')}</ul>
    <nav class="pills" aria-label="Translation pages">${page?'<a class="pill" href="'+esc(link(page-1))+'">Previous</a>':''}
    ${(page+1)*size<filtered.length?'<a class="pill" href="'+esc(link(page+1))+'">Next</a>':''}</nav></div>`;
}
