# 117 — KESTREL-9 : écologie industrielle, vrais conteneurs et compatibilité des anciennes sauvegardes (v0.87)

**30 novembre 2026.** Suite de [v0.86](116_KESTREL_ECOLOGY_AND_DEFENSE.md). Cinq rôles originaux de `original-expansion.json` possèdent désormais des comportements de prototype supplémentaires. **14 sur 20 rôles KESTREL-9 sont partiellement actifs** dans le simulateur, sans promesse de sprite 1:1, d'IA définitive ou d'homologation biologique.

## Cinq comportements de jeu

| Rôle original | Implémentation de prototype | Limites et contre-jeu |
| --- | --- | --- |
| `ori_ash_guard` — Garde des cendres | Tient les couloirs de chaleur. **32 ticks** d'anticipation avant un cône de poussière et de cendre qui ralentit brièvement le Marine, sans magie élémentaire ni attaque de feu naturelle. | Le pousser hors des zones chaudes retire son effet local. La poussière est un VFX détaché à produire et ne se confond pas avec du feu. |
| `ori_flood_warrior` — Warrior des bassins | Défend les bassins en ralentissant et gardant son poste. Depuis l'eau : balayage de queue après **30 ticks** et cône d'impact aqueux indépendant. | Le lurer vers un sol sec réduit sa capacité à tenir le passage ; pas d'attaque surnaturelle à base d'eau. |
| `ori_drain_skimmer` — Écumeur d'égout | En eau peu profonde, **23 ticks** d'anticipation, puis **16 ticks** de bond rapide calculé selon un vecteur fixe et arrêté par les collisions. Plus rapide dans l'eau que sur le sec. | Quitter le bassin et utiliser les couloirs coupe le rythme de son bond. Ne peut traverser les murs ni se téléporter entre drains. |
| `ori_thermal_scout` — Éclaireur des machines | Patrouille les secteurs de machines chaudes et réagit lorsque le Marine active leur zone thermique, avec une courte période de poursuite plus rapide et un délai d'alerte. | Cette recherche dépend **des zones de l'usine**, elle ne prouve aucun organe de vision thermique canonique. Sortir des lignes chaudes coupe progressivement le signal. |
| `ori_freight_runner` — Coureur de fret | Se rapproche de vrais empilements de cargaisons solidement bloquants ; lorsqu'il voit le Marine depuis ces couvertures, prépare une charge **25 ticks** puis sprinte **19 ticks** sur trajectoire fixe. | Les conteneurs possèdent des cellules de collision. Un obstacle arrête la charge ; aucune traversée d'objet ni navigation instantanée. |

## Quatre éléments de décor physique

Ajout de deux zones industrielles chaudes et de deux empilements de fret **collidables**, aux côtés des deux zones de ruissellement et deux banques de vapeur v0.86. Ils figurent dans `original_outpost` (banc d'essai à six salles), **pas dans un lieu filmique 1:1**. Le chemin entre les six salles est conservé et testé. Les sprites de fret, flammes, poussières, eau, vapeur et appendices restent à produire séparément.

## Migration de sauvegardes — point de non-régression important

L'ajout de conteneurs sur un plan auparavant vide peut rendre un ancien acteur bloqué au chargement. La sauvegarde reste **schéma v5**, mais inclut un champ externe `layoutRevision: 2` pour identifier les nouvelles parties. Une ancienne sauvegarde **sans ce champ** est migrée uniquement si le Marine, un ennemi ou une sentinelle est placé sur l'emprise du nouveau fret. Le jeu cherche alors **la plus proche case physiquement valide**, sans lui permettre de franchir arbitrairement un mur existant. Une partie nouvelle altérée qui place un acteur dans un conteneur reste rejetée.

Cette migration est déterministe et ne modifie pas les scripts de vie/XP, les portes ni les objectifs. Les tests vérifient joueurs, unités hostiles, sentinelles, retour en sauvegarde et fraude de position.

## Traçabilité

[Registre de couverture KESTREL v0.87](../../data/prototype-kestrel-coverage.v87.json) :

- **20 rôles originaux** issus du roster, sans créer de nouvelle caste de franchise.
- **14 rôles partiellement implémentés en gameplay**, **6 encore spécification seule** : `ori_duct_stalker`, `ori_tunnel_burster`, `ori_scaffold_crawler`, `ori_rail_climber`, `ori_conduit_lurker`, `ori_vacuum_stowaway`.
- **0 sprite PNG final 1:1 certifié** ; **0 licence d'art tiers** ; **0 annonce de livraison du jeu complet**.

Dix nouveaux tests sont ajoutés pour le fret, la chaleur, les nouveaux comportements et la migration. Les tests v0.86 sont conservés comme **historique de version** et n'interdisent plus l'ajout de rôles dans les versions ultérieures.

```sh
node --check prototype/core.mjs
node --check prototype/save.mjs
node --check prototype/view.mjs
node --test prototype/core.test.mjs
```

**Reste à homologuer :** sprites 8 directions et frames par pièce, animations verticales et de sol, VFX/SFX, équilibrage long, performances avec des hordes, contrôles navigateur/tactile et capacité à réutiliser légalement des modèles tiers.
