# 25 — Arsenal et équipements

**Version v1.42 (12 décembre 2026).** Remplace l'ébauche de trois lignes. État tiré du code du prototype v1.41 (`core.mjs:74-90`, `franchise-arsenal.mjs:10-69`). Règles de jeu : [07](07_ABILITIES.md). Provenance des noms : [06](06_CANON.md). Écarts : [175](175_AUDIT_LORE_CONCEPT_V141.md).

« Jouable » signifie sélectionnable et testé en Node dans le prototype. Aucune arme n'a de sprite validé ni d'équilibrage mesuré par un joueur. Toutes les valeurs sont des hypothèses de simulation, jamais des caractéristiques officielles.

## 1. Règles

- Une arme a **une seule source**. Le film montre l'objet ; le nom peut venir du manuel technique (EXT).
- Une **évolution** est un « protocole de terrain » ORI. Son nom ne doit pas ressembler à une désignation militaire réelle de la franchise.
- Une arme n'est proposée que dans les contrats de sa source (`weaponAllowedIn`). La sphère d'*Aliens* admet F86, EXT, G13, G21 et ORI. Une Survie de film n'admet que son film et ORI. Les Archives admettent tout.
- Un outil montré par l'œuvre peut servir d'arme : il porte alors la mention **« outil détourné »**, garde sa source, et son efficacité contre une créature est une adaptation de jeu, jamais un fait de l'œuvre (décision du 12 décembre 2026, [chapitre 178](178_V142_CONTENU_INSERE.md)). Sont concernés le chalumeau portatif, la torche, la hache d'incendie et le vérin de maintenance. Un outil sans emploi offensif (réparation, treuil) reste hors des armes.
- Une arme de départ doit pouvoir tuer. Les équipements à 0 dégât (détecteur, EMP, neutralisant) sont des soutiens.

## 2. Armes de la sphère d'*Aliens*

| Identifiant | Nom affiché | Motif | Source retenue | Nom donné par | Évolution (ORI) |
| --- | --- | --- | --- | --- | --- |
| `weapon_m41a` | M41A | Projectile | F86 | Film | Salve de suppression |
| `weapon_m56` | M56 | Visée automatique multi-cibles | F86 | Manuel (EXT) | Tissage balistique |
| `weapon_m240` | M240 | Cône de flammes | F86 | Manuel (EXT) | Rideau incendiaire |
| `weapon_pistol` | Pistolet de service | Projectile | F86 (modèle à vérifier par plan) | — | Tir de couverture |
| `weapon_grenades` | Grenades | Tir en cloche | F86 | — | Salve de fragmentation |
| `weapon_sentry` | Sentinelle automatique | Déployable | F86-SE | Manuel (EXT) | Réseau de sentinelles |
| `weapon_motion_tracker` | Motion Tracker | Radar, 0 dégât | F86 | Manuel (EXT) pour « M314 » | Cartographie active |
| `weapon_flare` | Fusée éclairante | Zone lumineuse | F86 (objet vu) ; effet défensif ADAPTED | — | Halo défensif |
| `weapon_apc_support` | Soutien APC | Barrage | F86 pour le véhicule ; appel de tir ORI | — | Tir de barrage |
| `weapon_ithaca37` | Fusil à pompe | Gerbe | F86 | Arme réelle | Chevrotine lourde |
| `weapon_u1_launcher` | Lance-grenades U1 | Projectile explosif | F86 pour le lanceur intégré au M41A ; arme séparée ADAPTED | Manuel (EXT) | Salve U1 |
| `weapon_m42a` | Fusil à lunette M42A | Perforant | EXT, à vérifier | Manuel (EXT) | Tir traversant |
| `weapon_m83_sadar` | Lance-roquettes M83 SADAR | Projectile explosif | EXT, à vérifier | Manuel (EXT) | Ogive thermobarique |
| `weapon_m41ae2` | Fusil lourd M41A-E2 | Rafale | G13 | Jeu | Rafale lourde |
| `weapon_mines` | Mines | Pose au sol | ORI dans le code ; EXT au registre | — | Maillage de mines |
| `weapon_em_pulse` | Impulsion EMP | Synthétiques seulement, 0 dégât | ORI | — | Réseau perturbateur |
| `weapon_acid_neutralizer` | Neutralisant acide | Purge de l'acide, 0 dégât | ORI | — | Voile anti-corrosion |

