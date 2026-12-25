#!/usr/bin/env python3
"""Check v1.21–v1.26 registries plus additive v1.30–v1.33 runtime contracts.

Statuses describe Node tests only; any production or balance claim is refused."""
import json, re, sys, subprocess, hashlib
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
v131 = json.loads((ROOT / "data/prototype-v131.json").read_text(encoding="utf8"))
v132 = json.loads((ROOT / "data/prototype-v132.json").read_text(encoding="utf8"))
v133 = json.loads((ROOT / "data/prototype-v133.json").read_text(encoding="utf8"))
addition = v130["missionAddition"]
new_mission = addition["id"]
addition131 = v131["missionAddition"]
mission131 = addition131["id"]
# v1.44 (décision 65) : ajout additif du contrat mission_survival_derelict, déclaré dans un registre non verrouillé.
v144d = json.loads((ROOT / "data/prototype-v144-derelict.json").read_text(encoding="utf8"))
addition144 = v144d["missionAddition"]
mission144 = addition144["id"]
later_dossiers = set(v131["dossiers"]["addedIds"]) | set(v144d["dossiers"]["addedIds"])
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
walk(v131, "$v131")
walk(v132, "$v132")
walk(v133, "$v133")

# Read exports rather than requiring a particular spelling of a Set literal. This probe
# also uses disclosed terminal-state fixtures to check the score-only reward boundary;
# it does not simulate a completed run or replace the Node/browser suites.
runtime_probe = subprocess.run(["node", "--input-type=module", "-e", """
import {RULE_MISSIONS,MAX_ALERT} from './prototype/rules.mjs';
import {META_MISSIONS,LOCKED_MISSIONS,UNLOCKS,PROFILE_VERSION,newProfile,migrateProfile,validProfile,runCredits,earnedUnlocks,runDossiers,settleRun} from './prototype/meta.mjs';
import {FILM_MISSIONS} from './prototype/franchise-roster.mjs';
import {DIFFICULTIES,DEFAULT_DIFFICULTY,DIFFICULTY_MISSIONS} from './prototype/difficulty.mjs';
import {ENDLESS,ENDLESS_MISSION,ENDLESS_UNLOCK,ENDLESS_ELITE_TIMES} from './prototype/endless.mjs';
import {create,MISSION_DEFS,enemyCap} from './prototype/core.mjs';
import {reachableDossiers} from './prototype/dossier-sheets.mjs';
const daily=create(1,'weapon_m41a','mission_survival','marine',{difficulty:'nightmare',rules:{directives:[],alert:0,daily:'2026-12-10'}});
// Actual historical v3 shape: v4 progression did not exist, and Rain was an
// unconditional starter. Do not demand that a new current profile stays at v3.
const profile130=newProfile();profile130.version=3;delete profile130.progression;
if(!profile130.unlocks.includes('crew:rain_carradine'))profile130.unlocks.push('crew:rain_carradine');
const migrated130=migrateProfile(profile130);
const profile130Migration={fromVersion:profile130.version,toVersion:migrated130.version,valid:validProfile(migrated130),
  difficulty:migrated130.choices.difficulty,preservesFields:['credits','earned','ranks','unlocks','choices','dossiers','runs','bestScore','lastRun','daily'].every(k=>JSON.stringify(profile130[k])===JSON.stringify(migrated130[k]))};
const rewardFixtures=['won','dead'].map(state=>{
  const run=create(1,'weapon_m41a',ENDLESS_MISSION,'marine');
  run.state=state;run.tick=1800*60;run.kills=2000;run.p.level=20;run.p.rank=8;run.evolved=true;
  Object.assign(run.stats,{elites:15,eggs:50,explosive:200,healed:300,crates:3,kinds:['warrior']});
  const profile=newProfile(),before={credits:profile.credits,unlocks:[...profile.unlocks],dossiers:[...profile.dossiers]};
  return {state,credits:runCredits(run),unlocks:earnedUnlocks(run),dossiers:runDossiers(run),settlement:settleRun(profile,run),
    progressionUnchanged:before.credits===profile.credits&&JSON.stringify(before.unlocks)===JSON.stringify(profile.unlocks)&&JSON.stringify(before.dossiers)===JSON.stringify(profile.dossiers)};
});
console.log(JSON.stringify({maxAlert:MAX_ALERT,ruleMissions:[...RULE_MISSIONS],metaMissions:[...META_MISSIONS],lockedMissions:[...LOCKED_MISSIONS],
  filmMissions:FILM_MISSIONS,unlocks:UNLOCKS.map(u=>u.id),difficulties:DIFFICULTIES,defaultDifficulty:DEFAULT_DIFFICULTY,
  difficultyMissions:[...DIFFICULTY_MISSIONS],profileVersion:PROFILE_VERSION,profileChoice:newProfile().choices.difficulty,dailyDifficulty:daily.difficulty,profile130Migration,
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
v142_heroes = json.loads((ROOT / "data/prototype-v142.json").read_text(encoding="utf8"))["heroAbilities"]
for hero in data["heroAbilities"] + v125_heroes + v142_heroes:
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
    historical_missions = [m for m in actual_missions if m not in (new_mission, mission131, mission144)]
    if historical_missions != missions:
        errors.append(f"MENU GROUP MISMATCH: {group}")
    if group == addition["menuGroup"]:
        expected_missions = list(missions)
        expected_missions.insert(expected_missions.index(addition["insertAfter"]) + 1, new_mission)
        if group == addition144["menuGroup"]:
            expected_missions.insert(expected_missions.index(addition144["insertAfter"]) + 1, mission144)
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
if runtime.get("maxAlert") != v124["rules"]["maxAlert"]:
    errors.append("MAX ALERT: runtime export differs from v1.24 baseline")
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
    expected_rules = set(v124["rules"]["missions"]) | set(v130["runtimeSets"]["ruleMissionsAdded"]) | set(v131["runtimeSets"]["ruleMissionsAdded"]) | set(v144d["runtimeSets"]["ruleMissionsAdded"])
    expected_meta = set(v124["rules"]["missions"]) | set(v125_baseline["filmSurvivals"]) | set(v130["runtimeSets"]["metaMissionsAdded"]) | set(v131["runtimeSets"]["metaMissionsAdded"]) | set(v144d["runtimeSets"]["metaMissionsAdded"])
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
reward_src = (ROOT / "prototype/world-rewards.mjs").read_text(encoding="utf8")
for u in hz["upgrades"]:
    if f"  {u}: {{" not in reward_src:
        errors.append(f"HORDE UPGRADE MISSING: {u}")
for mid in [ap["id"], bt["id"]]:
    if f'value="{mid}"' not in index or f'data-briefing="{mid}"' not in index:
        errors.append(f"MENU OR BRIEFING MISSING: {mid}")
campaign_missions = re.findall(r"contrat=(\w+)", campaign)
if [m for m in campaign_missions if m not in (new_mission, mission131)] != v124["campaignMap"]:
    errors.append("CAMPAIGN MAP MISMATCH")
expected_campaign = list(v124["campaignMap"])
expected_campaign.insert(expected_campaign.index(addition["campaignInsertAfter"]) + 1, new_mission)
if [m for m in campaign_missions if m != mission131] != expected_campaign:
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
    added_dossiers_present = later_dossiers.intersection(runtime.get("dossierIds", []))
    if v126["dossiers"]["reachable"] != live["dossiers"] - len(added_dossiers_present) or v126["patternAudio"]["cues"] != live["cues"]:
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
    migrated130 = runtime["profile130Migration"]
    if runtime["defaultDifficulty"] != df["default"] or runtime["dailyDifficulty"] != df["daily"] or runtime["profileChoice"] != df["default"] or migrated130 != {"fromVersion": df["profileVersion"], "toVersion": runtime["profileVersion"], "valid": True, "difficulty": df["default"], "preservesFields": True}:
        errors.append("V1.30 DEFAULT/DAILY/PROFILE DIFFICULTY MISMATCH")
    if set(runtime["lockedMissions"]) != (set(v130["runtimeSets"]["lockedMissions"]) | set(v131["runtimeSets"]["lockedMissionsAdded"]) | set(v144d["runtimeSets"]["lockedMissionsAdded"])) or new_mission not in runtime["difficultyMissions"]:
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
    if len(set(runtime["dossierIds"]) - later_dossiers) != v130["dossiers"]["reachable"] or any("place:" + m in runtime["dossierIds"] for m in v130["dossiers"]["excludedMissions"]):
        errors.append("V1.30 UNREACHABLE ENDLESS DOSSIER")

# v1.31 adds one reachable Chasse location. Its declared additions are removed only
# for the older exact-order/count assertions above; the complete current surface is
# checked here. Historical registries are never rewritten to follow the runtime.
group131 = re.search(rf'<optgroup label="{re.escape(addition131["menuGroup"])}">(.*?)</optgroup>', index)
if not group131 or re.findall(r'value="([^"]+)"', group131.group(1)) != [mission131]:
    errors.append("V1.31 CHASSE MENU GROUP MISMATCH")
if re.findall(r'<optgroup label="([^"]+)"', index) != addition131["menuGroups"]:
    errors.append("V1.31 MENU GROUP ORDER MISMATCH")
if index.count(f'value="{mission131}"') != 1 or index.count(f'data-briefing="{mission131}"') != addition131["briefingCount"]:
    errors.append("V1.31 MENU OR UNIQUE BRIEFING MISMATCH")
expected_campaign131 = list(expected_campaign)
expected_campaign131.insert(expected_campaign131.index(addition131["campaignInsertAfter"]) + 1, mission131)
if campaign_missions != expected_campaign131:
    errors.append("V1.31 ADDITIVE CAMPAIGN MAP MISMATCH")
if not re.search(rf'<a\b[^>]*data-campaign="{re.escape(addition131["campaignSite"])}"[^>]*href="[^\"]*contrat={mission131}"', campaign):
    errors.append("V1.31 CHASSE CAMPAIGN SITE MISMATCH")
if runtime:
    dossier_ids = runtime["dossierIds"]
    if len(dossier_ids) != v131["dossiers"]["reachable"] + len(v144d["dossiers"]["addedIds"]) or not later_dossiers.issubset(dossier_ids) or len(dossier_ids) != len(set(dossier_ids)):
        errors.append("V1.31 REACHABLE DOSSIERS MISMATCH")
    if any(id.split(":")[0] not in v131["dossiers"]["categories"] for id in dossier_ids) or any("place:" + m in dossier_ids for m in v131["dossiers"]["excludedMissions"]):
        errors.append("V1.31 PASSIVE OR ENDLESS DOSSIER LEAK")
    if not set(v131["runtimeSets"]["unlocksAdded"]).issubset(runtime["unlocks"]):
        errors.append("V1.31 CHASSE UNLOCKS MISSING")
if v131.get("balance_status") != "not_measured_with_players" or v131.get("productionReady") is not False:
    errors.append("UNVERIFIED V1.31 PRODUCTION OR BALANCE CLAIM")
if v131["chests"]["status"] != "prototype_tested":
    errors.append("V1.31 CHEST INTEGRATION PROOF MISSING")
for path in v131["registries"]:
    walk(json.loads((ROOT / path).read_text(encoding="utf8")), "$" + path)

# These short, disclosed fixtures target merge boundaries. They neither use local
# storage nor claim a played victory, full-run balance, browser rendering or FPS.
probe131 = subprocess.run(["node", "--input-type=module", "-e", """
import {create,step,addEnemy,raisePassive,equipWeapon,healPlayer,canExtract,SLOT_CAP,tryRicochet,MISSION_DEFS,enemyCap,
  evolve,choose,eligibleEvolutions,openSurvivalChest,chestRewardOptions,chestChoiceOptions,canUseChestCredits,buildAtMaximum,
  nextChestPage,cancelChestChoice,upgradeOffers,canSkip,canBanish,refreshRequisitions} from './prototype/core.mjs';
import {serializeRun,restoreRun} from './prototype/save.mjs';
import {HUNT,HUNT_MISSION,HUNT_UNLOCK,HUNT_SUCCESS} from './prototype/hunt.mjs';
import {newProfile,migrateProfile,maxMeta,earnedUnlocks,runCredits,runScore,settleRun} from './prototype/meta.mjs';
import {queenDefenseTicks,queenEscapeTicks} from './prototype/queen-site.mjs';
import {PASSIVE_RULES,GENERAL_PASSIVES,defensiveTerrainFactor} from './prototype/passives.mjs';
import {HUGGER_GRAB,attachHugger,attachedHugger} from './prototype/hugger-grab.mjs';
import {DOOR_PRESSURE,usesDoorPressure} from './prototype/door-pressure.mjs';
import {EXTRACTION_HOLD,usesExtractionHold,stepExtractionHold} from './prototype/extraction-hold.mjs';
import {EVOLUTION_LIMITS} from './prototype/weapon-evolutions.mjs';
import {SENSING,sensorAvailable,sensorDetects,sensingRange} from './prototype/sensing.mjs';
import {CHEST_REWARDS,newChestRewards} from './prototype/chest-choice.mjs';
const quiet=(weapon='weapon_m41a',mission='mission_survival',options={})=>{
  const s=create(131,weapon,mission,'marine',options);s.nextSpawn=1e9;return s;
};
const rank=(s,id,n=5)=>{for(let i=0;i<n;i++)if(!raisePassive(s,id))throw Error('fixture rank '+id);};
const rejected=document=>{try{restoreRun(JSON.stringify(document));return false;}catch{return true;}};
const hunt=quiet('weapon_m41a',HUNT_MISSION,{meta:maxMeta()}),q=quiet('weapon_m41a','mission_queen_lv426');
const unlockBeforeQueenKill=earnedUnlocks(q).includes(HUNT_UNLOCK);q.bossDefeated=true;
Object.assign(hunt.queen,{phase:'escape',freed:true,deadline:100});
const blockedByLiveQueen=!canExtract(hunt);hunt.bossDefeated=true;
const extractableAfterQueenKill=canExtract(hunt);hunt.state='won';
const legacy=newProfile();legacy.version=3;delete legacy.progression;
if(!legacy.unlocks.includes('crew:rain_carradine'))legacy.unlocks.push('crew:rain_carradine');
legacy.unlocks.push('crew:ellen_ripley');
const huntFixture={inMissionDefs:Object.hasOwn(MISSION_DEFS,HUNT_MISSION),enemyCap:enemyCap(HUNT_MISSION),
  defenseTicks:queenDefenseTicks(hunt),escapeTicks:queenEscapeTicks(hunt),combatMetaDisabled:Object.values(hunt.meta).every(v=>v===0),
  blockedByLiveQueen,extractableAfterQueenKill,unlockBeforeQueenKill,unlockAfterQueenKill:earnedUnlocks(q).includes(HUNT_UNLOCK),
  successAfterVictory:earnedUnlocks(hunt).includes(HUNT_SUCCESS),victoryCredits:runCredits(hunt),legacyRipleyUnlock:migrateProfile(legacy).unlocks.includes(HUNT_UNLOCK)};
const magazine=quiet();equipWeapon(magazine,'weapon_m56');magazine.p.ammo=7;magazine.supportWeapons[0].ammo=9;
rank(magazine,'passive_magazine');
const heal=quiet();rank(heal,'passive_firstaid');heal.p.hp=10;
const ordinaryHeal=healPlayer(heal,20),medicalHeal=healPlayer(heal,20,true),medicalStat=heal.stats.healed;
heal.p.hp=0;const noResurrection=healPlayer(heal,20)===0;
const terrain=quiet();rank(terrain,'passive_terrain');terrain.sentries=[{x:terrain.p.x,y:terrain.p.y,ammo:2,expires:100}];
const ranks=quiet();rank(ranks,GENERAL_PASSIVES[0].id);const rankCap=!raisePassive(ranks,GENERAL_PASSIVES[0].id);
for(const p of GENERAL_PASSIVES.slice(1,6))rank(ranks,p.id,1);
const slotCap=!raisePassive(ranks,GENERAL_PASSIVES[6].id);
const passiveFixture={count:GENERAL_PASSIVES.length,rankCap,slotCap,magazine:magazine.p.mag,ammoPreserved:magazine.p.ammo===7,
  supportMagazine:magazine.supportWeapons[0].mag,supportAmmoPreserved:magazine.supportWeapons[0].ammo===9,
  ordinaryHeal,medicalHeal,medicalStat,noResurrection,terrainFactor:defensiveTerrainFactor(terrain,{...terrain.p,type:'warrior'}),
  eliteImmune:defensiveTerrainFactor(terrain,{...terrain.p,type:'elite'})===1,queenImmune:defensiveTerrainFactor(terrain,{...terrain.p,type:'queen'})===1};
const neutral=quiet(),serialized=serializeRun(neutral),doc=JSON.parse(serialized);
delete doc.run.passiveState;delete doc.run.doorPressure;delete doc.run.extractionHold;
const migrated=restoreRun(JSON.stringify(doc)),badRank=JSON.parse(serialized),badFragment=JSON.parse(serialized);
badRank.run.extraPassives.passive_damage=6;
badFragment.run.bullets=[{x:neutral.p.x,y:neutral.p.y,vx:260,vy:0,damage:2,life:24,kind:'fragment',fragments:3}];
const migrationFixture={roundtrip:serializeRun(restoreRun(serialized))===serialized,lastDamageAt:migrated.passiveState.lastDamageAt,
  secondWindUsed:migrated.passiveState.secondWindUsed,extractionHold:migrated.extractionHold,
  doorPressureZero:Object.values(migrated.doorPressure).every(v=>v===0),excessRankRejected:rejected(badRank),recursiveFragmentRejected:rejected(badFragment)};
const revive=quiet('weapon_motion_tracker','mission_survival',{meta:maxMeta()});rank(revive,'passive_second_wind');
const gripper=addEnemy(revive,'hugger',revive.p.x+30,revive.p.y);
const acidInjury=s=>{s.p.hp=1;s.p.invuln=0;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,damage:2,life:2,kind:'gland_acid'});step(s);};
attachHugger(revive,gripper);acidInjury(revive);const metaReleased=!attachedHugger(revive)&&!revive.passiveState.secondWindUsed&&revive.meta.revive===0;
attachHugger(revive,gripper);acidInjury(revive);const passiveReleased=!attachedHugger(revive)&&revive.passiveState.secondWindUsed&&revive.state==='run';
attachHugger(revive,gripper);acidInjury(revive);const deathReleased=!attachedHugger(revive)&&revive.state==='dead';
const operation=quiet('weapon_m41a','mission_queen_operation');rank(operation,'passive_second_wind');acidInjury(operation);operation.state='won';
const revivalFixture={metaReleased,passiveReleased,deathReleased,acidTaken:revive.stats.acid,finalState:revive.state,
  operationAcidTaken:operation.operationStats.acid,cleanOperationUnlockPrevented:!earnedUnlocks(operation).includes('crew:bishop')};
