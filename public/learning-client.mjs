import {estimateInference,permissionOutcome,describeLab,estimateLab} from './learning-model.mjs';

const de=document.documentElement.lang==='de';
const t=(en,deText)=>de?deText:en;
const currency=new Intl.NumberFormat(t('en-US','de-DE'),{style:'currency',currency:'USD',maximumFractionDigits:6});
for(const section of document.querySelectorAll('[data-learning]')){
  function update(){
    const fields=Array.from(section.querySelectorAll('input'));
    const output=section.querySelector('[data-learning-result]');
    output.replaceChildren();
    function line(text){
      const p=document.createElement('p');p.textContent=text;output.append(p);
    }
    if(section.dataset.learning==='cost'){
      const values=Object.fromEntries(fields.map(field=>[field.name,field.value]));
      const result=estimateInference(values);
      if(!result){line(t('Enter non-negative values within the stated bounds. Tokens and requests must be whole numbers.','Gib nichtnegative Werte innerhalb der Grenzen ein. Token und Anfragen müssen ganze Zahlen sein.'));return;}
      line(currency.format(result.perRequest)+t(' per request',' je Anfrage'));
      line(currency.format(result.day)+t(' per day',' je Tag'));
      line(currency.format(result.month)+t(' per 30 days',' je 30 Tage'));
      return;
    }
    const permissions=Object.fromEntries(fields.map(field=>[field.name,field.checked]));
    const actions=permissionOutcome(permissions);
    const labels=['Beispielanfrage lesen','Aus bereitgestelltem Text einen Entwurf erstellen','Beispielentscheidung absenden'];
    const reasons=[
      permissions.read?'Die Anfrage liegt im freigegebenen Beispielpostfach.':'Der Lesezugriff ist deaktiviert.',
      permissions.draft?'Eine Person stellt den Text für den Entwurf bereit.':'Die Berechtigung für Entwürfe fehlt.',
      !permissions.submit?'Die Sendeberechtigung fehlt.':!permissions.read||!permissions.draft?'Dieser Ablauf benötigt die Anfrage und einen Entwurf.':!permissions.confirmed?'Die benannte Person muss diese Entscheidung freigeben.':'Alle drei Berechtigungen und die Freigabe liegen vor.',
    ];
    actions.forEach((action,i)=>line(de?(action.allowed?'Verfügbar: ':'Gesperrt: ')+labels[i]+'. '+reasons[i]:
      (action.allowed?'Available: ':'Blocked: ')+action.label+'. '+action.why));
  }
  section.addEventListener('input',update);
  update();
}

for(const form of document.querySelectorAll('form[data-lab]')){
  function update(){
    const id=form.dataset.lab;
    const estimate=estimateLab(id,Object.fromEntries(new FormData(form)));
    form.querySelector('[data-lab-result]').textContent=describeLab(id,estimate,de?'de':'en');
  }
  form.addEventListener('input',update);
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('reset',()=>queueMicrotask(update));
}
