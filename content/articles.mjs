import {edition} from './catalog.mjs';

const samples=[
  ['memory-wall','A small memory exercise','Track movement of records in a toy workload.','memory','scope',[
    ['A fictional queue','A group of students builds a reader for a synthetic list of records. Its purpose is to show how the order and amount of work can be documented. This story reports no benchmark results.'],
    ['Compare the same outcome','Two versions return the same records. The group describes bytes inspected, the test input, and when measurement starts and ends.'],
    ['Write down the boundary','If the second run reuses previously loaded records, report it separately from a cold run. A third person should know what conditions produced each observation.'],
  ]],
  ['agent-permissions','Where should an approval happen?','Follow a proposal through a fictional editorial tool.','agents','http',[
    ['A fictional editorial desk','A tool drafts a note and proposes a status change. The server checks authorization before it changes the stored status. The sample describes a design choice.'],
    ['Read a request in context','A proposal and a completed operation are separate events. The interface should distinguish between a review confirmation and public availability.'],
    ['Trace an amendment','A reviewer can approve the exact revision submitted for review. A new revision needs its own review or a clearly defined rule for non-substantive edits.'],
  ]],
  ['europe-workflow','What did the pilot actually measure?','Separate a plausible improvement from its observed results.','europe','sqlite',[
    ['A fictional seminar project','A group compares a paper intake process with a local form. It can compare completion and rework in the two cases without disclosing any real records.'],
    ['Keep the terms stable','Define what counts as a completed intake before the pilot starts. A saved record is a narrower outcome than a successfully resolved request.'],
    ['Describe the limits','The teaching case makes a measurement plan visible. It does not answer whether target users would prefer the form in practice.'],
  ]],
];

export const articles=samples.map(([slug,title,summary,topic,ref,blocks])=>({
  slug,title,summary,kind:'Explainer',art:'fixture',tags:[topic,'software'],origin:'synthetic-example',
  sections:blocks.map(([heading,text])=>({heading,level:'scenario',refs:[ref],paragraphs:[text]})),
  words:blocks.map(block=>block[1]).join(' ').split(/\s+/).length,minutes:1,
  published:edition,updated:edition,checked:edition,
}));
export const articleBySlug=Object.fromEntries(articles.map(article=>[article.slug,article]));
export const articlePath=article=>'/article/'+article.slug;