const frag=quiet('weapon_grenades');frag.p.cooldown=1000;const victim=addEnemy(frag,'warrior',frag.p.x+80,frag.p.y);victim.hp=1;
frag.bullets.push({x:victim.x,y:victim.y,vx:260,vy:0,damage:2,life:24,kind:'fragment'});step(frag);
const explosiveKills=frag.stats.explosive;step(frag);rank(frag,'passive_ricochet');const rng=frag.rng;
const noRicochet=!tryRicochet(frag,{x:frag.p.x,y:frag.p.y,vx:260,vy:0,damage:2,life:24,kind:'fragment'},frag.p.x,frag.p.y);
const fragmentFixture={explosiveKills,countedOnce:frag.stats.explosive===explosiveKills,noRicochet,noExtraRng:rng===frag.rng};
const hold=quiet();Object.assign(hold.p,hold.exit);const holdStartedAtZero=stepExtractionHold(hold,true,true)==='started'&&hold.extractionHold===0;
hold.paused=true;stepExtractionHold(hold,true);const holdFrozenOnPause=hold.extractionHold===0;hold.paused=false;
hold.extractionHold=EXTRACTION_HOLD.ticks-1;const holdCompletedAt1800=stepExtractionHold(hold,true)==='complete'&&hold.extractionHold===1800;
hold.p.x+=EXTRACTION_HOLD.radius;const holdCancelledOutside=stepExtractionHold(hold,true)==='cancelled'&&hold.extractionHold===-1;
const navigationFixture={huntBreach:usesDoorPressure(HUNT_MISSION),huntHold:usesExtractionHold(HUNT_MISSION),
  endlessBreach:usesDoorPressure('mission_survival_endless'),endlessHold:usesExtractionHold('mission_survival_endless'),queenHold:usesExtractionHold('mission_queen_lv426'),
  holdStartedAtZero,holdFrozenOnPause,holdCompletedAt1800,holdCancelledOutside};
