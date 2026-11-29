# 13 — Méga-extension originale : PROTOCOLE KESTREL

**Contenu fictionnel original, lore-friendly, NON OFFICIEL, PLANIFIÉ.** Ne pas confondre avec le canon Alien ni avec un contenu déjà jouable.

## Pitch et position chronologique

Sur une lune industrielle **non nommée** dans le jeu (aucun conflit voulu avec des planètes déjà établies), la station KESTREL-9 gère extraction minière, recyclage, eau, transports de fret et un relais orbital. Une équipe de secours trouve un site contrôlé par une société et progressivement infesté. Les événements restent localisés, les communications brouillées sont techniques, la menace suit la biologie d'un nid ; pas de pouvoirs magiques, de croisement temporel canonique ni de super-soldats.

L'extension n'importe **aucune** intrigue prétendument officielle de films. Son esthétique repose sur équipements civils, protection anti-corrosion et outillages militaires **originaux**, comparables en logique fonctionnelle aux colonies industrielles du genre sans copier une scène existante.

## Les quatre actes (cinq cartes chacun)

| Acte | Régions | Rôle dans la campagne |
| --- | --- | --- |
| I — Silences de surface | quai, tri du minerai, usine d'eaux, logements, station de pompage | découverte, civils, premières vagues |
| II — Panne et confinement | colonne d'énergie, infirmerie, serre, tête de mine, rail souterrain | lignes électriques, soins, couloirs |
| III — La ruche humide | nid noyé, tour de raffinage, épurateur, réservoir, galerie de pluie | contamination, pressions environnementales |
| IV — Évacuation d'orbite | transit silencieux, attache orbitale, anneau cargo, archives, aire finale | choix de sauvetage, boss Reine unique, extraction |

Les cartes sont grandes et reliées par des sas logiques ; les 20 stages ne sont pas 20 cases à thèmes. Certaines grandes infrastructures couvrent plusieurs bâtiments et plusieurs salles ; les chambres/locaux sont des modules plus petits reliés par couloirs.

## Dix personnages originaux

| ID | Rôle | Point de départ | Compétence distincte |
| --- | --- | --- | --- |
| ori_nora_vey | mécanicienne CMC contractuelle | M41A | restaure portes/équipements endommagés |
| ori_imani_ross | secouriste de colonie | pistolet | soins de proximité limités |
| ori_dane_torres | agent de sécurité | M56 | verrouillage de secteur |
| ori_hale_sato | technicien réseau | sentinelle | surcadence courte de tourelles |
| ori_miriam_quill | opératrice radar | détecteur | révèle trajets de conduits |
| ori_marcus_vell | synthétique auxiliaire | M41A (mode Archives) | analyse des faiblesses, aucune magie |
| ori_aster_komatsu | pilote cargo | grenades | balise de secours / ravitaillement |
| ori_selma_rhee | artificière de chantier | grenades | démolition locale sûre |
| ori_dario_keene | éclaireur | pistolet | balise de fuite silencieuse |
| ori_eva_morrow | évacuatrice civile | fusée | ouvre court passage sécurisé |

Les personnages ordinaires restent vulnérables, avec équipement justifié. Le synthétique a des contraintes techniques et une autorisation de combat **fictionnelle propre à l'extension**.

## Vingt ennemis originaux (archétypes, pas espèces officielles)

`ori_duct_stalker`, `ori_resin_worker`, `ori_brine_runner`, `ori_ash_guard`, `ori_tunnel_burster`, `ori_scaffold_crawler`, `ori_slag_bulwark`, `ori_hatchling_cluster`, `ori_acid_ambusher`, `ori_coolant_stalker`, `ori_rail_climber`, `ori_drain_skimmer`, `ori_pressure_hunter`, `ori_conduit_lurker`, `ori_flood_warrior`, `ori_thermal_scout`, `ori_chamber_guardian`, `ori_vacuum_stowaway`, `ori_freight_runner`, `ori_hive_sentinel`.

Ce sont des **rôles de gameplay et postures écologiques** (terrain, poids, vitesse, strate du nid), pas vingt castes canoniques inventées. Chaque entrée référence un morphotype de base conservé ; un casque de Xéno ou une palette seule n'établit pas une identité nouvelle.

## Vingt rencontres de boss originales

Une rencontre par carte donne **20 boss/rencontres majeures** dont des gardiens de nid, prédateurs uniques, systèmes de sécurité détournés et événements de confinement — **pas 20 Reines**. Seule l'ultime zone contient une Reine nouvelle et signalée comme originale.

- Acte I : tourelle de quai, gardien du tri, rôdeur de filtre, chasseur des quartiers, gardien des pompes.
- Acte II : briseur de colonne, confinement de l'infirmerie, chasseur de serre, Runner de tête de mine, meneur de meute sur rail.
- Acte III : garde du nid noyé, défenseur du raffinage, embusqué de l'épurateur, chasseur du réservoir, briseur de tempête.
- Acte IV : prédateur du transit, sentinelle d'attache, défenseur de l'anneau, verrouillage des archives, **Reine de KESTREL-9**.

Chaque rencontre comprend au moins deux phases cohérentes, une télégraphie, une sortie de secours, une récompense et une contrainte d'arène. Voir la liste machine avec IDs et relations dans [data/original-expansion.json](../../data/original-expansion.json).

## Armes et défis d'extension

Pas de nouveau canon d'armement « officiel ». Outillages civils, équipements de sécurité, prototypes anti-acides et combinaisons tactiques utilisent les armes de la bible principale avec skins originaux marqués, aucune amélioration d'arme appelée « M41A officiel Mk.II » sans source.

Défis optionnels : sauver trois groupes civils dans des directions différentes ; tenir une pompe sur température variable ; escorter un chargement sans tuer un hôte ; évacuer pendant la fermeture du relais ; débloquer des dossiers sous contrainte de bruit.

## Règle d'implémentation et QA

Tous les objets sont `continuity: ORI`, `production_status: planned`, `gameplay_status: spec_only` ; les descriptions ne doivent pas se transformer en pourcentages d'assets ou de niveaux terminés. Revue de cohérence avec les films sans copie de captures protégées et audit séparé des sprites.

