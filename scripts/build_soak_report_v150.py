#!/usr/bin/env python3
"""Publie les mesures sérialisées du banc v1.50 en HTML autonome et CSV.

Usage : python3 scripts/build_soak_report_v150.py SORTIE.html [--record RECORD.json]
L’entrée par défaut est data/prolonged-render-profile.v150.json. Ce script
ne lance aucune simulation, mesure, capture, connexion ou dépendance graphique.
"""
import argparse
import base64
import csv
import html
import io
import json
import math
from pathlib import Path

DATA_VERSION = "v1.50"
ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RECORD = ROOT / "data/prolonged-render-profile.v150.json"
SCENES = {"horde": "Horde", "convoy": "Convoi", "extract": "Extraction"}
PROFILES = {"standard": "Standard · 2 px/CSS", "lightCanvas": "Allégé · 1 px/CSS"}
STATS = ("samples", "p50Ms", "p95Ms", "p99Ms", "maximumMs", "over50Ms")
CSV_FIELDS = (
    "data_version", "level", "scene", "profile", "population", "version",
    "elapsed_seconds", "frames", "interval_samples", "interval_p50_ms",
    "interval_p95_ms", "interval_p99_ms", "interval_maximum_ms", "interval_over50",
    "work_samples", "work_p50_ms", "work_p95_ms", "work_p99_ms", "work_maximum_ms",
    "work_over50", "heap_first_bytes", "heap_last_bytes",
)


def esc(value):
    return html.escape(str(value), quote=True)


def number(value, digits=2):
    if value is None:
        return "—"
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError(f"Mesure numérique invalide : {value!r}")
    return f"{value:,.{digits}f}".replace(",", " ")


def heap_ends(row):
    measured = [bucket["heapBytes"] for bucket in row["buckets"] if bucket.get("heapBytes") is not None]
    return (measured[0], measured[-1]) if measured else (None, None)


def heap_label(row):
    first, last = heap_ends(row)
    return "—" if first is None else f"{number(first / 2**20)} → {number(last / 2**20)}"


def scene_label(row):
    return f'{SCENES[row["scene"]]} / {PROFILES[row["profile"]]}'


def read_record(path):
    record = json.loads(path.read_text(encoding="utf-8"))
    if record.get("version") != DATA_VERSION:
        raise ValueError("Le registre doit être celui de la v1.50.")
    before, after, comparison = (record[key] for key in ("before", "after", "comparison"))
    expected = {(scene, profile) for scene in SCENES for profile in PROFILES}
    for run in (before, after):
        if not run["completeTenMinuteRun"] or run["measuredSeconds"] < 600:
            raise ValueError("Deux mesures complètes de 600 secondes sont requises.")
        if (run["errors"] or run["httpErrors"] or run["physicalDevices"] != 0
                or run.get("gpuMemory") is not None or run.get("temperature") is not None):
            raise ValueError("Le banc doit être terminé sans erreur, dans son périmètre logiciel.")
        keys = [(row["scene"], row["profile"]) for row in run["rows"]]
        if len(keys) != 6 or set(keys) != expected:
            raise ValueError("Les six scénarios/densités doivent apparaître une seule fois.")
    for key in ("definitionSha256", "inputTraceSha256", "scriptSha256", "browser"):
        if before[key] != after[key]:
            raise ValueError(f"Les mesures ne partagent pas le même {key}.")
    if before["definition"] != after["definition"]:
        raise ValueError("Les définitions du parcours diffèrent.")
    if comparison.get("version") != DATA_VERSION or comparison["definitionSha256"] != after["definitionSha256"]:
        raise ValueError("La comparaison ne correspond pas à ces mesures.")
    if comparison["beforeMeasuredSeconds"] != before["measuredSeconds"] or comparison["afterMeasuredSeconds"] != after["measuredSeconds"]:
        raise ValueError("Les durées de la comparaison ne correspondent pas aux rapports.")
    old = {(row["scene"], row["profile"]): row for row in before["rows"]}
    new = {(row["scene"], row["profile"]): row for row in after["rows"]}
    compared = {(row["scene"], row["profile"]): row for row in comparison["rows"]}
    if len(comparison["rows"]) != 6 or set(compared) != expected:
        raise ValueError("La comparaison doit contenir six paires.")
    pairs = []
    for key in [(scene, profile) for scene in SCENES for profile in PROFILES]:
        a, b, pair = old[key], new[key], compared[key]
        for side, source in (("before", a), ("after", b)):
            for field in ("intervals", "work", "perPopulation"):
                if pair[side][field] != source[field]:
                    raise ValueError(f"Comparaison périmée : {key}, {side}, {field}.")
        if {p["count"] for p in a["perPopulation"]} != {p["count"] for p in b["perPopulation"]}:
            raise ValueError(f"Populations non appariées : {key}.")
        pairs.append((a, b))
    return record, pairs


