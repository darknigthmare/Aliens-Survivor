"""Small synthetic fixtures verify report honesty; no benchmark is run here."""
import copy
import json
import tempfile
import unittest
from pathlib import Path
from build_world_replay_report_v152 import build, load_comparison


def fixture():
    row = {'elapsedWallSeconds': 6.01, 'inputSeconds': 6, 'activeSeconds': 6,
           'terminalInputSeconds': 0, 'appliedFrames': 360, 'advancedFrames': 360,
           'choicePauseFrames': 0, 'maximumContacts': 10, 'frames': 100,
           'imageDraws': 1000, 'result': 'playing', 'stateSha256': 'fixture-state'}
    return {'version': 'v1.52', 'kind': 'smoke_pair', 'inputTraceSha256': 'synthetic-fixture-only',
            'sameFinalSimulationState': True, 'before': row, 'after': copy.deepcopy(row),
            'changedLoadedModules': [], 'timings': [
                {'scope': scope, 'metric': metric, 'before': 10, 'after': 12}
                for scope in ('intervals', 'simulationPerRenderFrame', 'renderWork')
                for metric in ('p50Ms', 'p95Ms', 'p99Ms', 'maximumMs')]}


class ReplayReportTests(unittest.TestCase):
    def test_short_runs_are_refused_or_explicitly_functional_without_performance_tables(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source = root / 'smoke.json'
            source.write_text(json.dumps(fixture()))
            with self.assertRaises(ValueError):
                load_comparison(source)
            output = root / 'report.html'
            build([source], output, allow_smoke=True)
            self.assertIn('Smoke · validation fonctionnelle uniquement', output.read_text())
            self.assertNotIn('Travail de rendu', output.read_text())
            self.assertNotIn('renderWork', output.with_suffix('.csv').read_text())

    def test_complete_label_cannot_turn_a_six_second_run_into_ten_minutes(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / 'invalid.json'
            data = fixture()
            data['kind'] = 'complete_ten_minute_pair'
            source.write_text(json.dumps(data))
            with self.assertRaises(ValueError):
                load_comparison(source)

    def test_terminal_remainder_is_kept_separate_from_elapsed_and_active_time(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            source, output = root / 'complete.json', root / 'report.html'
            data = fixture()
            data['kind'] = 'complete_ten_minute_pair'
            for side in ('before', 'after'):
                data[side].update(elapsedWallSeconds=600.01, inputSeconds=600,
                                  activeSeconds=11.9, terminalInputSeconds=588.1,
                                  appliedFrames=36000, advancedFrames=714, result='lost')
            source.write_text(json.dumps(data))
            build([source], output)
            text = output.read_text()
            self.assertIn('Simulation active · s', text)
            self.assertIn('Reliquat en état terminal · s', text)
            self.assertIn('11,900', text)
            self.assertIn('588,100', text)
            self.assertIn('lost', text)
            self.assertIn('Travail de rendu', text)
            self.assertIn('renderWork', output.with_suffix('.csv').read_text())


if __name__ == '__main__':
    unittest.main()
