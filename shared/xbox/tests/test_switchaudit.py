# SPDX-License-Identifier: MIT
# Copyright (c) 2026 sanyokkua and contributors
"""tools/switchaudit.py: where it looks for the generated code, and what it says when there is none. The XBE reader
and capstone are stand-ins (nothing is disassembled here)."""
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STUBS = {"sigmatch.py": "def load(path):\n    return []\n\n\ndef read(secs, va, n):\n    return None\n",
         "capstone/__init__.py": "CS_ARCH_X86 = CS_MODE_32 = 0\n\n\nclass Cs:\n    def __init__(self, *args):\n"
                                 "        pass\n",
         "capstone/x86.py": "X86_OP_IMM = X86_OP_MEM = X86_OP_REG = 0\n"}
LIFTED = "void sub_00011000(void)\n{\n    MEM32(eax * 4 + 0x12000); /* switch: 3 entries */\n}\n"


class SwitchAudit(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.dir, True)
        for name, text in STUBS.items():
            self.write("tools/" + name, text)
        shutil.copy(ROOT / "tools/switchaudit.py", self.dir / "tools")
        self.write("engine/xboxrecomp/tools/disasm/output/functions.json", "[]")

    def write(self, rel, text):
        path = self.dir / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)

    def audit(self):
        env = {k: v for k, v in os.environ.items() if k not in ("RECOMP_GEN_DIR", "GAME_XBE", "PYTHONPATH")}
        return subprocess.run(["/usr/bin/python3", "-B", str(self.dir / "tools/switchaudit.py"), "gx"], env=env,
                              capture_output=True, text=True, timeout=60)

    def test_reads_the_release_builds_gen_folder(self):
        self.write("build/gen/gx/recomp_0000.c", LIFTED)
        r = self.audit()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("switchaudit: 1 switches", r.stdout)

    def test_no_switch_found_fails_with_a_message(self):
        r = self.audit()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn("no switches found in", r.stderr)


if __name__ == "__main__":
    unittest.main()
