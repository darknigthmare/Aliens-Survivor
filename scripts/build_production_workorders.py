"""Generate a deterministic production task register, not assets or completion claims."""
import csv
import json
import sys
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

def read(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))

def build():
    entities = {}
    for category in ("characters", "weapons", "enemies", "bosses", "stages"):
        for source, rows in [(category + ".json", read(category + ".json")[category]),
                             ("original-expansion.json", read("original-expansion.json").get(category, []))]:
            for row in rows:
                if row["id"] in entities:
                    raise ValueError("duplicate entity ID: " + row["id"])
                entities[row["id"]] = (category, source, row)
    task_types = {
        "characters": ["reference", "turnaround", "atomic_parts", "idle_move", "combat_interaction", "audio_vfx", "integration", "in_game_qa"],
        "enemies": ["reference", "turnaround", "atomic_parts", "idle_move", "attack_reaction_death", "audio_vfx", "integration", "in_game_qa"],
        "bosses": ["reference", "turnaround", "atomic_parts", "phase_animations", "telegraphs_and_vfx", "audio", "integration", "in_game_qa"],
        "weapons": ["reference", "atomic_parts", "weapon_poses", "fire_reload", "projectile_and_impact_if_applicable", "audio", "integration", "in_game_qa"],
        "stages": ["reference_or_original_plan", "room_layout", "tiles_and_props", "collision_nav_and_doors", "lighting_and_fx", "audio", "integration", "in_game_qa"],
    }
    workorders = []
    seen = set()
    backlog = read("art-backlog.v1.json")
    assert len(backlog["tasks"]) == backlog["count"]
    for task in backlog["tasks"]:
        eid = task["entityId"]
        category, source, entity = entities[eid]
        if eid in seen or category != task["category"]:
            raise ValueError("duplicate or mismatched art task: " + eid)
        seen.add(eid)
        for stage in task_types[category]:
            workorders.append({
                "taskId": task["taskId"] + ":" + stage, "entityId": eid,
                "entityName": entity["name"], "category": category,
                "continuity": task["continuity"], "definitionFile": "data/" + source,
                "origin": "original_lore_friendly" if source == "original-expansion.json" else "franchise_adaptation",
                "deliverable": stage, "status": "UNASSESSED" if task["productionStatus"] != "MISSING" else "MISSING",
                "directionCountTarget": task["directionCountTarget"],
                "partSeparation": task["partSeparation"], "requiresRightsReview": source != "original-expansion.json",
                "referenceStatus": task["referenceStatus"], "productionAllowed": False,
                "completionEvidence": []
            })
    if seen != set(entities):
        raise ValueError("entity/art coverage mismatch: " + str(sorted(set(entities) - seen)))
    skills = read("skills.json")
    for group in ("passives", "actives", "evolutions"):
        for skill in skills[group]:
            for step in ("mechanic_implementation", "balance_test", "ui_audio_feedback", "in_game_qa"):
                workorders.append({"taskId": "gameplay:" + skill["id"] + ":" + step, "entityId": skill["id"],
                    "entityName": skill["name"], "category": "gameplay_" + group, "continuity": "GAMEPLAY_ADAPTATION",
                    "definitionFile": "data/skills.json", "origin": "gameplay_adaptation", "deliverable": step,
                    "status": "MISSING" if skill.get("gameplay_status") == "spec_only" else "UNASSESSED",
                    "directionCountTarget": 0, "partSeparation": [], "requiresRightsReview": True,
                    "referenceStatus": "design_spec_only", "productionAllowed": False, "completionEvidence": []})
    # Supplementary licensed-game research assets are NOT playable-roster entity IDs.
    # Keep 125 original art rows unchanged and never imply 1:1 sprite completion.
    media = read("media-original-art-backlog-v81.json")
    assert media["version"] == "v0.81"
    assert len(media["tasks"]) == media["count"] == 18
    assert len({t["entityId"] for t in media["tasks"]}) == 18
    assert not set(t["entityId"] for t in media["tasks"]) & set(entities)
    media_stages = {
        "enemies": ["source_frame_review", "turnaround", "atomic_parts", "idle_and_locomotion",
                    "attack_projectiles", "hit_death", "integration", "in_game_visual_qa"],
        "bosses": ["source_frame_review", "turnaround", "atomic_parts", "boss_poses_phases",
                   "attack_projectiles", "hit_death", "integration", "in_game_visual_qa"],
        "weapons": ["source_frame_review", "held_turnaround", "atomic_parts", "weapon_poses",
                    "fire_reload", "projectile_and_impact", "integration", "in_game_visual_qa"],
    }
    for task in media["tasks"]:
        assert task["productionStatus"] == "MISSING" and task["visualQA"] == "not_assessed"
        assert task["sourceManifestSha"] == media["sourceBlobSha"]
        assert task["rights"] == "review_required" and not task["productionAllowed"]
        assert task["assetPaths"] == [] and task["verifiedFrameIds"] == []
        for stage in media_stages[task["category"]]:
            workorders.append({
                "taskId": task["taskId"] + ":" + stage,
                "entityId": task["entityId"], "entityName": task["name"],
                "category": "reference_" + task["category"],
                "continuity": task["continuity"],
                "definitionFile": "data/media-original-art-backlog-v81.json",
                "origin": "media_reference_only_not_playable_roster", "deliverable": stage,
                "status": "MISSING", "directionCountTarget": task["directionCountTarget"],
                "partSeparation": task["partSeparation"], "requiresRightsReview": True,
                "referenceStatus": task["referenceStatus"], "productionAllowed": False,
                "completionEvidence": []
            })
    # v82 media-specific evidence queue: COMPLEMENTS v81, NOT gameplay roster or sprites.
    # Keep the v81 144 workorders / 18 research entities intact for reproducibility.
    comp = read("franchise/references/media-original-complementary-visual-queue-v82.json")
    assert comp["version"] == "v0.82"
    assert len(comp["remainingMorphologyLeads"]) == 21
    assert len(comp["atomicAttackAndEquipmentEffects"]) == 6
    v82_stages = [
        "edition_identity_and_source", "exact_source_frame_review",
        "silhouette_turnaround", "atomic_part_separation",
        "animation_state_reference", "detached_attack_and_effect",
        "rights_and_provenance_review", "visual_qa_handoff"
    ]
    v82_entities = []
    for x in comp["remainingMorphologyLeads"]:
        v82_entities.append((
            "media-v82:" + x["id"], x["name"],
            "reference_collectible" if x["classification"].startswith("collector")
            else "reference_nonxeno_enemy" if x["classification"] == "non_xenomorph_enemy"
            else "reference_media_morph",
            x["sourceGroup"], x["spritePlan"]["separateParts"], 6
        ))
    for x in comp["atomicAttackAndEquipmentEffects"]:
        v82_entities.append((
            "media-v82:" + x["id"], x["name"], "reference_atomic_effects",
            "MEDIA_SCOPED_EFFECT", x["parts"], 0
        ))
    assert len(v82_entities) == 27 and len({r[0] for r in v82_entities}) == 27
    for eid, name, category, continuity, parts, directions in v82_entities:
        for stage in v82_stages:
            workorders.append({
                "taskId": eid + ":" + stage, "entityId": eid,
                "entityName": name, "category": category,
                "continuity": continuity,
                "definitionFile": "data/franchise/references/media-original-complementary-visual-queue-v82.json",
                "origin": "media_v82_research_only_not_playable", "deliverable": stage,
                "status": "MISSING", "directionCountTarget": directions,
                "partSeparation": parts, "requiresRightsReview": True,
                "referenceStatus": "edition_scoped_not_frame_approved",
                "productionAllowed": False, "completionEvidence": []
            })
    # v83 catalogues 37 already-known licensed media mechanics as atomic asset QA.
    # Do not register them as new gameplay entities or imply finished sprites.
    v83 = read("franchise/references/gameplay-weapon-atomic-audit-v83.json")
    assert v83["version"] == "v0.83"
    assert len(v83["records"]) == 37
    v83_stages = [
        "source_and_edition_provenance", "retail_model_frame_review",
        "silhouette_or_device_turnaround", "independent_parts",
        "windup_and_active_frames", "projectile_status_and_impact",
        "copyright_and_license_check", "in_game_behavior_qa"
    ]
    for row in v83["records"]:
        assert row["productionStatus"] == "RESEARCH_ONLY_MISSING"
        assert not row["spriteAssetPaths"] and not row["sourceCaptureFramesApproved"]
        assert not row["rightsCleared"] and not row["gameplayIntegrated"]
        for stage in v83_stages:
            workorders.append({
                "taskId": "media-v83:" + row["id"] + ":" + stage,
                "entityId": "media-v83:" + row["id"], "entityName": row["name"],
                "category": "media_v83_" + row["category"],
                "continuity": row["group"], "definitionFile": "data/franchise/references/gameplay-weapon-atomic-audit-v83.json",
                "origin": "media_v83_atomic_reference_not_roster", "deliverable": stage,
                "status": "MISSING",
                "directionCountTarget": 8 if row["group"] == "ACM13_MP" else 6,
                "partSeparation": row["parts"], "requiresRightsReview": True,
                "referenceStatus": "source_documented_no_model_frames",
                "productionAllowed": False, "completionEvidence": []
            })
    ids = [r["taskId"] for r in workorders]
    assert len(ids) == len(set(ids))
    assert all(not r["productionAllowed"] and not r["completionEvidence"] for r in workorders)
    return {"scope": "Local 125-entity roster with 14 v83 KESTREL art enrichments + 18 v81 media items + 21 v82 media leads + 6 v82 FX bundles + 37 v83 atomic mechanics. No research-only media item is a playable roster entity.",
            "artEntityCount": len(entities), "mediaResearchEntityCount": media["count"], "mediaV82ResearchEntityCount": 21, "mediaV82EffectsCount": 6, "mediaV83AtomicResearchCount": len(v83["records"]), "skillDefinitionCount": sum(len(skills[k]) for k in ("passives", "actives", "evolutions")),
            "workorderCount": len(workorders), "byCategory": dict(Counter(r["category"] for r in workorders)),
            "originalEntityCount": sum(source == "original-expansion.json" for _, source, _ in entities.values()),
            "workorders": workorders}

if __name__ == "__main__":
    result = build()
    if "--csv" in sys.argv:
        writer = csv.DictWriter(sys.stdout, fieldnames=list(result["workorders"][0]))
        writer.writeheader()
        for row in result["workorders"]:
            writer.writerow({**row, "partSeparation": "|".join(row["partSeparation"]), "completionEvidence": ""})
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
