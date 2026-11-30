# Production visuelle v0.83 — KESTREL-9 et armes/attaques atomiques

**21e siècle cinématique de référence :** faux raccourci interdit. Pour les médias tiers, les captures sont des références à comparer, pas des pixels à redistribuer. Pour les 14 créatures **originales**, le design est une proposition de fan-game cohérente avec l'anatomie Alien, jamais une caste canonique revendiquée.

## Contrat universel des assets

**Un PNG transparent par organisme/arme/pièce mobile/vue/frame**, direction top-down 3/4 du jeu. Exports PNG/alpha sans fond collé, spritesheets uniquement en planches de contrôle, hitboxes explicitement séparées et accordées à la morphologie réelle. Pour toute variante de média officiel, distinguer pays, plateforme, version, DLC, patch et date ; aucune géométrie n'est certifiée si une capture authentifiée n'a pas été vérifiée.

**Directions obligatoires KESTREL :** nord, nord-est, est, sud-est, sud, sud-ouest, ouest, nord-ouest. Chaque direction : idle, mouvement, anticipation, attaque, collision, dégât, récupération, mort. Les organes, appendices et FX de scène prennent des fichiers indépendants.

## Les 14 rôles originaux KESTREL non encore spécifiés dans v80


### kestrel83-01 — Rôdeur de conduit

**Parent :** `ori_duct_stalker`. **Rôle original :** `ambush_from_connected_vent`. **Proposition anatomique précise :** Low narrow cranial dome and compressed rib cage, extra-long gripping digits and a stabilizing hooked tail for horizontal ducts; must still fit a physical 2D collision body.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Low narrow cranial dome and compressed rib cage, extra-long gripping digits and a stabilizing hooked tail for horizontal ducts; must still fit a physical 2D collision body. Produire huit rotations et les animations **vent_crawl, vent_pause, grille_shudder, exit_telegraph, leap, recover, death**, avec exports séparés pour **vent_grille, vent_dust, vent_scratch_fx, body_exit_overlap**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Migrates through a documented vent graph to intercept noise, then emerges from a marked vent, never instantaneous teleportation. **Contre-jeu :** Vent rattle and falling dust expose ambush; seal a duct temporarily to divert pursuit.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-02 — Garde des cendres

**Parent :** `ori_ash_guard`. **Rôle original :** `hold_heated_lane`. **Proposition anatomique précise :** Soot-coated dorsal rib plates and heat-scarred forearms; ash remains surface residue rather than a magically fireproof mineral species.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Soot-coated dorsal rib plates and heat-scarred forearms; ash remains surface residue rather than a magically fireproof mineral species. Produire huit rotations et les animations **brace, guard_step, forearm_block, swipe, heat_recoil, stagger, death**, avec exports séparés pour **ash_fall, heat_shimmer, arm_guard_left, arm_guard_right**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Anchors one industrial-hot lane, angles armored forearms toward the Marine and retreats toward heat cover when pressured. **Contre-jeu :** Coolant drops its stance; reposition behind unarmored knee joints.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-03 — Juvénile de tunnel

**Parent :** `ori_tunnel_burster`. **Rôle original :** `run_between_holes`. **Proposition anatomique précise :** Small juvenile skull cap with dense shoulder pads and compact forelimbs; growth stage is visibly smaller than a standard adult, not a new chestburster reproductive stage.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Small juvenile skull cap with dense shoulder pads and compact forelimbs; growth stage is visibly smaller than a standard adult, not a new chestburster reproductive stage. Produire huit rotations et les animations **hidden, tremor, emerge, juvenile_dash, bite, retreat, death**, avec exports séparés pour **burrow_entrance, subsurface_ripple, earth_debris, juvenile_body**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Cycles between pre-existing tunnel holes and makes short surface dashes; arrival point must be indicated before surfacing. **Contre-jeu :** Watch tremors on the floor; block exit grates or bait a surfacing strike.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-04 — Grimpeur d'échafaudage

