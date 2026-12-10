#!/usr/bin/env python3
"""Check v1.21–v1.26 registries plus the additive v1.30 runtime contract.

Statuses describe Node tests only; any production or balance claim is refused."""
import json, re, sys, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
errors = []
data = json.loads((ROOT / "data/prototype-v121.json").read_text(encoding="utf8"))
heroes = (ROOT / "prototype/heroes.mjs").read_text(encoding="utf8")
survival = (ROOT / "prototype/survival.mjs").read_text(encoding="utf8")
core = (ROOT / "prototype/core.mjs").read_text(encoding="utf8")
crew = (ROOT / "prototype/smartgun-crew.mjs").read_text(encoding="utf8")
index = (ROOT / "prototype/index.html").read_text(encoding="utf8")
v130 = json.loads((ROOT / "data/prototype-v130.json").read_text(encoding="utf8"))
addition = v130["missionAddition"]
new_mission = addition["id"]
ALLOWED = {"absent", "prototype_partial", "prototype_tested"}
CANON = {"original", "film_character_gameplay_adaptation", "gameplay_adaptation"}

def walk(node, path="$"):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in ("production_status", "productionReady", "productionAllowed") and value not in ("planned", False):
                errors.append(f"PRODUCTION CLAIM: {path}.{key}")
            if key == "prototype_status" and value not in ALLOWED:
                errors.append(f"INVALID PROTOTYPE STATUS: {path}")
            walk(value, f"{path}.{key}")
    elif isinstance(node, list):
        for i, value in enumerate(node):
            walk(value, f"{path}[{i}]")
walk(data)
walk(v130, "$v130")

# Read exports rather than requiring a particular spelling of a Set literal. This probe
# also uses disclosed terminal-state fixtures to check the score-only reward boundary;
# it does not simulate a completed run or replace the Node/browser suites.
runtime_probe = subprocess.run(["node", "--input-type=module", "-e", """
import {RULE_MISSIONS} from './prototype/rules.mjs';
import {META_MISSIONS,LOCKED_MISSIONS,UNLOCKS,PROFILE_VERSION,newProfile,runCredits,earnedUnlocks,runDossiers,settleRun} from './prototype/meta.mjs';
import {FILM_MISSIONS} from './prototype/franchise-roster.mjs';
import {DIFFICULTIES,DEFAULT_DIFFICULTY,DIFFICULTY_MISSIONS} from './prototype/difficulty.mjs';
import {ENDLESS,ENDLESS_MISSION,ENDLESS_UNLOCK,ENDLESS_ELITE_TIMES} from './prototype/endless.mjs';
import {create,MISSION_DEFS,enemyCap} from './prototype/core.mjs';
import {reachableDossiers} from './prototype/dossier-sheets.mjs';
const daily=create(1,'weapon_m41a','mission_survival','marine',{difficulty:'nightmare',rules:{directives:[],alert:0,daily:'2026-12-10'}});
const rewardFixtures=['won','dead'].map(state=>{
  const run=create(1,'weapon_m41a',ENDLESS_MISSION,'marine');
  run.state=state;run.tick=1800*60;run.kills=2000;run.p.level=20;run.p.rank=8;run.evolved=true;
  Object.assign(run.stats,{elites:15,eggs:50,explosive:200,healed:300,crates:3,kinds:['warrior']});
  const profile=newProfile(),before={credits:profile.credits,unlocks:[...profile.unlocks],dossiers:[...profile.dossiers]};
  return {state,credits:runCredits(run),unlocks:earnedUnlocks(run),dossiers:runDossiers(run),settlement:settleRun(profile,run),
    progressionUnchanged:before.credits===profile.credits&&JSON.stringify(before.unlocks)===JSON.stringify(profile.unlocks)&&JSON.stringify(before.dossiers)===JSON.stringify(profile.dossiers)};
});
console.log(JSON.stringify({ruleMissions:[...RULE_MISSIONS],metaMissions:[...META_MISSIONS],lockedMissions:[...LOCKED_MISSIONS],
  filmMissions:FILM_MISSIONS,unlocks:UNLOCKS.map(u=>u.id),difficulties:DIFFICULTIES,defaultDifficulty:DEFAULT_DIFFICULTY,
  difficultyMissions:[...DIFFICULTY_MISSIONS],profileVersion:PROFILE_VERSION,profileChoice:newProfile().choices.difficulty,dailyDifficulty:daily.difficulty,
  endless:{missionId:ENDLESS_MISSION,unlockId:ENDLESS_UNLOCK,definition:ENDLESS,milestones:ENDLESS_ELITE_TIMES,
    inMissionDefs:Object.hasOwn(MISSION_DEFS,ENDLESS_MISSION),enemyCap:enemyCap(ENDLESS_MISSION),rewardFixtures},
  dossierIds:reachableDossiers()}));
"""], cwd=ROOT, capture_output=True, text=True, timeout=30)
runtime = {}
if runtime_probe.returncode:
    errors.append("V1.30 RUNTIME PROBE FAILED: " + runtime_probe.stderr[-500:])
