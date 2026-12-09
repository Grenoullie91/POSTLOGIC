import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { articles } from '../content/articles.mjs';
import { sources, topics, edges } from '../content/catalog.mjs';

assert.ok(articles.length>0);
assert.equal(new Set(articles.map(article=>article.slug)).size,articles.length);
for(const article of articles){
  assert.match(article.slug,/^[a-z0-9-]+$/);
  assert.equal(article.origin,'synthetic-example');
  assert.ok(article.tags.every(tag=>Object.hasOwn(topics,tag)));
  assert.ok(article.sections.every(section=>section.paragraphs.length&&section.refs.every(id=>Object.hasOwn(sources,id))));
  for(const kind of ['hero','thumb']) await access(new URL('../public/media/editorial/'+article.slug+'-'+kind+'.webp',import.meta.url));
}
assert.ok(edges.every(({from,to,source})=>from in topics&&to in topics&&source in sources));
assert.ok(Object.values(sources).every(source=>new URL(source.url).protocol==='https:'));
console.log('Synthetic editorial fixtures and media verified.');
