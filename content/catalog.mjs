export const edition = '2026-12-09';
export const beats = {
  silicon: ['Beyond Silicon', '#b6a2ff'],
  agents: ['Agentic Systems', '#7fe0bf'],
  software: ['The Next Software', '#9cbdff'],
  power: ['Chips & Power', '#f7a276'],
  europe: ['Europe & Opportunity', '#f0ce84'],
};
const topic = (name, beat, x, y, description) => ({name, beat, x, y, description});
export const topics = {
  computing: topic('Beyond Silicon','silicon',452,226,'Where alternative computing substrates fit into systems that still rely on silicon.'),
  magnonics: topic('Magnonics','silicon',273,89,'Computing with collective waves in magnetic materials.'),
  photonics: topic('Photonics','silicon',211,207,'Using light to carry data or compute selected operations.'),
  cmos: topic('CMOS','silicon',357,348,'The transistor technology behind most contemporary digital chips.'),
  neuromorphic: topic('Neuromorphic','silicon',416,72,'Event-driven hardware that couples state and computation.'),
  analog: topic('In-memory Compute','silicon',181,332,'Placing selected operations inside or near the memory that holds their operands.'),
  memory: topic('Memory','power',465,397,'Where data is stored, how quickly it can move and what moving it costs.'),
  energy: topic('Energy','power',624,397,'Electricity, heat and grid capacity as constraints on computing.'),
  supply: topic('Chip Supply Chains','power',762,310,'The network of equipment, materials, design and manufacturing firms behind a chip.'),
  lithography: topic('Lithography','power',715,215,'Optical pattern transfer and the control systems that make it repeatable.'),
  chiplets: topic('Chiplets','power',564,317,'Separate dies connected inside one package.'),
  europe: topic('European Industry','europe',834,393,'The industrial capabilities, dependencies and adoption gaps that shape European opportunities.'),
  agents: topic('Agentic AI','agents',661,127,'Model-driven workflows that access tools under explicit permissions.'),
  tools: topic('Tool Use','agents',798,92,'Structured calls to systems that read state or perform a scoped action.'),
  local: topic('Local Models','agents',574,55,'Model inference on a device or private host controlled by the operator.'),
  software: topic('Software & Evaluation','software',842,183,'The contracts, tests and interfaces that let humans and agents operate software.'),
};
export const sources={
  sqlite:{name:'SQLite transaction documentation',publisher:'SQLite',type:'Primary documentation',year:'Documentation',url:'https://sqlite.org/lang_transaction.html',checked:edition},
  http:{name:'RFC 9110: HTTP Semantics',publisher:'RFC Editor',type:'Internet Standard',year:'2022',url:'https://www.rfc-editor.org/rfc/rfc9110.html',checked:edition},
  scope:{name:'POSTLOGIC demo and source manifest',publisher:'POSTLOGIC',type:'Companion documentation',year:'2026',url:'https://github.com/Grenoullie91/POSTLOGIC',checked:edition},
};
export const evidence={established:'Established finding',research:'Early research',interpretation:'Interpretation',scenario:'Scenario'};
export const edges=[
  {from:'software',to:'agents',type:'enables',note:'An application defines the effect of a request.',source:'http'},
  {from:'software',to:'memory',type:'related to',note:'A measurement describes one implementation and input.',source:'scope'},
  {from:'software',to:'europe',type:'related to',note:'A pilot can document the same outcome before and after a change.',source:'scope'},
  {from:'computing',to:'memory',type:'constrained by',note:'A program uses storage and computation under a defined workload.',source:'scope'},
];
export const mapStories=[
  {slug:'memory-wall',topic:'memory',x:521,y:425,label:'Memory exercise'},
  {slug:'agent-permissions',topic:'agents',x:688,y:63,label:'Review exercise'},
  {slug:'europe-workflow',topic:'europe',x:876,y:460,label:'Pilot exercise'},
];
export const radar=[];
