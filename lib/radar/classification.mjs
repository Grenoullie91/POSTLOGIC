export const classificationVersion='2026-12-07.scope.1';
export const categoryCriteria={
 agents:['Executes or orchestrates AI tasks, tools or agent state.','A chatbot or prompt list alone.','Agent tool runtime; a conversational UI requires orchestration evidence.'],
 local:['Runs, prepares or serves model artifacts for local inference.','A cloud-only API wrapper.','Tokenizers and local runtimes; hybrid clients need a local component.'],
 coding:['Builds, tests, debugs or automates developer workflows.','A tutorial with no reusable tooling.','Test automation; a general dashboard needs developer features.'],
 knowledge:['Stores, indexes, retrieves or explores structured knowledge.','A directory of outbound links alone.','Datasette; document viewers need a data or retrieval function.'],
 silicon:['Implements, evaluates or simulates neuromorphic, photonic, magnonic, analog or alternative hardware or computing.','Generic neural applications, financial bots and tagging alone.','Spiking-network simulators; domain applications need a concrete implementation.'],
 business:['Supports a repeatable work process, control or operational decision.','Speculative trading, price alerts and generic chat interfaces.','Approval workflows; a chatbot needs a documented business process.'],
};
const siliconEvidence=/\b(?:neuromorph\w*|spik(?:e|es|ing)\b|snn\b|spin[ -]wave|magnoni\w*|photoni\w*|memrist\w*|analog comput\w*|optical comput\w*|in[ -]memory comput\w*|brain[ -]inspired comput\w*|event[ -]based vision|loihi|spinnaker|brian2|snnTorch|verilog|fpga)\b/i;
const trading=/\b(?:trading|arbitrage)\s+(?:bot|agent|signal|strategy|platform)|\bcrypto[ -]+(?:ai[ -]+)?trading\b|\balgorithmic trading\b/i;
export const inScope=repo=>Boolean(repo)&&!['excluded','unclassified'].includes(repo.classification?.status);

export function classifyRepository(repo,{curated=false,source='GitHub repository name, description and topics'}={}){
 const evidence=(repo.name+' '+repo.description).replace(/[-_]/g,' ');
 const substantial=evidence.replace(repo.name.replace(/[-_]/g,' '),'').trim();
 const match=(status,reason)=>({status,reason,source,version:classificationVersion});
 if(trading.test(evidence))return match('excluded','The repository describes trading automation. It is outside this editorial scope.');
 if(repo.category==='silicon'&&!siliconEvidence.test(evidence))return match('unclassified','Repository name and description do not establish that this project implements or studies alternative computing.');
 if(curated)return match('included','The documented project function matches the configured editorial selection.');
 if(!substantial&&repo.category!=='silicon')return match('unclassified','The public metadata does not explain the project’s function sufficiently.');
 if(repo.kind==='learning resource')return match('included','The matched topic is relevant to the directory. Learning resources are excluded from rankings.');
 return match('included',repo.category==='silicon'?'The repository name or description identifies a concrete alternative-computing technique.':'The repository description accompanies a matching discovery topic. This is a metadata classification.');
}