const sensing=quiet('weapon_motion_tracker');sensing.radarUntil=100;sensing.radarRange=500;sensing.p.marineHeading=0;
const contact=(dx,vx=1)=>({id:1,type:'warrior',x:sensing.p.x+dx,y:sensing.p.y,hp:20,sensorMotion:{tick:0,vx,vy:0}});
const unequippedUnavailable=!sensorAvailable(quiet()),frontDetected=sensorDetects(sensing,contact(100),()=>true),backExcluded=!sensorDetects(sensing,contact(-100),()=>true),stationaryExcluded=!sensorDetects(sensing,contact(100,0),()=>true);
sensing.rules.directives=['panne'];const distant=contact(400),unlitRange=sensingRange(sensing,500,distant,()=>true);
sensing.zones=[{x:distant.x,y:distant.y,r:36,lightRadius:100,until:100,kind:'flare'}];
const litRange=sensingRange(sensing,500,distant,()=>true);sensing.zones[0].active=false;
const inactiveLightRange=sensingRange(sensing,500,distant,()=>true);sensing.zones[0].active=true;
const blockedLightRange=sensingRange(sensing,500,distant,()=>false);sensing.rules.directives=['silence'];
const sensingFixture={unequippedUnavailable,frontDetected,backExcluded,stationaryExcluded,unlitRange,litRange,inactiveLightRange,blockedLightRange,silenceDisables:!sensorAvailable(sensing)};
const armed=(mission='mission_extract',recipes=true)=>{
  const s=quiet('weapon_m41a',mission);s.p.rank=8;
  for(const id of ['weapon_m56','weapon_m240','weapon_grenades','weapon_flare','weapon_pistol']){
    if(!equipWeapon(s,id))throw Error('fixture equip '+id);s.supportWeapons.at(-1).rank=8;
  }
  if(recipes)for(const id of ['passive_cadence','passive_stabilizer','passive_fuel','passive_magazine','passive_phosphor','passive_precision'])rank(s,id,3);
  return s;
};
const box=(s,kind='elite')=>s.chests.push({x:s.p.x,y:s.p.y,kind});
let choice=armed();box(choice,'boss');evolve(choice);
const firstPage=[...chestChoiceOptions(choice)],choiceToolsBlocked=!canSkip(choice)&&!canBanish(choice,choice.offers[0])&&!refreshRequisitions(choice);
nextChestPage(choice);choice=restoreRun(serializeRun(choice));
const savedSecondPage=choice.pendingChest.page===1,pageCoverage=new Set([...firstPage,...choice.offers]).size;
const reserved={x:choice.pendingChest.x,y:choice.pendingChest.y,kind:choice.pendingChest.kind};
const frozenChoice=serializeRun(choice);for(let n=0;n<3;n++)step(choice,{x:1,interact:true});
const choiceFreezesSimulation=serializeRun(choice)===frozenChoice;
cancelChestChoice(choice);
const cancellationReturnsChest=JSON.stringify(choice.chests)==JSON.stringify([reserved]);
const cancellationHasNoReward=JSON.stringify(choice.chestRewards)===JSON.stringify(newChestRewards())&&eligibleEvolutions(choice).length===6;
evolve(choice);const selected=choice.offers[0];choose(choice,selected);
const choiceRewardsOnce=choice.chestRewards.bosses===1&&choice.chestRewards.credits===50&&!choose(choice,selected)&&!cancelChestChoice(choice);
const ordinaryBoss=quiet('weapon_m41a','mission_extract');box(ordinaryBoss,'boss');openSurvivalChest(ordinaryBoss,0);
const bossRankGain=ordinaryBoss.p.rank-1,bossCredits=ordinaryBoss.chestRewards.credits;
ordinaryBoss.state='dead';const chestProfile=newProfile(),settled=settleRun(chestProfile,ordinaryBoss);
const bossSuccess=settled.unlocked.includes('success:boss_requisition'),settlesOnce=settleRun(chestProfile,ordinaryBoss)===null;
const full=armed('mission_extract',false);
for(const id of ['passive_damage','passive_mobility','passive_pickup','passive_mentorship','passive_firstaid','passive_awareness'])rank(full,id);
const fullBuildRecognized=buildAtMaximum(full);full.state='upgrade';full.offers=upgradeOffers(full);
const fullBuildCards=JSON.stringify(full.offers)===JSON.stringify(chestRewardOptions(full));choose(full,'reward:credits');
const levelCreditReward=full.chestRewards.credits;full.p.hp=20;box(full);evolve(full);choose(full,'reward:heal');
const perkHealing=full.p.hp-20;full.chestRewards.damage=9;box(full);evolve(full);choose(full,'reward:damage');box(full);evolve(full);
const damageCapped=full.chestRewards.damage===10&&!full.offers.includes('reward:damage')&&!choose(full,'reward:damage');cancelChestChoice(full);
const noCredits=[];let endlessNoProgression=true,scoreReward=0,ammoFallback=false,forbiddenCreditsRejected=false;
for(const mission of ['mission_salvage','mission_survival_endless']){
  const s=armed(mission,false);box(s,'boss');evolve(s);
  noCredits.push(!canUseChestCredits(s)&&!s.offers.includes('reward:credits')&&!choose(s,'reward:credits'));
  const before=runScore(s);choose(s,'reward:score');scoreReward=s.chestRewards.score;
  if(runScore(s)-before!==CHEST_REWARDS.score)throw Error('score fixture did not affect runScore');
  s.chestRewards.damage=10;for(const slot of [s.p,...s.supportWeapons]){slot.ammo=0;slot.reload=100;}
  // Décision 52 (v1.43) : le mode Infini n'est plus plafonné ; le repli sur les munitions se prouve aux Archives, toujours plafonnées.
  box(s);evolve(s);const ammoOffered=s.offers.includes('reward:ammo');
  if(mission==='mission_salvage'){choose(s,'reward:ammo');ammoFallback=ammoOffered&&[s.p,...s.supportWeapons].every(slot=>slot.ammo===slot.mag&&slot.reload===0);}
  else if(ammoOffered||!s.offers.includes('reward:damage')||!choose(s,'reward:damage')||s.chestRewards.damage!==11)throw Error('Infini : reglage de l armurier attendu sans plafond');
  if(mission==='mission_survival_endless'){
    const forged=JSON.parse(serializeRun(s));forged.run.chestRewards.credits=25;forbiddenCreditsRejected=rejected(forged);
    s.state='dead';const p=newProfile(),before=JSON.stringify({credits:p.credits,unlocks:p.unlocks,dossiers:p.dossiers});
    const end=settleRun(p,s);endlessNoProgression=end.credits===0&&!end.unlocked.length&&!end.dossiers.length&&
      JSON.stringify({credits:p.credits,unlocks:p.unlocks,dossiers:p.dossiers})===before;
  }
}
const active=armed();box(active,'boss');evolve(active);const pendingRaw=serializeRun(active);
const forgedChoicesRejected=[d=>d.pendingChest.page=2,d=>d.pendingChest.kind='queen',d=>d.offers[0]='reward:credits',d=>d.pendingChest.type='arbitrary',d=>d.chestRewards.damage=11]
  .every(change=>{const doc=JSON.parse(pendingRaw);change(doc.run);return rejected(doc);});