**Parent :** `ori_scaffold_crawler`. **Rôle original :** `vertical_flank`. **Proposition anatomique précise :** Long hooked toe claws and elongated wrist articulation, narrow hips and a counterbalance tail; no wings or wall-phase ability.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Long hooked toe claws and elongated wrist articulation, narrow hips and a counterbalance tail; no wings or wall-phase ability. Produire huit rotations et les animations **low_idle, climb, hang, drop_telegraph, strike, land, death**, avec exports séparés pour **scaffold_anchor, climb_dust, fall_marker, landing_spark**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Uses rigged scaffold junctions and shifts height only on mapped vertical supports; drops onto flanks. **Contre-jeu :** Creaking rigging and falling bolts announce an attack; break the support or leave its landing footprint.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-05 — Groupe de petites proies

**Parent :** `ori_hatchling_cluster`. **Rôle original :** `clustered_small_rush`. **Proposition anatomique précise :** Each member is a small individually collidable juvenile with separate legs, head and tail; group silhouette is made from siblings, not a fused monster.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Each member is a small individually collidable juvenile with separate legs, head and tail; group silhouette is made from siblings, not a fused monster. Produire huit rotations et les animations **crawl, group_scatter, group_reform, lunge, hit_react, death**, avec exports séparés pour **individual_hatchling, group_spawn_fx, claw_scrapes, tiny_acid_splash**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Three to five tiny animals spread to flank and regroup after line-of-sight contact; no cloning or instant births. **Contre-jeu :** Narrow doorway prevents enveloping; each body can be hit independently.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-06 — Rôdeur des refroidisseurs

**Parent :** `ori_coolant_stalker`. **Rôle original :** `hide_in_vapor`. **Proposition anatomique précise :** Cold-condensate streaks over ridged cranial armor and damp thorax, elongated forearms; vapor occlusion belongs to the environment, not a chameleon cloak.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Cold-condensate streaks over ridged cranial armor and damp thorax, elongated forearms; vapor occlusion belongs to the environment, not a chameleon cloak. Produire huit rotations et les animations **low_crawl, vapour_wait, vapour_cross, windup, short_strike, reveal, death**, avec exports séparés pour **vapour_column, condensation_trail, fan_shadow, stalker_body**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Approaches through compressor vapor banks during pressure cycles and waits until sight lines shorten. **Contre-jeu :** Motion tracker and silhouettes through fans expose it; clear vapor vents.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-07 — Grimpeur du rail

**Parent :** `ori_rail_climber`. **Rôle original :** `ceiling_to_rail_jump`. **Proposition anatomique précise :** Hooked gripping feet, mobile shoulder plates, thin load-bearing tail; stays physically tethered to overhead rails, not flying.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Hooked gripping feet, mobile shoulder plates, thin load-bearing tail; stays physically tethered to overhead rails, not flying. Produire huit rotations et les animations **overhead_crawl, junction_turn, hanging, drop_windup, drop_attack, recover, death**, avec exports séparés pour **rail_shadow, rail_contact_fx, drop_marker, drop_impact**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Crawls over ceiling rail paths, changes tracks at junctions, then launches a forecasted vertical drop. **Contre-jeu :** Track vibration and moving rail shadow give away its path; stay out of the projected landing lane.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-08 — Écumeur d'égout

**Parent :** `ori_drain_skimmer`. **Rôle original :** `waterline_chase`. **Proposition anatomique précise :** Flat ventral profile, broad claw pads and a long balancing tail, shallow wake; no gills are invented and it cannot swim endlessly underwater.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Flat ventral profile, broad claw pads and a long balancing tail, shallow wake; no gills are invented and it cannot swim endlessly underwater. Produire huit rotations et les animations **skim, surface_pause, waterline_turn, lateral_charge, shore_jump, recoil, death**, avec exports séparés pour **drain_ripple, surface_wake, splash_short, shore_transition**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Hugs flooded drain edges to flank a player along open water margins, then jumps to dry land briefly. **Contre-jeu :** Close sluice gates and force it onto dry rough ground where its flank sprint slows.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-09 — Chasseur de pression

