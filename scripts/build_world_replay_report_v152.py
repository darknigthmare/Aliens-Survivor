"""Build an offline HTML/CSV report from verified v1.52 replay comparisons.

python3 scripts/build_world_replay_report_v152.py COMPARISON.json [...] --output REPORT.html
Complete 600-second pairs are required. --allow-smoke shows functional checks
only and deliberately omits performance tables for short runs.
"""
import argparse
import base64
import csv
import html
import io
import json
import math
from pathlib import Path

SCOPES = {'intervals': 'Intervalle entre frames',
          'simulationPerRenderFrame': 'Simulation par frame rendue',
          'renderWork': 'Travail de rendu'}
QUANTILES = {'p50Ms': 'Médiane', 'p95Ms': 'p95', 'p99Ms': 'p99', 'maximumMs': 'Maximum'}
STATES = [('elapsedWallSeconds', 'Temps mural mesuré · s'),
          ('inputSeconds', 'Durée des entrées appliquées · s'),
          ('activeSeconds', 'Simulation active · s'),
          ('terminalInputSeconds', 'Reliquat en état terminal · s'),
          ('appliedFrames', 'Entrées appliquées'),
          ('advancedFrames', 'Pas actifs'),
          ('choicePauseFrames', 'Entrées en pause de choix'),
          ('maximumContacts', 'Maximum de contacts'),
          ('frames', 'Frames rendues'), ('imageDraws', 'Dessins d’images'),
          ('result', 'Résultat du parcours'), ('stateSha256', 'Empreinte de l’état final')]
STYLE = '''
*{box-sizing:border-box}body{margin:0;background:#0a1519;color:#e3eee8;font:16px/1.5 system-ui,sans-serif}
main{width:94%;max-width:1180px;margin:24px auto}h1{font-size:clamp(28px,5vw,43px);line-height:1.15}h2{margin-top:32px}
p{color:#bbd0c8;max-width:920px}.tag{display:inline-block;padding:6px 10px;border:1px solid #6f9c87;color:#b8e4c9;font:600 13px monospace}
.pending{border-color:#d6a86f;color:#f2c88e}.table{overflow:auto;margin:18px 0}table{border-collapse:collapse;min-width:620px;width:100%;font-size:14px}
th,td{text-align:left;padding:9px 12px;border-bottom:1px solid #345047;vertical-align:top}th{background:#193029;color:#cde5d8}
td:first-child{width:48%}code{font:12px monospace;overflow-wrap:anywhere}a{color:#b4e6d0}footer{margin-top:28px;padding-top:16px;border-top:1px solid #426558;color:#a6c4b5;font-size:13px}
details{margin:18px 0}summary{cursor:pointer;color:#d4e5dc}@media(max-width:600px){main{width:95%}th,td{padding:8px}table{font-size:12px}}
'''


def finite(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value) and value >= 0


def load_comparison(path, allow_smoke=False):
    data = json.loads(path.read_text())
    if data.get('version') != 'v1.52' or data.get('kind') not in ('complete_ten_minute_pair', 'smoke_pair'):
        raise ValueError(f'Comparaison v1.52 attendue : {path}')
    complete = data['kind'] == 'complete_ten_minute_pair'
    if not complete and not allow_smoke:
        raise ValueError(f'Passages 600 s avant/après requis ; ceci est un smoke : {path}')
    for side in ('before', 'after'):
        row = data[side]
        for key in ('elapsedWallSeconds', 'inputSeconds', 'activeSeconds', 'terminalInputSeconds', 'appliedFrames'):
            if not finite(row.get(key)):
                raise ValueError(f'Valeur invalide {side}.{key} : {path}')
        if row['activeSeconds'] > row['inputSeconds'] + 1e-6:
            raise ValueError(f'Temps actif supérieur aux entrées : {path}')
        if complete and not (row['elapsedWallSeconds'] >= 600 and row['inputSeconds'] == 600 and row['appliedFrames'] == 36000):
            raise ValueError(f'Preuve de passage complet incohérente : {path}')
    if complete:
        keys = {(item['scope'], item['metric']) for item in data['timings']}
        if keys != {(scope, metric) for scope in SCOPES for metric in QUANTILES}:
            raise ValueError(f'Quantiles incomplets : {path}')
        if any(not finite(item[side]) for item in data['timings'] for side in ('before', 'after')):
            raise ValueError(f'Quantile invalide : {path}')
    return data


def display(value):
    if isinstance(value, float):
        return f'{value:,.3f}'.replace(',', ' ').replace('.', ',')
    return str(value)


