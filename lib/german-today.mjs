import {germanText} from './german-copy.mjs';
import {germanTopics} from '../content/german-topics.mjs';
import {germanDossiers} from '../content/german-dossiers.mjs';
import {pathCopy,evidenceCopy} from '../content/german-learning.mjs';
import {evidenceClaims} from '../content/learning.mjs';

const translateURL=href=>href?.startsWith('/')&&!href.startsWith('//')?'/de'+href:href;
const dateLabels={'Event date':'Ereignisdatum','POSTLOGIC publication':'Bei POSTLOGIC veröffentlicht','Dossier checked':'Dossier geprüft','Recorded':'Erfasst','Original claim':'Ursprüngliche Aussage','Forecast recorded':'Vorhersage erfasst','Repository checked':'Repository geprüft','External release':'Externe Veröffentlichung'};
const sourceLabels={'Opening reading':'Einstiegslektüre','Original statement':'Ursprüngliche Aussage','Assessment evidence':'Beleg für die Einordnung','Original release history':'Ursprünglicher Versionsverlauf','Original release on GitHub':'Originalveröffentlichung auf GitHub'};
export function germanBriefing(articles,radar){
  const local=new Map(articles.map(a=>[a.slug,a]));
  const repos=new Map(radar.repositories().map(r=>[String(r.id),r]));
  const localItem=item=>{
    const [kind,key]=item.entity.split(':');
    let title=germanText(item.title),what=germanText(item.what),why=germanText(item.why),next=germanText(item.next);
    if(kind==='article'){
      const a=local.get(key);
      if(!a)return null;
      title=a.title;
      what=item.type==='update'||item.type==='correction'?germanText(item.what):a.summary;
      if(what===item.what&&['update','correction'].includes(item.type))what=item.type==='correction'?'Dieser Artikel wurde korrigiert. Die Änderung steht im Versionsverlauf.':'Dieser Artikel wurde inhaltlich aktualisiert. Die Änderung steht im Versionsverlauf.';
      if(why===item.why)why='Der Artikel ordnet die Quellen und ihre Aussagekraft ein.';
      if(next===item.next)next='Öffne den Artikel und prüfe seine Belege und Einschränkungen.';
    }else if(kind==='path'&&pathCopy[key]){
      [title,what,why]=pathCopy[key];next=pathCopy[key][3][0];
    }else if(item.id.startsWith('dossier:')&&germanDossiers[key]){
      const d=germanDossiers[key];
      title=d.title+' · Dossier';what=d.intro;why=d.tension;next=d.practical;
    }else if(kind==='claim'){
      const i=evidenceClaims.findIndex(claim=>claim.id===key);
      if(i>=0){title=evidenceCopy[i][0];what=evidenceCopy[i][2];why=evidenceCopy[i][5];next='Öffne die Quellenübersicht und prüfe, welche Fragen offenbleiben.';}
    }else if(kind==='repo'){
      const repo=repos.get(key);
      if(!repo)return null;
      if(item.type==='release'){
        const tag=item.refs[0]?.url.split('/').at(-1);
        title=repo.name+' · '+tag;what='Für dieses Projekt ist auf GitHub eine neue Version dokumentiert.';
        why='Die Versionsnummer erlaubt es, Änderungen vor einem Upgrade nachvollziehbar zu prüfen.';
        next='Vergleiche die ursprünglichen Versionshinweise mit deiner installierten Version.';
      }else{
        title=repo.name;what='Repo Radar beobachtet dieses öffentliche GitHub-Projekt.';
        why='Das Profil nennt den Projektinhaber und dokumentiert Lizenzbelege und Beobachtungen.';
        next='Öffne das Profil und prüfe seine Projektquellen.';
      }
    }
    const refs=item.refs.map(ref=>({...ref,name:sourceLabels[ref.name]??ref.name,url:
      ref.url?.startsWith('/article/')&&!local.has(ref.url.split('#')[0].slice(9))?ref.url:translateURL(ref.url)}));
    return {...item,lang:'de',title,what,why,next,refs,href:translateURL(item.href),dateLabel:dateLabels[item.dateLabel]??item.dateLabel,
      topicLabels:Object.fromEntries(item.tags.map(tag=>[tag,germanTopics[tag]?.name??tag]))};
  };
  return {item:localItem,edition:record=>record?{...record,items:record.items.map(localItem).filter(Boolean)}:null};
}
