# Adds the "Imported by" column to kernel.md. First write imports.json with the engine's xbe_parser:
#   {"names": {ordinal: name} (xbe_parser.KERNEL_EXPORTS), "imports": {"HP1": [ordinals...], "HP2": [...]}}
# taken from each game's default.xbe (XBEParser(path).parse().kernel_imports). Run in the folder with kernel.md.
import json
d=json.load(open('imports.json')); names={int(k):v for k,v in d['names'].items()}; imp={k:set(v) for k,v in d['imports'].items()}
rows=open('kernel.md').read().split('\n')
out=[rows[0].replace('| Missing in |','| Missing in | Imported by | Checked vs docs | Status |'),rows[1]+'---|---|---|']
mapped=set()
for l in rows[2:]:
    if not l.startswith('| ') or not l[2].isdigit(): continue
    o=int(l.split('|')[1]); mapped.add(o)
    if '`KDATA_' in l and o in names:
        import re as _r; l=_r.sub(r'`KDATA_\w+`','`'+names[o]+'`',l)
    out.append(l+' '+(', '.join(k for k in ('HP1','HP2') if o in imp[k]) or '—')+' | no | todo |')
un=[o for o in sorted(names) if o not in mapped]
if un: out.append('\n#### Exports not mapped (a game that imports one gets address 0 and an "Unresolved kernel ordinal" error)\n')
if un: out.append(', '.join(f'{o} `{names[o]}`' for o in un))
open('kernel.md','w').write('\n'.join(out)+'\n')
print(len(mapped),'mapped',len(un),'unmapped', {k:[o for o in imp[k] if o not in mapped] for k in imp})
