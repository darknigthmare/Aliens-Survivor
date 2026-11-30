# Prompts de référence et production — 21 formes encore sous-documentées (v0.82)

Objectif : **sprites 2D pour caméra top-down 3/4** du jeu *Aliens: Survivor*, en fidélité contrôlée **au bon média et à la bonne version**. Ces prompts sont des **briefs conditionnels**, pas des PNG produits ni des certifications 1:1. Comparer **au moins deux références**, dont une image authentifiée du modèle ou de la figurine ; faute d'image vérifiée, garder le statut de recherche et ne pas inventer les détails impossibles à voir.

## Protocole commun obligatoire

- **Un fichier PNG transparent par organisme/objet, vue, animation, frame et pièce mobile** ; pas de planches collées utilisées comme sprite final. Exports sans décors, texte, personnages parasites ou ombres incrustées. Les shadows d'assise et lumières d'impact ont des calques séparés.
- Références : capture du **média, édition, ROM/build, fabricant ou variante** spécifiés ; métadonnées URL, heure de la vidéo si contrôlée, et dimension native. Un nom de boss dans un commentaire vidéo n'est pas une identification officielle.
- Vue minimum : face, dos, gauche, droite, 3/4 avant, 3/4 arrière, plongée si visible ; pour figurines, vues emballage/étiquette, dos de boîte, photo de sculpture de deux angles. L'angle invisible reste `PENDING_SOURCE` — aucune « hallucination » de l'arrière.
- Animation : repos/respiration, déplacement, anticipation, attaque, impact, dégât, mort ou état inerte ; pour les objets de collection aucune animation canonique n'est supposée. Découper appendices, queue, ailes, projectiles, flammes, acides, retombées/FX, hitboxes et animations de coup.
- Palette : éviter de mélanger les éditions japonaises et mondiales, les versions SNES/Capcom/arcade, les sculptures Kenner/NECA et les variantes film/jeu. **Cohérence originale** n'autorise pas une attribution fausse.
- Droits : références tiers pour analyse visuelle uniquement ; pas de réutilisation automatique d'images non licenciées ; validation avant diffusion publique.

Les sources et **les limites de preuve** de chaque cible se trouvent dans [le registre v82](../../data/franchise/references/media-original-complementary-visual-queue-v82.json).

## Prompts individuels

### v82-001 — Shrinky-Dink Alien Quartet

**Média exact :** Aliens Konami arcade 1990. **Classe documentaire :** `regional_gameplay_variant`. **Action / comportement à contrôler :** `shrinky_growth_boss_state`.