else:
    try:
        runtime = json.loads(runtime_probe.stdout)
    except json.JSONDecodeError:
        errors.append("V1.30 RUNTIME PROBE INVALID JSON")

crew_ids = set(re.findall(r"^\s+(\w+): \"[^\"]+\"", crew[crew.index("COLONIAL_CREW"):crew.index("const equipment")], re.M))
seen = set()
v125_baseline = json.loads((ROOT / "data/prototype-v125.json").read_text(encoding="utf8"))
v125_heroes = v125_baseline["heroAbilities"]
for hero in data["heroAbilities"] + v125_heroes:
    cid = hero["crewId"]; seen.add(cid)
    if hero["canon"] not in CANON:
        errors.append(f"UNCLASSIFIED HERO: {cid}")
    block = re.search(rf"\b{cid}: \{{(.*?)\n  \}}", heroes, re.S)
    if not block:
        errors.append(f"HERO MISSING IN CODE: {cid}"); continue
    body = block.group(1)
    if f'id: "{hero["activeId"]}"' not in body:
        errors.append(f"ACTIVE MISMATCH: {cid}")
    if f"cooldown: {hero['cooldownSeconds']} * HERO_TICK" not in body:
        errors.append(f"COOLDOWN MISMATCH: {cid}")
    duration = hero["durationSeconds"]
    if duration and f"duration: {duration} * HERO_TICK" not in body:
        errors.append(f"DURATION MISMATCH: {cid}")
missing = (crew_ids | {"marine"}) - seen
if missing:
    errors.append(f"CREW WITHOUT ABILITY: {sorted(missing)}")

sv = data["survival"]
for key, name in (("durationSeconds", "duration"), ("finalEliteSeconds", "bossAt"), ("extractionSeconds", "extractAt"), ("breathCycleSeconds", "cycle")):
    if not re.search(rf"\b{name}: {sv[key]},", survival):
        errors.append(f"SURVIVAL MISMATCH: {key}")
times = sv["eliteTimesSeconds"]
if times != [180 + 120 * i for i in range(11)] or "180 + i * 120" not in survival or "length: 11" not in survival:
    errors.append("SURVIVAL ELITE TIMES MISMATCH")
if f"ENEMY_CAP={sv['enemyCap']}" not in core.replace(" ", ""):
    errors.append("ENEMY CAP MISMATCH")
if sv.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM")

rules = data["continuityRules"]
# v1.25: the archive-only sets are computed from the source tables (franchise-arsenal.mjs), so the
# check runs the module instead of reading literals.
import subprocess
_probe = subprocess.run(["node", "--input-type=module", "-e",
    'import {ARCHIVE_ONLY_WEAPONS as w, ARCHIVE_ONLY_CREW as c} from "./prototype/survival.mjs";'
    'console.log(JSON.stringify({w:[...w],c:[...c]}))'], cwd=ROOT, capture_output=True, text=True)
