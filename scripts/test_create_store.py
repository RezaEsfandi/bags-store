import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

from create_store import create_project

ROOT = Path(__file__).resolve().parents[1]


class CreateStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / 'source'
        self.source.mkdir()
        shutil.copytree(ROOT / 'store-presets', self.source / 'store-presets')
        (self.source / '.gitignore').write_text('.env\n.env.local\n.local/\nnode_modules/\n*.sqlite3\n')
        for relative in ('backend/.env.example', 'frontend/.env.local.example', 'admin-dashboard/.env.example'):
            path = self.source / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text('SECRET_KEY=placeholder\nDEBUG=True\nDB_ENGINE=sqlite\nSMS_PROVIDER=console\nPAYMENT_PROVIDER=demo\n')
        (self.source / 'README.md').write_text('Source snapshot\n')
        self.git('init', '-b', 'main')
        self.git('config', 'user.email', 'tests@example.test')
        self.git('config', 'user.name', 'Starter test')
        self.commit()

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.source), *args], stderr=subprocess.DEVNULL)

    def commit(self):
        self.git('add', '.')
        self.git('-c', 'commit.gpgsign=false', 'commit', '-qm', 'Test source')

    def test_generated_project_has_independent_history_and_excludes_private_files(self):
        (self.source / '.env').write_text('DO_NOT_COPY=private-source-secret')
        (self.source / 'backend/db.sqlite3').write_bytes(b'customer database')
        (self.source / 'node_modules').mkdir()
        (self.source / 'node_modules/private.txt').write_text('not source')
        target = self.root / 'bags-store'
        create_project(self.source, target, preset='bags')
        profile = json.loads((target / 'store-preset.json').read_text(encoding='utf-8'))
        self.assertEqual(profile['preset'], 'bags')
        self.assertEqual(profile['ports'], {'backend': 8200, 'storefront': 3200, 'admin': 3202})
        self.assertFalse((target / '.env').exists())
        self.assertFalse((target / 'backend/db.sqlite3').exists())
        self.assertFalse((target / 'node_modules').exists())
        self.assertNotIn('placeholder', (target / 'backend/.env').read_text())
        history = subprocess.check_output(['git', '-C', str(target), 'rev-list', '--count', 'HEAD'], text=True)
        self.assertEqual(history.strip(), '1')
        self.assertEqual(subprocess.check_output(['git', '-C', str(target), 'remote'], text=True).strip(), '')
        status = subprocess.check_output(['git', '-C', str(target), 'status', '--porcelain'], text=True)
        self.assertEqual(status, '')
        content = json.loads((target / 'backend/accounts/storefront_defaults.json').read_text(encoding='utf-8'))
        self.assertIn('کیف', content['brand']['name'])
        self.assertEqual(content, json.loads((target / 'frontend/src/content/storefront-defaults.json').read_text(encoding='utf-8')))

    def test_existing_directory_is_never_overwritten(self):
        target = self.root / 'existing'
        target.mkdir()
        (target / 'sentinel').write_text('keep')
        with self.assertRaises(FileExistsError):
            create_project(self.source, target)
        self.assertEqual((target / 'sentinel').read_text(), 'keep')

    def test_dirty_source_fails_before_creating_destination(self):
        (self.source / 'README.md').write_text('uncommitted changes')
        target = self.root / 'new'
        with self.assertRaisesRegex(ValueError, 'commit'):
            create_project(self.source, target)
        self.assertFalse(target.exists())

    def test_accidentally_tracked_secret_fails_before_export(self):
        (self.source / '.env').write_text('PRIVATE=do-not-export')
        self.git('add', '-f', '.env')
        self.git('-c', 'commit.gpgsign=false', 'commit', '-qm', 'Accidentally tracked private file')
        target = self.root / 'new'
        with self.assertRaisesRegex(ValueError, 'private'):
            create_project(self.source, target)
        self.assertFalse(target.exists())

    def test_invalid_preset_or_ports_do_not_create_a_project(self):
        for kwargs in ({'preset': '../bad'}, {'port_offset': -1}, {'port_offset': 65000}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                create_project(self.source, self.root / 'new', **kwargs)
            self.assertFalse((self.root / 'new').exists())


if __name__ == '__main__':
    unittest.main()