const legacyChest=JSON.parse(pendingRaw);delete legacyChest.run.chestRewards;delete legacyChest.run.pendingChest;
const oldChoice=restoreRun(JSON.stringify(legacyChest)),legacyChoiceKind=oldChoice.pendingChest.kind;
const legacyRewardsNeutral=JSON.stringify(oldChoice.chestRewards)===JSON.stringify(newChestRewards());
const damageHp=[];for(const bonus of [0,10]){
  const s=quiet('weapon_m41a','mission_extract');s.chestRewards.damage=bonus;const e=addEnemy(s,'egg',s.p.x+80,s.p.y);
  for(let n=0;n<12;n++)step(s);damageHp.push(e.hp);
}
const chestFixture={choiceToolsBlocked,savedSecondPage,pageCoverage,choiceFreezesSimulation,cancellationReturnsChest,cancellationHasNoReward,choiceRewardsOnce,
  bossRankGain,bossCredits,bossSuccess,settlesOnce,fullBuildRecognized,fullBuildCards,levelCreditReward,perkHealing,damageCapped,
  noCredits:noCredits.every(Boolean),endlessNoProgression,scoreReward,ammoFallback,forbiddenCreditsRejected,forgedChoicesRejected,
  legacyChoiceKind,legacyRewardsNeutral,damageHp};
console.log(JSON.stringify({parameters:{hunt:HUNT,passives:PASSIVE_RULES,passiveSlots:SLOT_CAP,parasite:HUGGER_GRAB,bulkheads:DOOR_PRESSURE,extraction:EXTRACTION_HOLD,evolutions:EVOLUTION_LIMITS,sensing:SENSING,chests:CHEST_REWARDS},
  passiveDefinitions:GENERAL_PASSIVES,fixtures:{hunt:huntFixture,passives:passiveFixture,migration:migrationFixture,revivals:revivalFixture,fragments:fragmentFixture,navigation:navigationFixture,sensing:sensingFixture,chests:chestFixture}}));
