#!/usr/bin/python3
# SPDX-License-Identifier: MIT
"""kit_sync.py (check, pull) and the port's own kit_check.py, on small throwaway repos.   python3 -IB tests/test_kit_sync.py"""
import json, os, shutil, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SYNC = os.path.join(ROOT, 'tools', 'kit_sync.py')
CHECK = os.path.join(ROOT, 'shared', 'common', 'tools', 'kit_check.py')


def git(repo, *args):
    return subprocess.run(['git', '-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', *args],
                          check=True, capture_output=True, text=True).stdout


def write(repo, path, text='x\n', mode=0o644):
    p = os.path.join(repo, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w') as f:
        f.write(text)
    os.chmod(p, mode)


def read(repo, path):
    with open(os.path.join(repo, path)) as f:
        return f.read()


def commit(repo, msg='c'):
    git(repo, 'add', '-A')
    git(repo, 'commit', '-qm', msg)
    return git(repo, 'rev-parse', 'HEAD').strip()


class KitSync(unittest.TestCase):
    def setUp(self):
        self.tmp = os.path.realpath(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp)
        self.kit, self.port = os.path.join(self.tmp, 'kit'), os.path.join(self.tmp, 'port')
        for r in (self.kit, self.port):
            os.mkdir(r)
            git(r, 'init', '-q', '-b', 'main')
        os.makedirs(os.path.join(self.kit, 'tools'))
        shutil.copy(SYNC, os.path.join(self.kit, 'tools'))
        os.makedirs(os.path.join(self.kit, 'shared/common/tools'))
        shutil.copy(CHECK, os.path.join(self.kit, 'shared/common/tools'))
        write(self.kit, 'shared/owned.txt', '# game-owned\ninstaller/installer.json\n')
        write(self.kit, 'shared/common/overlay/a.c', 'a1\n')
        write(self.kit, 'shared/common/tools/run.sh', '#!/bin/sh\n', 0o755)
        write(self.kit, 'shared/xbox/engine/e.c', 'e1\n')
        write(self.kit, 'shared/vulkan/overlay/vk.c', 'v1\n')
        self.stamp = commit(self.kit)
        write(self.port, 'README.md', 'port\n')
        write(self.port, 'installer/installer.json', '{"own": 1}\n')
        write(self.port, '.gitignore', 'build/\n*.xbe\n')
        commit(self.port)

    def run_py(self, script, *args):
        r = subprocess.run(['/usr/bin/python3', '-IB', script, *args], capture_output=True, text=True)
        return r.returncode, r.stdout + r.stderr

    def sync(self, *args):
        return self.run_py(os.path.join(self.kit, 'tools/kit_sync.py'), *args)

    def pull(self, *extra, ok=True):
        rc, out = self.sync('pull', self.port, '--layers', 'common,xbox', *extra)
        self.assertEqual(rc == 0, ok, out)
        return out

    def self_check(self):
        return self.run_py(os.path.join(self.port, 'tools/kit_check.py'))

    def pulled(self):
        self.pull()
        commit(self.port, 'pull')

    def test_pull_then_check_clean(self):
        self.pulled()
        rc, out = self.sync('check', self.port)
        self.assertEqual(rc, 0, out)
        lock = json.loads(read(self.port, 'kit.lock'))
        self.assertEqual(lock['kit_commit'], self.stamp)
        self.assertEqual(lock['layers'], ['common', 'xbox'])
        self.assertFalse(os.path.exists(os.path.join(self.port, 'overlay/vk.c')))
        self.assertTrue(os.access(os.path.join(self.port, 'tools/run.sh'), os.X_OK))
        self.assertEqual(read(self.port, 'installer/installer.json'), '{"own": 1}\n')

    def test_second_pull_changes_nothing(self):
        self.pulled()
        self.pull()
        self.assertEqual(git(self.port, 'status', '--porcelain'), '')

    def test_doc_commit_in_kit_keeps_the_stamp(self):
        self.pulled()
        write(self.kit, 'docs/x.md')
        commit(self.kit)
        self.assertEqual(self.sync('check', self.port)[0], 0)

    def test_a_link_to_another_layers_file_gives_the_file(self):
        write(self.kit, 'shared/xbox/mac/disc.py', 'd1\n')
        os.makedirs(os.path.join(self.kit, 'shared/xbox360/mac'))
        link = os.path.join(self.kit, 'shared/xbox360/mac/disc.py')
        os.symlink('../../xbox/mac/disc.py', link)
        commit(self.kit)
        rc, out = self.sync('pull', self.port, '--layers', 'common,xbox360')
        self.assertEqual(rc, 0, out)
        commit(self.port)
        self.assertFalse(os.path.islink(os.path.join(self.port, 'mac/disc.py')))
        self.assertEqual(read(self.port, 'mac/disc.py'), 'd1\n')
        self.assertEqual((self.sync('check', self.port)[0], self.self_check()[0]), (0, 0))
        write(self.kit, 'shared/xbox/mac/disc.py', 'd2\n')
        commit(self.kit)
        self.assertEqual(self.sync('check', self.port)[0], 1)
        os.remove(link)
        os.symlink('/etc/hosts', link)
        commit(self.kit)
        rc, out = self.sync('pull', self.port)
        self.assertEqual(rc, 2, out)
        self.assertIn('a link', out)

    def test_changed_file_fails(self):
        self.pulled()
        write(self.port, 'engine/e.c', 'mine\n')
        for rc, out in (self.sync('check', self.port), self.self_check()):     # not committed
            self.assertEqual(rc, 1)
            self.assertIn('engine/e.c', out)
        commit(self.port)
        for rc, out in (self.sync('check', self.port), self.self_check()):     # committed
            self.assertEqual(rc, 1)
            self.assertIn('engine/e.c', out)

    def test_missing_file_fails(self):
        self.pulled()
        git(self.port, 'rm', '-q', 'engine/e.c')
        self.assertEqual(self.sync('check', self.port)[0], 1)
        self.assertEqual(self.self_check()[0], 1)

    def test_extra_file_fails(self):
        self.pulled()
        write(self.port, 'engine/new.c')
        for rc, out in (self.sync('check', self.port), self.self_check()):
            self.assertEqual(rc, 1)
            self.assertIn('engine/new.c', out)

    def test_owned_file_ignored(self):
        self.pulled()
        write(self.port, 'installer/installer.json', '{"own": 2}\n')
        write(self.port, 'games/mygame/hooks.c')
        self.assertEqual(self.sync('check', self.port)[0], 0)
        self.assertEqual(self.self_check()[0], 0)

    def test_folders_a_missing_layer_would_fill_are_the_ports(self):
        """A port without the xbox layer has its own engine/ and tools/; the kit's files there are still checked."""
        write(self.kit, 'shared/owned.txt', 'installer/installer.json\n!xbox engine/*\n!xbox tools/*\n')
        commit(self.kit)
        write(self.port, 'engine/own.c')
        write(self.port, 'tools/own.sh')
        commit(self.port)
        rc, out = self.sync('pull', self.port, '--layers', 'common')
        self.assertEqual(rc, 0, out)
        commit(self.port)
        self.assertEqual((self.sync('check', self.port)[0], self.self_check()[0]), (0, 0))
        self.assertTrue(os.path.exists(os.path.join(self.port, 'engine/own.c')))
        write(self.port, 'tools/run.sh', 'mine\n', 0o755)
        self.assertEqual((self.sync('check', self.port)[0], self.self_check()[0]), (1, 1))
        git(self.port, 'checkout', '-q', '.')
        self.pull(ok=False)                                     # with the xbox layer these files are extra

    def test_pc_layer_beside_the_ports_own_engine(self):
        """A PC port has the kit's engine/pc/ and tools/recomp/ and its own files next to them."""
        write(self.kit, 'shared/owned.txt', 'installer/installer.json\n!xbox engine/*\n!xbox tools/*\n')
        write(self.kit, 'shared/pc/engine/pc/pc.h', 'p1\n')
        write(self.kit, 'shared/pc/tools/recomp/lift.py', 'l1\n')
        commit(self.kit)
        write(self.port, 'tools/own.sh')
        commit(self.port)
        rc, out = self.sync('pull', self.port, '--layers', 'common,pc')
        self.assertEqual(rc, 0, out)
        commit(self.port)
        self.assertEqual(read(self.port, 'engine/pc/pc.h') + read(self.port, 'tools/recomp/lift.py'), 'p1\nl1\n')
        self.assertTrue(os.path.exists(os.path.join(self.port, 'tools/own.sh')))
        self.assertEqual(self.self_check()[0], 0)
        write(self.port, 'engine/pc/pc.h', 'edited\n')
        self.assertEqual((self.sync('check', self.port)[0], self.self_check()[0]), (1, 1))

    def test_the_kits_files_in_a_ports_own_folder_stay_the_kits(self):
        """Without the xbox layer tools/ is the port's, but the common layer's files in it are not."""
        write(self.kit, 'shared/owned.txt', 'installer/installer.json\n!xbox tools/*\n')
        commit(self.kit)
        self.assertEqual(self.sync('pull', self.port, '--layers', 'common')[0], 0)
        commit(self.port)
        write(self.port, 'tools/run.sh', 'my edit\n', 0o755)
        self.assertEqual(self.sync('pull', self.port)[0], 2)     # an uncommitted edit is never overwritten
        git(self.port, 'checkout', '-q', '.')
        git(self.kit, 'rm', '-q', 'shared/common/tools/run.sh')
        commit(self.kit)
        self.assertEqual(self.sync('pull', self.port)[0], 0)
        self.assertFalse(os.path.exists(os.path.join(self.port, 'tools/run.sh')))
        self.assertEqual(self.sync('pull', self.port, '--layers', 'vulkan')[0], 2)   # the check itself is in common

    def test_a_lock_that_is_not_the_staged_one_fails(self):
        self.pull()
        commit(self.port)
        with open(os.path.join(self.port, 'kit.lock'), 'a') as f:
            f.write('\n')
        self.assertEqual((self.sync('check', self.port)[0], self.self_check()[0]), (1, 1))
        git(self.port, 'checkout', '-q', '.')
        git(self.port, 'rm', '-q', '--cached', 'kit.lock')
        self.assertEqual(self.self_check()[0], 1)

    def test_mode_change_fails(self):
        self.pulled()
        os.chmod(os.path.join(self.port, 'tools/run.sh'), 0o644)
        self.assertEqual(self.sync('check', self.port)[0], 1)
        self.assertEqual(self.self_check()[0], 1)

    def test_deleted_in_kit_is_removed_in_port(self):
        self.pulled()
        git(self.kit, 'rm', '-q', 'shared/xbox/engine/e.c')
        write(self.kit, 'shared/xbox/engine/f.c', 'f\n')
        commit(self.kit)
        self.assertEqual(self.sync('check', self.port)[0], 1)
        self.pull()
        self.assertFalse(os.path.exists(os.path.join(self.port, 'engine/e.c')))
        self.assertEqual(self.sync('check', self.port)[0], 0)

    def test_port_only_file_stops_the_pull(self):
        write(self.port, 'engine/hooks_of_the_game.c', 'mine\n')
        commit(self.port)
        out = self.pull(ok=False)
        self.assertIn('engine/hooks_of_the_game.c', out)
        self.assertFalse(os.path.exists(os.path.join(self.port, 'engine/e.c')))
        self.pull('--remove-extra')
        self.assertFalse(os.path.exists(os.path.join(self.port, 'engine/hooks_of_the_game.c')))

    def test_dirty_shared_refused(self):
        write(self.kit, 'shared/common/overlay/a.c', 'a2\n')
        self.assertIn('kit', self.pull(ok=False))
        git(self.kit, 'checkout', '-q', '.')
        self.pulled()
        write(self.port, 'overlay/a.c', 'mine\n')
        self.pull(ok=False)
        self.assertEqual(read(self.port, 'overlay/a.c'), 'mine\n')

    def test_untracked_build_output_not_copied(self):
        write(self.kit, '.gitignore', '.build/\n')
        commit(self.kit)
        write(self.kit, 'shared/common/overlay/.build/o.o')
        self.pull()
        self.assertFalse(os.path.exists(os.path.join(self.port, 'overlay/.build')))

    def test_ignored_file_in_the_way_is_kept(self):
        write(self.kit, 'shared/xbox/engine/t.xbe', 'synthetic\n')
        commit(self.kit)
        write(self.port, 'engine/t.xbe', 'a player file\n')
        self.assertIn('engine/t.xbe', self.pull(ok=False))
        self.assertEqual(read(self.port, 'engine/t.xbe'), 'a player file\n')
        self.assertFalse(os.path.exists(os.path.join(self.port, 'overlay/a.c')))

    def test_kit_file_the_port_ignores_is_tracked(self):
        write(self.kit, 'shared/xbox/engine/t.xbe', 'synthetic\n')
        commit(self.kit)
        self.pulled()
        self.assertIn('engine/t.xbe', git(self.port, 'ls-files'))
        self.assertEqual(self.self_check()[0], 0)

    def test_link_in_the_port_refused(self):
        os.mkdir(os.path.join(self.tmp, 'else'))
        os.symlink(os.path.join(self.tmp, 'else'), os.path.join(self.port, 'overlay'))
        commit(self.port)
        self.pull(ok=False)
        self.assertEqual(os.listdir(os.path.join(self.tmp, 'else')), [])

    def test_same_path_in_two_layers_refused(self):
        write(self.kit, 'shared/xbox/overlay/a.c')
        commit(self.kit)
        self.assertIn('overlay/a.c', self.pull(ok=False))

    def test_owned_path_in_a_layer_refused(self):
        write(self.kit, 'shared/common/installer/installer.json')
        commit(self.kit)
        self.assertIn('installer/installer.json', self.pull(ok=False))

    def test_file_outside_the_shared_folders_refused(self):
        write(self.kit, 'shared/common/README.md')
        commit(self.kit)
        self.assertIn('README.md', self.pull(ok=False))

    def test_unknown_layer_refused(self):
        rc, out = self.sync('pull', self.port, '--layers', 'common,ps9')
        self.assertNotEqual(rc, 0)
        self.assertIn('ps9', out)

    def test_kit_check_without_kit(self):
        self.pulled()
        shutil.move(self.kit, self.kit + '-gone')
        self.assertEqual(self.self_check()[0], 0)

    def test_kit_check_without_lock_fails(self):
        self.pulled()
        git(self.port, 'rm', '-q', 'kit.lock')
        rc, out = self.self_check()
        self.assertEqual(rc, 1)
        self.assertIn('kit.lock', out)

    def test_edited_lock_is_found_by_the_kit(self):
        self.pulled()
        write(self.port, 'engine/e.c', 'mine\n')
        commit(self.port)
        lock = json.loads(read(self.port, 'kit.lock'))
        lock['files']['engine/e.c'][1] = git(self.port, 'rev-parse', 'HEAD:engine/e.c').strip()
        write(self.port, 'kit.lock', json.dumps(lock))
        commit(self.port)
        self.assertEqual(self.self_check()[0], 0)
        self.assertEqual(self.sync('check', self.port)[0], 1)

    def test_check_several_ports(self):
        self.pulled()
        two = os.path.join(self.tmp, 'two')
        shutil.copytree(self.port, two, symlinks=True)
        write(two, 'engine/e.c', 'mine\n')
        rc, out = self.sync('check', self.port, two)
        self.assertEqual(rc, 1)
        self.assertIn('port: clean', out)


if __name__ == '__main__':
    unittest.main()
