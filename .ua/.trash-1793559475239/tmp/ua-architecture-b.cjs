const fs = require('fs');
const path = require('path');
try {
  const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const nodes = input.fileNodes;
  const nodeById = new Map(nodes.map(n => [n.id, n]));
  const imports = input.importEdges.filter(e => nodeById.has(e.source) && nodeById.has(e.target));
  const allEdges = input.allEdges.filter(e => nodeById.has(e.source) && nodeById.has(e.target));
  const folders = nodes.map(n => n.filePath.split('/').slice(0, -1));
  let prefix = [...(folders[0] || [])];
  for (const f of folders) while (prefix.some((v, i) => f[i] !== v)) prefix.pop();
  const directoryGroups = {}, nodeTypeGroups = {}, fileFanIn = {}, fileFanOut = {};
  const isFlat = folders.every(f => f.length === 0);
  const groupOf = {};
  const match = p => {
    if (/\.(test|spec)\.|(^|\/)tests?\//.test(p)) return 'test';
    if (/\.md$/.test(p)) return 'documentation';
    if (/(Dockerfile|compose\.ya?ml|\.dockerignore)/.test(p)) return 'infrastructure';
    if (/\/(api|routes|controllers)\//.test('/' + p)) return 'api';
    if (/\/(db|data|schema|models)\//.test('/' + p)) return 'data';
    if (/\/(components|views|pages)\//.test('/' + p) || /\/(page|layout)\.jsx$/.test(p)) return 'ui';
    if (/\/(lib|utils|helpers)\//.test('/' + p)) return 'utility';
    if (/\.(config\.)|(^|\/)(package|jsconfig)\.json$|\.env$/.test(p)) return 'config';
    if (/actions\.js$/.test(p)) return 'state';
    return 'other';
  };
  for (const n of nodes) {
    const f = n.filePath.split('/');
    const group = isFlat ? match(n.filePath) : f.length > prefix.length + 1 ? f[prefix.length] : 'root';
    groupOf[n.id] = group;
    (directoryGroups[group] ||= []).push(n.id);
    (nodeTypeGroups[n.type] ||= []).push(n.id);
    fileFanIn[n.id] = 0; fileFanOut[n.id] = 0;
  }
  const importsByGroup = {}, groupLinks = {}, density = {}, cross = {}, nonCodeLinks = [];
  const adjacency = Object.fromEntries(nodes.map(n => [n.id, []]));
  for (const g of Object.keys(directoryGroups)) { density[g] = {internalEdges:0,totalEdges:0,density:0}; groupLinks[g] = {importsFrom:[], importedBy:[]}; }
  for (const e of imports) {
    adjacency[e.source].push(e.target); fileFanOut[e.source]++; fileFanIn[e.target]++;
    const a=groupOf[e.source], b=groupOf[e.target];
    importsByGroup[a+'\t'+b] = (importsByGroup[a+'\t'+b] || 0) + 1;
    density[a].totalEdges++;
    if (a===b) density[a].internalEdges++; else density[b].totalEdges++;
    if (a!==b) { if(!groupLinks[a].importsFrom.includes(b))groupLinks[a].importsFrom.push(b); if(!groupLinks[b].importedBy.includes(a))groupLinks[b].importedBy.push(a); }
  }
  for(const g of Object.keys(density)) density[g].density = density[g].totalEdges ? density[g].internalEdges/density[g].totalEdges : 0;
  for(const e of allEdges) {
    const a=nodeById.get(e.source).type,b=nodeById.get(e.target).type;
    const key=[a,b,e.type].join('\t');cross[key]=(cross[key]||0)+1;
    if(a!=='file'||b!=='file') nonCodeLinks.push(e);
  }
  const interGroupImports=Object.entries(importsByGroup).map(([key,count])=>{const [from,to]=key.split('\t');return {from,to,count}});
  const dependencyDirection=interGroupImports.filter(e=>e.from!==e.to&&e.count>(importsByGroup[e.to+'\t'+e.from]||0)).map(e=>({dependent:e.from,dependsOn:e.to}));
  const infraFiles=[...new Set(nodes.filter(n=>['service','pipeline','resource'].includes(n.type)||match(n.filePath)==='infrastructure').map(n=>n.filePath))];
  const docs=nodes.filter(n=>n.type==='document');
  const documented=new Set(docs.map(n=>groupOf[n.id]));
  for(const e of allEdges) if(e.type==='documents'&&nodeById.get(e.source).type==='document')documented.add(groupOf[e.target]);
  const groups=Object.keys(directoryGroups);
  const output={scriptCompleted:true,commonPathPrefix:prefix.join('/'),directoryGroups,nodeTypeGroups,importAdjacency:adjacency,fileFanIn,fileFanOut,groupLinks,
    crossCategoryEdges:Object.entries(cross).map(([k,count])=>{const [fromType,toType,edgeType]=k.split('\t');return {fromType,toType,edgeType,count}}),nonCodeLinks,interGroupImports,intraGroupDensity:density,
    patternMatches:Object.fromEntries(nodes.map(n=>[n.filePath,match(n.filePath)])),
    deploymentTopology:{hasDockerfile:infraFiles.some(p=>p.includes('Dockerfile')),hasCompose:infraFiles.some(p=>/compose\.ya?ml/.test(p)),hasK8s:infraFiles.some(p=>/k8s|kubernetes/.test(p)),hasTerraform:infraFiles.some(p=>/\.tf$/.test(p)),hasCI:infraFiles.some(p=>/workflows|gitlab|Jenkins/.test(p)),infraFiles},
    dataPipeline:{schemaFiles:nodes.filter(n=>n.type==='schema').map(n=>n.filePath),migrationFiles:nodes.filter(n=>/migration/.test(n.filePath)).map(n=>n.filePath),dataModelFiles:nodes.filter(n=>/\/(db|data|models)\//.test(n.filePath)).map(n=>n.filePath),apiHandlerFiles:nodes.filter(n=>/\/api\//.test(n.filePath)).map(n=>n.filePath)},
    docCoverage:{groupsWithDocs:documented.size,totalGroups:groups.length,coverageRatio:documented.size/groups.length,undocumentedGroups:groups.filter(g=>!documented.has(g))},dependencyDirection,
    fileStats:{totalFileNodes:nodes.length,filesPerGroup:Object.fromEntries(Object.entries(directoryGroups).map(([k,v])=>[k,v.length])),nodeTypeCounts:Object.fromEntries(Object.entries(nodeTypeGroups).map(([k,v])=>[k,v.length]))}};
  fs.writeFileSync(process.argv[3],JSON.stringify(output,null,2));
  console.log(`Architecture topology: ${nodes.length} file-level nodes, ${imports.length} imports, ${groups.length} groups`);
} catch (e) { console.error(e.stack); process.exit(1); }