"""], cwd=ROOT, capture_output=True, text=True, timeout=30)
if probe131.returncode:
    errors.append("V1.31 RUNTIME PROBE FAILED: " + probe131.stderr[-1000:])
else:
    try:
        live131 = json.loads(probe131.stdout)
        if live131["parameters"] != v131["parameters"]:
            errors.append("V1.31 RUNTIME PARAMETERS MISMATCH")
        passives_registry = json.loads((ROOT / "data/passives.v131.json").read_text(encoding="utf8"))
        if live131["passiveDefinitions"] != [{k: p[k] for k in ("id", "label", "per")} for p in passives_registry["passives"]]:
            errors.append("V1.31 GENERAL PASSIVE DEFINITIONS MISMATCH")
        if live131["fixtures"].keys() != v131["fixtures"].keys():
            errors.append("V1.31 RUNTIME FIXTURE GROUPS MISMATCH")
        for name, expected in v131["fixtures"].items():
            if name == "passives":  # v1.77, décision 73 : M41A à 99 coups (+2 charges tactiques) ; le registre v1.31 reste intact
                expected = {**expected, "magazine": 101}
            if live131["fixtures"].get(name) != expected:
                errors.append(f"V1.31 {name.upper()} FIXTURE MISMATCH: {json.dumps(live131['fixtures'].get(name), ensure_ascii=False)}")
    except (json.JSONDecodeError, KeyError) as exc:
        errors.append("V1.31 RUNTIME PROBE INVALID DATA: " + str(exc))

# v1.32 keeps all historical registries byte-for-byte. Its parameter/save probe
# is complemented by a small, fixed suite of executable integration fixtures:
# checking exported constants alone cannot prove a volley, a hit or a migration.
historical_paths132 = {f"data/prototype-v{n}.json" for n in (121, 122, 123, 124, 125, 126, 130, 131)}
if set(v132["historicalRegistrySha256"]) != historical_paths132 or v132["historicalRegistriesChanged"] != 0:
    errors.append("V1.32 HISTORICAL REGISTRY CONTRACT MISMATCH")
for path, digest in v132["historicalRegistrySha256"].items():
    if path not in historical_paths132 or hashlib.sha256((ROOT / path).read_bytes()).hexdigest() != digest:
        errors.append("V1.32 HISTORICAL REGISTRY CHANGED: " + path)
if v132.get("prototype_status") != "prototype_tested" or v132.get("productionReady") is not False or v132.get("balance_status") != "not_measured_with_players" or v132.get("classification") != "original_gameplay_adaptation":
    errors.append("UNVERIFIED V1.32 PRODUCTION, CANON OR BALANCE CLAIM")
if set(v132["requiredSubtests"]) != {f"BL-COH-{n}" for n in range(61, 72)} or any(not tests for tests in v132["requiredSubtests"].values()):
    errors.append("V1.32 ELEVEN-TICKET FIXTURE COVERAGE MISMATCH")
probe132 = subprocess.run(["node", "--input-type=module", "-e", """
import {TARGETING,smartgunTargetCount} from './prototype/tactical-targeting.mjs';
import {DEPLOYMENTS,sentryCapacity,circuitLifetime,circuitInterval,acidProtected} from './prototype/deployment-evolutions.mjs';
import {UTILITY_EVOLUTIONS} from './prototype/utility-evolutions.mjs';
import {COUNTERFIRE,validCounterfire} from './prototype/counterfire.mjs';
import {HORDE_CONTACT_XP} from './prototype/world-contacts.mjs';
import {precisionRangeFactor,precisionPierce,stabilizerSpreadFactor} from './prototype/passives.mjs';
import {create,deploy,addEnemy,step} from './prototype/core.mjs';
import {serializeRun,restoreRun} from './prototype/save.mjs';
const ranks=Array.from({length:6},(_,n)=>n),round=n=>Number(n.toFixed(8));
const run=create(132,'weapon_sentry','mission_extract','marine');deploy(run);
const raw=serializeRun(run),doc=JSON.parse(raw),expires=doc.run.sentries[0].expires;
delete doc.run.acidShieldUntil;delete doc.run.p.aimLock;delete doc.run.p.counterfire;
delete doc.run.sentries[0].channel;delete doc.run.sentries[0].corrosionTicks;
const old=restoreRun(JSON.stringify(doc));
const combat=id=>{const s=create(132,id,'mission_extract','marine');s.enemies=[];s.nextSpawn=1e9;return s;};
const body=(s,x,y)=>{const e=addEnemy(s,'warrior',s.p.x+x,s.p.y+y);if(!e)throw Error('dense-target fixture body');e.hp=1000;e.speed=0;return e;};
const flame=combat('weapon_m240'),near=body(flame,40,0),cone=[[-100,5],[-110,-5],[-120,10]].map(([x,y])=>body(flame,x,y));
step(flame);
const grenade=combat('weapon_grenades');body(grenade,45,0);const group=[[200,0],[200,20],[220,20]].map(([x,y])=>body(grenade,x,y));
step(grenade);const resumed=restoreRun(serializeRun(grenade));
const coreTargetingProbe={flameChosenCluster:flame.p.aimLock?.id===cone[0].id,flameClusterDamage:cone.map(e=>1000-e.hp),flameNearDamage:1000-near.hp,
  flameAmmo:flame.p.ammo,grenadeChosenCluster:grenade.p.aimLock?.id===group[0].id,grenadeFlightTicks:grenade.bullets[0]?.flightTicks,grenadeAmmo:grenade.p.ammo};
for(let n=0;n<20;n++){step(grenade);step(resumed);}coreTargetingProbe.grenadeResumeExact=serializeRun(grenade)===serializeRun(resumed);
console.log(JSON.stringify({parameters:{targeting:TARGETING,linkedPassiveRanks0Through5:{
  precisionRange:ranks.map(n=>round(precisionRangeFactor(n))),precisionPierce:ranks.map(precisionPierce),
  stabilizerSpread:ranks.map(n=>round(stabilizerSpreadFactor(n))),ordinarySmartgunTargets:ranks.map(n=>smartgunTargetCount(false,n)),
  evolvedSmartgunTargets:ranks.map(n=>smartgunTargetCount(true,n)),sentryCapacity:ranks.map(sentryCapacity),
  sentryLifetime1800:ranks.map(n=>circuitLifetime(1800,n)),sentryInterval18:ranks.map(n=>circuitInterval(18,n)),acidProtected:ranks.map(acidProtected)},
  deployments:DEPLOYMENTS,utilities:UTILITY_EVOLUTIONS,counterfire:COUNTERFIRE,worldContactXP:HORDE_CONTACT_XP},
  neutralSaveProbe:{schemaVersion:doc.schemaVersion,roundtrip:serializeRun(restoreRun(raw))===raw,
    legacyShield:old.acidShieldUntil,legacyAimLockAbsent:!Object.hasOwn(old.p,'aimLock'),legacyCounterfireAbsent:!Object.hasOwn(old.p,'counterfire'),
    legacySentryChannel:old.sentries[0].channel,legacySentryWear:old.sentries[0].corrosionTicks,legacySentryLifetimeUnchanged:old.sentries[0].expires===expires,
    validationDoesNotMutateRun:serializeRun(run)===raw,
    nonMonotoneCounterfireRejected:!validCounterfire([{enemyId:1,at:10},{enemyId:2,at:9}],10,3)},coreTargetingProbe}));