_archive = json.loads(_probe.stdout or '{"w":[],"c":[]}')
for weapon in rules["archiveOnlyWeapons"]:
    if weapon not in _archive["w"]:
        errors.append(f"ARCHIVE WEAPON NOT ENFORCED: {weapon}")
for crew_id in rules["archiveOnlyCrew"]:
    if crew_id not in _archive["c"]:
        errors.append(f"ARCHIVE CREW NOT ENFORCED: {crew_id}")

for group, missions in data["menus"].items():
    match = re.search(rf'<optgroup label="{group}">(.*?)</optgroup>', index)
    if not match:
        errors.append(f"MENU GROUP MISSING: {group}"); continue
    actual_missions = re.findall(r'value="([^"]+)"', match.group(1))
    historical_missions = [m for m in actual_missions if m != new_mission]
    if historical_missions != missions:
        errors.append(f"MENU GROUP MISMATCH: {group}")
    if group == addition["menuGroup"]:
        expected_missions = list(missions)
        expected_missions.insert(expected_missions.index(addition["insertAfter"]) + 1, new_mission)
        if actual_missions != expected_missions:
            errors.append("V1.30 ADDITIVE MENU MISMATCH")
    elif new_mission in actual_missions:
        errors.append(f"V1.30 MISSION IN WRONG MENU GROUP: {group}")
for mission in [m for ms in data["menus"].values() for m in ms]:
    if f'data-briefing="{mission}"' not in index:
        errors.append(f"BRIEFING MISSING: {mission}")

# v1.22 registry: sector modules, director and loot must match the prototype source.
v122 = json.loads((ROOT / "data/prototype-v122.json").read_text(encoding="utf8"))
walk(v122, "$v122")
sector_src = (ROOT / "prototype/survival-sector.mjs").read_text(encoding="utf8")
code_modules = re.findall(r"^  (\w+): Object\.freeze\(\{label", sector_src, re.M)
if [m["id"] for m in v122["sector"]["modules"]] != code_modules:
    errors.append("SECTOR MODULES MISMATCH")
for m in v122["sector"]["modules"]:
    has_loop = re.search(rf"^  {m['id']}: .*loop: true", sector_src, re.M) is not None
    if has_loop != m["loop"]:
        errors.append(f"SECTOR LOOP MISMATCH: {m['id']}")
if len(re.findall(r"\[\d+, \d+\]", sector_src[sector_src.index("BARRICADE_SITES"):sector_src.index("SECTOR_ANCHORS")])) != v122["sector"]["barricadeSites"]:
    errors.append("BARRICADE SITES MISMATCH")
d = v122["director"]
checks = [
    (f"SURVIVAL_ENEMY_CAP = {d['survivalEnemyCap']};", "ENEMY CAP"),
    (f"from: {d['ambush']['fromSeconds']}, chance: {d['ambush']['chance']:g}".replace("0.", "."), "AMBUSH"),
    (f"warning: {d['ambush']['warningTicks']}", "AMBUSH WARNING"),
    (f"ratio: {d['enrageRatio']:g}".replace("0.", "."), "ENRAGE"),
    (f"NEST_FROM = {d['nestFromSeconds']};", "NEST"),
    (f"chance: {v122['loot']['crateChance']:g}".replace("0.", "."), "CRATE"),
]
for needle, name in checks:
    if needle not in survival:
        errors.append(f"DIRECTOR MISMATCH: {name}")
if d.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM v1.22")

# v1.23 registry: meta-progression, level tools, Queen Operation, quiet sector, campaign map.
v123 = json.loads((ROOT / "data/prototype-v123.json").read_text(encoding="utf8"))
walk(v123, "$v123")
meta_src = (ROOT / "prototype/meta.mjs").read_text(encoding="utf8")
queen_src = (ROOT / "prototype/queen-site.mjs").read_text(encoding="utf8")
code_reqs = re.findall(r'\{id: "(\w+)", key: "\w+", label: "[^"]+", ranks: (\d+), base: (\d+)', meta_src)
if [(r["id"], str(r["ranks"]), str(r["base"])) for r in v123["meta"]["requisitions"]] != code_reqs:
    errors.append("META REQUISITIONS MISMATCH")