**Parent :** `ori_pressure_hunter`. **Rôle original :** `rush_on_pressure_cycle`. **Proposition anatomique précise :** Powerful lower hindlimbs, thick neck bracing ridges and a flexible tail brace; high acceleration is an ability design, not a novel respiratory species.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Powerful lower hindlimbs, thick neck bracing ridges and a flexible tail brace; high acceleration is an ability design, not a novel respiratory species. Produire huit rotations et les animations **hold, listen_pressure, charge_tell, corridor_rush, wall_stagger, turn, death**, avec exports séparés pour **pressure_warning, air_stream_fx, charge_lane, door_shudder**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Rushes only while an airlock pressure-cycle warning is active; cannot pass a sealed door or ignore collisions. **Contre-jeu :** Watch the audible depressurization countdown; juke into a side passage after its charge line locks.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-10 — Warrior des bassins

**Parent :** `ori_flood_warrior`. **Rôle original :** `attack_at_water_edge`. **Proposition anatomique précise :** Wider shin guards and plated belly, lower center of gravity, raised back plates and a broad tail; retains recognizable Warrior skull and limbs.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Wider shin guards and plated belly, lower center of gravity, raised back plates and a broad tail; retains recognizable Warrior skull and limbs. Produire huit rotations et les animations **basin_idle, wade, edge_guard, tail_charge, sweep, recover, death**, avec exports séparés pour **water_shockwave, tail_sweep_fx, wet_step_splash, basin_foam**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Occupies knee-deep basins to block passage and deliver sweeping water-edge tail attacks, unlike the fast Brine Runner. **Contre-jeu :** Drain the basin or lure onto a catwalk; flank against its reduced turn rate.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-11 — Éclaireur des machines

**Parent :** `ori_thermal_scout`. **Rôle original :** `track_hot_zones`. **Proposition anatomique précise :** Narrow skull ridge and lighter shoulder shell with soot markings; thermal tracking is a gameplay inference based on steam/heat vents, not a confirmed Xenomorph eye or sensor organ.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Narrow skull ridge and lighter shoulder shell with soot markings; thermal tracking is a gameplay inference based on steam/heat vents, not a confirmed Xenomorph eye or sensor organ. Produire huit rotations et les animations **listen, low_patrol, heat_track, flank, claw, search, death**, avec exports séparés pour **steam_marker, machine_heat_zone, scout_scrape, vent_glow**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Circles machine rooms and responds to local player heat emissions and active industrial hazards; never acquires wallhack perception. **Contre-jeu :** Cool a vent or hide behind insulated bulkhead; sprint across overheated tiles only during its distraction phase.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-12 — Intrus de soute

**Parent :** `ori_vacuum_stowaway`. **Rôle original :** `stealth_beyond_airlock`. **Proposition anatomique précise :** Long grappling claws and clamped ribs optimized visually for hull gripping; do not assume unlimited vacuum tolerance or make a space-faring new species.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Long grappling claws and clamped ribs optimized visually for hull gripping; do not assume unlimited vacuum tolerance or make a space-faring new species. Produire huit rotations et les animations **hull_grip, pressure_hold, crawl_hull, hatch_telegraph, breach, stagger, death**, avec exports séparés pour **hatch_grip, decompression_particles, hull_shadow, return_hatch**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Survives a short scripted decompression encounter at a reachable airlock, grips hull fixtures and re-enters through a physical hatch. **Contre-jeu :** Shut the bulkhead and vent air at the right moment; prevent access to an exposed service latch.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-13 — Coureur de fret

**Parent :** `ori_freight_runner`. **Rôle original :** `dash_between_containers`. **Proposition anatomique précise :** Lean sprinter frame with counterbalancing tail and abrasion scars from cargo edges, no invented extra limbs.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Lean sprinter frame with counterbalancing tail and abrasion scars from cargo edges, no invented extra limbs. Produire huit rotations et les animations **peek, windup, sprint, corner_slide, claw_strike, recover, death**, avec exports séparés pour **freight_dust, corner_scrape, dash_afterimage, turn_marker**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Dashes between genuine stacked-container corners, breaking line of sight but never clipping geometry. **Contre-jeu :** Set mines at container exits and force it into a long exposed lane.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

### kestrel83-14 — Sentinelle du nid

**Parent :** `ori_hive_sentinel`. **Rôle original :** `hold_final_approach`. **Proposition anatomique précise :** Broad forearm plates and reinforced dorsal ridge with a recognizable adult head; not Praetorian or egg-layer by default.

