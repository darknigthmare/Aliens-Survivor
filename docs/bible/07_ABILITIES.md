# 07 — Skills, armes, passifs, évolutions et personnages (gameplay)

**Note essentielle :** il s'agit des **compétences dans le jeu**, distinctes des **skills d'agents IA** du dossier .agents/skills/. Le mot « évolution » désigne un système de roguelite créé pour Aliens: Survivor, **pas une arme canonique apparue à l'écran**. Toutes les recettes et valeurs sont à tester.

## Slots et économie
- 6 slots d'armes automatiques, 6 passifs, 1 pouvoir de personnage à cooldown, 1 emplacement d'objet tactique.
- Rareté de coffres : commun (ressource), élite (upgrade/évolution), boss (déblocage/évolution avancée).
- Évolution : arme niveau 8 + passif au rang requis + coffre valide + place adaptée; une évolution conserve l'identité visuelle de l'arme sauf VFX de gameplay, et son nom est explicitement non canonique.
- Équilibrage initial : un build uniquement projectile / défense / contrôle doit tous rester viable; aucun personnage ne doit exiger une combinaison unique pour survivre.

## Arsenal prévu
| ID | Arme de base | Attaque / rôle | Source de forme | Évolution de gameplay **non canonique** | Synergie |
| --- | --- | --- | --- | --- | --- |
| weapon_m41a | M41A Pulse Rifle | rafales à visée auto + grenades rares | F86 | Salve de suppression | passif cadence |
| weapon_m56 | M56 Smartgun | poursuite et rafale lourde | F86 | Tissage balistique | stabilisateur |
| weapon_m240 | M240 incinerator | cône de flammes court, dot | F86 | Rideau incendiaire | réservoir |
| weapon_sentry | Sentry Gun automatisée | pose au sol + rotation / portée | F86 (source exacte à vérifier) | Réseau de sentinelles | circuits |
| weapon_ithaca | Shotgun tactique | cône rapproché / recul | référence étendue à valider | Salve d'arrêt | percussion |
| weapon_pistol | Pistolet de service | projectiles rapides et économe | arme/variante à vérifier | Tir de couverture | précision |
| weapon_grenades | Grenades tactiques | explosion temporisée, zone | F86, adaptation | Salve de fragmentation | chargeur |
| weapon_flare | Fusée éclairante | dévoile + brûle faibles menaces | adaptation | Halo défensif | phosphore |
| weapon_motion_tracker | Détecteur de mouvements | repère spawn cachés, ping perturbateur | F86, mécanique adaptée | Cartographie active | processeur |
| weapon_acid_neutralizer | Neutralisant acide | réduit dégâts d'acide/zone | ORI | Voile anti-corrosion | filtre |
| weapon_knife | Couteau de survie | slash court à 360° | arme à vérifier | Lame d'urgence | endurance |
| weapon_mine | Mine de proximité | explosif placé sur trajectoire | EXT/ORI | Maillage de mines | chargeur |
| weapon_turret_laser | Tourelle énergétique | rayon fixe | ORI / futur | Mur lumineux | circuits |
| weapon_em_pulse | EMP tactique | stop synthétiques, pas Xenos par défaut | ORI | Réseau de perturbation | processeur |
| weapon_shock_baton | Matraque électrique | knockback de mêlée | EXT à vérifier | Champ de rupture | énergie |
| weapon_rifle_burst | Carabine longue portée | perforation, faible cadence | EXT à sourcer | Rail de pénétration | précision |
| weapon_apc_support | Support canon APC | tir d'aire sur balise, cooldown long | F86 pour véhicule, gameplay adapté | Tir de barrage | logistique |
| weapon_queen_bait | Leurre thermique | détourne agressivité, pas dommage direct | ORI | Balise de diversion | processeur |
| weapon_holo_decoy | Leurres de survie | attire / marque cibles | ORI | Champ d'appâts | logistique |
| weapon_cqc | Coup de crosse / mêlée | repoussoir à proximité | adaptation | Riposte d'urgence | endurance |

**P0 :** M41A, M56, M240, sentinelle, grenade, pistolet (si sa référence est confirmée). Les autres entrent en chapitres/expansion. Ne jamais annoncer que des sprites/sons des 20 armes existent aujourd'hui.