code_unlocks = re.findall(r'\{id: "((?:crew|weapon):\w+)"', meta_src)
# v1.26 ajoute les déblocages des 10 héros v1.25 à la suite : v1.23 reste un préfixe exact.
if v123["meta"]["unlocks"] != code_unlocks[:len(v123["meta"]["unlocks"])]:
    errors.append("META UNLOCKS MISMATCH")
for needle, name in [(f"POWER_CAP = {v123['meta']['powerCap']}", "POWER CAP"), (f"REVIVE_RATIO = {v123['meta']['reviveRatio']:g}".replace("0.", "."), "REVIVE"),
                     ]:
    if needle not in meta_src:
        errors.append(f"META MISMATCH: {name}")
if v123["meta"].get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM v1.23 meta")
if f"SKIP_XP_RATIO={v123['levelTools']['skipXpRatio']:g}".replace("0.", ".") not in core:
    errors.append("SKIP RATIO MISMATCH")
op = v123["queenOperation"]
for needle, name in [(f"descentTicks:60*{op['descentSeconds']}", "DESCENT"), (f"enemyCap:{op['enemyCap']}", "OP CAP"),
                     (f"eliteTimes:{json.dumps(op['eliteTimes']).replace(' ', '')}", "OP ELITES"), (f'QUEEN_OPERATION = "{op["id"]}"', "OP ID")]:
    if needle not in queen_src.replace(" ", "").replace("QUEEN_OPERATION=", "QUEEN_OPERATION = ") and needle not in queen_src:
        errors.append(f"OPERATION MISMATCH: {name}")
if f'value="{op["id"]}"' not in index or f'data-briefing="{op["id"]}"' not in index:
    errors.append("OPERATION MENU OR BRIEFING MISSING")
accueil = (ROOT / "prototype/accueil.html").read_text(encoding="utf8")
campaign = accueil[accueil.index('id="campaign"'):accueil.index("</ul>", accueil.index('id="campaign"'))]
for f in ["data/queen-operation.v123.json", "data/survival-heroes.v123.json"]:
    report = json.loads((ROOT / f).read_text(encoding="utf8"))
    if not all(a["passed"] for a in report["acceptance"].values()):
        errors.append(f"MEASUREMENT NOT PASSING: {f}")

# v1.24 registry: Hudson Marquage, rules, Queen chamber, APC convoy, Betty route, open-world horde, campaign map.
v124 = json.loads((ROOT / "data/prototype-v124.json").read_text(encoding="utf8"))
walk(v124, "$v124")
rules_src = (ROOT / "prototype/rules.mjs").read_text(encoding="utf8")
surv_src = (ROOT / "prototype/survival.mjs").read_text(encoding="utf8")
betty_src = (ROOT / "prototype/betty.mjs").read_text(encoding="utf8")
horde_src = (ROOT / "prototype/world-horde.mjs").read_text(encoding="utf8")
chamber_src = (ROOT / "prototype/queen-chamber.mjs").read_text(encoding="utf8")
q = lambda xs: ", ".join(f'"{x}"' for x in xs)
hd, ap, bt, hz = v124["hudson"], v124["survivalApc"], v124["bettyRoute"], v124["expeditionHorde"]
for src, needle, name in [
    (core, f"BACKUP_RANK={hd['backupRank']}", "HUDSON BACKUP"),
    (core, f"MARK=Object.freeze({{base:{hd['mark']['base']:g},perRank:{hd['mark']['perRank']:g},evolved:{hd['mark']['evolved']:g}}})".replace("0.", "."), "HUDSON MARK"),
    (rules_src, f"MAX_DIRECTIVES = {v124['rules']['maxDirectives']}", "MAX DIRECTIVES"),
    (rules_src, f"MAX_ALERT = {v124['rules']['maxAlert']}", "MAX ALERT"),
    (surv_src, f"duration: {ap['durationSeconds']}, bossAt: {ap['bossAtSeconds']}, extractAt: {ap['extractAtSeconds']}", "APC TIMELINE"),
    (surv_src, f"creditFactor: {ap['creditFactor']:g}", "APC CREDITS"),
    (core, f'equipWeapon(s,"{ap["supportAtStart"]}")', "APC SUPPORT"),
    (betty_src, f'BETTY_MISSION = "{bt["id"]}"', "BETTY ID"),
    (betty_src, f"enemyCap: {bt['enemyCap']}", "BETTY CAP"),
    (betty_src, f"eliteTimes: Object.freeze({json.dumps(bt['eliteTimes'])})", "BETTY ELITES"),
    (horde_src, f"duration: {hz['durationSeconds']}", "HORDE DURATION"),
    (horde_src, f"cap: {hz['cap']}", "HORDE CAP"),
    (horde_src, f"eliteEvery: {hz['eliteEverySeconds']}", "HORDE ELITES"),
    (horde_src, f'id: "{hz["id"]}"', "HORDE ID"),
]:
    if needle not in src:
        errors.append(f"V1.24 MISMATCH: {name}")
