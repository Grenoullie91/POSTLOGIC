import {topics,mapStories} from '../content/catalog.mjs';

export const mapHubs=new Set(['computing','agents','software','supply','europe']);
const projections=new WeakMap();

export function mapStoriesFor(articles){
  if(projections.has(articles))return projections.get(articles);
  const visible=new Map(articles.filter(article=>!article.status||article.status==='published')
    .map(article=>[article.slug,article]));
  const destinations=article=>[...new Set(article.tags.filter(key=>Object.hasOwn(topics,key)))];
  const stories=mapStories.filter(seed=>visible.has(seed.slug)).map(seed=>({
    ...seed,tags:destinations(visible.get(seed.slug)),featured:true,
  }));
  const featured=new Set(stories.map(story=>story.slug));
  const occupied=[...Object.values(topics).map(topic=>({...topic,margin:46})),
    ...stories.map(story=>({...story,margin:28})),{x:783,y:375,margin:32},{x:560,y:160,margin:32}];
  for(const article of [...visible.values()].sort((a,b)=>a.slug.localeCompare(b.slug))){
    if(featured.has(article.slug))continue;
    const tags=destinations(article);
    if(!tags.length)tags.push('computing');
    const topic=tags[0],origin=topics[topic];
    const phase=[...article.slug].reduce((sum,char)=>sum+char.charCodeAt(0),0)%24;
    let best;
    for(let radius=50;radius<=305;radius+=29){
      for(let step=0;step<24;step++){
        const angle=(phase+step)*Math.PI/12;
        const x=Math.round(origin.x+radius*Math.cos(angle)),y=Math.round(origin.y+radius*Math.sin(angle));
        if(x<34||x>1006||y< -90||y>530)continue;
        const clearance=Math.min(...occupied.map(point=>Math.hypot(x-point.x,y-point.y)-point.margin));
        const score=Math.min(clearance,20)*4-radius*.28;
        if(!best||score>best.score)best={x,y,score};
      }
    }
    const {x,y}=best;
    const label=article.title.length>31?article.title.slice(0,30).replace(/\s+\S*$/,'')+'…':article.title;
    stories.push({slug:article.slug,topic,tags,x,y,label,featured:false});
    occupied.push({x,y,margin:24});
  }
  projections.set(articles,stories);
  return stories;
}