"""], cwd=ROOT, capture_output=True, text=True, timeout=30)
if probe132.returncode:
    errors.append("V1.32 PARAMETER/SAVE PROBE FAILED: " + probe132.stderr[-1000:])
else:
    try:
        live132 = json.loads(probe132.stdout)
        for key in ("parameters", "neutralSaveProbe", "coreTargetingProbe"):
            if live132[key] != v132[key]:
                errors.append(f"V1.32 {key.upper()} MISMATCH: " + json.dumps(live132[key], ensure_ascii=False))
    except (json.JSONDecodeError, KeyError) as exc:
        errors.append("V1.32 PARAMETER/SAVE PROBE INVALID DATA: " + str(exc))
test_files132 = (
    "prototype/tactical-targeting.test.mjs", "prototype/deployment-evolutions.test.mjs", "prototype/utility-evolutions.test.mjs",
    "prototype/counterfire.test.mjs", "prototype/world-contacts.test.mjs", "prototype/world-horde.test.mjs", "prototype/world-tracker.test.mjs",
    "prototype/effects-budget-v132.test.mjs",
)
tests_passed132 = 0
if tuple(v132["testFiles"]) != test_files132:
    errors.append("V1.32 TARGETED TEST FILES MISMATCH")
elif any(not (ROOT / path).is_file() for path in test_files132):
    errors.append("V1.32 TARGETED FIXTURE FILE MISSING")
else:
    tests132 = subprocess.run(["node", "--test", "--test-isolation=none", "--test-reporter=tap", *test_files132],
                              cwd=ROOT, capture_output=True, text=True, timeout=30)
    summary132 = {key: int(value) for key, value in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tests132.stdout, re.M)}
    subtests132 = set(re.findall(r"^# Subtest: (.+)$", tests132.stdout, re.M))
    if tests132.returncode or not summary132 or summary132.get("tests", 0) < v132["validation"]["targetedNode"]["minimumTests"] or summary132.get("pass") != summary132.get("tests") or any(summary132.get(key, 1) for key in ("fail", "cancelled", "skipped", "todo")):
        errors.append("V1.32 REAL-EFFECT/SAVE FIXTURES FAILED: " + (tests132.stderr + tests132.stdout)[-1600:])
    for ticket, required in v132["requiredSubtests"].items():
        missing = set(required) - subtests132
        if missing:
            errors.append(f"V1.32 {ticket} EXECUTED FIXTURE MISSING: {sorted(missing)}")
    missing_integration132 = set(v132["integrationSubtests"]) - subtests132
    if missing_integration132:
        errors.append(f"V1.32 MIXED-WEAPON INTEGRATION FIXTURE MISSING: {sorted(missing_integration132)}")
    tests_passed132 = summary132.get("pass", 0)

# v1.33: permissions retained by migration are not invented gameplay proofs.
# Nine short probes below expose effects/meta/save results; terminal facts and the
# 3599-tick checkpoint are disclosed in the addendum, not described as played wins.
historical_paths133 = historical_paths132 | {"data/prototype-v132.json"}
if set(v133["historicalRegistrySha256"]) != historical_paths133 or v133["historicalRegistriesChanged"] != 0:
    errors.append("V1.33 HISTORICAL REGISTRY CONTRACT MISMATCH")
for path, digest in v133["historicalRegistrySha256"].items():
    if path not in historical_paths133 or hashlib.sha256((ROOT / path).read_bytes()).hexdigest() != digest:
        errors.append("V1.33 HISTORICAL REGISTRY CHANGED: " + path)
if v133.get("prototype_status") != "prototype_tested" or v133.get("productionReady") is not False or v133.get("balance_status") != "not_measured_with_players" or v133.get("classification") != "original_gameplay_adaptation":
    errors.append("UNVERIFIED V1.33 PRODUCTION, CANON OR BALANCE CLAIM")
if set(v133["fixtures"]) != {f"BL-COH-{n}" for n in range(72, 81)} or set(v133["requiredSubtests"]) != set(v133["fixtures"]):
    errors.append("V1.33 NINE-TICKET FIXTURE COVERAGE MISMATCH")
probe133 = subprocess.run(["node", "--input-type=module", "-e", """
import {create,step,addEnemy,xpNeeded,sceneOf,doorCenter} from './prototype/core.mjs';
import {serializeRun,restoreRun} from './prototype/save.mjs';
import {PROFILE_VERSION,newProfile,migrateProfile,validProfile,runCredits,runScore,runSignature,earnedUnlocks,settleRun,weaponLocked} from './prototype/meta.mjs';
import {MAX_ALERT,ALERT,DYNAMIC_ALERT_MISSIONS,NOISY_OBJECTIVES,currentAlert,newAlertState} from './prototype/dynamic-alert.mjs';
import {SAS_DEFENSE} from './prototype/success-stats.mjs';
import {ACCESS_VERSION,LEGACY_ACCESS_VERSION,OPERATION_UNLOCK_TICKS,CHAPTERS,recordProgress,missionAccess,chapterUnlocked,profileAccessReason,worldAccess,hasLegacyAccess} from './prototype/progression.mjs';
import {WORLD_ACCESS_VERSION,LEGACY_WORLD_ACCESS_VERSION,beginWorld,encodeWorld,decodeWorld} from './prototype/world-engine.mjs';
import {hadleyHorde} from './prototype/world-horde.mjs';
import {starterWeapon} from './prototype/survival.mjs';
const quiet=(weapon='weapon_m41a',mission='mission_extract')=>{const s=create(133,weapon,mission,'marine');s.enemies=[];s.nextSpawn=1e9;return s;};
const copy=s=>restoreRun(serializeRun(s));
const win=(mission='mission_survival',difficulty='colonial')=>{const s=create(133,starterWeapon(mission),mission,undefined,{difficulty});s.state='won';s.tick=(mission==='mission_survival_apc'?2100:1500)*60;return s;};
const prove=(p,mission,difficulty='colonial')=>recordProgress(p,win(mission,difficulty));
const oldProfile=version=>{const p=newProfile();delete p.progression;p.version=version;p.unlocks.push('crew:rain_carradine','weapon:weapon_m240');
  p.ranks.physique=1;p.credits=1234;p.earned=1434;p.runs=8;p.bestScore=901;
  p.choices={directives:[],alert:4,difficulty:'nightmare'};p.dossiers=['place:hadley:assembly'];
  if(version<3)delete p.choices.difficulty;if(version===1){delete p.choices;delete p.dossiers;delete p.daily;}return p;};
const alert=quiet();alert.p.reload=10000;alert.p.invuln=10000;alert.stats.tier=500;alert.p.xp=2;
alert.drops.push({x:alert.p.x+200,y:alert.p.y,xp:7});const threshold=xpNeeded(alert),old=addEnemy(alert,'warrior',alert.p.x+100,alert.p.y);old.speed=0;
const credits=[runCredits(alert)];Object.assign(alert.p,alert.terminal);step(alert,{interact:true});credits.push(runCredits(alert));
alert.stats.tier=1000;credits.push(runCredits(alert));const fresh=addEnemy(alert,'warrior',alert.p.x+100,alert.p.y);fresh.speed=0;
const flat={...alert,alertState:newAlertState(alert)},legacyAlert=JSON.parse(serializeRun(alert));delete legacyAlert.run.alertState;
for(const e of legacyAlert.run.enemies)delete e.alertAtBirth;const restoredAlert=restoreRun(JSON.stringify(legacyAlert));
const f72={credits,initial:alert.rules.alert,current:currentAlert(alert),oldBirth:old.alertAtBirth,newBirth:fresh.alertAtBirth,
  oldOrbUnchanged:alert.drops[0].xp===7,bankedXpUnchanged:alert.p.xp===2,thresholdUnchanged:xpNeeded(alert)===threshold,
  scoreAndSignatureInitial:runScore(alert)===runScore(flat)&&runSignature(alert)===runSignature(flat),saveExact:serializeRun(copy(alert))===serializeRun(alert),
  legacyEvents:restoredAlert.alertState.events.length,legacyCurrent:currentAlert(restoredAlert),legacyCredits:runCredits(restoredAlert)};
