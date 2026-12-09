const info=(title,text,link)=>`<section class="inner standard page-narrow"><h1>${title}</h1><p>${text}</p><p><a href="${link}">POSTLOGIC</a></p></section>`;
export const legalNotice=()=>info('Local project preview','This development instance does not include production operator information.','https://postlogic.online/legal');
export const privacyNotice=()=>info('Local data','The local application stores test submissions in SQLite and reading preferences in this browser. Check the hosted policy before using the public service.','https://postlogic.online/privacy');
