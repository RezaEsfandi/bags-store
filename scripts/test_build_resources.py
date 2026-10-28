import shutil
import sys
from pathlib import Path
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import production
import verify_production


class BuildResourceTests(unittest.TestCase):
    def test_low_workspace_space_refuses_build_before_invoking_docker(self):
        usage = shutil._ntuple_diskusage(total=20 * 1024**3, used=19 * 1024**3, free=1024**3)
        with patch.object(production.shutil, 'disk_usage', return_value=usage), patch.object(verify_production, 'run') as run:
            with self.assertRaisesRegex(ValueError, 'free disk space'):
                verify_production.start_verification_stack(['docker', 'compose'], build=True)
            run.assert_not_called()

    def test_prebuilt_verification_explicitly_disables_build_and_still_waits_for_health(self):
        with patch.object(verify_production, 'require_build_space', side_effect=AssertionError('Must not build')), patch.object(verify_production, 'run') as run:
            verify_production.start_verification_stack(['docker', 'compose'], build=False)
        command = run.call_args.args[0]
        self.assertIn('--no-build', command)
        self.assertIn('--wait', command)
        self.assertNotIn('--build', command)

    def test_build_space_threshold_accepts_exactly_ten_gib(self):
        usage = shutil._ntuple_diskusage(total=20 * 1024**3, used=10 * 1024**3, free=10 * 1024**3)
        with patch.object(production.shutil, 'disk_usage', return_value=usage):
            production.require_build_space()