def csv_row(row, measured, version, level, population=None):
    intervals, work = measured["intervals"], measured["work"]
    first, last = heap_ends(row) if level == "scenario" else (None, None)
    return dict(zip(CSV_FIELDS, (
        DATA_VERSION, level, row["scene"], row["profile"], population, version,
        row["elapsed"] if level == "scenario" else None,
        row["frames"] if level == "scenario" else None,
        *(intervals.get(key) for key in STATS), *(work.get(key) for key in STATS),
        first, last,
    )))


def table(headers, rows):
    return ('<div class="scroll"><table><thead><tr>'
            + "".join(f"<th scope=col>{esc(label)}</th>" for label in headers)
            + '</tr></thead><tbody>' + "".join(rows) + '</tbody></table></div>')


def tr(values):
    return '<tr>' + "".join(f'<td>{esc(value)}</td>' for value in values) + '</tr>'


def data_link(mime, content):
    return f"data:{mime};base64," + base64.b64encode(content.encode("utf-8")).decode("ascii")


STYLE = """
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#0b1417;color:#e5ece8;font:15px/1.55 system-ui,sans-serif}main{max-width:1380px;width:94%;margin:auto;padding:28px 0 42px}header{color:#b4d7c8;font:600 12px monospace;letter-spacing:1.2px;border-bottom:1px solid #536c63;padding-bottom:16px}h1{font-size:clamp(28px,4vw,46px);line-height:1.15;letter-spacing:-.03em;margin:24px 0 16px}h2{font-size:24px;margin-top:32px}h3{font-size:17px}p{max-width:1000px;color:#c0d0ca}a{color:#e8c693}a:focus-visible,summary:focus-visible{outline:2px solid #ffc981;outline-offset:3px}.links{display:flex;flex-wrap:wrap;gap:12px}.links a{padding:9px 13px;border:1px solid #607c6f;border-radius:3px;text-decoration:none}.notice{border-left:3px solid #dfb776;padding:10px 18px;background:#17292a}.scroll{overflow-x:auto;border:1px solid #486056;margin:16px 0}table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #344d44;padding:11px 12px;white-space:nowrap}th{background:#1b302e;color:#bce0ce}th:first-child,td:first-child{text-align:left}tbody tr:nth-child(even){background:#112220}tbody tr:last-child td{border-bottom:0}dt{font-weight:600;color:#c6e0d4;margin-top:12px}dd{margin:4px 0 12px;overflow-wrap:anywhere;font:13px/1.6 monospace}summary{cursor:pointer;color:#e7c994;padding:8px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 monospace;color:#c3d6cc;background:#11201e;padding:15px}.small{font-size:13px;color:#9eb9ab}footer{margin-top:30px;border-top:1px solid #486056;padding-top:16px;color:#94b3a5;font:12px monospace}@media(max-width:600px){main{width:94%;padding-top:18px}header{font-size:10px;letter-spacing:.5px}th,td{padding:9px}h2{font-size:21px}}
"""


