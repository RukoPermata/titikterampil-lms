const fs=require('fs');
try {
 const [inputPath,outputPath]=process.argv.slice(2);
 const g=JSON.parse(fs.readFileSync(inputPath,'utf8'));
 const nodes=g.nodes,edges=g.edges,lookup=new Map(nodes.map(n=>[n.id,n]));
 const incoming=new Map(nodes.map(n=>[n.id,new Set()])),outgoing=new Map(nodes.map(n=>[n.id,new Set()]));
 for(const e of edges){if(lookup.has(e.source)&&lookup.has(e.target)){outgoing.get(e.source).add(e.target);incoming.get(e.target).add(e.source);}}
 const rank=(m,key)=>nodes.map(n=>({id:n.id,[key]:m.get(n.id).size,name:n.name})).sort((a,b)=>b[key]-a[key]||a.id.localeCompare(b.id)).slice(0,20);
 const fanInRanking=rank(incoming,'fanIn'),fanOutRanking=rank(outgoing,'fanOut');
 const highOut=new Set(rank(outgoing,'fanOut').slice(0,Math.max(1,Math.ceil(nodes.length*.1))).map(n=>n.id));
 const lowInLimit=[...incoming.values()].map(x=>x.size).sort((a,b)=>a-b)[Math.floor(nodes.length*.25)]||0;
 const entryNames=new Set('index.ts,index.js,main.ts,main.js,app.ts,app.js,server.ts,server.js,mod.rs,main.go,main.py,main.rs,manage.py,app.py,wsgi.py,asgi.py,run.py,__main__.py,Application.java,Main.java,Program.cs,config.ru,index.php,App.swift,Application.kt,main.cpp,main.c'.split(','));
 const candidates=nodes.filter(n=>n.type==='file'||n.type==='document').map(n=>{const path=n.filePath||'';const base=path.split('/').pop();let score=0;if(n.type==='document'){if(path==='README.md')score+=5;else if(!path.includes('/'))score+=2;}else{if(entryNames.has(base))score+=3;if(path.split('/').length<=2)score++;if(highOut.has(n.id))score++;if(incoming.get(n.id).size<=lowInLimit)score++;}return {id:n.id,score,name:n.name,summary:n.summary,type:n.type};}).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const traversal=(start)=>{const order=[],depthMap={};if(start){depthMap[start]=0;const q=[start];for(let i=0;i<q.length;i++){const id=q[i];order.push(id);for(const e of edges.filter(e=>e.source===id&&['imports','calls'].includes(e.type))){if(!lookup.has(e.target)||depthMap[e.target]!==undefined)continue;depthMap[e.target]=depthMap[id]+1;q.push(e.target);}}}const byDepth={};for(const id of order)(byDepth[depthMap[id]]??=[]).push(id);return {startNode:start||null,order,depthMap,byDepth};};
 const nonCodeFiles={documentation:[],infrastructure:[],data:[],config:[]};
 for(const n of nodes){const item={id:n.id,name:n.name,type:n.type,summary:n.summary};if(n.type==='document')nonCodeFiles.documentation.push(item);else if(['service','pipeline','resource'].includes(n.type))nonCodeFiles.infrastructure.push(item);else if(['table','schema','endpoint'].includes(n.type))nonCodeFiles.data.push(item);else if(n.type==='config')nonCodeFiles.config.push(item);}
 const rel=edges.filter(e=>['imports','calls'].includes(e.type));const pairs=new Set(rel.map(e=>`${e.source}\u0000${e.target}`));const clusters=[],seen=new Set();
 for(const e of rel){if(!pairs.has(`${e.target}\u0000${e.source}`))continue;const set=new Set([e.source,e.target]);for(const n of nodes){if(set.size>=5)break;if(set.has(n.id))continue;let count=0;for(const id of set)if(pairs.has(`${id}\u0000${n.id}`)||pairs.has(`${n.id}\u0000${id}`))count++;if(count>=2)set.add(n.id);}const members=[...set].sort(),key=members.join('|');if(seen.has(key))continue;seen.add(key);clusters.push({nodes:members,edgeCount:edges.filter(e=>set.has(e.source)&&set.has(e.target)).length});}
 const layerList=(g.layers||[]).map(({id,name,description})=>({id,name,description}));
 const result={scriptCompleted:true,entryPointCandidates:candidates.slice(0,5),fanInRanking,fanOutRanking,bfsTraversal:traversal(candidates.find(n=>n.type==='file')?.id),frameworkEntryTraversal:traversal('file:src/app/layout.jsx'),nonCodeFiles,clusters:clusters.sort((a,b)=>b.edgeCount-a.edgeCount).slice(0,10),layers:{count:layerList.length,list:layerList},nodeSummaryIndex:Object.fromEntries(nodes.map(n=>[n.id,{name:n.name,type:n.type,summary:n.summary}])),totalNodes:nodes.length,totalEdges:edges.length};
 fs.writeFileSync(outputPath,JSON.stringify(result,null,2));
 console.log(JSON.stringify({nodes:nodes.length,edges:edges.length,layers:layerList.length,topCode:candidates.find(n=>n.type==='file')?.id,frameworkEntry:'file:src/app/layout.jsx'}));
}catch(error){console.error(error.message);process.exit(1);}
