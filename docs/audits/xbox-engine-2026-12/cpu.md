# CPU instructions (x86, x87, SSE, MMX)

Part of the [Xbox engine audit](README.md). One row per instruction the lifter (`engine/xboxrecomp/tools/recomp/lifter.py`)
handles, or an HP1/HP2 game uses.

- **HP1 / HP2 sites:** approximate: counted from the instruction comments in the lifted C (HP1 `main` lift, HP2 0.2.0
  lift). A count from the decoded addresses is more exact; redo it before working a row.
- **Lifter test files naming it:** HP1's lifter tests (`tools/recomp/test_*.py`, `tools/disasm/test_*.py`) that contain
  the name literally. 0 = no literal match (a test may still reach it through a shared handler); above 0 = read the
  test to see which edge cases it covers. Also handled but not in a plain name list: `jcxz`/`jecxz`, `loop*`.
- **Lifter has it in:** ports whose lifter has a handler. HP3 and HP4 spell some conditional jumps as aliases
  (`jz`, `jc`, …), which is the same handler.
- **Checked vs docs / Status:** `no` / `todo` until the row is worked ([README §5](README.md#5-how-to-work-a-row)).
- Reference: Intel SDM Vol. 2 for every row; Vol. 1 ch. 8 for x87, ch. 10–12 for SSE/MMX.

| Group | Instruction | HP1 sites | HP2 sites | Lifter test files naming it | Lifter has it in | Checked vs docs | Known issues | Status |
|---|---|--:|--:|--:|---|---|---|---|
| MMX/SSE-int | `emms` | 51 | 49 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `femms` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `movd` | 135 | 135 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `movntq` | 23 | 23 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `movq` | 931 | 947 | 1 | all 7 | no |  | todo |
| MMX/SSE-int | `packssdw` | 51 | 51 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `packsswb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `packuswb` | 76 | 76 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddb` | 3 | 3 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddd` | 129 | 129 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddsb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddsw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddusb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddusw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `paddw` | 294 | 294 | 1 | all 7 | no |  | todo |
| MMX/SSE-int | `pand` | 92 | 92 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pandn` | 16 | 16 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pavgb` | 19 | 19 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pavgw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpeqb` | 5 | 5 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpeqd` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpeqw` | 1 | 1 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpgtb` | 5 | 5 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpgtd` | 6 | 6 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pcmpgtw` | 6 | 6 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pextrw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pinsrw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pmaddwd` | 66 | 66 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pmaxsw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pminsw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pmovmskb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pmulhuw` | 0 | 0 | 0 | HP4 | no |  | todo |
| MMX/SSE-int | `pmulhw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pmullw` | 53 | 53 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `por` | 52 | 52 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psadbw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pshufw` | 22 | 6 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pslld` | 40 | 40 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psllq` | 17 | 17 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psllw` | 8 | 8 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psrad` | 104 | 104 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psraw` | 66 | 66 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psrld` | 20 | 20 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psrlq` | 18 | 18 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psrlw` | 41 | 41 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubb` | 3 | 3 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubd` | 58 | 58 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubsb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubsw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubusb` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubusw` | 0 | 0 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `psubw` | 71 | 71 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpckhbw` | 130 | 130 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpckhdq` | 18 | 10 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpckhwd` | 15 | 15 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpcklbw` | 164 | 164 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpckldq` | 27 | 19 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `punpcklwd` | 76 | 76 | 0 | all 7 | no |  | todo |
| MMX/SSE-int | `pxor` | 83 | 83 | 0 | all 7 | no |  | todo |
| SSE | `addps` | 35 | 29 | 1 | all 7 | no |  | todo |
| SSE | `addsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `addss` | 3291 | 6 | 0 | all 7 | no |  | todo |
| SSE | `andnps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `andps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `cmpeqps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `cmpleps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `cmpltps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `cmpneqps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `comisd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `comiss` | 3117 | 0 | 2 | all 7 | no |  | todo |
| SSE | `cvtpi2ps` | 12 | 16 | 1 | all 7 | no |  | todo |
| SSE | `cvtps2pi` | 12 | 12 | 0 | all 7 | no |  | todo |
| SSE | `cvtsd2si` | 0 | 0 | 0 | all 7 | no | out of range | todo |
| SSE | `cvtsd2ss` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `cvtsi2sd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `cvtsi2ss` | 906 | 1 | 0 | all 7 | no |  | todo |
| SSE | `cvtss2sd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `cvtss2si` | 4 | 4 | 0 | all 7 | no | out of range + MXCSR rounding | todo |
| SSE | `cvttps2pi` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `cvttsd2si` | 0 | 0 | 0 | all 7 | no | out of range | todo |
| SSE | `cvttss2si` | 162 | 2 | 0 | all 7 | no | returns 0x80000000 on overflow (checked by Codex 2026-12-21); confirm with golden answers | todo |
| SSE | `divps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `divsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `divss` | 340 | 0 | 0 | all 7 | no |  | todo |
| SSE | `ldmxcsr` | 0 | 0 | 0 | HP4 | no |  | todo |
| SSE | `lfence` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `lodsd` | 0 | 0 | 2 | all 7 | no |  | todo |
| SSE | `maxps` | 1 | 1 | 1 | all 7 | no | as maxss | todo |
| SSE | `maxsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `maxss` | 0 | 0 | 0 | all 7 | no | check that it selects operand two on ties and unordered inputs, as minss does | todo |
| SSE | `mfence` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `minps` | 1 | 1 | 1 | all 7 | no | as minss | todo |
| SSE | `minsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `minss` | 0 | 0 | 0 | all 7 | no | selects operand two on ties and unordered inputs, as x86 (Codex 2026-12-21); confirm with golden answers | todo |
| SSE | `movapd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `movaps` | 2002 | 114 | 2 | all 7 | no |  | todo |
| SSE | `movhlps` | 16 | 8 | 1 | all 7 | no |  | todo |
| SSE | `movhps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `movlhps` | 16 | 8 | 1 | all 7 | no |  | todo |
| SSE | `movlps` | 1 | 9 | 1 | all 7 | no |  | todo |
| SSE | `movmskps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `movntdq` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `movntpd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `movntps` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `movsd` | 95 | 61 | 3 | all 7 | no |  | todo |
| SSE | `movss` | 42249 | 22 | 2 | all 7 | no |  | todo |
| SSE | `movupd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `movups` | 57 | 44 | 1 | all 7 | no |  | todo |
| SSE | `mulps` | 45 | 37 | 1 | all 7 | no |  | todo |
| SSE | `mulsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `mulss` | 4598 | 7 | 1 | all 7 | no |  | todo |
| SSE | `orps` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `rcpps` | 0 | 0 | 0 | all 7 | no | as rcpss | todo |
| SSE | `rcpss` | 0 | 0 | 0 | all 7 | no | x86 ~12-bit approximation vs exact | todo |
| SSE | `rsqrtps` | 0 | 0 | 0 | all 7 | no | as rsqrtss | todo |
| SSE | `rsqrtss` | 0 | 0 | 0 | all 7 | no | x86 ~12-bit approximation | todo |
| SSE | `sfence` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `shufps` | 72 | 47 | 1 | all 7 | no |  | todo |
| SSE | `sqrtps` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `sqrtsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `sqrtss` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `stmxcsr` | 0 | 0 | 0 | HP4 | no |  | todo |
| SSE | `stosd` | 65 | 68 | 2 | all 7 | no |  | todo |
| SSE | `subps` | 0 | 2 | 1 | all 7 | no |  | todo |
| SSE | `subsd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `subss` | 2964 | 1 | 0 | all 7 | no |  | todo |
| SSE | `ucomisd` | 0 | 0 | 1 | all 7 | no |  | todo |
| SSE | `ucomiss` | 348 | 0 | 2 | all 7 | no |  | todo |
| SSE | `unpckhps` | 8 | 8 | 1 | all 7 | no |  | todo |
| SSE | `unpcklps` | 8 | 8 | 1 | all 7 | no |  | todo |
| SSE | `xorpd` | 0 | 0 | 0 | all 7 | no |  | todo |
| SSE | `xorps` | 2379 | 1 | 1 | all 7 | no |  | todo |
| bit | `bsf` | 0 | 0 | 1 | all 7 | no |  | todo |
| bit | `bsr` | 0 | 0 | 1 | all 7 | no |  | todo |
| bit | `bswap` | 2 | 2 | 0 | all 7 | no |  | todo |
| bit | `bt` | 0 | 0 | 2 | all 7 | no |  | todo |
| bit | `btc` | 0 | 0 | 1 | all 7 | no |  | todo |
| bit | `btr` | 0 | 0 | 1 | all 7 | no |  | todo |
| bit | `bts` | 0 | 0 | 2 | all 7 | no |  | todo |
| branch | `call` | 39498 | 27169 | 34 | all 7 | no |  | todo |
| branch | `ja` | 0 | 0 | 8 | all 7 | no |  | todo |
| branch | `jae` | 0 | 0 | 8 | all 7 | no |  | todo |
| branch | `jb` | 0 | 0 | 10 | all 7 | no |  | todo |
| branch | `jbe` | 0 | 0 | 4 | all 7 | no |  | todo |
| branch | `jc` | 0 | 0 | 1 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `je` | 0 | 0 | 15 | all 7 | no |  | todo |
| branch | `jg` | 0 | 0 | 2 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jge` | 0 | 0 | 7 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jl` | 0 | 0 | 4 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jle` | 0 | 0 | 2 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jmp` | 0 | 0 | 23 | all 7 | no |  | todo |
| branch | `jna` | 0 | 0 | 1 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnae` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnb` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnbe` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnc` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jne` | 0 | 0 | 13 | all 7 | no |  | todo |
| branch | `jng` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnge` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnl` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnle` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jnp` | 0 | 0 | 3 | all 7 | no |  | todo |
| branch | `jnz` | 0 | 0 | 2 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jp` | 0 | 0 | 4 | all 7 | no |  | todo |
| branch | `jpe` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jpo` | 0 | 0 | 0 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `jz` | 0 | 0 | 6 | all 7 (HP3/HP4 by this name; newer lifters by a shared condition-code handler) | no |  | todo |
| branch | `ret` | 8191 | 10460 | 40 | all 7 | no |  | todo |
| branch | `retf` | 0 | 0 | 0 | all 7 | no |  | todo |
| branch | `retn` | 0 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmova` | 4 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovae` | 0 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovb` | 2 | 0 | 1 | all 7 | no |  | todo |
| cond | `cmovbe` | 0 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmove` | 15 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovg` | 7 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovge` | 1 | 0 | 1 | all 7 | no |  | todo |
| cond | `cmovl` | 3 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovle` | 1 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovne` | 7 | 0 | 1 | all 7 | no |  | todo |
| cond | `cmovns` | 0 | 0 | 0 | all 7 | no |  | todo |
| cond | `cmovs` | 0 | 0 | 0 | all 7 | no |  | todo |
| cond | `seta` | 2 | 3 | 2 | all 7 | no |  | todo |
| cond | `setae` | 0 | 0 | 2 | all 7 | no |  | todo |
| cond | `setb` | 0 | 2 | 4 | all 7 | no |  | todo |
| cond | `setbe` | 0 | 0 | 2 | all 7 | no |  | todo |
| cond | `sete` | 92 | 133 | 3 | all 7 | no |  | todo |
| cond | `setg` | 3 | 8 | 2 | all 7 | no |  | todo |
| cond | `setge` | 6 | 10 | 2 | all 7 | no |  | todo |
| cond | `setl` | 7 | 15 | 3 | all 7 | no |  | todo |
| cond | `setle` | 3 | 4 | 2 | all 7 | no |  | todo |
| cond | `setne` | 102 | 121 | 2 | all 7 | no |  | todo |
| cond | `setns` | 0 | 0 | 1 | all 7 | no |  | todo |
| cond | `sets` | 1 | 0 | 14 | all 7 | no |  | todo |
| extend | `cbw` | 0 | 0 | 0 | all 7 | no |  | todo |
| extend | `cdq` | 157 | 161 | 0 | all 7 | no |  | todo |
| extend | `cwde` | 0 | 1 | 0 | all 7 | no |  | todo |
| extend | `movsx` | 0 | 0 | 0 | all 7 | no | `movsx r32, bp/sp` now sign-extends (4 HP1 sites); other sources unchecked | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| extend | `movzx` | 0 | 0 | 3 | all 7 | no |  | todo |
| flags | `clc` | 0 | 0 | 2 | all 7 | no |  | todo |
| flags | `cld` | 2 | 5 | 1 | all 7 | no |  | todo |
| flags | `cmc` | 0 | 0 | 0 | all 7 | no |  | todo |
| flags | `lahf` | 374 | 0 | 3 | all 7 | no |  | todo |
| flags | `sahf` | 18 | 18 | 3 | all 7 | no |  | todo |
| flags | `stc` | 0 | 0 | 1 | all 7 | no |  | todo |
| flags | `std` | 0 | 0 | 2 | all 7 | no |  | todo |
| int | `adc` | 122 | 94 | 10 | all 7 | no |  | todo |
| int | `add` | 49384 | 45218 | 19 | all 7 | no |  | todo |
| int | `and` | 3697 | 5026 | 92 | all 7 | no |  | todo |
| int | `cmp` | 26505 | 27079 | 25 | all 7 | no |  | todo |
| int | `cmpxchg` | 1 | 1 | 1 | all 7 | no |  | todo |
| int | `dec` | 2917 | 2319 | 8 | all 7 | no |  | todo |
| int | `inc` | 5103 | 3023 | 13 | all 7 | no |  | todo |
| int | `lea` | 0 | 0 | 6 | all 7 | no |  | todo |
| int | `leave` | 405 | 357 | 9 | all 7 | no |  | todo |
| int | `mov` | 1 | 1 | 34 | all 7 | no |  | todo |
| int | `movdqa` | 0 | 0 | 0 | HP4 | no |  | todo |
| int | `movdqu` | 0 | 0 | 0 | HP4 | no |  | todo |
| int | `neg` | 255 | 247 | 5 | all 7 | no |  | todo |
| int | `not` | 0 | 0 | 95 | all 7 | no |  | todo |
| int | `or` | 1914 | 4693 | 51 | all 7 | no |  | todo |
| int | `pop` | 57 | 0 | 22 | all 7 | no |  | todo |
| int | `popad` | 0 | 0 | 1 | all 7 | no |  | todo |
| int | `popal` | 100 | 3 | 1 | all 7 | no |  | todo |
| int | `push` | 0 | 0 | 24 | all 7 | no |  | todo |
| int | `pushad` | 0 | 0 | 1 | all 7 | no |  | todo |
| int | `pushal` | 0 | 1 | 1 | all 7 | no |  | todo |
| int | `sbb` | 492 | 548 | 8 | all 7 | no |  | todo |
| int | `sub` | 7452 | 7126 | 52 | all 7 | no |  | todo |
| int | `test` | 2278 | 7471 | 101 | all 7 | no |  | todo |
| int | `wait` | 49 | 51 | 3 | all 7 | no |  | todo |
| int | `xadd` | 0 | 0 | 2 | all 7 | no |  | todo |
| int | `xchg` | 0 | 0 | 1 | all 7 | no |  | todo |
| int | `xlat` | 0 | 0 | 1 | all 7 | no |  | todo |
| int | `xlatb` | 3 | 3 | 2 | all 7 | no |  | todo |
| int | `xor` | 12421 | 12720 | 15 | all 7 | no |  | todo |
| muldiv | `div` | 91 | 0 | 2 | all 7 | no | divisor read once before EAX is written; 8/16-bit forms divide AX / DX:AX; #DE (zero divisor, quotient overflow) calls `recomp_div_fault` (logged per site) and goes on with quotient 0, not delivered to the guest (open); not run on real x86 (no golden answers yet) | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical; HP1 has no divisor EAX/EDX or narrow form, so no result changed) |
| muldiv | `idiv` | 118 | 0 | 0 | all 7 | no | as `div`; the dividend shift of a negative value no longer undefined; #DE not delivered (open) | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| muldiv | `imul` | 34 | 0 | 1 | all 7 | no | one-operand 8/16-bit forms write AX / DX:AX; CF = OF at every width, computed only where a path reads the flags; `imul r, r/m` multiplies unsigned; HP1's 34-35 sites are data decoded as code (the fix was not exercised by a replay) | fixed 2026-12-21 (unit tests, UBSan sweeps; replay identical) |
| muldiv | `mul` | 0 | 0 | 2 | all 7 | no | as `imul`: result width and CF = OF | fixed 2026-12-21 (unit tests, UBSan sweeps; replay identical) |
| shift | `rcl` | 0 | 0 | 1 | all 7 | no |  | todo |
| shift | `rcr` | 8 | 8 | 1 | all 7 | no |  | todo |
| shift | `rol` | 0 | 0 | 2 | all 7 | no | count masked to 5 bits; a masked count of 0 leaves value and flags alone; CF set only where read; OF, PF not set (open); HP1 has 0 sites | fixed 2026-12-21 (unit tests, UBSan sweeps; no HP1 site) |
| shift | `ror` | 0 | 0 | 3 | all 7 | no | as `rol` | fixed 2026-12-21 (unit tests, UBSan sweeps; no HP1 site) |
| shift | `sal` | 0 | 0 | 0 | all 7 | no | as `shl` | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| shift | `sar` | 188 | 444 | 7 | all 7 | no | as `shl` | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| shift | `shl` | 0 | 0 | 7 | all 7 | no | count masked to 5 bits; a masked count of 0 changes neither value nor flags (a register count is guarded: 185 HP1 guards); narrow `shl` unsigned; open: one site where a register count is 0 at run time and a later branch reads the shift's form, no PF, no one-bit OF | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| shift | `shld` | 8 | 8 | 1 | all 7 | no | 16-bit form takes a count of 16; zero count guarded; CF not produced (open) | fixed 2026-12-21 (unit tests, UBSan sweeps) except CF (open) |
| shift | `shr` | 0 | 0 | 5 | all 7 | no | as `shl` | fixed 2026-12-21 (unit tests (UBSan sweeps), replay identical) |
| shift | `shrd` | 12 | 6 | 1 | all 7 | no | as `shld` | fixed 2026-12-21 (unit tests, UBSan sweeps) except CF (open) |
| string | `lodsb` | 0 | 0 | 0 | all 7 | no |  | todo |
| string | `lodsw` | 0 | 0 | 0 | all 7 | no |  | todo |
| string | `movsb` | 9 | 1 | 2 | all 7 | no |  | todo |
| string | `movsw` | 15 | 5 | 1 | all 7 | no |  | todo |
| string | `stosb` | 14 | 6 | 0 | all 7 | no |  | todo |
| string | `stosw` | 16 | 7 | 1 | all 7 | no |  | todo |
| system | `cpuid` | 0 | 0 | 2 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| system | `int` | 1 | 1 | 33 | all 7 | no |  | todo |
| system | `int3` | 0 | 0 | 6 | all 7 | no |  | todo |
| system | `nop` | 1371 | 748 | 16 | all 7 | no |  | todo |
| system | `rdtsc` | 2 | 6 | 1 | all 7 | no |  | todo |
| x87 | `f2xm1` | 4 | 6 | 0 | all 7 | no | libm | todo |
| x87 | `fabs` | 20 | 127 | 1 | all 7 | no |  | todo |
| x87 | `fadd` | 1490 | 3334 | 1 | all 7 | no |  | todo |
| x87 | `faddp` | 199 | 2094 | 2 | all 7 | no |  | todo |
| x87 | `fchs` | 91 | 484 | 0 | all 7 | no |  | todo |
| x87 | `fcmovb` | 0 | 0 | 3 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovbe` | 0 | 0 | 1 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmove` | 0 | 0 | 2 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovnb` | 0 | 0 | 2 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovnbe` | 0 | 0 | 2 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovne` | 0 | 0 | 0 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovnu` | 0 | 0 | 0 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcmovu` | 0 | 0 | 0 | HP1,HP2,NFSU,NFSU2,FO | no |  | todo |
| x87 | `fcom` | 29 | 706 | 1 | all 7 | no |  | todo |
| x87 | `fcomi` | 0 | 0 | 2 | all 7 | no |  | todo |
| x87 | `fcomip` | 0 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fcomp` | 73 | 2504 | 2 | all 7 | no |  | todo |
| x87 | `fcompi` | 1372 | 0 | 0 | all 7 | no |  | todo |
| x87 | `fcompp` | 4 | 53 | 1 | all 7 | no |  | todo |
| x87 | `fcos` | 4 | 238 | 1 | all 7 | no | libm cos; |x|≥2^63 | todo |
| x87 | `fdiv` | 91 | 164 | 3 | all 7 | no |  | todo |
| x87 | `fdivp` | 50 | 40 | 0 | all 7 | no |  | todo |
| x87 | `fdivr` | 37 | 97 | 1 | all 7 | no |  | todo |
| x87 | `fdivrp` | 5 | 6 | 2 | all 7 | no |  | todo |
| x87 | `fiadd` | 1 | 1 | 0 | all 7 | no |  | todo |
| x87 | `fidiv` | 7 | 21 | 1 | all 7 | no |  | todo |
| x87 | `fidivr` | 0 | 0 | 0 | all 7 | no |  | todo |
| x87 | `fild` | 479 | 706 | 1 | all 7 | no |  | todo |
| x87 | `fimul` | 9 | 15 | 0 | all 7 | no |  | todo |
| x87 | `fist` | 0 | 0 | 3 | all 7 | no | as fistp | todo |
| x87 | `fistp` | 59 | 4 | 2 | all 7 | no | rounding control honoured; returns integer-indefinite on overflow (Codex 2026-12-21); confirm with golden answers | todo |
| x87 | `fisub` | 0 | 7 | 0 | all 7 | no |  | todo |
| x87 | `fisubr` | 0 | 4 | 1 | all 7 | no |  | todo |
| x87 | `fld` | 2943 | 12271 | 2 | all 7 | no |  | todo |
| x87 | `fld1` | 65 | 32 | 1 | all 7 | no |  | todo |
| x87 | `fldcw` | 29 | 13 | 2 | all 7 | no | precision-control bits ignored (stack is double) | todo |
| x87 | `fldl2e` | 2 | 3 | 0 | all 7 | no |  | todo |
| x87 | `fldl2t` | 0 | 0 | 0 | all 7 | no |  | todo |
| x87 | `fldlg2` | 4 | 1 | 0 | all 7 | no |  | todo |
| x87 | `fldln2` | 1 | 1 | 0 | all 7 | no |  | todo |
| x87 | `fldpi` | 2 | 2 | 0 | all 7 | no |  | todo |
| x87 | `fldz` | 51 | 34 | 0 | all 7 | no |  | todo |
| x87 | `fmul` | 2491 | 6121 | 2 | all 7 | no |  | todo |
| x87 | `fmulp` | 48 | 74 | 1 | all 7 | no |  | todo |
| x87 | `fnstcw` | 11 | 10 | 2 | all 7 | no |  | todo |
| x87 | `fnstsw` | 166 | 3278 | 4 | all 7 | no |  | todo |
| x87 | `fpatan` | 8 | 64 | 1 | all 7 | no | libm atan2 | todo |
| x87 | `fprem` | 1 | 1 | 1 | all 7 | no | partial-remainder semantics to check | todo |
| x87 | `fprem1` | 0 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fptan` | 1 | 20 | 1 | all 7 | no | libm | todo |
| x87 | `frndint` | 9 | 11 | 2 | all 7 | no | rounding control honoured (fixed earlier) | todo |
| x87 | `fscale` | 9 | 9 | 1 | all 7 | no | to check | todo |
| x87 | `fsin` | 7 | 290 | 1 | all 7 | no | libm sin; |x|≥2^63 behaviour differs | todo |
| x87 | `fsincos` | 1 | 1 | 0 | all 7 | no | libm | todo |
| x87 | `fsqrt` | 9 | 240 | 0 | all 7 | no |  | todo |
| x87 | `fst` | 234 | 920 | 3 | all 7 | no |  | todo |
| x87 | `fstp` | 4758 | 8593 | 4 | all 7 | no |  | todo |
| x87 | `fsub` | 559 | 2725 | 2 | all 7 | no |  | todo |
| x87 | `fsubp` | 119 | 232 | 1 | all 7 | no |  | todo |
| x87 | `fsubr` | 106 | 447 | 2 | all 7 | no |  | todo |
| x87 | `fsubrp` | 1 | 5 | 1 | all 7 | no |  | todo |
| x87 | `ftst` | 5 | 5 | 1 | all 7 | no |  | todo |
| x87 | `fucom` | 0 | 0 | 0 | all 7 | no |  | todo |
| x87 | `fucomi` | 0 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fucomip` | 0 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fucomp` | 0 | 0 | 0 | all 7 | no |  | todo |
| x87 | `fucompi` | 27 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fucompp` | 44 | 0 | 1 | all 7 | no |  | todo |
| x87 | `fxam` | 3 | 3 | 2 | all 7 | no |  | todo |
| x87 | `fxch` | 292 | 453 | 1 | all 7 | no |  | todo |
| x87 | `fxtract` | 0 | 0 | 1 | HP1,HP2,NFSU,NFSU2,FO | no | helper | todo |
| x87 | `fyl2x` | 7 | 4 | 1 | all 7 | no | libm | todo |
| x87 | `fyl2xp1` | 0 | 0 | 0 | all 7 | no | libm | todo |

### Edge cases to test per group

| Group | Edge cases |
|---|---|
| int | 0, ±1, INT_MIN/MAX, 0x80/0x8000 sign bits, carry/overflow out, 8/16/32-bit forms, high-byte regs (ah..), mem/reg/imm, same reg both sides; all six flags |
| shift | count 0 (value and flags unchanged), 1, 31, 32+ (masked), CL form, 8/16/32-bit, CF/OF rules, sign fill (sar) |
| muldiv | 8/16/32-bit one-operand forms, signed min/max, ÷0 and quotient overflow (#DE), divisor = eax/edx (aliasing), CF/OF on overflow |
| extend | sign bit set/clear, from high-byte regs, from bp/sp/si/di, 8→16, 8→32, 16→32 |
| cond | every condition code, flags from each setter, mem destination |
| branch | every condition code, jumps into the middle of a block, tables, indirect targets, ret imm |
| string | rep with ecx 0/1/large, direction flag set, overlapping buffers, byte/word/dword |
| bit | bit index ≥ width (reg form masks, mem form does not), zero input for bsf/bsr (ZF, dest unchanged) |
| flags | each flag alone |
| system | what the Xbox returns (cpuid, rdtsc rate), side effects |
| x87 | 80-bit vs double, precision control (24/53/64), rounding modes, ±0, ±inf, NaN (QNaN/SNaN), denormals, stack over/underflow, fist out of range (0x80000000), fsin/fcos |x|≥2^63, fprem partial, fcom unordered (C0/C2/C3) |
| SSE | NaN propagation (first operand), min/max with NaN and ±0 (returns 2nd), cvt/cvtt out of range (0x80000000), MXCSR rounding and FTZ/DAZ, rcp/rsqrt 12-bit approximation, unaligned mem |
| MMX/SSE-int | saturation bounds, shifts ≥ width, signed/unsigned compares, emms and x87 aliasing |