const fire=quiet('weapon_m240');fire.p.rank=8;
const egg=()=>addEnemy(fire,'egg',fire.p.x+80,fire.p.y);
for(let n=0;n<29;n++)egg();step(fire);const before=fire.stats.burnedEggs,beforeUnlock=earnedUnlocks(fire).includes('weapon:weapon_m240');
egg();fire.p.cooldown=0;step(fire);const legacyFire=JSON.parse(serializeRun(fire));delete legacyFire.run.stats.burnedEggs;delete legacyFire.run.sasDefense;
const restoredFire=restoreRun(JSON.stringify(legacyFire));
const f73={before,beforeUnlock,after:fire.stats.burnedEggs,afterUnlock:earnedUnlocks(fire).includes('weapon:weapon_m240'),ordinaryEggs:fire.stats.eggs,
  saveExact:serializeRun(copy(fire))===serializeRun(fire),legacyBurned:restoredFire.stats.burnedEggs,legacyUnlock:earnedUnlocks(restoredFire).includes('weapon:weapon_m240')};
const held=quiet('weapon_motion_tracker'),door=sceneOf(held).doors[0],point=doorCenter(door);
Object.assign(held.p,{x:point.x-48,y:point.y,invuln:1000000});addEnemy(held,'spitter',point.x+120,point.y);
held.tick=3599;held.sasDefense={doorId:door.id,ticks:3599,bestTicks:3599};
const checkpointSaveExact=serializeRun(copy(held))===serializeRun(held),beforeSas=earnedUnlocks(held).includes('weapon:weapon_sentry');step(held);
const afterTicks=held.sasDefense.ticks,afterSas=earnedUnlocks(held).includes('weapon:weapon_sentry');held.p.x-=100;step(held);
const pSas=newProfile(),starterLockedBefore=weaponLocked(pSas,'mission_survival','weapon_sentry');held.state='dead';settleRun(pSas,held);
const f74={beforeUnlock:beforeSas,afterTicks,afterUnlock:afterSas,checkpointSaveExact,afterLeaving:held.sasDefense.ticks,bestRetained:held.sasDefense.bestTicks,
  starterLockedBefore,starterUnlockedAfterSettlement:!weaponLocked(pSas,'mission_survival','weapon_sentry')};
const pOps=newProfile(),milestone=quiet('weapon_m41a','mission_survival');milestone.tick=OPERATION_UNLOCK_TICKS-1;
const opsBefore=recordProgress(pOps,milestone).changed;milestone.tick++;const opsChanged=recordProgress(pOps,milestone).changed;
const idempotent=!recordProgress(pOps,milestone).changed,queenOperation=missionAccess(pOps,'mission_queen_operation').allowed,bettyBeforeChapter=missionAccess(pOps,'mission_betty_route').allowed;
for(const id of ['mission_survival','mission_survival_f79','mission_survival_f92'])prove(pOps,id);
const f75={before:opsBefore,milestone:opsChanged,queenOperation,bettyBeforeChapter,bettyAfterChapter:missionAccess(pOps,'mission_betty_route').allowed,
  shortQueenOpen:missionAccess(newProfile(),'mission_queen_lv426').allowed,seegsonOpen:missionAccess(newProfile(),'mission_seegson_lockdown').allowed,idempotent};
const pArchive=newProfile();prove(pArchive,'mission_survival');prove(pArchive,'mission_survival_apc','recruit');
const sameChapterWins=[...pArchive.progression.wins],sameChapterLocked=!missionAccess(pArchive,'mission_salvage').allowed;prove(pArchive,'mission_survival_f79','recruit');
const f76={sameChapterWins,sameChapterLocked,twoChapterWins:pArchive.progression.wins,archivesOpen:missionAccess(pArchive,'mission_salvage').allowed};
const nextChapterByDifficulty=['recruit','colonial','veteran','nightmare'].map(difficulty=>{const p=newProfile();prove(p,'mission_survival',difficulty);return chapterUnlocked(p,'F79');});
const oneStep=newProfile();prove(oneStep,'mission_survival');
const f77={nextChapterByDifficulty,oneStepOnly:chapterUnlocked(oneStep,'F79')&&!chapterUnlocked(oneStep,'F92'),progressionValid:validProfile(oneStep)};
const pRain=newProfile(),rainInitiallyLocked=!!profileAccessReason(pRain,'mission_extract',{crewId:'rain_carradine',weaponId:'weapon_f44aa'});
for(const c of CHAPTERS.slice(0,5))prove(pRain,c.missionId);const beforeC17Locked=!pRain.unlocks.includes('crew:rain_carradine');prove(pRain,'mission_survival_c17');prove(pRain,'mission_survival_c17');
const f78={rainInitiallyLocked,beforeC17Locked,romulusOpen:chapterUnlocked(pRain,'F24'),rainGrantedOnce:pRain.unlocks.filter(id=>id==='crew:rain_carradine').length===1,
  f44NotWeaponGated:!weaponLocked(newProfile(),'mission_salvage','weapon_f44aa')};
const pWorld=newProfile(),freshHordeLocked=!worldAccess(pWorld,'hadley-horde').allowed,world=beginWorld(hadleyHorde),oldWorld=JSON.parse(encodeWorld(world));
delete oldWorld.accessVersion;const restoredWorld=decodeWorld(JSON.stringify(oldWorld),hadleyHorde);if(!restoredWorld)throw Error('legacy world fixture rejected');
const legacyWorldResaved=decodeWorld(encodeWorld(restoredWorld),hadleyHorde).accessVersion;
const legacyWorldGate=worldAccess(pWorld,'hadley-horde',{legacyResume:restoredWorld.accessVersion===132});prove(pWorld,'mission_survival','recruit');
const f79={freshHordeLocked,ordinaryWorldOpen:worldAccess(newProfile(),'hadley').allowed,recruitWinOpensHorde:worldAccess(pWorld,'hadley-horde').allowed,
  newWorldMarker:world.accessVersion,legacyWorldMarker:restoredWorld.accessVersion,legacyWorldResaved,
  legacyContinuationOnly:legacyWorldGate.allowed&&legacyWorldGate.legacyResume&&!worldAccess(newProfile(),'hadley-horde').allowed};
const originals=[1,2,3].map(oldProfile),serialized=originals.map(JSON.stringify),profiles=originals.map(migrateProfile),neutral=newProfile();
const corrupt=newProfile();delete corrupt.progression;
const newRun=quiet('weapon_m41a','mission_salvage'),oldRun=JSON.parse(serializeRun(newRun));delete oldRun.run.accessVersion;const restoredRun=restoreRun(JSON.stringify(oldRun));
const legacyGate=missionAccess(neutral,'mission_salvage',{run:restoredRun});
const f80={versions:profiles.map(p=>p.version),grants:profiles.map(p=>p.progression.grants.length),valid:profiles.every(validProfile),
  balancesAndPurchasesPreserved:profiles.every((p,i)=>['credits','earned','ranks','runs','bestScore'].every(k=>JSON.stringify(p[k])===JSON.stringify(originals[i][k]))),
  achievementsPreserved:profiles.every(p=>p.unlocks.includes('weapon:weapon_m240')),noInventedProofs:profiles.every(p=>['survived15','wins','colonialWins'].every(k=>p.progression[k].length===0)),
  sourceUnchanged:originals.every((p,i)=>JSON.stringify(p)===serialized[i]),newProfileNoGrants:neutral.progression.grants.length===0,
  legacySentryPermissionWithoutAchievement:profiles.every(p=>hasLegacyAccess(p,'weapon:weapon_sentry')&&!p.unlocks.includes('weapon:weapon_sentry')&&!weaponLocked(p,'mission_survival','weapon_sentry')),
  currentCorruptionRejected:!validProfile(migrateProfile(corrupt)),newRunMarker:newRun.accessVersion,legacyRunMarker:restoredRun.accessVersion,
  legacyRunResaved:restoreRun(serializeRun(restoredRun)).accessVersion,legacyContinuationOnly:legacyGate.allowed&&legacyGate.legacyResume&&!missionAccess(neutral,'mission_salvage').allowed};