**Prompt de sprite :** « Créer un Xénomorphe original de *Survivor* adapté à une silhouette lisible 3/4 top-down ; préserver la grammaire biomécanique de la franchise (crâne allongé, peau exosquelettique, membres articulés, queue indépendante) **sans inventer d'espèce canonique**. Montrer les contraintes anatomiques suivantes : Broad forearm plates and reinforced dorsal ridge with a recognizable adult head; not Praetorian or egg-layer by default. Produire huit rotations et les animations **guard, warning_pose, ally_signal, brace, lunge, reposition, death**, avec exports séparés pour **hive_guard_marker, ally_rally_fx, resin_floor, forearm_block**. Ne pas produire d'ailes, organes royaux ou capacités surnaturelles non décrits. »

**IA/mécanique proposée :** Holds final approach to the nest and coordinates two ordinary allies through positioning; no invented chemical hivemind broadcast is asserted. **Contre-jeu :** Distract allied Warriors, then attack exposed lateral joints when sentinel shifts to defend the nest.. **Garde :** `spec_only`, hôte biologique indéterminé, aucune vue validée, aucun sprite homologué.

## Les 37 dossiers de gameplay/armes des médias officiels

L'identité de ces éléments est liée à **leur édition**, y compris la disponibilité en DLC/patch. Les armes déjà présentes dans v76/v77 ne deviennent pas de nouveaux équipements canoniques parce qu'on a créé un dossier QA atomique.


### v83-combat-001 — Soldier Heavy Strike

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-105`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `soldier_body + head_shell + arms + tail + claw_trail + impact_arc`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `melee_combo_and_hitzone`. **Blocage :** SEGA confirms class but individual unlock label needs in-game HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-002 — Soldier Bludgeon

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-106`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `soldier_body + head_shell + arms + tail + claw_trail + impact_arc`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `melee_combo_and_hitzone`. **Blocage :** SEGA confirms class but individual unlock label needs in-game HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-003 — Soldier Flurry

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-107`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `soldier_body + head_shell + arms + tail + claw_trail + impact_arc`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `melee_combo_and_hitzone`. **Blocage :** SEGA confirms class but individual unlock label needs in-game HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-004 — Soldier Whirlwind

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-108`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `soldier_body + head_shell + arms + tail + claw_trail + impact_arc`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `melee_combo_and_hitzone`. **Blocage :** SEGA confirms class but individual unlock label needs in-game HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-005 — Lurker Speed Pounce

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-109`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `lurker_body + head_shell + pounce_arc + impact_mark + claw_combo + recovery_pose`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `pounce_velocity_and_recovery`. **Blocage :** SEGA confirms class but exact unlock label needs retail HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-006 — Lurker Shockwave Pounce

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-110`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `lurker_body + head_shell + pounce_arc + impact_mark + claw_combo + recovery_pose`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `pounce_velocity_and_recovery`. **Blocage :** SEGA confirms class but exact unlock label needs retail HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-007 — Lurker Lunging Strike

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-111`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `lurker_body + head_shell + pounce_arc + impact_mark + claw_combo + recovery_pose`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `pounce_velocity_and_recovery`. **Blocage :** SEGA confirms class but exact unlock label needs retail HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-008 — Lurker Claw Flurry after Pounce

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-112`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `lurker_body + head_shell + pounce_arc + impact_mark + claw_combo + recovery_pose`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `pounce_velocity_and_recovery`. **Blocage :** SEGA confirms class but exact unlock label needs retail HUD. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-009 — Spitter fully charged Acid Spit

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-113`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `spitter_body + mouth + acid_orb + acid_trail + acid_hit_fx + puddle`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `charged_acid_or_trap`. **Blocage :** Source confirms class, upgrade effects must be inspected in retail footage. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-010 — Spitter Acid Rebound

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-114`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `spitter_body + mouth + acid_orb + acid_trail + acid_hit_fx + puddle`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `charged_acid_or_trap`. **Blocage :** Source confirms class, upgrade effects must be inspected in retail footage. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-011 — Spitter Acid Trap

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-115`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `spitter_body + mouth + acid_orb + acid_trail + acid_hit_fx + puddle`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `charged_acid_or_trap`. **Blocage :** Source confirms class, upgrade effects must be inspected in retail footage. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-012 — Spitter Acid Strike

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-116`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `spitter_body + mouth + acid_orb + acid_trail + acid_hit_fx + puddle`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `charged_acid_or_trap`. **Blocage :** Source confirms class, upgrade effects must be inspected in retail footage. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-013 — Spitter Rupture Mutation

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `xeno_skill` · **Identifiant croisé :** `v77-117`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `spitter_body + mouth + acid_orb + acid_trail + acid_hit_fx + puddle`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `charged_acid_or_trap`. **Blocage :** Source confirms class, upgrade effects must be inspected in retail footage. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-014 — Boiler explosive MP pickup

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `map_pickup_form` · **Identifiant croisé :** `v77-118`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `special_body + spawn_pickup + ability_charge + impact_fx + death_fx + collision_proxy`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Level-specific MP pickup is not regular loadout class. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-015 — Crusher armored charge MP pickup

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `map_pickup_form` · **Identifiant croisé :** `v77-119`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `special_body + spawn_pickup + ability_charge + impact_fx + death_fx + collision_proxy`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Level-specific MP pickup is not regular loadout class. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-016 — Xeno smoke-screen concealment

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `movement_or_stealth` · **Identifiant croisé :** `v77-120`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `xeno_body + ceiling_pose + wall_pose + transition_limb + dust_fx + shadow_or_smoke`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Do not multiply one traversal technique into biological castes. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-017 — Xeno multi-surface locomotion

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `movement_or_stealth` · **Identifiant croisé :** `v77-121`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `xeno_body + ceiling_pose + wall_pose + transition_limb + dust_fx + shadow_or_smoke`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Do not multiply one traversal technique into biological castes. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-018 — Marine Claymore tactical mine

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `marine_mp_weapon` · **Identifiant croisé :** `v77-122`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `weapon_or_device + hand_pose + trigger_fx + placed_object + blast_or_alt_shot + smoke_trail`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Weapon mod can be attachment/firemode, not an independent new firearm. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-019 — Marine alternate fire weapon mods

