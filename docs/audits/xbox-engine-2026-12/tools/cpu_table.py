# Audit table generator (see ../README.md section 8). Run from the folder that holds the port repos:
#   WS=. OUT=<dir> HP1_GEN=<hp1 build/gen/hp1> HP2_GEN=<hpcos build/gen/hpcos> python3 cpu_table.py
# Inputs are read only. Counts are heuristics: read the README's "How it was measured".
import re, os, glob, sys, hashlib, collections
import os
W=os.environ.get('WS','.')
PORTS=['hp1-xbox-port','hpcos-xbox-port','hp3-poa-xbox-port','hp4-gof-xbox-port','nfsu-xbox-port','nfsu2-xbox-port','flatout-xbox-port']
SHORT={'hp1-xbox-port':'HP1','hpcos-xbox-port':'HP2','hp3-poa-xbox-port':'HP3','hp4-gof-xbox-port':'HP4','nfsu-xbox-port':'NFSU','nfsu2-xbox-port':'NFSU2','flatout-xbox-port':'FO'}
OUT=os.environ.get('OUT','.')
def rd(p):
    try: return open(p,errors='replace').read()
    except: return ''
def testfiles(r):
    fs=[]
    for root,ds,files in os.walk(os.path.join(W,r)):
        if any(x in root for x in ('/build','/.git','/.venv','/third_party','/deps','/game')): continue
        for f in files:
            if (f.startswith('test_') or '/tests' in root) and f.endswith(('.c','.m','.py','.cpp','.mm','.sh')):
                fs.append(os.path.join(root,f))
    return fs
# ---------- CPU ----------
def handled(r):
    src=rd(f'{W}/{r}/engine/xboxrecomp/tools/recomp/lifter.py')
    h=set(re.findall(r'm == "([a-z0-9]+)"',src))
    for g in re.findall(r'm in [({\[]([^)}\]]*)[)}\]]',src): h|=set(re.findall(r'"([a-z0-9]+)"',g))
    for g in re.findall(r'_[A-Z0-9_]+ *= *[({\[]([^)}\]]*)[)}\]]',src): 
        s={x for x in re.findall(r'"([a-z][a-z0-9]{1,9})"',g) if len(x)>3 or x.startswith('j')}; h|=s
    return h
def used(gen):
    c=collections.Counter()
    for f in glob.glob(gen+'/*.c'):
        for m in re.findall(r'/\* ([a-z][a-z0-9]+) ',rd(f)): c[m]+=1
    return c
H={r:handled(r) for r in PORTS}
U={'HP1':used(os.environ.get('HP1_GEN','')),'HP2':used(os.environ.get('HP2_GEN',''))}
NOTMN={'frame','fallback','flags','call','unknown','note','the','skip','was','is','not'}
tests_hp1=[f for f in testfiles('hp1-xbox-port') if '/xboxrecomp/tools/' in f]
tt={f:rd(f) for f in tests_hp1}
def cat(m):
    if m.startswith('f') and m not in ('femms',): return 'x87'
    if m in ('emms','femms') or m.startswith('p') and m not in ('push','pop','pushad','popad','pushfd','popfd','pushal','popal','pushf','popf','pause') or m in ('movd','movq','movntq','maskmovq'): return 'MMX/SSE-int'
    if re.search(r'(ss|sd|ps|pd)$',m) or m.startswith(('cvt','ucomi','comi','ldmxcsr','stmxcsr','rcp','rsqrt','sqrt','movnt','movap','movup','movhl','movlh','movhp','movlp','movmsk','shufp','unpck','xorp','andp','andnp','orp','prefetch','sfence','lfence','mfence')): return 'SSE'
    if m.startswith('j') or m in ('call','ret','retn','retf','loop','loope','loopne','jecxz'): return 'branch'
    if m.startswith(('set','cmov')): return 'cond'
    if m in ('shl','shr','sar','sal','rol','ror','rcl','rcr','shld','shrd'): return 'shift'
    if m in ('mul','imul','div','idiv'): return 'muldiv'
    if m.startswith(('movs','stos','lods','cmps','scas','rep')) and m not in ('movsx','movsd','movss'): return 'string'
    if m in ('bt','bts','btr','btc','bsf','bsr','bswap'): return 'bit'
    if m in ('cbw','cwde','cdq','cwd','movsx','movzx','cwd'): return 'extend'
    if m in ('clc','stc','cmc','cld','std','lahf','sahf','pushfd','popfd','pushf','popf'): return 'flags'
    if m in ('cpuid','rdtsc','int3','hlt','in','out','cli','sti','wbinvd','invd','rdmsr','wrmsr','nop','pause','ud2','int'): return 'system'
    return 'int'
