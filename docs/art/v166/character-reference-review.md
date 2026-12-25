# V166 — recherche des personnages et candidats différés

**Décision : aucun nouveau sprite ennemi dans V166.** Le lot reste limité aux trois props originaux et à leur raccordement. Cette recherche a produit **0 appel de génération, 0 nouveau refus et 0 asset ennemi**. Les reports ci-dessous ne sont pas de nouveaux refus du service.

Base : `4a279841348671de91d5dac0db514aa0b61aa743`. Catalogue étudié : 40 identités sur 94 couvertes en trois quarts ; 54 manquantes, dont 34 correspondent à des IDs explicitement bloqués et 20 sont hors de cette liste exacte. Les 27 sources historiques locales et le snapshot central V10 ont été contrôlés par le registre.

## Candidats étudiés

| Identité | Route et rôle existants | Résultat |
| --- | --- | --- |
| `fr_seegson_security` | Archives, escouade après 45 s ; humain à distance, rayon 10 | Captures finales exploitables, mais Model 37-12 identique à l’équipement déjà refusé. Report sans substitution d’arme. |
| `fr_wy_heavy_pmc` | Archives, pool dès 300 s ; humain à distance avec garde, rayon 11 | Planche WY Brute inspectée, modèle final non établi et portée du M56 non résolue. Report. |
| `fr_sevastopol_survivor` | Archives, pool après 45 s ; chaser au contact, rayon 9 | Alternative naturellement non armée. Captures finales trop partielles pour établir un costume complet. Report documentaire uniquement. |

Le sélecteur d’orientation et `drawFranchiseEnemy` peuvent accueillir des vues est/ouest dédiées sans nouvelles missions ni changement des sauvegardes. Aucun ID de vue, manifeste ou branche de rendu n’a été créé. Les noms de vues dans le JSON sont des propositions non réalisées.

## Motifs exacts de report

Le garde Seegson des captures tient un **Model 37-12**. Le refus V145 de `weapon_sevastopol_shotgun` vise précisément ce modèle complet depuis une capture d’*Alien: Isolation*, sans mains, en projection dorsale. Le retour enregistré est `moderation_blocked`, étape `output`, catégorie `illicit`, requête `26bf8bb9-2920-4f3b-8d4d-4dca3f0d40db`. Le personnage humain lui-même ne possède pas de refus ; la composition envisagée inclurait néanmoins l’équipement refusé. Le projet a donc choisi de la différer.

La planche **WY Brute** montre un **M56 Smartgun**. Le refus central concerne l’accessoire restauré d’*Aliens* (1986), variante `propstore-lot-9-restored-exterior`, vue oblique, requête `8bf44b3e-dd6d-424b-928e-4407898ee684`, également `output/illicit`. Cette variante n’est pas assimilée automatiquement au modèle du jeu G13. L’absence de vérification du costume et de l’arme du modèle final laisse toutefois la composition non résolue : aucun appel n’a été lancé.

Le survivant au contact est déjà non armé dans le gameplay et le dorsal V145. Une capture finale montre un agresseur en chemise bleu clair attaquant Axel, vu de dos ; elle ne permet pas de confirmer la veste marron, les accessoires ou le devant du personnage actuel. Les concepts primaires accessibles sont précoces ou représentent d’autres personnages. Aucun costume complet n’a été inventé à partir de ces lacunes.

## Images inspectées

Les références tierces restent hors du dépôt. Les URLs, chemins locaux complets, empreintes SHA256, dimensions, angles et observations figurent dans le JSON voisin.

