# Audit table generator (see ../README.md section 8). Run from the folder that holds the port repos:
#   WS=. OUT=<dir>  python3 kernel_table.py
# Inputs are read only. Counts are heuristics: read the README's "How it was measured".
import re, os, glob, hashlib
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cpu_table.py')).read().split('# ---------- CPU ----------')[0])
def ordmap(r):
    t=rd(f'{W}/{r}/engine/xboxrecomp/src/kernel/kernel_bridge.c')
    d={}
    for o,f in re.findall(r'case +(\d+): return bridge_([A-Za-z0-9_]+);',t):
        d.setdefault(int(o),(f,False,''))
    for o,k in re.findall(r'case +(\d+): return XBOX_KERNEL_DATA_BASE \+ (KDATA_\w+);',t):
        d[int(o)]=(k,True,'')
    t2=rd(f'{W}/{r}/engine/xboxrecomp/src/kernel/kernel_thunks.c')
    for o,amp,f in re.findall(r'case +(\d+): return \(ULONG_PTR\)(&?)xbox_([A-Za-z0-9_]+);',t2):
        if amp and int(o) not in d: d[int(o)]=(f,True,'')
    return d
def bodies(r):
    src=''
    for f in glob.glob(f'{W}/{r}/engine/xboxrecomp/src/**/*.c',recursive=True)+glob.glob(f'{W}/{r}/engine/xboxrecomp/src/**/*.h',recursive=True): src+=rd(f)+'\n'
    B={}
    for m in re.finditer(r'\n[A-Za-z_][\w \*]*?\b(?:__stdcall |__fastcall |NTAPI |XBOXAPI )?\s*\*?(?:xbox|bridge)_([A-Za-z0-9_]+)\s*\(([^;{]*?)\)\s*\{',src):
        name=m.group(1); i=m.end(); depth=1
        while i<len(src) and depth:
            depth+= {'{':1,'}':-1}.get(src[i],0); i+=1
        body=src[m.end():i-1]
        B[name]=B.get(name,'')+'\n'+body
    return B
M={r:ordmap(r) for r in PORTS}; Bd={r:bodies(r) for r in PORTS}
T={r:'\n'.join(rd(f) for f in testfiles(r)) for r in PORTS}
def lines(b): return len([l for l in b.split('\n') if l.strip() and not l.strip().startswith(('//','/*','*'))])
def stubby(b):
    code=[l.strip() for l in b.split('\n') if l.strip() and not l.strip().startswith(('//','/*','*'))]
    real=[l for l in code if not re.match(r'^(\(void\).*;|return\s*[\w\(\)]*;|g_eax\s*=\s*(0x[0-9A-Fa-f]+|\d+|STATUS_\w+|[A-Z_]+)u?;|fprintf.*|static\s+(int|unsigned|bool)\s+\w+(\s*=\s*\d+)?;|\}|\{|if\s*\(.*\)\s*\{?|.*_log\(.*|.*LOG.*|.*\+\+\s*<\s*\d+.*|uint32_t \w+ = STACK_ARG\(\d+\);|.*\);\s*)$',l)]
    calls=re.findall(r'\b(?!xbox_log|fprintf|STACK_ARG|if|while|for|sizeof)([A-Za-z_]\w*)\s*\(',b)
    return len(real)==0 and not calls
def area(n):
    for p in ('Av','Dbg','Ex','Fsc','Hal','Io','Ke','Kf','Kd','Mm','Nt','Ob','Ps','Rtl','Xbox','Xc','Xe','Xpp','Write','Read','Lauch','Launch','Ide','Phy','Hal'):
        if n.startswith(p): return {'Av':'Av (video)','Dbg':'Debug','Ex':'Ex (executive)','Fsc':'Fsc (file cache)','Hal':'Hal','Io':'Io','Ke':'Ke (kernel)','Kf':'Ke (kernel)','Kd':'Debug','Mm':'Mm (memory)','Nt':'Nt (system calls)','Ob':'Ob (objects)','Ps':'Ps (threads)','Rtl':'Rtl (runtime lib)','Xbox':'Xbox data','Xc':'Xc (crypto)','Xe':'Xe (image)'}.get(p,'other')
    return 'other'
ref=M['hp1-xbox-port']
rows=[]
for o in sorted(ref):
    f,isdata,cm=ref[o]; b=Bd['hp1-xbox-port'].get(f,'')
    if f=='generic_stub': b=''
    nm=cm if f.startswith('Unknown') and cm else f
    h=hashlib.md5(b.encode()).hexdigest() if b else None
    same=[];diff=[];miss=[]
    for r in PORTS[1:]:
        if o not in M[r]: miss.append(SHORT[r]); continue
        b2=Bd[r].get(M[r][o][0],'')
        (same if (hashlib.md5(b2.encode()).hexdigest() if b2 else None)==h else diff).append(SHORT[r])
    tested=[SHORT[r] for r in PORTS if re.search(r'\b(xbox_)?'+re.escape(f)+r'\b',T[r])]
    kind='data' if isdata else 'generic stub' if f=='generic_stub' else ('stub/log only' if b and stubby(b) else (f'{lines(b)} lines' if b else 'body not found (macro/other file)'))
    rows.append((o,area(nm),nm,kind,', '.join(tested) or 'none',', '.join(diff) or '—',', '.join(miss) or '—'))
with open(OUT+'/kernel.md','w') as fo:
    fo.write('| Ord | Area | Export | Our body (HP1) | Named in a unit test | Body differs from HP1 in | Missing in |\n|--:|---|---|---|---|---|---|\n')
    for r in rows: fo.write('| %d | %s | `%s` | %s | %s | %s | %s |\n'%r)
import collections
print(len(rows),'mapped;', collections.Counter(r[3] if not r[3].endswith('lines') else 'impl' for r in rows))
print('tested any port', sum(1 for r in rows if r[4]!='none'))
print('differs', sum(1 for r in rows if r[5]!='—'))
print('unmapped ordinals 1..366:', 366-len([o for o in ref if 1<=o<=366]))
print({SHORT[r]:len(M[r]) for r in PORTS})