EDGE={'int':'0, ±1, INT_MIN/MAX, 0x80/0x8000 sign bits, carry/overflow out, 8/16/32-bit forms, high-byte regs (ah..), mem/reg/imm, same reg both sides; all six flags',
 'shift':'count 0 (value and flags unchanged), 1, 31, 32+ (masked), CL form, 8/16/32-bit, CF/OF rules, sign fill (sar)',
 'muldiv':'8/16/32-bit one-operand forms, signed min/max, ÷0 and quotient overflow (#DE), divisor = eax/edx (aliasing), CF/OF on overflow',
 'extend':'sign bit set/clear, from high-byte regs, from bp/sp/si/di, 8→16, 8→32, 16→32',
 'cond':'every condition code, flags from each setter, mem destination',
 'branch':'every condition code, jumps into the middle of a block, tables, indirect targets, ret imm',
 'string':'rep with ecx 0/1/large, direction flag set, overlapping buffers, byte/word/dword',
 'bit':'bit index ≥ width (reg form masks, mem form does not), zero input for bsf/bsr (ZF, dest unchanged)',
 'flags':'each flag alone',
 'system':'what the Xbox returns (cpuid, rdtsc rate), side effects',
 'x87':'80-bit vs double, precision control (24/53/64), rounding modes, ±0, ±inf, NaN (QNaN/SNaN), denormals, stack over/underflow, fist out of range (0x80000000), fsin/fcos |x|≥2^63, fprem partial, fcom unordered (C0/C2/C3)',
 'SSE':'NaN propagation (first operand), min/max with NaN and ±0 (returns 2nd), cvt/cvtt out of range (0x80000000), MXCSR rounding and FTZ/DAZ, rcp/rsqrt 12-bit approximation, unaligned mem',
 'MMX/SSE-int':'saturation bounds, shifts ≥ width, signed/unsigned compares, emms and x87 aliasing'}
KNOWN={'movsx':'from bp/sp zero-extended (fixed on branch fix/hp1-audit, unmerged)',
 'mul':'8/16-bit result width (fixed on fix/hp1-audit); CF/OF not set (open)',
 'imul':'8/16-bit one-operand result width (fixed on fix/hp1-audit); CF/OF not set (open)',
 'div':'divisor re-read after EAX written (open); 8/16-bit forms, ÷0/#DE (open)',
 'idiv':'dividend shift UB (fixed on fix/hp1-audit); divisor aliasing, 8/16-bit, ÷0/#DE (open)',
 'shl':'count not masked (fixed on fix/hp1-audit); count 0 changes flags (open)','sal':'as shl',
 'shr':'count 0 changes flags (open)','sar':'count 0 changes flags (open)',
 'rol':'CF/OF not set; count 0 (open)','ror':'CF/OF not set; count 0 (open)',
 'shld':'16-bit count 16 case (open)','shrd':'16-bit count 16 case (open)',
 'frndint':'rounding control honoured (fixed earlier)','fistp':'rounding control honoured; out-of-range result to check','fist':'as fistp',
 'fldcw':'precision-control bits ignored (stack is double)',
 'fsin':'libm sin; |x|≥2^63 behaviour differs','fcos':'libm cos; |x|≥2^63','fsincos':'libm','fptan':'libm','fpatan':'libm atan2','fyl2x':'libm','fyl2xp1':'libm','f2xm1':'libm','fprem':'partial-remainder semantics to check','fscale':'to check','fxtract':'helper',
 'minss':'NaN/±0 operand order to check','maxss':'NaN/±0 operand order to check','minps':'as minss','maxps':'as maxss',
 'cvttss2si':'out of range: x86 0x80000000, C UB','cvtss2si':'out of range + MXCSR rounding','cvttsd2si':'out of range','cvtsd2si':'out of range',
 'rcpss':'x86 ~12-bit approximation vs exact','rsqrtss':'x86 ~12-bit approximation','rcpps':'as rcpss','rsqrtps':'as rsqrtss'}
allm=set().union(*H.values())|{m for u in U.values() for m in u if m not in NOTMN and (m in set().union(*H.values()))}
rows=[]
for m in sorted(allm, key=lambda x:(cat(x),x)):
    ports=[SHORT[r] for r in PORTS if m in H[r]]
    nt=sum(1 for f,t in tt.items() if re.search(r'(?<![a-z])'+re.escape(m)+r'(?![a-z0-9])',t))
    rows.append((cat(m),m,U['HP1'].get(m,0),U['HP2'].get(m,0),nt,','.join(ports) if len(ports)<7 else 'all 7',KNOWN.get(m,'')))
with open(OUT+'/cpu.md','w') as o:
    o.write('| Group | Instruction | HP1 sites | HP2 sites | Lifter test files naming it | Lifter has it in | Checked vs docs | Known issues | Status |\n|---|---|--:|--:|--:|---|---|---|---|\n')
    for r in rows: o.write('| %s | `%s` | %d | %d | %d | %s | no | %s | todo |\n'%r)
    o.write('\n### Edge cases to test per group\n\n| Group | Edge cases |\n|---|---|\n')
    for k,v in EDGE.items(): o.write(f'| {k} | {v} |\n')
# summary
def s(u): 
    k=[m for m in u if m in allm]; return len(k), sum(u[m] for m in k)
print('handled per port', {SHORT[r]:len(H[r]) for r in PORTS})
print('used HP1',s(U['HP1']),'HP2',s(U['HP2']))
unt1=[m for m in U['HP1'] if m in allm and not any(re.search(r'(?<![a-z])'+re.escape(m)+r'(?![a-z0-9])',t) for t in tt.values())]
unt2=[m for m in U['HP2'] if m in allm and not any(re.search(r'(?<![a-z])'+re.escape(m)+r'(?![a-z0-9])',t) for t in tt.values())]
print('HP1 used&untested',len(unt1),sum(U['HP1'][m] for m in unt1),'HP2',len(unt2),sum(U['HP2'][m] for m in unt2))
print('rows',len(rows))