| Fichier local de recherche | Source | Rôle et limite |
| --- | --- | --- |
| `Security_Guard_1.png` | [Page](https://avp.fandom.com/wiki/Seegson_Security) · [Image](https://static.wikia.nocookie.net/avp/images/f/fd/Security_Guard_1.png) | game_capture_secondary_host ; retained_reference_only. Full-body frontal capture: blue clothing, pale torso armor, SECURITY helmet, dark vertical face shield and Model 37-12 held across the body. Low resolution; no independent back or sole view. |
| `MattFiler-SeegsonSecurity.jpg` | [Page](https://avp.fandom.com/wiki/Seegson_Security) · [Image](https://static.wikia.nocookie.net/avp/images/1/1b/MattFiler-SeegsonSecurity.jpg) | game_capture_secondary_host ; retained_reference_only. Front torso close-up: helmet lettering, face shield, shoulder straps, circular chest/upper-arm emblems and the same Model 37-12. Secondary-hosted screenshot; filename is not independent proof of authorship or an unmodified capture. |
| `Huddled_guard.png` | [Page](https://avp.fandom.com/wiki/Seegson_Security) · [Image](https://static.wikia.nocookie.net/avp/images/b/ba/Huddled_guard.png) | game_capture_secondary_host ; retained_reference_only. Seated upper three-quarter guard, blue shirt, armor, helmet crown, black trousers and boots; useful for clothing and helmet volume. Seated pose does not establish a standing ground anchor. |
| `Dead_Security.png` | [Page](https://avp.fandom.com/wiki/Seegson_Security) · [Image](https://static.wikia.nocookie.net/avp/images/7/76/Dead_Security.png) | game_capture_secondary_host ; retained_reference_only. Back/side view of guard armor and helmet; Model 37-12 lies nearby. No new equipment interpretation is needed to identify the held weapon. No standing silhouette; scene lighting limits exact material colors. |
| `01chara05.jpg` | [Page](https://alienisolation.sega.jp/special_conceptart.html) · [Image](https://alienisolation.sega.jp/img/sp/conceptart/01chara05.jpg) | publisher_primary_concept ; excluded_wrong_reference. Official SEGA early civilian costume lineup. It is not the final riot-armored Seegson guard. Primary publisher source, but unsuitable for validating the selected guard or a final generic survivor model. |
| `Ai_character_concept_05.jpg` | [Page](https://avp.fandom.com/wiki/Seegson_Security) · [Image](https://static.wikia.nocookie.net/avp/images/3/36/Ai_character_concept_05.jpg) | production_concept_secondary_host ; excluded_cut_design. Four early Seegson Private Guard designs with respirators and heavier armor. These differ from the final-game guard captures. Cut/pre-production design; must not be mixed into final-game security clothing. |
| `ACMPMC.jpg` | [Page](https://avp.fandom.com/wiki/Weyland-Yutani_PMC) · [Image](https://static.wikia.nocookie.net/avp/images/1/19/ACMPMC.jpg) | production_concept_secondary_host ; retained_reference_only. Production sheet explicitly labeled WY BRUTE: pale segmented armor, enclosed helmet, black mask, Smartgun and a rectangular rear unit. Xenopedia attributes the concept to Manuel Gomez. A production concept does not establish the final game model. |
| `CON_WYPMC.jpg` | [Page](https://avp.fandom.com/wiki/Weyland-Yutani_PMC) · [Image](https://static.wikia.nocookie.net/avp/images/1/1c/CON_WYPMC.jpg) | production_concept_secondary_host ; retained_reference_only. PMC lineup includes the same Brute design at the right alongside other roles. Corroborates the concept role but repeats the same design; not an independent final-model view. |
| `survivor-contact.jpg` | [Page](https://www.gamepressure.com/alien/find-a-way-to-distract-the-looters/zf6a17) · [Image](https://www.gamepressure.com/alien/gfx/word/376685255.jpg) | game_capture_secondary_host ; insufficient_final_reference. Final-game encounter shows an unarmed human grappling Axel, viewed from the back in a light-blue shirt and dark trousers. 640x360 scene; no clean front or side view. Does not support the current brown jacket/satchel costume. |
| `survivor-group.jpg` | [Page](https://www.gamepressure.com/alien/find-a-way-to-distract-the-looters/zf6a17) · [Image](https://www.gamepressure.com/alien/gfx/word/376685193.jpg) | game_capture_secondary_host ; insufficient_final_reference. Distant, very dark view of the survivor group; costume details cannot be established reliably. Not usable for identity, anatomy, accessories or measured clothing reconstruction. |

Répertoire des images : `/workspace/scratch/2169bfb9f440/v166/references/`. Le primaire SEGA et le concept des Private Guards sont explicitement exclus du costume final du garde. Les deux planches Brute se recoupent : elles ne constituent pas deux validations indépendantes du modèle final.

## Lecture bornée des 18 autres définitions

| ID | Motif de non-sélection |
| --- | --- |
| `fr_david` | Existing Covenant cape costume still lacks sufficient views. No new primary reference resolves that previously documented gap. |
| `fr_rook` | Film references show the damaged partial body; the current mobile ranged role is not a verified standing-film silhouette. Do not invent a complete standing costume for this pass. |
| `fr_upp_soldier` | Extended-universe role remains to_verify; no precise edition, final costume and equipment set has been established in this bounded pass. |
| `fr_sevastopol_survivor` | Best unarmed alternative: existing chaser and weapon-free dorsal. One final rear capture confirms contact behavior, but the inspected references do not establish a complete front/back costume. Deferred for reference sufficiency only. |
| `fr_failed_clone` | Catalogue label combines series 1 through 7; distinct film subjects must not be collapsed into a newly invented mobile anatomy. Current hostility is explicitly a simulation adaptation. |
| `fr_dd_cultist` | Ranged Darwin Era role remains separate from the recently delivered pickaxe cultist. No verified ranged costume/equipment view was identified; do not share the melee pose. |
| `fr_upp_officer` | Generic extended-universe squad-leader role; precise final visual identity and equipment remain unverified. |
| `fr_upp_gunner` | Generic extended-universe suppression role; precise final visual identity and equipment remain unverified. |
| `fr_wy_pmc_officer` | Squad-leader role remains to_verify; no final role-specific outfit was established independently of the already delivered light PMC. |
| `fr_merc_gunner` | Generic Alien Resurrection mercenary shooter role; no single named costume and exact equipment has been selected and screened. Do not silently substitute a film protagonist. |
| `fr_merc_smuggler` | Generic Alien Resurrection scout/smuggler role; no single named costume and exact equipment has been selected and screened. Do not silently substitute a film protagonist. |
| `fr_lethe_cult_gunner` | Ranged cultist role must be verified separately from the V165 melee pickaxe costume; that model is not a valid automatic replacement. |
| `fr_wy_pmc_shotgunner` | Final role name and role-specific model are explicitly to_verify. Exact weapon screening and sufficient final references were not resolved in this bounded pass. |
| `fr_sevastopol_looter` | Ranged looter is distinct from the existing unarmed survivor. No exact costume/weapon pair was established; it is not an unarmed alternative. |
| `fr_fte_synth_sniper` | Final sniper-specific model and weapon remain unresolved in the existing research. Do not borrow the Warden/Heavy body or reclassify another synthetic. |
| `fr_iso_facehugger` | Outside the exact local ID list, but broad historical Facehugger aliases require separate semantic review. Not selected or attempted in this pass. |
| `fr_fte_crusher` | Game-specific identity remains to_verify and was not established from final references; must not inherit another Crusher design or refusal status merely by name. |
| `fr_fte_synth_incinerator` | Final Incinerator-specific model/equipment not established. Existing role is contact brute; the flamethrower jet is explicitly not implemented. Not a ready unarmed substitute. |

## Contrôles et limites

Les routes ont été obtenues par import des modules existants ; le manque de trois quarts a été vérifié sur les trois sujets. Les dorsaux actuels ont été inspectés, sans retouche. Le dossier central a été lu à `b7aad70211333c4d71859cd3adf5756eae706e8f` et reste identique au snapshot V155. Le détail des refus est dans [equipment-refusal-review.json](equipment-refusal-review.json) ; le contrôle central est dans [central-refresh-check.json](central-refresh-check.json), conservés avec ce rapport.

Cette revue ne remplace ni une approbation artistique, ni un rendu natif d’asset retenu, ni une partie humaine. Aucun de ces essais n’est revendiqué ici. Elle ne conclut pas que les 18 identités seraient impossibles à documenter : aucune alternative assez solide n’a été obtenue dans la recherche courte autorisée.
