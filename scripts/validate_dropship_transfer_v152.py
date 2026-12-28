#!/usr/bin/env python3
"""Validate traceability and measured transfer evidence; no benchmark or browser run."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def read(name):
    return json.loads((ROOT / name).read_text())

def main():
    data = read('data/dropship-transfer.v152.json')
    assert data['version'] == 152 and data['status'] == 'tested_in_prototype'
    assert data['baseline'] == '9bcba397415d75e2ccde1c323c6afd2af1393356'
    assert data['canonical']['maxConcurrent'] == 1
    assert data['canonical']['maxRiders'] == 16
    assert data['canonical']['maxDurationSeconds'] == 18
    for name, expected in data['sources'].items():
        assert hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == expected, name
    ui = read(data['tests']['ui']['evidence'])
    assert len(ui['reports']) == 6
    assert {(r['width'], r['height'], r['kind']) for r in ui['reports']} == {
        (w, h, kind) for w, h in [(1440, 900), (390, 844)] for kind in ['boarding', 'medical', 'freight']
    }
    for case in ui['reports']:
        assert not case['errors'] and case['pendingElapsed'] > 0
        assert all(case[key] for key in ['seededValidStart', 'pauseExact', 'pendingRestored', 'cancelBeforeOwnership', 'uniqueCommit', 'realControls'])
    before = read(data['tests']['art']['before'])
    after = read(data['tests']['art']['after'])
    assert before['base'] == data['baseline'] and after['base'] is None
    assert len(before['samples']) == len(after['samples']) == 432
    keys = ['kind', 'cap', 'phase', 'scale', 'reduced']
    for old, new in zip(before['samples'], after['samples']):
        assert all(old[k] == new[k] for k in keys)
        assert old['pauseExact'] and new['pauseExact'] and old['saveUnchanged'] and new['saveUnchanged']
        assert not old['pending'] and new['pending']
        if new['kind'] == 'freight':
            assert old['freight'] == 'dropship' and new['freight'] == 'held'
        else:
            assert old['seat'] == 1 and new['seat'] == -1
    for evidence in [before, after]:
        assert not evidence['errors'] and evidence['metrics']['meshCount'] <= 48
        assert evidence['metrics']['additionalImages'] == 0
    assert [(p['file'], p['width'], p['height']) for p in before['plates']] == [(p['file'], p['width'], p['height']) for p in after['plates']]
    print('PASS v152 Cheyenne: sources, 6 UI contexts, 432 matched art samples per version, source ownership before commit, bounded geometry')

if __name__ == '__main__':
    main()