if runtime:
    expected_rules = set(v124["rules"]["missions"]) | set(v130["runtimeSets"]["ruleMissionsAdded"])
    expected_meta = set(v124["rules"]["missions"]) | set(v125_baseline["filmSurvivals"]) | set(v130["runtimeSets"]["metaMissionsAdded"])
    if set(runtime["ruleMissions"]) != expected_rules:
        errors.append("V1.24/V1.30 RUNTIME RULE MISSIONS MISMATCH")
    if set(runtime["metaMissions"]) != expected_meta:
        errors.append("V1.24/V1.30 RUNTIME META MISSIONS MISMATCH")
    if set(runtime["filmMissions"]) != set(v125_baseline["filmSurvivals"]):
        errors.append("V1.25 RUNTIME FILM MISSIONS MISMATCH")
for o, sec in zip(bt["objectives"], bt["holdSeconds"]):
    if not re.search(rf'id: "{o}".*hold: 60 \* {sec}', betty_src):
        errors.append(f"BETTY OBJECTIVE MISMATCH: {o}")
for did in v124["rules"]["directives"]:
    if f'{{id: "{did}"' not in rules_src:
        errors.append(f"DIRECTIVE MISSING: {did}")
for m in v124["queenChamber"]["modules"]:
    if f"{m}:" not in chamber_src and f'"{m}"' not in chamber_src:
        errors.append(f"CHAMBER MODULE MISSING: {m}")
for u in hz["upgrades"]:
    if f"  {u}: {{" not in horde_src:
        errors.append(f"HORDE UPGRADE MISSING: {u}")
for mid in [ap["id"], bt["id"]]:
    if f'value="{mid}"' not in index or f'data-briefing="{mid}"' not in index:
        errors.append(f"MENU OR BRIEFING MISSING: {mid}")
campaign_missions = re.findall(r"contrat=(\w+)", campaign)
if [m for m in campaign_missions if m != new_mission] != v124["campaignMap"]:
    errors.append("CAMPAIGN MAP MISMATCH")
expected_campaign = list(v124["campaignMap"])
expected_campaign.insert(expected_campaign.index(addition["campaignInsertAfter"]) + 1, new_mission)
if campaign_missions != expected_campaign:
    errors.append("V1.30 ADDITIVE CAMPAIGN MAP MISMATCH")
if re.findall(r"monde=([\w-]+)", campaign) != v124["campaignWorlds"]:
    errors.append("CAMPAIGN WORLDS MISMATCH")