def table(rows, headings):
    return '<div class="table"><table><thead><tr>' + ''.join('<th>' + html.escape(label) + '</th>' for label in headings) + \
        '</tr></thead><tbody>' + ''.join('<tr>' + ''.join('<td>' + html.escape(display(value)) + '</td>' for value in row) + '</tr>' for row in rows) + '</tbody></table></div>'


def build(paths, output, allow_smoke=False):
    if output.suffix.lower() not in ('.html', '.htm') or output.resolve() in [path.resolve() for path in paths]:
        raise ValueError('Choisir un fichier HTML distinct des comparaisons sources.')
    comparisons = [(path, load_comparison(path, allow_smoke)) for path in paths]
    sections, csv_rows = [], []
    for path, data in comparisons:
        label = path.stem.replace('-', ' ').replace('_', ' ')
        complete = data['kind'] == 'complete_ten_minute_pair'
        badge = 'Deux passages chronométrés complets' if complete else 'Smoke · validation fonctionnelle uniquement'
        sections.extend([f'<section><h2>{html.escape(label)}</h2><span class="tag' + ('' if complete else ' pending') + '">' + badge + '</span>',
                         '<p>Même trace : <code>' + html.escape(data['inputTraceSha256']) + '</code><br>État final identique : ' + ('oui' if data['sameFinalSimulationState'] else 'non') + '.</p>'])
        state_rows = [(label, data['before'].get(key, 'non relevé'), data['after'].get(key, 'non relevé')) for key, label in STATES]
        sections.append(table(state_rows, ['Parcours', 'Avant · v1.51', 'Après · v1.52']))
        csv_rows.extend([[label, 'parcours', key, data['before'].get(key), data['after'].get(key), ''] for key, _ in STATES])
        if complete:
            timing_rows = []
            for item in data['timings']:
                before, after = item['before'], item['after']
                change = (after / before - 1) * 100 if before else None
                metric = SCOPES[item['scope']] + ' · ' + QUANTILES[item['metric']]
                timing_rows.append((metric, before, after, 'non calculé' if change is None else f'{change:+.2f} %'))
                csv_rows.append([label, item['scope'], item['metric'], before, after, change])
            sections.append(table(timing_rows, ['Mesure · ms', 'Avant · v1.51', 'Après · v1.52', 'Écart observé']))
        else:
            sections.append('<p>Les quantiles du smoke sont volontairement omis. Ce passage court ne permet aucune conclusion de performance ou de durée de dix minutes.</p>')
        modules = data.get('changedLoadedModules', [])
        sections.append('<details><summary>Modules chargés différents · ' + str(len(modules)) + '</summary><ul>' + ''.join('<li><code>' + html.escape(row['path']) + '</code></li>' for row in modules) + '</ul></details></section>')
    csv_text = io.StringIO(newline='')
    writer = csv.writer(csv_text)
    writer.writerow(['scenario', 'scope', 'metric', 'before', 'after', 'observedPercentChange'])
    writer.writerows(csv_rows)
    csv_bytes = csv_text.getvalue().encode('utf-8-sig')
    csv_path = output.with_suffix('.csv')
    csv_uri = 'data:text/csv;base64,' + base64.b64encode(csv_bytes).decode('ascii')
    body = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Simulation complète · v1.52</title><style>' + STYLE + '</style><main><p>ALIENS / SURVIVOR · REJEU DE SIMULATION v1.52</p><h1>Parcours, états finaux et mesures avant/après</h1><p>Les mêmes entrées figées pilotent la vraie simulation et le rendu Canvas. Le temps mural inclut les états terminaux ; le temps actif reste affiché séparément. Une défaite conserve son résultat réel. Les valeurs d’un smoke ne deviennent pas des mesures de dix minutes.</p><p><a download="' + html.escape(csv_path.name) + '" href="' + csv_uri + '">Télécharger le CSV embarqué</a></p>' + ''.join(sections) + '<footer>Mesures séquentielles sur ordinateur partagé : les écarts observés ne sont pas attribués au seul code. Le tas instrumenté du navigateur, les appareils physiques, la mémoire GPU et la température sont des périmètres distincts. Aucune mesure v1.50 n’est utilisée dans ce rapport.</footer></main></html>'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(body, encoding='utf-8')
    csv_path.write_bytes(csv_bytes)
    print(output, output.stat().st_size, 'octets ;', len(comparisons), 'comparaison(s) ;', csv_path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('comparisons', nargs='+', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--allow-smoke', action='store_true')
    args = parser.parse_args()
    build(args.comparisons, args.output, args.allow_smoke)