def build(record_path, output):
    record, pairs = read_record(record_path)
    before, after, comparison = (record[key] for key in ("before", "after", "comparison"))
    csv_rows, summary_rows, detail_rows, population_rows, cache_parts = [], [], [], [], []
    for a, b in pairs:
        label = scene_label(a)
        summary_rows.append(tr((label,
            number(a["intervals"]["p95Ms"]), number(b["intervals"]["p95Ms"]),
            number(a["work"]["p95Ms"]), number(b["work"]["p95Ms"]),
            heap_label(a), heap_label(b))))
        for version, row in (("v1.49", a), (DATA_VERSION, b)):
            csv_rows.append(csv_row(row, row, version, "scenario"))
            detail_rows.append(tr((label, version, number(row["elapsed"]),
                number(row["frames"], 0),
                *(number(row["intervals"].get(key), 0 if key == "over50Ms" else 2) for key in STATS[1:]),
                *(number(row["work"].get(key), 0 if key == "over50Ms" else 2) for key in STATS[1:]))))
        old_pop = {p["count"]: p for p in a["perPopulation"]}
        new_pop = {p["count"]: p for p in b["perPopulation"]}
        for population in sorted(old_pop):
            pa, pb = old_pop[population], new_pop[population]
            population_rows.append(tr((label, number(population, 0),
                number(pa["work"]["samples"], 0), number(pb["work"]["samples"], 0),
                number(pa["intervals"].get("p95Ms")), number(pb["intervals"].get("p95Ms")),
                number(pa["work"].get("p50Ms")), number(pb["work"].get("p50Ms")),
                number(pa["work"].get("p95Ms")), number(pb["work"].get("p95Ms")),
                number(pa["work"].get("p99Ms")), number(pb["work"].get("p99Ms")))))
            for version, row, measured in (("v1.49", a, pa), (DATA_VERSION, b, pb)):
                csv_rows.append(csv_row(row, measured, version, "population", population))
        cache_parts.append(f'<h3>{esc(label)}</h3><pre>' + esc(json.dumps({
            "before": a["caches"], "after": b["caches"]}, ensure_ascii=False, indent=2)) + '</pre>')

    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=CSV_FIELDS)
    writer.writeheader()
    writer.writerows(csv_rows)
    csv_text = buffer.getvalue()
    raw_json = json.dumps(record, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    csv_name = output.with_suffix(".csv").name
    parts = [
        '<!doctype html><html lang="fr"><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f'<meta name="data-version" content="{DATA_VERSION}">',
        f'<title>Banc de rendu prolongé · Aliens Survivor · {DATA_VERSION}</title>',
        f'<style>{STYLE}</style><main><header>ALIENS / SURVIVOR · BANC DE RENDU · {DATA_VERSION.upper()}</header>',
        '<h1>Deux parcours de rendu de dix minutes</h1>',
        '<p>La base v1.49 puis les sources v1.50 ont exécuté six segments sériels ',
        'avec la même définition, la même trace cinématique et le même navigateur. ',
        'Les tableaux exposent les observations avant/après sans attribuer les écarts ',
        'à une seule cause.</p>',
        '<p class="notice">Chromium sans interface, Canvas logiciel, fenêtre mobile ',
        'simulée 390 × 844 et DPR 2. Aucun téléphone physique, aucune mémoire GPU, ',
        'aucune température mesurée. Ce banc appelle le vrai rendu sur des entrées ',
        'préparées ; il ne joue pas une partie complète et ne mesure pas un gain ',
        'causal de performances.</p><div class="links">',
        f'<a download="{esc(csv_name)}" href="{data_link("text/csv;charset=utf-8", csv_text)}">Télécharger le CSV</a>',
        f'<a download="prolonged-render-profile.v150.json" href="{data_link("application/json", raw_json)}">Télécharger la source JSON</a>',
        '<a href="#population">Mesures par population</a></div>',
        '<h2>Six scénarios appariés</h2>',
        '<p>Les intervalles séparent deux rappels de rendu. Le travail mesuré inclut ',
        'la préparation cinématique, le dessin et la lecture d’un pixel. Les p95 ',
        'sont exprimés en millisecondes ; la mémoire JS est le premier et le dernier ',
        'échantillon disponibles, en Mio. Les densités désignent les pixels du ',
        'Canvas par pixel CSS ; les effets restent actifs dans les deux profils.</p>',
        table(("Scénario / densité", "Intervalle p95 · avant", "Intervalle p95 · après",
               "Travail p95 · avant", "Travail p95 · après", "Tas JS Mio · avant", "Tas JS Mio · après"), summary_rows),
        '<p class="small">Le tas JS brut comprend les buffers de mesure et les ',
        'allocations non encore collectées. Sa variation ne prouve pas une fuite. ',
        'Les caches ci-dessous décrivent les entrées retenues par l’application, ',
        'sans mesure de la mémoire physique totale ou des surfaces du navigateur.</p>',
        '<details><summary>Durées, quantiles et longs intervalles des six paires</summary>',
        table(("Scénario / densité", "Version", "Durée s", "Rendus",
               "Intervalle p50 ms", "Intervalle p95 ms", "Intervalle p99 ms", "Intervalle max ms", "Intervalles >50 ms",
               "Travail p50 ms", "Travail p95 ms", "Travail p99 ms", "Travail max ms", "Travaux >50 ms"), detail_rows),
        '</details><h2 id="population">Mesures par population</h2>',
        '<p>Les groupes 100 et 260 correspondent aux charges préparées de ce banc. ',
        'Les groupes 500 et 1 500 constituent un stress au-delà du plafond de ',
        'production. Le groupe 0 est celui du convoi sans horde. Les quantiles ',
        'portent sur les échantillons réellement collectés à chaque population.</p>',
        table(("Scénario / densité", "Acteurs", "Échant. avant", "Échant. après",
               "Intervalle p95 · avant", "Intervalle p95 · après",
               "Travail p50 · avant", "Travail p50 · après", "Travail p95 · avant", "Travail p95 · après",
               "Travail p99 · avant", "Travail p99 · après"), population_rows),
        '<details><summary>Caches retenus déclarés à la fin de chaque segment</summary>',
        *cache_parts, '</details><h2>Provenance et limites</h2><dl>',
    ]
    provenance = (
        ("Version du registre", DATA_VERSION),
        ("Base mesurée v1.49", before.get("baseline")),
        ("HEAD parent des sources courantes", after.get("parentHead")),
        ("Navigateur commun", after["browser"]),
        ("Durée cumulée des segments avant / après", f'{number(before["measuredSeconds"])} s / {number(after["measuredSeconds"])} s'),
        ("Définition SHA-256", after["definitionSha256"]),
        ("Trace d’entrée SHA-256", after["inputTraceSha256"]),
        ("Script de mesure SHA-256", after["scriptSha256"]),
    )
    for label, value in provenance:
        parts.append(f'<dt>{esc(label)}</dt><dd>{esc(value if value is not None else "—")}</dd>')
    parts.extend([
        '</dl><p>La base a été mesurée avant les sources courantes sur un ordinateur ',
        'partagé. L’ordre, les charges de la machine, le ramasse-miettes et les ',
        'buffers de mesure limitent l’interprétation des écarts. Aucun rapport ',
        'de vitesse du téléphone ni résultat thermique n’est déduit de ces données. ',
        'Le registre JSON embarqué conserve les rapports complets avant/après et ',
        'la sortie de comparaison ; le CSV conserve les valeurs brutes et leurs unités.</p>',
        f'<footer>{DATA_VERSION.upper()} · 6 PAIRES · TABLEAUX ET SOURCES EMBARQUÉS · AUCUNE CONNEXION NÉCESSAIRE</footer></main></html>',
    ])
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("".join(parts), encoding="utf-8")
    output.with_suffix(".csv").write_text(csv_text, encoding="utf-8", newline="")
    print(output, output.stat().st_size, "octets,", len(pairs), "paires,", len(csv_rows), "lignes CSV", DATA_VERSION)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sortie", type=Path)
    parser.add_argument("--record", type=Path, default=DEFAULT_RECORD)
    args = parser.parse_args()
    build(args.record, args.sortie)