for f in ["data/survival-heroes.v124.json", "data/queen-operation.v124.json", "data/survival-apc.v124.json", "data/betty-route.v124.json", "data/expedition-horde.v124.json"]:
    report = json.loads((ROOT / f).read_text(encoding="utf8"))
    if report.get("version") != "v1.24" or not all(a["passed"] for a in report["acceptance"].values()):
        errors.append(f"MEASUREMENT NOT PASSING: {f}")
for k in ["hudson", "survivalApc", "bettyRoute", "expeditionHorde"]:
    if v124[k].get("balance_status") != "not_measured_with_players":
        errors.append(f"UNVERIFIED BALANCE CLAIM v1.24 {k}")

# v1.25 registry: franchise roster, arsenal, USCM classes, Survie per film (chapter 158).
v125 = json.loads((ROOT / "data/prototype-v125.json").read_text(encoding="utf8"))
walk(v125, "$v125")
roster_data = json.loads((ROOT / "data/franchise-roster.v125.json").read_text(encoding="utf8"))
arsenal_data = json.loads((ROOT / "data/franchise-arsenal.v125.json").read_text(encoding="utf8"))
walk(roster_data, "$roster"); walk(arsenal_data, "$arsenal")
roster_src = (ROOT / "prototype/franchise-roster.mjs").read_text(encoding="utf8")
code_roster = ["fr_" + x for x in re.findall(r'^  e\("(\w+)"', roster_src, re.M)]
if code_roster != v125["roster"]["ids"] or code_roster != [r["id"] for r in roster_data["roster"]]:
    errors.append("V1.25 ROSTER MISMATCH")
CANON25 = {"canon_film", "licensed_game", "extended", "ori"}
for r in roster_data["roster"]:
    if r.get("canon") not in CANON25 or (r["canon"] == "ori") != (r.get("source") == "ORI"):
        errors.append(f"UNCLASSIFIED ENEMY: {r['id']}")
for w in arsenal_data["weapons"]:
    if w.get("canon") not in CANON25 or w["evolution"].get("canonStatus") != "gameplay_adaptation_not_canon":
        errors.append(f"UNCLASSIFIED WEAPON: {w['id']}")
    if f'value="{w["id"]}"' not in index:
        errors.append(f"WEAPON NOT IN MENU: {w['id']}")
film_list = accueil[accueil.index('id="film-survivals"'):accueil.index("</ul>", accueil.index('id="film-survivals"'))]
if re.findall(r"contrat=(\w+)", film_list) != list(v125["filmSurvivals"]):
    errors.append("FILM SURVIVAL LIST MISMATCH")
for mid in v125["filmSurvivals"]:
    if f'value="{mid}"' not in index or f'data-briefing="{mid}"' not in index or f"{mid}:" not in roster_src:
        errors.append(f"FILM SURVIVAL MISSING: {mid}")
film_report = json.loads((ROOT / "data/film-survivals.v125.json").read_text(encoding="utf8"))
if film_report.get("version") != "v1.25" or not all(a["passed"] for a in film_report["acceptance"].values()) or {f["mission"] for f in film_report["films"]} != set(v125["filmSurvivals"]):
    errors.append("MEASUREMENT NOT PASSING: data/film-survivals.v125.json")
if v125.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM v1.25")

# v1.26 registry: film sectors, hero unlocks, pattern audio, human squads, Dossier sheets (chapter 159).
import subprocess
v126 = json.loads((ROOT / "data/prototype-v126.json").read_text(encoding="utf8"))
walk(v126, "$v126")
probe = subprocess.run(["node", "--input-type=module", "-e", """
import {FILM_SECTORS} from './prototype/film-sectors.mjs';
import {UNLOCKS} from './prototype/meta.mjs';
import {reachableDossiers} from './prototype/dossier-sheets.mjs';
import {PATTERN_CUES} from './prototype/pattern-audio.mjs';
console.log(JSON.stringify({sectors: Object.fromEntries(Object.entries(FILM_SECTORS).map(([k, d]) => [k, Object.keys(d.modules)])),
  unlocks: UNLOCKS.map(u => u.id), dossiers: reachableDossiers().length, cues: PATTERN_CUES}));
"""], cwd=ROOT, capture_output=True, text=True)
if probe.returncode:
    errors.append("V1.26 PROBE FAILED: " + probe.stderr[-300:])
