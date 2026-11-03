import json
from pathlib import Path

root=Path(r'D:\Project\TitikTerampil\dev\titikterampil-lms')
inter=root/'.ua/intermediate'
graph=json.loads((inter/'assembled-graph.json').read_text(encoding='utf-8-sig'))
scan=json.loads((inter/'scan-result.json').read_text(encoding='utf-8-sig'))
nodes={n['id']:n for n in graph['nodes']}
inventory={f['path'] for f in scan['files']}
represented={n['filePath'] for n in graph['nodes'] if n.get('filePath')}
assert inventory == represented, (inventory-represented,represented-inventory)
assert len(inventory)==77 and len(nodes)==len(graph['nodes'])
assert all((root/p).is_file() for p in represented)
valid_types={'file','function','class','module','concept','config','document','service','table','endpoint','pipeline','schema','resource'}
assert all(n['type'] in valid_types and n['complexity'] in {'simple','moderate','complex'} for n in nodes.values())
assert all(e['source'] in nodes and e['target'] in nodes for e in graph['edges'])
existing={(e['source'],e['target'],e['type']) for e in graph['edges']}
added_imports=0
for source,targets in scan['importMap'].items():
    for target in targets:
        key=('file:'+source,'file:'+target,'imports')
        assert key[0] in nodes and key[1] in nodes
        if key not in existing:
            graph['edges'].append(dict(source=key[0],target=key[1],type='imports',direction='forward',weight=.7))
            existing.add(key)
            added_imports+=1

# Each relation below is evidenced by the actual manifest, Docker files,
# alias config, example environment, or documentation read during review.
semantic=[
 ('config:.dockerignore','service:Dockerfile','configures',.6),
 ('service:compose.yml','service:Dockerfile','depends_on',.6),
 ('service:Dockerfile','config:package.json','depends_on',.6),
 ('service:Dockerfile','file:src/app/layout.jsx','deploys',.7),
 ('config:example.env','file:src/app/index.js','configures',.6),
 ('config:example.env','file:drizzle.config.js','configures',.6),
 ('config:jsconfig.json','file:src/app/admin/questions/page.jsx','configures',.6),
 ('config:package.json','file:next.config.mjs','configures',.6),
 ('config:package.json','file:eslint.config.mjs','configures',.6),
 ('config:package.json','file:drizzle.config.js','configures',.6),
 ('file:eslint.config.mjs','file:src/app/layout.jsx','configures',.6),
 ('document:README.md','config:package.json','documents',.5),
 ('document:README.md','service:compose.yml','documents',.5),
 ('document:README.md','file:src/app/layout.jsx','documents',.5),
]
added_semantics=0
for source,target,kind,weight in semantic:
    assert source in nodes and target in nodes
    key=(source,target,kind)
    if key not in existing:
        graph['edges'].append(dict(source=source,target=target,type=kind,direction='forward',weight=weight))
        existing.add(key)
        added_semantics+=1

connected={e[k] for e in graph['edges'] for k in ['source','target']}
orphans=[n['id'] for n in graph['nodes'] if n['id'] not in connected]
report=dict(
 fixedSectionOk=True,nodesRecovered=0,edgesRestored=0,
 crossBatchEdgesAdded=added_imports+added_semantics,typesRemapped=0,complexityRemapped=0,
 missingImportEdgesAdded=added_imports,sourceBackedSemanticEdgesAdded=added_semantics,
 coverage=dict(uniqueFiles=77,inventoryEntries=len(scan['files']),missingFiles=[],imaginaryFiles=[]),
 remainingOrphans=orphans,
 notes=[
  'Laporan merge tidak menunjukkan ID, jenis, kompleksitas, atau dangling edge yang perlu diperbaiki.',
  'Seluruh 77 berkas unik tercakup; 109 entri pemindaian memuat duplikasi indeks merge yang dipertahankan pada inventaris resmi.',
  'Seluruh relasi importMap resmi sudah hadir. Tidak ada impor tambahan ditebak dari sumber.',
  f'Ditambahkan {added_semantics} relasi lintas batch berbukti sumber untuk dokumentasi, konfigurasi, dan Docker; tidak ada node baru atau modul fiktif.',
  'Alias @/* ke ./* memang valid untuk impor @/src/...; import map yang jarang adalah keterbatasan resolver alat, bukan bukti kesalahan alias proyek.',
  'Konflik merge, kerangka halaman, modul yang hilang, serta perbedaan kontrak dokumentasi tetap menjadi keterbatasan kondisi proyek; analisis tidak memperbaiki aplikasi.',
  'Relasi konfigurasi Drizzle tidak menyatakan jalur schema lama sudah benar; perbedaan jalur tetap tercatat pada ringkasan node.',
  'Tidak ada klaim bahwa aplikasi telah berhasil dijalankan, diuji, atau dibangun.'
 ]
)
(inter/'assembled-graph.json').write_text(json.dumps(graph,ensure_ascii=False,indent=2),encoding='utf-8')
(inter/'assemble-review.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(dict(nodes=len(nodes),edges=len(graph['edges']),importsAdded=added_imports,semanticAdded=added_semantics,orphans=orphans,uniqueFiles=len(inventory)),ensure_ascii=False))