## 3. Armes des autres œuvres

| Identifiant | Nom affiché | Motif | Source | Statut de source | Évolution (ORI) |
| --- | --- | --- | --- | --- | --- |
| `weapon_nostromo_incinerator` | Incinérateur du Nostromo | Cône | F79 | Vu | Torche de coursive |
| `weapon_cattle_prod` | Aiguillon électrique | Contact, étourdit | F79 | Vu | Décharge en arc |
| `weapon_fiorina_lead` | Plomb en fusion de la fonderie | Zone | F92 | Piège du film converti en arme : ADAPTED | Coulée de la fonderie |
| `weapon_johner_gun` | Fusil de Johner | Gerbe | F97 | À vérifier | Double détente |
| `weapon_auriga_pistol` | Pistolet de l'équipage de la Betty | Perforant | F97 | À vérifier | Tir de contrebandier |
| `weapon_prometheus_flamethrower` | Lance-flammes de l'expédition | Cône | P12 | Vu | Purge stérile |
| `weapon_covenant_rifle` | Fusil d'assaut du Covenant | Rafale | C17 | À vérifier | Rafale de colon |
| `weapon_f44aa` | F44AA | Verrouillage de cible | F24 | Vu | Poursuite continue |
| `weapon_seegson_revolver` | Revolver de Sévastopol | Perforant | G14 | Jeu | Balle magnum |
| `weapon_bolt_gun` | Pistolet à goujons | Perforant | G14 | Jeu | Goujon traversant |
| `weapon_molotov` | Cocktail Molotov | Zone | G14 | Jeu | Mur de flammes |
| `weapon_pipe_bomb` | Bombe artisanale | Projectile explosif | G14 | Jeu | Charge à clous |
| `weapon_stun_baton` | Matraque électrique | Contact | G14 (à déclarer : aucune source dans le code) | Jeu | Aucune |

Fiorina 161 n'a aucune arme à feu dans le film. Sa Survie part donc d'un piège de décor ; c'est une adaptation à signaler, pas une arme du film.

## 4. Divergences à corriger (BL-LORE-07)

| Arme | `data/weapons.json` | Code | Source retenue |
| --- | --- | --- | --- |
| Pistolet de service | EXT | F86 | F86, modèle à vérifier par plan |
| Fusée éclairante | EXT | ORI | F86 pour l'objet, ADAPTED pour l'effet |
| Mines | EXT | ORI | EXT si une source est fichée, sinon ORI |
| Matraque électrique | Absente | Aucune | G14 |
| Détecteur | F86 | F86 et F79 | F86 ; l'appareil de 1979 est un autre objet |

Le registre `data/weapons.json` reste figé à 12 entrées par les audits v75. Les 18 autres armes vivent dans `data/franchise-arsenal.v125.json`.

## 5. Passifs

Douze passifs d'arme (`core.mjs:115-116`) et treize passifs généraux (`passives.mjs:5-19`). Tous sont ADAPTED_GAMEPLAY. Liste et effets : [07](07_ABILITIES.md) et [164](164_V131_GAMEPLAY_COMPLET.md).

## 6. Équipement du Marine

L'armure, le casque, la lampe d'épaule et le harnais du M56 relèvent de F86 pour la forme et du manuel technique pour les désignations. Le « Plastron M3 » de l'Expédition de survie (`world-rewards.mjs:8`) est une amélioration ORI nommée d'après l'armure. La protection acide temporaire est une adaptation : aucune armure du film ne résiste à l'acide.

## 7. Tests attendus

Aucun tir à travers un mur, cadence plafonnée, aucune évolution sans recette, aucune arme proposée hors de sa source, armes lourdes viables sans immobilisation permanente.
