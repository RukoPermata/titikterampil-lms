import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const core = await import(pathToFileURL('C:/Users/RAYAZKAARISFADHILAHN/.understand-anything/repo/understand-anything-plugin/packages/core/dist/index.js').href);
const graph = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const parsed = core.KnowledgeGraphSchema.safeParse(graph);
const result = {schemaValid:parsed.success,errors:parsed.success?[]:parsed.error.issues};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
if (!parsed.success) process.exit(1);