**Support :** Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game · **Catégorie :** `marine_mp_weapon` · **Identifiant croisé :** `v77-123`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Colonial Marines multiplayer 2013 retail, not cut content/modded game** ; découper dans le sprite de jeu `weapon_or_device + hand_pose + trigger_fx + placed_object + blast_or_alt_shot + smoke_trail`, avec états `ready_idle / prepare_or_telegraph / active_attack_or_placement / projectile_or_payload / impact_or_status_field / recover_or_reload`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `verify_mechanic_v77`. **Blocage :** Weapon mod can be attachment/firemode, not an independent new firearm. **Sources à confronter :** [ACM_SEGA_VIDEO](https://www.youtube.com/watch?v=NUjbIaymHPE) / [ACM_PS_QA](https://blog.playstation.com/2012/05/09/aliens-colonial-marines-your-multiplayer-questions-answered/) / [ACM_SKILL_LIST](https://www.playstationtrophies.org/forum/topic/175517-challenges-list/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-020 — Medikit

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v83-iso-medkit`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + medikit_case + throw_hand + deployed_or_flying_body + healing_fx + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `non_damaging_health`. **Blocage :** Medikit is a restorative item not damage weapon. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-021 — Smoke Bomb

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-049`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + smoke_canister + throw_hand + deployed_or_flying_body + smoke_cloud + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `visual_occlusion`. **Blocage :** Inspect thrown/placed/crafted states before 1:1 approval. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-022 — Flashbang

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-047`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + flash_device + throw_hand + deployed_or_flying_body + flash_bloom + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `temporary_disorientation`. **Blocage :** Inspect thrown/placed/crafted states before 1:1 approval. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-023 — Noisemaker

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-048`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + noise_emitter + throw_hand + deployed_or_flying_body + sound_ring + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `auditory_distraction`. **Blocage :** Distraction not damaging assault weapon. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-024 — EMP Mine

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-046`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + emp_charge + throw_hand + deployed_or_flying_body + emp_ring + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `synthetic_disabler`. **Blocage :** Inspect thrown/placed/crafted states before 1:1 approval. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-025 — Pipe Bomb

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-044`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + pipe_bomb_body + throw_hand + deployed_or_flying_body + shrapnel_fx + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `explosive`. **Blocage :** Inspect thrown/placed/crafted states before 1:1 approval. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-026 — Molotov

**Support :** Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns · **Catégorie :** `craftable_gadget` · **Identifiant croisé :** `v76-045`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Alien: Isolation 2014 Sevastopol retail; blueprints v1/v2/v3 are upgrades, not new castes/guns** ; découper dans le sprite de jeu `inventory_icon + crafting_recipe_ui + bottle_body + throw_hand + deployed_or_flying_body + fire_puddle + expiry_or_destruction_fx`, avec états `blueprint_pickup / crafting / equip / throw_or_use / activation / dissipation`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `fire_deterrence`. **Blocage :** Inspect thrown/placed/crafted states before 1:1 approval. **Sources à confronter :** [ISOLATION_ITEMS](https://alienisolation.fandom.com/wiki/Items) / [ISOLATION_BLUEPRINTS](https://alienisolation.fandom.com/wiki/Blueprints) / [ISOLATION_TROPHY](https://www.playstationtrophies.org/game/alien-isolation/guide/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-027 — Predator artifact activation

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `story_artifact` · **Identifiant croisé :** `v77-254`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `artifact_body + hand_use_pose + activation_ring + light_fx + mission_ui`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `story_artifact`. **Blocage :** Plot artifact, not firearm. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-028 — Predator Energy Flechette burst

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `predator_expansion_weapon` · **Identifiant croisé :** `v77-255`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `wrist_weapon + aim_pose + flechette_projectile + trail + impact_fx`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `predator_expansion_weapon`. **Blocage :** Exact model, projectile and build comparison needed. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-029 — Predator Self Destruct countdown

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `multiplayer_ability_not_weapon` · **Identifiant croisé :** `v77-256`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `gauntlet + countdown_ui + arming_fx + detonation_fx + aftermath_decal`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `multiplayer_ability_not_weapon`. **Blocage :** Self Destruct is mode-gated ability, not universal weapon. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-030 — Corporate Dunya heavy sidearm

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `corporate_weapon` · **Identifiant croisé :** `v77-257`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `pistol_body + grip + muzzle_flash + bullet + casing`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `corporate_weapon`. **Blocage :** Exact model, projectile and build comparison needed. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-031 — Corporate sentry deployable

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `corporate_deployable` · **Identifiant croisé :** `v77-258`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `packed_sentry + turret_body + rotating_head + muzzle_flash + projectile`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `corporate_deployable`. **Blocage :** Exact model, projectile and build comparison needed. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-032 — Corporate turret gun

**Support :** Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001 · **Catégorie :** `corporate_deployable` · **Identifiant croisé :** `v77-259`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens versus Predator 2: Primal Hunt expansion 2002, separate from AvP2 base 2001** ; découper dans le sprite de jeu `fixed_turret_base + gun_barrel + aim_servo + muzzle_flash + projectile`, avec états `idle / equip_or_place / trigger / active / impact_or_status / end`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `corporate_deployable`. **Blocage :** Exact model, projectile and build comparison needed. **Sources à confronter :** [PH_GAMESPOT](https://www.gamespot.com/articles/e3-2002-avp2-primal-hunt-impressions/1100-2867954/) / [PH_STRATEGYWIKI](https://strategywiki.org/wiki/Aliens_versus_Predator_2%3A_Primal_Hunt/New_features) / [PH_AVPGALAXY](https://www.avpgalaxy.net/games/avp2/predator-weapons/). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-033 — M41A3 Pulse Burst

**Support :** Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset · **Catégorie :** `patch4_weapon` · **Identifiant croisé :** `v77-238`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset** ; découper dans le sprite de jeu `rifle_body + grip + muzzle_flash + projectile + impact_fx + spent_casing`, avec états `held / aim / fire_or_charge / projectile / impact / reload_or_cooldown`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `primary_burst_4`. **Blocage :** Returning weapon name does not imply mesh identical to AFE 2021; need actual 2026 patch screenshots. **Sources à confronter :** [AFE2_OFFICIAL](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) / [AFE2_STEAM](https://store.steampowered.com/news/app/3448650/view/710040868515481046) / [AFE2_GAME_RELEASE](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-034 — N79 EVA Laser II

**Support :** Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset · **Catégorie :** `patch4_weapon` · **Identifiant croisé :** `v77-239`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset** ; découper dans le sprite de jeu `pistol_body + heat_meter_fx + charge_glow + laser_beam + fire_impact + cooldown_fx`, avec états `held / aim / fire_or_charge / projectile / impact / reload_or_cooldown`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `sidearm_heat_charge_incendiary`. **Blocage :** Returning weapon name does not imply mesh identical to AFE 2021; need actual 2026 patch screenshots. **Sources à confronter :** [AFE2_OFFICIAL](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) / [AFE2_STEAM](https://store.steampowered.com/news/app/3448650/view/710040868515481046) / [AFE2_GAME_RELEASE](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-035 — Thunderbolt Mk.3 Autocannon

**Support :** Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset · **Catégorie :** `patch4_weapon` · **Identifiant croisé :** `v77-240`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset** ; découper dans le sprite de jeu `heavy_gun + muzzle_fx + projectile + blast_radius_fx + recoil_pose + smoke`, avec états `held / aim / fire_or_charge / projectile / impact / reload_or_cooldown`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `marauder_explosive_recoil`. **Blocage :** Returning weapon name does not imply mesh identical to AFE 2021; need actual 2026 patch screenshots. **Sources à confronter :** [AFE2_OFFICIAL](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) / [AFE2_STEAM](https://store.steampowered.com/news/app/3448650/view/710040868515481046) / [AFE2_GAME_RELEASE](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-036 — CMP-1 Compass Cryo Disperser

**Support :** Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset · **Catégorie :** `patch4_weapon` · **Identifiant croisé :** `v77-241`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset** ; découper dans le sprite de jeu `device_body + cone_emitter + cryo_pulse + frost_decal + slow_status_fx + shattered_fx_if_observed`, avec états `held / aim / fire_or_charge / projectile / impact / reload_or_cooldown`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `cryo_dot_cone`. **Blocage :** Returning weapon name does not imply mesh identical to AFE 2021; need actual 2026 patch screenshots. **Sources à confronter :** [AFE2_OFFICIAL](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) / [AFE2_STEAM](https://store.steampowered.com/news/app/3448650/view/710040868515481046) / [AFE2_GAME_RELEASE](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live). **Statut :** `RESEARCH_ONLY_MISSING`.

### v83-combat-037 — M240A2 Incinerator Unit

**Support :** Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset · **Catégorie :** `patch4_weapon` · **Identifiant croisé :** `v77-242`.

**Prompt conditionnel :** « Étudier le modèle ou l'animation réellement livré dans **Aliens: Fireteam Elite 2, Patch #4 2026-11-24, NOT 2026-08-25 launch and NOT Fireteam Elite 2021 asset** ; découper dans le sprite de jeu `flamethrower_body + fuel_tank + ignition_fx + narrow_flame_cone + lingering_flame + impact_fx`, avec états `held / aim / fire_or_charge / projectile / impact / reload_or_cooldown`. Reconstituer la bonne arme/attaque sans fusionner avec une autre version film, figurine, DLC ou patch. Aucun détail non visible dans les sources n'est certifié, et les projectiles/volutes/hitboxes restent indépendants du corps. »

**But de gameplay :** `flame_long_narrow_cone`. **Blocage :** Returning weapon name does not imply mesh identical to AFE 2021; need actual 2026 patch screenshots. **Sources à confronter :** [AFE2_OFFICIAL](https://www.daybreakgames.com/press/afe2/article/afe2-112426-patchnotes) / [AFE2_STEAM](https://store.steampowered.com/news/app/3448650/view/710040868515481046) / [AFE2_GAME_RELEASE](https://www.daybreakgames.com/press/afe2/article/dbg-afe2-now-live). **Statut :** `RESEARCH_ONLY_MISSING`.

## Vérification finale

Une entrée n'est acceptée visuellement qu'après preuve du bon build/ROM, comparaison front/back/profils/3-4, validation des collisions et du timing réel, vérification du mode de jeu et des droits éventuels. **Aucun PNG de ces lots n'est aujourd'hui marqué produit, contrôlé ou licencié.**