console.log(JSON.stringify({parameters:{profileVersion:PROFILE_VERSION,accessVersion:ACCESS_VERSION,legacyAccessVersion:LEGACY_ACCESS_VERSION,
  worldAccessVersion:WORLD_ACCESS_VERSION,legacyWorldAccessVersion:LEGACY_WORLD_ACCESS_VERSION,operationUnlockTicks:OPERATION_UNLOCK_TICKS,
  chapterOrder:CHAPTERS.map(c=>c.id),chapterMissions:CHAPTERS.map(c=>c.missionId),maximumAlert:MAX_ALERT,alertFactors:ALERT,
  dynamicAlertMissions:DYNAMIC_ALERT_MISSIONS,noisyObjectives:NOISY_OBJECTIVES,sasDefense:SAS_DEFENSE},
  fixtures:{'BL-COH-72':f72,'BL-COH-73':f73,'BL-COH-74':f74,'BL-COH-75':f75,'BL-COH-76':f76,'BL-COH-77':f77,'BL-COH-78':f78,'BL-COH-79':f79,'BL-COH-80':f80}}));
"""], cwd=ROOT, capture_output=True, text=True, timeout=30)
if probe133.returncode:
    errors.append("V1.33 EFFECT/META/SAVE PROBE FAILED: " + probe133.stderr[-1500:])
else:
    try:
        live133 = json.loads(probe133.stdout)
        expected133 = json.loads(json.dumps(v133["parameters"]))
        for key, change in v144d["parametersV133"].items():
            expected133[key].insert(expected133[key].index(change["insertAfter"]) + 1, change["add"])
        if live133["parameters"] != expected133:
            errors.append("V1.33 PARAMETERS MISMATCH: " + json.dumps(live133["parameters"], ensure_ascii=False))
        for ticket, expected in v133["fixtures"].items():
            if live133["fixtures"].get(ticket) != expected:
                errors.append(f"V1.33 {ticket} EFFECT/META/SAVE FIXTURE MISMATCH: " + json.dumps(live133["fixtures"].get(ticket), ensure_ascii=False))
    except (json.JSONDecodeError, KeyError) as exc:
        errors.append("V1.33 RUNTIME PROBE INVALID DATA: " + str(exc))
test_files133 = ("prototype/dynamic-alert.test.mjs", "prototype/success-stats.test.mjs", "prototype/progression.test.mjs", "prototype/world-engine.test.mjs")
tests_passed133 = 0
if tuple(v133["testFiles"]) != test_files133:
    errors.append("V1.33 TARGETED TEST FILES MISMATCH")
else:
    tests133 = subprocess.run(["node", "--test", "--test-isolation=none", "--test-reporter=tap", *test_files133],
                              cwd=ROOT, capture_output=True, text=True, timeout=30)
    summary133 = {key: int(value) for key, value in re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", tests133.stdout, re.M)}
    subtests133 = set(re.findall(r"^# Subtest: (.+)$", tests133.stdout, re.M))
    if tests133.returncode or not summary133 or summary133.get("tests", 0) < v133["validation"]["targetedNode"]["minimumTests"] or summary133.get("pass") != summary133.get("tests") or any(summary133.get(key, 1) for key in ("fail", "cancelled", "skipped", "todo")):
        errors.append("V1.33 REAL-EFFECT/META/SAVE FIXTURES FAILED: " + (tests133.stderr + tests133.stdout)[-1800:])
    for ticket, required in v133["requiredSubtests"].items():
        missing = set(required) - subtests133
        if missing:
            errors.append(f"V1.33 {ticket} EXECUTED FIXTURE MISSING: {sorted(missing)}")
    tests_passed133 = summary133.get("pass", 0)

if errors:
    print("\n".join(errors), file=sys.stderr); sys.exit(1)
print(f"PASS prototype v1.21: {len(seen)} capacités, Survie {sv['durationSeconds']} s, {len(times)} élites, menus {list(data['menus'])}.")
print(f"PASS prototype v1.22: {len(code_modules)} modules de secteur, plafond Survie {d['survivalEnemyCap']}.")
print(f"PASS prototype v1.23: {len(code_reqs)} réquisitions, {len(code_unlocks)} déblocages, Opération {op['descentSeconds']} s, carte de campagne {len(v123['campaignMap'])} contrats.")
print(f"PASS prototype v1.24: {len(v124['rules']['directives'])} directives, convoi APC {ap['durationSeconds']} s, Route de la Betty {len(bt['objectives'])} objectifs, horde {hz['durationSeconds']} s, carte de campagne {len(v124['campaignMap'])} contrats + {len(v124['campaignWorlds'])} monde.")
print(f"PASS prototype v1.25: {len(code_roster)} ennemis de la franchise, {len(arsenal_data['weapons'])} armes, {len(v125['heroAbilities'])} héros, {len(v125['filmSurvivals'])} Survies par film.")
print(f"PASS prototype v1.26: {len(v126['filmSectors'])} secteurs de film, {len(v126['heroUnlocks'])} déblocages de héros, {v126['dossiers']['reachable']} fiches de Dossiers, {len(v126['patternAudio']['cues'])} motifs sonores.")
print(f"PASS prototype v1.30: {len(v130['difficulty']['definitions'])} difficultés, Infini ajouté aux menus/liens sans changer l'ordre historique, score seul sur deux fixtures terminales, {v130['dossiers']['reachable']} Dossiers historiques avant l'ajout v1.31.")
print(f"PASS prototype v1.31: Chasse ajoutée sans changer l'ordre historique, {v131['dossiers']['reachable']} Dossiers, 13 passifs, paramètres et {len(v131['fixtures'])} groupes de fixtures de fusion vérifiés.")
print(f"Coffres v1.31 : {v131['chests']['status']} — {v131['chests']['proof']}")
print(f"PASS prototype v1.32: 11 tickets, paramètres par rang, migration neutre, {tests_passed132} fixtures ciblées d'effets réels/sauvegarde, 8 registres historiques intacts.")
print(f"PASS prototype v1.33: 9 probes d'effets/méta/reprise, {tests_passed133} fixtures ciblées, profil v3 migré vers v4, 9 registres historiques intacts.")
print("Statuts = tests Node du prototype. Équilibrage, ressenti et fidélité visuelle : NON MESURÉS.")

sys.stdout.flush()
subprocess.run([sys.executable, str(ROOT / "scripts/validate_expedition_v134.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_survival_v135.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_solo_v136.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_career_v137.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_command_v138.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_relief_v139.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_frontier_v140.py")], cwd=ROOT, check=True)
subprocess.run([sys.executable, str(ROOT / "scripts/validate_response_v141.py")], cwd=ROOT, check=True)