else:
    live = json.loads(probe.stdout)
    if {k: v["modules"] for k, v in v126["filmSectors"].items()} != live["sectors"] or set(v126["filmSectors"]) != set(v125["filmSurvivals"]):
        errors.append("V1.26 FILM SECTORS MISMATCH")
    if [u["id"] for u in v126["heroUnlocks"]] != [u for u in live["unlocks"] if u.split(":")[1] in {h["crewId"] for h in v125_heroes}]:
        errors.append("V1.26 HERO UNLOCKS MISMATCH")
    if {h["crewId"] for h in v125_heroes} != {u["id"].split(":")[1] for u in v126["heroUnlocks"]}:
        errors.append("V1.26 HERO WITHOUT UNLOCK")
    if v126["dossiers"]["reachable"] != live["dossiers"] or v126["patternAudio"]["cues"] != live["cues"]:
        errors.append("V1.26 DOSSIERS OR AUDIO MISMATCH")
for sector in v126["filmSectors"].values():
    if sector["canon"] != "ori" or sector["visual"] != "procedural_canvas_prototype" or not sector["loops"]:
        errors.append(f"V1.26 SECTOR CLASSIFICATION: {sector['film']}")
if v126["patternAudio"]["samples"] != 0 or v126["humanSquads"]["savedFields"]:
    errors.append("V1.26 AUDIO OR SQUAD CLAIM")
film126 = json.loads((ROOT / "data/film-survivals.v126.json").read_text(encoding="utf8"))
if film126.get("version") != "v1.26" or not all(a["passed"] for a in film126["acceptance"].values()):
    errors.append("MEASUREMENT NOT PASSING: data/film-survivals.v126.json")
vuln = json.loads((ROOT / "data/vulnerable-bot.v126.json").read_text(encoding="utf8"))
if vuln.get("version") != "v1.26" or "Un bot n'est pas un joueur" not in vuln.get("limits", ""):
    errors.append("VULNERABLE BOT REPORT MISSING LIMITS")
if v126.get("balance_status") != "not_measured_with_players":
    errors.append("UNVERIFIED BALANCE CLAIM v1.26")

# v1.30 must add exactly its declared mode without silently weakening historical checks.
if index.count(f'value="{new_mission}"') != 1 or index.count(f'data-briefing="{new_mission}"') != addition["briefingCount"]:
    errors.append("V1.30 MENU OR UNIQUE BRIEFING MISMATCH")
if v130.get("balance_status") != "not_measured_with_players" or v130.get("productionReady") is not False:
    errors.append("UNVERIFIED V1.30 PRODUCTION OR BALANCE CLAIM")
