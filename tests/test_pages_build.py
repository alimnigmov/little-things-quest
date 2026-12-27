import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('build_site',ROOT/'scripts/build_site.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PagesBuildTests(unittest.TestCase):
    def test_artifact_contains_only_public_allowlist(self):
        with tempfile.TemporaryDirectory() as folder:
            output=module.build(Path(folder)/'site')
            self.assertEqual({p.name for p in output.iterdir()},set(module.FILES)|{'.nojekyll'})
            self.assertFalse((output/'private').exists())
            self.assertFalse((output/'results').exists())
            self.assertFalse((output/'server.py').exists())

    def test_refuses_nonempty_output_with_unexpected_files(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)
            (path/'answers.json').write_text('{}')
            with self.assertRaises(ValueError):module.build(path)
            self.assertTrue((path/'answers.json').is_file())

    def test_secret_keys_rejected(self):
        for key in ('sb_secret_example_key_that_must_never_publish','not-a-public-key'):
            with self.subTest(key=key),self.assertRaises(ValueError):
                module.validate_config('supabaseUrl: "https://example.supabase.co", publishableKey: "'+key+'"')

    def test_project_pages_assets_are_relative(self):
        import re
        for name in ('index.html','admin.html'):
            html=(ROOT/'public'/name).read_text('utf-8')
            self.assertFalse(re.search(r'(?:src|href)="/(?!/)',html),name)
            self.assertIn('./backend.js',html)

    def test_design_and_questions_unchanged(self):
        import hashlib
        expected={'styles.css':'b0a7846a8a1a73946490055f7bb96230999c3ef0e68ca4a290446329c910f454',
                  'questions.json':'ba602d0675f8c86cd61dbfae85752bf87e0a42f724c4e84af4cd1adc1fa49ded',
                  'favicon.svg':'c8ac0afdd458b932f47a4d8530d518e3145f880f610e8ab7ebd2aa25f9904bda'}
        for name,digest in expected.items():
            self.assertEqual(hashlib.sha256((ROOT/'public'/name).read_bytes()).hexdigest(),digest,name)
        self.assertEqual(len(json.loads((ROOT/'public/questions.json').read_text('utf-8'))),12)