## Passifs
| Passif | Effet | Lie à |
| --- | --- | --- |
| stabilisateur | réduit dispersion et améliore suivis | smartgun |
| cadence | réduit intervalle de tir | M41A |
| réservoir | augmente durée, zone et charge de flammes | M240 |
| circuits | +1 tourelle / durée | sentinelle |
| chargeur | projectiles ou charges supplémentaires | grenade, mines |
| précision | +portée et pénétration | pistolet/rifle |
| endurance | +HP, résistance et stamina tactique | mêlée |
| blindage | absorbe dégâts de contact; pas immunité acide | survie |
| filtre | réduit corrosion et fumées | neutralisant |
| processeur | améliore radar/automates | tracker |
| phosphore | prolonge feu et lisibilité | flare |
| récupération | augmente efficacité soins | soutien |
| logistique | plus de caisses et zones de déploiement | support |
| mobilité | accélère déplacement, récupération d'esquive | runners |
| mentor | +XP sous conditions | tout |
| vigilance | détection étendue de menaces embusquées | tracker |
| sang-froid | réduit interruptions sous stress | tout |
| adrénaline | accélération courte à bas HP | tout |
| armement | +dommages de base avec cap | tout |
| terrain | ralentit ennemis en secteurs contrôlés | fortification |
| ricochet | effet de projectile selon matériaux | armes balistiques |
| secourisme | compétence de soutien limitée | médecins |
| acquisition | +radius ramassage | tout |
| second_souffle | 1 protection de mort à conditions strictes | méta haut niveau |

Chaque passif doit posséder un tooltip, formule, 5 rangs, limite de cumul et test contre les immunités.

## Skills de héros — propositions
| Héros | Compétence signature | Effet de gameplay (adaptation) |
| --- | --- | --- |
| Ripley | Improvisation de survie | combo court feu + récupération / extraction |
| Hicks | Ordre de couverture | donne priorité aux ennemis qui approchent les alliés |
| Vasquez | Feu nourri | suppression conique et recul |
| Hudson | Coup d'adrénaline | cadence temporaire sous pression radar |
| Apone | Formation | mini-garde de tir automatique |
| Drake | Verrouillage lourd | maintien de tir en cône plus stable |
| Frost | Démolition | pièges à charges limitées |
| Dietrich | Assistance | soin ponctuel / prévention infection |
| Bishop | Analyse | lecture radar, vulnérabilités ennemies |
| Marine ORI ingénieur | Fortification | réparation portes/sentinelles |
| Civil ORI | Raccourci | accès et extraction accélérée |
| Newt (narratif) | Discrétion | détourne évitement / ne porte pas arme de guerre |

Toutes ces compétences sont **non canoniques** et ne doivent pas être traitées comme des faits des films.

## Réactions et contraintes spéciales
- Le feu propage un dot au sol mais ne doit pas immobiliser automatiquement tous les Xenos.
- L'acide corrode une tourelle sans un passif; n'endommage pas les murs indestructibles.
- Le radar n'inflige pas de dégâts par magie; toute évolution de gameplay doit rester lisible comme une amplification technique fictionnelle.
- Le facehugger utilise une courte séquence de prise et libération; fenêtre d'interaction et indication claire.
- Les dégâts des ennemis aux PNJ affectent l'objectif; pas de disparition hors écran arbitraire.

## Exemples de recettes
- M41A niv 8 + cadence niv 3 + coffre élite → Salve de suppression.
- M56 niv 8 + stabilisateur niv 3 + coffre élite → Tissage balistique.
- M240 niv 8 + réservoir niv 3 + coffre élite → Rideau incendiaire.
- Sentry niv 8 + circuits niv 3 + coffre élite → Réseau de sentinelles.
- Grenade niv 8 + chargeur niv 3 + coffre élite → Salve de fragmentation.

## Design de build et tests
- Prévoir une fenêtre d'invulnérabilité bornée et télégraphiée après gros coup; éviter des chain stuns.
- Simuler chaque arme à level 1, 4, 8 et évoluée avec 1, 100 et 500 ennemis; vérifier courbes de DPS, coûts CPU, lisibilité FX, taille de projectile.
- Un build « sentinelles » doit survivre en défense mais être plus lent en exploration; le feu est fort contre petit nombre en couloir, faible contre cibles rapides hors cône; armes précision favorisent boss plutôt que fourmilière.
- Vérifier le boss Reine avec 6 armes différentes, et l'extraction sans pièce obligatoire.