if runtime:
    df = v130["difficulty"]
    actual_defs = [{key: item.get(key) for key in expected} for item, expected in zip(runtime["difficulties"], df["definitions"])]
    if len(runtime["difficulties"]) != len(df["definitions"]) or actual_defs != df["definitions"] or not all(d.get("description") for d in runtime["difficulties"]):
        errors.append("V1.30 DIFFICULTY DEFINITIONS MISMATCH")
    if runtime["defaultDifficulty"] != df["default"] or runtime["dailyDifficulty"] != df["daily"] or runtime["profileChoice"] != df["default"] or runtime["profileVersion"] != df["profileVersion"]:
        errors.append("V1.30 DEFAULT/DAILY/PROFILE DIFFICULTY MISMATCH")
    if set(runtime["lockedMissions"]) != set(v130["runtimeSets"]["lockedMissions"]) or new_mission not in runtime["difficultyMissions"]:
        errors.append("V1.30 ENDLESS SUPPORT OR LOCK MISMATCH")
    endless = runtime["endless"]
    registry = json.loads((ROOT / v130["endless"]["registry"]).read_text(encoding="utf8"))
    walk(registry, "$endless130")
    e, director, pressure = endless["definition"], registry["director"], registry["director"]["pressure"]
    if not endless["inMissionDefs"] or endless["missionId"] != new_mission or endless["unlockId"] != v130["endless"]["unlockId"] or endless["unlockId"] not in runtime["unlocks"]:
        errors.append("V1.30 ENDLESS ID OR UNLOCK MISMATCH")
    if (e["cycleSeconds"], e["withdrawAt"], e["leaderAt"], endless["milestones"]) != (director["cycleSeconds"], director["withdrawAfterSeconds"], director["firstLeaderAtSeconds"], director["baseLocalMilestones"]):
        errors.append("V1.30 ENDLESS DIRECTOR MISMATCH")
    if (e["maxSpawn"], e["maxHp"], e["maxEliteCount"], endless["enemyCap"], e["dropCap"], e["chestCap"]) != (pressure["maxSpawnFactor"], pressure["maxEliteHpFactor"], pressure["maxEliteGroup"], pressure["enemyCap"], registry["loot"]["dropCap"], registry["loot"]["chestCap"]):
        errors.append("V1.30 ENDLESS FINITE CAPS MISMATCH")
    for fixture in endless["rewardFixtures"]:
        if fixture["credits"] != 0 or fixture["unlocks"] or fixture["dossiers"] or not fixture["progressionUnchanged"]:
            errors.append(f"V1.30 ENDLESS REWARD LEAK: {fixture['state']}")
        result = fixture["settlement"]
        if not result or result["credits"] != 0 or result["unlocked"] or result["dossiers"] or result["daily"] is not None:
            errors.append(f"V1.30 ENDLESS SETTLEMENT LEAK: {fixture['state']}")
    if len(runtime["dossierIds"]) != v130["dossiers"]["reachable"] or any("place:" + m in runtime["dossierIds"] for m in v130["dossiers"]["excludedMissions"]):
        errors.append("V1.30 UNREACHABLE ENDLESS DOSSIER")

if errors:
    print("\n".join(errors), file=sys.stderr); sys.exit(1)
print(f"PASS prototype v1.21: {len(seen)} capacités, Survie {sv['durationSeconds']} s, {len(times)} élites, menus {list(data['menus'])}.")
print(f"PASS prototype v1.22: {len(code_modules)} modules de secteur, plafond Survie {d['survivalEnemyCap']}.")
print(f"PASS prototype v1.23: {len(code_reqs)} réquisitions, {len(code_unlocks)} déblocages, Opération {op['descentSeconds']} s, carte de campagne {len(v123['campaignMap'])} contrats.")
print(f"PASS prototype v1.24: {len(v124['rules']['directives'])} directives, convoi APC {ap['durationSeconds']} s, Route de la Betty {len(bt['objectives'])} objectifs, horde {hz['durationSeconds']} s, carte de campagne {len(v124['campaignMap'])} contrats + {len(v124['campaignWorlds'])} monde.")
print(f"PASS prototype v1.25: {len(code_roster)} ennemis de la franchise, {len(arsenal_data['weapons'])} armes, {len(v125['heroAbilities'])} héros, {len(v125['filmSurvivals'])} Survies par film.")
print(f"PASS prototype v1.26: {len(v126['filmSectors'])} secteurs de film, {len(v126['heroUnlocks'])} déblocages de héros, {v126['dossiers']['reachable']} fiches de Dossiers, {len(v126['patternAudio']['cues'])} motifs sonores.")
print(f"PASS prototype v1.30: {len(v130['difficulty']['definitions'])} difficultés, Infini ajouté aux menus/liens sans changer l'ordre historique, score seul sur deux fixtures terminales, {v130['dossiers']['reachable']} Dossiers atteignables.")
print("Statuts = tests Node du prototype. Équilibrage, ressenti et fidélité visuelle : NON MESURÉS.")
