#!/usr/bin/env python3
"""Export 1200 v91 historic Alien media SOURCE QA leads; NO final sprites or gameplay."""
from pathlib import Path
import argparse
import csv
import json
import sys
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
INPUT=ROOT/"data/franchise/references/all-media-asset-evidence-v91.json"

def load():
    return json.loads(INPUT.read_text(encoding="utf-8"))

def rows(doc):
    for r in doc["workorders"]:
        yield {
            "taskId":r["workorderId"],
            "name":r["name"],
            "medium":r["work"],
            "mediaFamily":r["family"],
            "edition":r["edition"],
            "kind":r["kind"],
            "priority":r["priority"],
            "sourceArchive":"https://github.com/darknigthmare/alien_base/blob/main/"+r["sourcePath"],
            "archivalId":r["archivalId"],
            "sourceUrlCount":r["sourceUrlCount"],
            "sourceVersion":doc["version"],
            "visualStatus":"NOT_1_TO_1_APPROVED",
            "sourceFrameProof":"MISSING",
            "rightsStatus":"REVIEW_REQUIRED",
            "itemStatus":"RESEARCH_ONLY_NOT_PLAYABLE",
            "assetProduction":"NOT_GENERATED",
            "canonicalBiologicalCastePromotion":False,
        }

def summary(doc):
    by=Counter(r["family"] for r in doc["workorders"])
    return {
        "version":doc["version"],
        "note":"1200 historical source row occurrences, not 1200 newly discovered identities",
        "sourceShards":len(doc["shards"]),
        "sourceSpecificQAOrders":len(doc["workorders"]),
        "byFamily":dict(sorted(by.items())),
        "rowsWithoutResolvedSource":doc["quality"]["recordsLackingDirectSourceUrl"],
        "partialThumbnailLeads":doc["quality"]["thumbnailObservationRows"],
        "completedNewSprites":0,"licensedArtCopied":0,"newCanonicalCastes":0
    }

def prompt(task,doc):
    if not task:
        raise ValueError("Unknown ID")
    kind=task["kind"].lower()
    if any(w in kind for w in ("enemy","creature","alien","boss","xenomorph","bioform","queen")):
        detail="Comparer silhouette, biomécanique, dôme/tête, membres et queue; relever télégraphe, attaque, projectile détaché, hitbox, mort. Une palette n'est pas une nouvelle caste."
    elif any(w in kind for w in ("weapon","gun","rifle","projectile","equipment","armoury")):
        detail="Séparer arme portée, modes de feu du build, projectile, impact, rechargement, VFX et props distincts. Aucune valeur de combat d'un autre jeu."
    elif any(w in kind for w in ("stage","room","environment","location","set","map","scene")):
        detail="Isoler plan, dimension des salles, couloirs, portes, objets, véhicules, collision, ambiance et parallaxe. Aucun décor d'autre édition accepté."
    elif any(w in kind for w in ("figurine","outfit","skin","sculpt","collectible")):
        detail="Vérifier fabricant/année/moule/SKU/peinture. Face/profil/dos seulement quand source photographique disponible; ne pas adopter le modèle film."
    elif task["family"] in {"novels-described-assets","rare-comics-stories","tabletop-maps-figures"}:
        detail="D'abord vérifier chapitre/numéro/édition, description textuelle ou page illustrée. Un personnage de prose n'a pas de vue officielle inventée."
    else:
        detail="Vérifier identité, édition, esthétique et pièces/états atomiques documentés; maintenir l'écart entre contenu publié, concept et crossover."
    return (
        f"ORDRE DE PREUVE {task['workorderId']} — {task['name']}\n"
        f"Oeuvre : {task['work']} | Edition : {task['edition']} | Genre : {task['kind']}\n"
        f"Priorité : {task['priority']} | Registre source : {task['sourcePath']}\n"
        f"Sources directes présentes au registre : {task['sourceUrlCount']}\n"
        f"Rechercher des preuves officielles ou une capture authentifiée de cette version.\n"
        f"{detail}\n"
        "Procéder par identité/version => source exacte => angles disponibles => pièces/VFX/animation "
        "=> revue des droits => QA en jeu. Aucun angle non visible ne devient certifié 1:1.\n"
        "Statut : RESEARCH ONLY. Aucun PNG, modèle, son ou droit de tiers n'est livré."
    )

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--csv",action="store_true")
    parser.add_argument("--summary",action="store_true")
    parser.add_argument("--prompt",metavar="TASK_ID",help="Render a research brief for one task")
    args=parser.parse_args()
    doc=load()
    if len(doc["workorders"])!=1200:
        raise ValueError("Source coverage count drift")
    if args.summary:
        print(json.dumps(summary(doc),ensure_ascii=False,indent=2))
    elif args.prompt:
        task=next((x for x in doc["workorders"] if x["workorderId"]==args.prompt),None)
        print(prompt(task,doc))
    elif args.csv:
        iterator=rows(doc)
        fields=list(next(iter(rows(doc))))
        writer=csv.DictWriter(sys.stdout,fieldnames=fields)
        writer.writeheader()
        writer.writerows(iterator)
    else:
        print(json.dumps({"summary":summary(doc),"tasks":list(rows(doc))},ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