**Rendu :** pixel-art arcade Konami 1990, corps/palette/FX rattachés au build JP ou World selon la référence. Contrôle de taille native et de la séquence du stage ; interdire le remplacement par un sprite CPS2, SNES ou des figurines.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens Konami arcade 1990**, préparer un sprite de **Shrinky-Dink Alien Quartet** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **small_body, growth_frames, head, legs, ring_fx, hit_fx, death_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** One group of four, growth/exit behavior requires JP versus international capture; do not multiply caste count. **Références à recouper :** [KON_REG](https://www.avpgalaxy.net/games/aliens-arcade/) et [KON_GUIDE](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-002 — Shielded miniature Shrinky-Dink (Japanese version)

**Média exact :** Aliens Konami arcade 1990. **Classe documentaire :** `regional_gameplay_variant`. **Action / comportement à contrôler :** `miniature_shield_state`.

**Rendu :** pixel-art arcade Konami 1990, corps/palette/FX rattachés au build JP ou World selon la référence. Contrôle de taille native et de la séquence du stage ; interdire le remplacement par un sprite CPS2, SNES ou des figurines.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens Konami arcade 1990**, préparer un sprite de **Shielded miniature Shrinky-Dink (Japanese version)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **mini_body, ring_shield, shield_hit_fx, pop_fx, movement_frames**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Japanese shielded small enemy, separate ring and body; not a new genome. **Références à recouper :** [KON_REG](https://www.avpgalaxy.net/games/aliens-arcade/) et [KON_GUIDE](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-003 — Flying Alien (Konami 1990)

**Média exact :** Aliens Konami arcade 1990. **Classe documentaire :** `game_scoped_enemy`. **Action / comportement à contrôler :** `flying_enemy`.

**Rendu :** pixel-art arcade Konami 1990, corps/palette/FX rattachés au build JP ou World selon la référence. Contrôle de taille native et de la séquence du stage ; interdire le remplacement par un sprite CPS2, SNES ou des figurines.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens Konami arcade 1990**, préparer un sprite de **Flying Alien (Konami 1990)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **flying_body, wings_left, wings_right, flap_frames, flight_shadow, strike_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Konami airborne creature only; never substitute SNES Bat Alien. **Références à recouper :** [KON_REG](https://www.avpgalaxy.net/games/aliens-arcade/) et [KON_GUIDE](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-004 — Mutated humans / zombies (Konami)

**Média exact :** Aliens Konami arcade 1990. **Classe documentaire :** `non_xenomorph_enemy`. **Action / comportement à contrôler :** `mutated_humans`.

**Rendu :** pixel-art arcade Konami 1990, corps/palette/FX rattachés au build JP ou World selon la référence. Contrôle de taille native et de la séquence du stage ; interdire le remplacement par un sprite CPS2, SNES ou des figurines.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens Konami arcade 1990**, préparer un sprite de **Mutated humans / zombies (Konami)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **human_torso, arms, head, lower_body, stagger_attack, death_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Mutated humans are not Xenomorph castes. Verify sprite against corresponding region. **Références à recouper :** [KON_REG](https://www.avpgalaxy.net/games/aliens-arcade/) et [KON_GUIDE](https://gamefaqs.gamespot.com/arcade/583941-aliens/faqs/10271). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-005 — K-Series Praetorian

**Média exact :** Aliens vs Predator: Extinction PS2/Xbox 2003. **Classe documentaire :** `engineered_strain`. **Action / comportement à contrôler :** `k_series_praetorian`.

**Rendu :** unité de stratégie en temps réel *AVP: Extinction* (2003) ; morphologie K-Series ou hybride clairement séparée des unités pures, unités du manuel comme référence de gameplay uniquement. N'extrapoler ni la crête ni les couleurs au-delà des captures authentifiées.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens vs Predator: Extinction PS2/Xbox 2003**, préparer un sprite de **K-Series Praetorian** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **praetorian_body, crest, claws, tail, acid_blood, hit_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** K-series yellow-engineered strain; do not infer standard Praetorian's exact mesh. **Références à recouper :** [EXT_ALIENS](https://www.avpgalaxy.net/games/avp-extinction/aliens/) et [EXT_STORY](https://strategywiki.org/wiki/Aliens_versus_Predator%3A_Extinction/Walkthrough) et [EXT_MANUAL](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-006 — K-Series Queen

**Média exact :** Aliens vs Predator: Extinction PS2/Xbox 2003. **Classe documentaire :** `engineered_strain`. **Action / comportement à contrôler :** `k_series_queen`.

**Rendu :** unité de stratégie en temps réel *AVP: Extinction* (2003) ; morphologie K-Series ou hybride clairement séparée des unités pures, unités du manuel comme référence de gameplay uniquement. N'extrapoler ni la crête ni les couleurs au-delà des captures authentifiées.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens vs Predator: Extinction PS2/Xbox 2003**, préparer un sprite de **K-Series Queen** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **queen_body, crest, egg_sac_if_seen, tail, claws, stomp_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** K-series Queen is not an independent universal queen caste; edition-scoped morphology. **Références à recouper :** [EXT_ALIENS](https://www.avpgalaxy.net/games/avp-extinction/aliens/) et [EXT_STORY](https://strategywiki.org/wiki/Aliens_versus_Predator%3A_Extinction/Walkthrough) et [EXT_MANUAL](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-007 — Predalien Queen

**Média exact :** Aliens vs Predator: Extinction PS2/Xbox 2003. **Classe documentaire :** `experimental_hybrid`. **Action / comportement à contrôler :** `predalien_queen`.

**Rendu :** unité de stratégie en temps réel *AVP: Extinction* (2003) ; morphologie K-Series ou hybride clairement séparée des unités pures, unités du manuel comme référence de gameplay uniquement. N'extrapoler ni la crête ni les couleurs au-delà des captures authentifiées.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens vs Predator: Extinction PS2/Xbox 2003**, préparer un sprite de **Predalien Queen** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **hybrid_body, crown, mandible_if_seen, tail, claws, attack_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Predalien Queen from Extinction experiment is not the Aliens vs Predator Requiem Predalien. **Références à recouper :** [EXT_ALIENS](https://www.avpgalaxy.net/games/avp-extinction/aliens/) et [EXT_STORY](https://strategywiki.org/wiki/Aliens_versus_Predator%3A_Extinction/Walkthrough) et [EXT_MANUAL](https://gamingalexandria.com/ps2/Aliens%20Versus%20Predator%20Extinction/Aliens%20Versus%20Predator%20Extinction%20-%20Manual.pdf). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-008 — Jockey-Xenomorph

**Média exact :** Aliens: Infestation Nintendo DS 2011. **Classe documentaire :** `host_boss_morph`. **Action / comportement à contrôler :** `space_jockey_boss`.

**Rendu :** pixel-art Nintendo DS 2011, silhouette du boss, attaques et échelle mesurées sur les véritables scènes DS. Ne pas recopier un Xénormorphe de Kenner ou une Reine générique pour combler les vues.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens: Infestation Nintendo DS 2011**, préparer un sprite de **Jockey-Xenomorph** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **body, head, upper_limbs, lower_limbs, tail, boss_attack_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Jockey-Xeno DS boss; no canonical life-cycle claim; host/species inference to be reviewed. **Références à recouper :** [INF_NINTENDO](https://www.nintendo.com/fr-fr/Jeux/Nintendo-DS/Aliens-Infestation-270000.html) et [INF_VIDEO](https://www.youtube.com/watch?v=deZMyVTMW6M) et [INF_GALLERY](https://www.mobygames.com/game/53230/aliens-infestation/screenshots/). **Repère de vidéo annoncé :** 1:36:38 (**non vérifié image par image**). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-009 — Gorilla Alien Praetorian

**Média exact :** Aliens: Infestation Nintendo DS 2011. **Classe documentaire :** `host_boss_morph`. **Action / comportement à contrôler :** `gorilla_praetorian_boss`.

**Rendu :** pixel-art Nintendo DS 2011, silhouette du boss, attaques et échelle mesurées sur les véritables scènes DS. Ne pas recopier un Xénormorphe de Kenner ou une Reine générique pour combler les vues.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Aliens: Infestation Nintendo DS 2011**, préparer un sprite de **Gorilla Alien Praetorian** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **heavy_body, crest, arms, legs, tail, lunge_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Gorilla-boss DS model distinct from Kenner Gorilla and SNES ape boss. **Références à recouper :** [INF_NINTENDO](https://www.nintendo.com/fr-fr/Jeux/Nintendo-DS/Aliens-Infestation-270000.html) et [INF_VIDEO](https://www.youtube.com/watch?v=deZMyVTMW6M) et [INF_GALLERY](https://www.mobygames.com/game/53230/aliens-infestation/screenshots/). **Repère de vidéo annoncé :** 3:05:51 (**non vérifié image par image**). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-010 — Aquatic Alien

**Média exact :** Alien vs Predator SNES 1993. **Classe documentaire :** `game_host_boss`. **Action / comportement à contrôler :** `aquatic_dolphin`.

**Rendu :** pixel-art 16-bit SNES 1993, palette et frame action du boss. Ne pas confondre alias du commentateur et label sur le jeu ; reconstituer uniquement le mouvement réellement vu.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Alien vs Predator SNES 1993**, préparer un sprite de **Aquatic Alien** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **aquatic_body, tail, fins_if_seen, water_splash, submerge_shadow, strike_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Aquatic boss called Croc by uploader; StrategyWiki says dolphin-derived; verify visuals. **Références à recouper :** [SN_GUIDE](https://strategywiki.org/wiki/Alien_vs_Predator/Walkthrough) et [SN_VIDEO](https://www.youtube.com/watch?v=CV_cFeq3Vtg) et [SN_FAQ](https://gamefaqs.gamespot.com/snes/563511-alien-vs-predator/faqs/32566). **Repère de vidéo annoncé :** 14:00 (**non vérifié image par image**). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-011 — Bat Alien

**Média exact :** Alien vs Predator SNES 1993. **Classe documentaire :** `game_host_boss`. **Action / comportement à contrôler :** `bat_winged`.

**Rendu :** pixel-art 16-bit SNES 1993, palette et frame action du boss. Ne pas confondre alias du commentateur et label sur le jeu ; reconstituer uniquement le mouvement réellement vu.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Alien vs Predator SNES 1993**, préparer un sprite de **Bat Alien** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **winged_body, wing_L, wing_R, flight_shadow, dive_attack_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Bat boss called Gargoyle by uploader; SNES-only model and flying motion. **Références à recouper :** [SN_GUIDE](https://strategywiki.org/wiki/Alien_vs_Predator/Walkthrough) et [SN_VIDEO](https://www.youtube.com/watch?v=CV_cFeq3Vtg) et [SN_FAQ](https://gamefaqs.gamespot.com/snes/563511-alien-vs-predator/faqs/32566). **Repère de vidéo annoncé :** 50:18 (**non vérifié image par image**). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-012 — Snake Alien (SNES)

**Média exact :** Alien vs Predator SNES 1993. **Classe documentaire :** `game_host_boss`. **Action / comportement à contrôler :** `snake_hybrid`.

**Rendu :** pixel-art 16-bit SNES 1993, palette et frame action du boss. Ne pas confondre alias du commentateur et label sur le jeu ; reconstituer uniquement le mouvement réellement vu.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Alien vs Predator SNES 1993**, préparer un sprite de **Snake Alien (SNES)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **serpentine_body, head, tail, coil, grab_attack_fx, death_fx**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** SNES Snake boss, not Kenner Snake or generic Runner. **Références à recouper :** [SN_GUIDE](https://strategywiki.org/wiki/Alien_vs_Predator/Walkthrough) et [SN_VIDEO](https://www.youtube.com/watch?v=CV_cFeq3Vtg) et [SN_FAQ](https://gamefaqs.gamespot.com/snes/563511-alien-vs-predator/faqs/32566). **Repère de vidéo annoncé :** 1:17:32 (**non vérifié image par image**). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-013 — King Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `king_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **King Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, head, tail, claws, accessory_if_documented**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** King is Kenner toy design only, not automatic reproductive caste. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-014 — Flying Queen (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `flying_queen_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Flying Queen (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, wings_left, wings_right, tail, grabbing_claw**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** 1992s Kenner Flying Queen not Armageddon Giant Flying Queen. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-015 — Queen Facehugger (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `queen_facehugger_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Queen Facehugger (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, legs, grabbing_tail, underside**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Kenner Queen Face Hugger not Armageddon Royal Facehugger. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-016 — Rhino Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `rhino_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Rhino Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, head, horn_if_seen, tail, attack_feature**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Kenner Rhino animal-inspired sculpt; verify paint variant and packaging. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-017 — Killer Crab Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `killer_crab_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Killer Crab Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, claws_left, claws_right, head, tail, action_feature**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Kenner crab-inspired figure; do not treat as playable game. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-018 — Wild Boar Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `wild_boar_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Wild Boar Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, tusks_if_seen, head, tail, action_feature**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Kenner Wild Boar toy variant, spelling from packaging to verify. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-019 — Night Cougar Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_variant_repaint_possible`. **Action / comportement à contrôler :** `night_cougar_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Night Cougar Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, head, tail, finish_variant, packaging_label**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Potential relation to Panther repaint; compare molds before making distinct anatomy. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-020 — Swarm Alien (Kenner)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `swarm_electronic_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Swarm Alien (Kenner)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, electronic_feature, accessory_if_documented, head, tail**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** Electronic Swarm toy mechanics not game bioweapon. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

### v82-021 — Acid Alien (Kenner Hive Wars)

**Média exact :** Kenner/Hasbro Aliens toy line 1992–1998. **Classe documentaire :** `collector_design`. **Action / comportement à contrôler :** `acid_alien_hive_wars_figure`.

**Rendu :** variante de sculpture physique Kenner 1992–1998, respecter silhouette du jouet, articulations, action feature mécanique et plastiques visibles ; ce ne sont ni des monstres canoniques de film ni des 2D game sprites existants. Pour une conversion dans Survivor, produire un **variant hommage distinctement étiqueté jouet** et ne jamais présenter comme capture 1:1 d'un film.

**Prompt de travail :** « Sur la base *exclusive* des captures et du modèle ou de la figurine de **Kenner/Hasbro Aliens toy line 1992–1998**, préparer un sprite de **Acid Alien (Kenner Hive Wars)** dont l'apparence doit suivre la silhouette attestée ; ne pas généraliser la biologie. Distinguer chacune de ces pièces ou effets : **toy_body, head, tail, acid_action_if_documented, packaging_label**. Décomposer locomotion, télégraphe, attaque, dommage et inertie sans déduire d'animation absente des sources. Garder la composition compatible avec la caméra 3/4 top-down et exporter chaque partie et chaque frame séparément. »

**Risque d'identification à traiter :** 1998 Hive Wars Acid Alien, toy identity not screen-used alien. **Références à recouper :** [KEN_CHECK](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1) et [KEN_CATALOG](https://backintoys.forumgaming.fr/t66-aliens-et-predator-kenner-1992-98). **Statut :** `RESEARCH_ONLY_MISSING`, 0 vue certifiée.

## Passes d'effets/armes sans promotion en caste

**v82-fx-01 — Konami JP — Queen mirror silhouettes :** isoler queen_flash, queen_silhouette_projectile, projectile_trail, impact_fx. Variante de mécanique `REGIONAL_PROJECTILE_NOT_NEW_CREATURE`, pas une espèce supplémentaire ; référence historique `v80-konami-queen-mirror` ; contrôle visuel et droits en attente.

**v82-fx-02 — Konami JP — 3-Way Laser orange beams :** isoler weapon_pickup, beam_center, beam_left, beam_right, hit_spark. Variante de mécanique `PALETTE_AND_VFX_NOT_NEW_WEAPON_CLASS`, pas une espèce supplémentaire ; référence historique `v80-konami-3-way` ; contrôle visuel et droits en attente.

**v82-fx-03 — Extinction — Facehugger twin upgrade :** isoler facehugger_parent, twin_spawn_fx, chestburster_A, chestburster_B. Variante de mécanique `UPGRADE_STATE_NOT_CASTE`, pas une espèce supplémentaire ; référence historique `v77-007` ; contrôle visuel et droits en attente.

**v82-fx-04 — Extinction — Praetorian metamorphosis branches :** isoler praetorian, metamorphosis_fx, queen_branch, carrier_branch, ravager_branch. Variante de mécanique `EXPLICIT_GAMEPLAY_BRANCH_NOT_NEW_UNIVERSAL_BIOLOGY`, pas une espèce supplémentaire ; référence historique `v77-008-v77-010` ; contrôle visuel et droits en attente.

**v82-fx-05 — Extinction — Queen egg and hive :** isoler mobile_queen, egg_sac, egg, facehugger_exit, hive_resin. Variante de mécanique `QUEEN_GAMEPLAY_STATES`, pas une espèce supplémentaire ; référence historique `v77-015` ; contrôle visuel et droits en attente.

**v82-fx-06 — SNES — Snake boss close grab :** isoler grab_pose, jaw_attack, claw_fx, player_grab_fx, release_pose. Variante de mécanique `BOSS_MOVE_NOT_WEAPON_ITEM`, pas une espèce supplémentaire ; référence historique `missing-v79-028` ; contrôle visuel et droits en attente.

**Important :** même lorsqu'un prompt est détaillé, il ne remplace pas une capture authentifiée : aucune de ces 21 entrées n'a encore une vue 1:1 certifiée ou un sprite terminé.
