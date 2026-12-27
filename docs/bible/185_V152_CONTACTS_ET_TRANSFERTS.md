# 185 — Contacts et transferts

La v1.52 reprend les cinq suites proposées après [Gestes et accès](183_V150_GESTES_ET_ACCES.md), conservées lors de la passe [Matières et pipeline graphique](184_V151_MATIERES_ET_PIPELINE.md). Les [tickets BL-COH-211 à 215](14_BACKLOG_EXECUTION.md#suivi-v152) suivent quatre chantiers intégrés au prototype et le nouveau banc de simulation complète, dont la paire réelle de dix minutes est terminée et validée. Le [registre global](../../data/prototype-v152.json) consigne les contrôles finaux et leurs périmètres.

Les sources historiques des costumes, armes, transports et réactions restent conservées. Les contacts et les transferts sont des interprétations mécaniques originales. Les contrôles de pixels, de sauvegarde et de gameplay ne constituent pas une homologation artistique 1:1.

## 1. Contacts civils sur les objets visibles

Dans une **Survie F79**, choisir le Marine équipé de l’**incinérateur du Nostromo** ou de l’**aiguillon**, puis l’une des quatre tenues civiles. Près d’un sas, **G / Sas** commande le boîtier ; **E / Interagir** rejoint le clavier du relais ou le loquet d’un coffre admissible. Les boutons tactiles proposent les mêmes actions. Une zone calme permet d’observer le contact sans l’interruption d’un tir automatique.

Lorsque le point est accessible, le personnage marche jusqu’à une position calculée depuis les doigts et l’ancre de l’objet. La route directe de 60 pixels maximum est balayée au rayon réel, avec une approche limitée à 30 ticks à vitesse normale. Aucun téléport n’est utilisé. Le geste dure 42 ticks ; le résultat mécanique est engagé une seule fois à l’âge 18, pendant le contact. Les règles historiques d’admissibilité du sas, du relais et du coffre restent en vigueur.

Marcher, tirer, rencontrer un obstacle ou changer la cible annule l’action avant engagement. Recommander l’action relance une approche. Après engagement, une interruption conserve le résultat obtenu et ne l’attribue pas une deuxième fois. Un objet inaccessible garde la commande portative immédiate précédente. L’état borné `civilianContact` sauvegarde l’approche, le geste et l’engagement ; une ancienne sauvegarde sans ce champ reçoit sa valeur neutre.

Les coordonnées de doigts viennent de la projection des nouveaux volumes Blender. Les boîtiers de sas ORI, les claviers et les loquets utilisent les mêmes ancres dans le dessin et la simulation. Les maîtres historiques, costumes, géométrie, SSS Cycles, AgX et caméra sont conservés. Les nouvelles poses omettent seulement le petit accessoire portatif. **128 rendus nouveaux**, regroupés en **64 atlas WebP sans perte**, occupent **2 782 362 octets** ; les poses neutres 0 et 6 reprennent exactement les pixels v1.51.

Le [registre des contacts](../../data/civilian-contacts.v152.json), le [générateur](../../masters/nostromo-civilians/render_v152.py), l’[export](../../scripts/export_civilian_contacts_v152.py) et le [validateur](../../scripts/validate_civilian_contacts_v152.py) fixent les sources. Les 118 tests ciblés et les vrais parcours clavier/tactile contrôlent la pause, la sauvegarde, le chargement et l’engagement unique d’un coffre. Les captures utilisent une position de départ et une fenêtre calme préparées. Les doigts suivent une ancre 2D pré-rendue ; aucune IK 3D dynamique ni ressemblance homologuée n’est annoncée.

## 2. Prise, levée et pose du brancard à deux

Dans **Solo · Escouade — Exploration libre**, recruter les trois équipiers avec **E**, puis ouvrir **Escouade** avec **R** près de la plateforme pour appeler les renforts. Donner l’ordre **Suivre**, rejoindre Sacha, puis ouvrir **Secours → Brancard** avec **L**. Choisir **Brancard · Sacha**, attendre l’approche, la prise et la levée, puis guider le patient jusqu’au poste médical. Une remise à l’arrêt au poste dure toujours trois secondes.

**Prendre le relais** demande une pose avant le portage manuel. **Changer de porteurs** pose la civière puis appelle deux autres volontaires valides en Suivre. Si ces volontaires deviennent indisponibles, le secours passe en manuel. Depuis ce mode, **Appeler deux porteurs** relance leur approche. **Interrompre le portage** pose le patient avant de rendre les porteurs à leur ordre, sans soin attribué ni copie du blessé.

Avant la prise, l’interruption reste immédiate. Après prise, `lower-manual`, `lower-crew` et `lower-cancel` durent au plus 0,8 seconde et partent de la hauteur actuelle. Une perte de porteur force le repli manuel existant. Quitter une prise déjà assurée demande la pose ; interrompre la remise au poste reprend la levée depuis la hauteur actuelle. Les vitesses restent de 3,2 m/s à deux et de 1,55 m/s en manuel.

La civière et les deux mêmes bras partagent les poignées peintes à ±1,13 m et ±0,34 m. Les centres des porteurs restent à ±1,47 m. L’ancien calcul des mains à ±1,16 m est corrigé. Les nouveaux états logiques réutilisent `phase` et `elapsed` ; aucun champ persistant du brancard n’est ajouté. Les anciennes sauvegardes gardent leur phase et leur minuterie. Les règles de chargeur, de réserve et de cadence sont conservées, avec les pauses de portage existantes.

Le [registre du brancard](../../data/stretcher-handling.v152.json) et le [rapport détaillé](../qa/STRETCHER_HANDLING_V152.md) suivent les 62 tests d’intégration, les 248 vues par version et les quatre contextes UI. Le corps utilise le rig projeté 2D existant ; la levée de 0,18 m sur l’axe Y du Canvas est une convention de dessin. Elle ne constitue pas une nouvelle hauteur physique ni une anatomie 3D complète. La perte d’un porteur déclenche un repli de sécurité immédiat, sans faire lever un acteur inconscient.

## 3. Transferts du Cheyenne avant engagement final

À pied près du bas de la rampe, **V / Véhicule** ou l’action d’embarquement amorce le passage. **E / Interagir** commande l’accès. Les actions médicales de **Secours** transfèrent le patient et les interactions du **Power Loader** transfèrent le fret. Depuis le cockpit, l’action de sortie prépare le débarquement. **F / Décoller** garde ses conditions de vol et ne force pas l’engagement d’un transfert interrompu.

Une transaction canonique distingue l’approche, le passage par la rampe et l’engagement final. Le siège, l’état de passager, le patient ou la propriété du colis ne changent qu’au seuil validé. La sauvegarde conserve l’intention, l’origine, la destination et la minuterie de ce transfert borné. Sa reprise poursuit le même trajet au lieu de créer une présentation indépendante ou une seconde copie.

Les obstacles, la fermeture, le mouvement, le départ et les commandes reprises demandent une interruption. À l’entrée à pied, le retour du pilote balaie le passage et cherche un sol sûr. Si ce repli est bloqué, le transfert reste en attente de dégagement. Annuler une sortie ou un transfert de fret conserve directement la propriété de départ ; ces cas n’ont pas encore un trajet physique de retour simulé. Le portage demande d’abord cette annulation sûre avant de prendre un relais ou de poser son patient. Les personnes engagées à l’entrée restent exposées aux contacts à leur position progressive. Le pilote sortant reste associé au véhicule et conserve sa protection de passager jusqu’à l’engagement final ; son exposition progressive à la sortie reste à traiter.

Les coques, costumes et armes figurées gardent leurs sources. Les renderers utilisent la transaction unique pour dessiner les personnes, le patient et le colis, y compris avec effets réduits ; la coque opaque masque l’entrée dans la soute. Le repli manuel au sol reste disponible lorsqu’une position sûre existe. Les anciennes sauvegardes sans transaction reprennent au repos, sans inventer une approche déjà en cours.

Le [registre du transfert](../../data/dropship-transfer.v152.json), les [tests de transaction](../../prototype/world-dropship-transfer.test.mjs), les [planches](../../scripts/test_dropship_transfer_art_v152.cjs) et les [parcours UI](../../scripts/test_dropship_transfer_ui_v152.cjs) séparent l’état logique, les collisions et la présentation. La suite ciblée compte **98 tests Node réussis**, dont dix nouveaux ; **six parcours UI** sur bureau et viewport tactile contrôlent E/V/F, le menu médical, la pause, la sauvegarde en cours, la reprise, l’annulation et l’engagement unique. Les comparaisons couvrent seize caps, les personnes, le patient et le fret, à trois instants : **432 échantillons par version**, en tailles native, agrandie et réduite. La scène de planche est préparée et ouverte ; les collisions sont contrôlées séparément sur la carte réelle. Les tests supplémentaires couvrent aussi le dessin réel sur Planète 4 et les arrivées tardives d’équipiers ou de civils : la cohorte réservée reste la seule transférée au seuil, sans invalider la sauvegarde. Le mécanisme et le cheminement restent des interprétations ORI, sans certification physique ou artistique.

## 4. Réactions du Guerrier près des cloisons

En Survie et en expédition, un impact non fatal conserve la pose de marche ou d’attaque déjà choisie par le moteur. Le renderer compare l’enveloppe horizontale de la réaction à celle du corps en cours. Une pénétration déjà présente n’est pas présentée comme une nouvelle régression ; seule l’extension supplémentaire de la réaction est contrainte.

Le choix garde la phase demandée en espace libre. Près d’une cloison, il essaie une phase moins ample déjà produite, puis le corps neutre si aucun candidat ne convient. Aucune nouvelle pose n’est fabriquée en déformant un PNG. Les enveloppes proviennent des volumes existants de v1.50. Les pieds, l’IA, les télégraphies, la phase d’attaque, les dégâts et les volumes de collision du jeu restent ceux de la simulation. L’impact reste transitoire et ne devient pas une blessure non fatale persistante.

Le [registre des enveloppes](../../data/warrior-clearance.v152.json), leur [générateur](../../masters/warrior_remains/clearance_v152.py) et le [module de sélection](../../prototype/warrior-clearance.mjs) fixent la provenance. Les contrôles indépendants dessinent **2 160 échantillons par version** : 1 080 ouverts et autant près d’une cloison préparée. Les 1 080 vues ouvertes gardent les mêmes pixels. Dans ces fixtures, 988 choix sont limités, dont 648 replis sur le corps neutre. Un seul corps est dessiné ; PV, horloge, pose simulée et snapshot restent intacts. Ces nombres décrivent le jeu d’essai, pas une fréquence d’événements en partie.

Les planches de marche et d’attaque existent en tailles native et agrandie. La cloison fine y représente l’empreinte horizontale utilisée pour le choix ; elle n’est pas une preuve d’occlusion 3D complète du sprite. Le préchauffage des réactions visibles est partagé entre les acteurs de même pose et cap au même tick, sans nouveau cache d’images. La fidélité anatomique, les scènes humaines et les appareils physiques restent à homologuer.

## 5. Rejeu prolongé de la simulation complète

**Deux passages réels terminés et validés.** Le nouveau pilote emploie les vrais déplacements, tirs, ordres et interactions. Les traces d’entrée sont figées depuis le baseline `9bcba397415d75e2ccde1c323c6afd2af1393356`, puis appliquées sans adaptation à chaque version. Les morts, échecs et états terminaux restent réels : le pilote ne réattribue ni PV, position, horloge, adversaires ou victoire pour prolonger artificiellement la scène.

Le [modèle de rejeu](../../scripts/world_replay_model_v152.mjs), le [pilote fonctionnel](../../scripts/replay_world_v152.mjs), le [banc navigateur](../../scripts/bench_world_replay_v152.cjs) et le [comparateur](../../scripts/compare_world_replay_v152.py) séparent l’avancement de simulation, les pauses de choix, les états terminaux, les temps de rendu et les intervalles entre frames. Le [générateur de rapport autonome](../../scripts/build_world_replay_report_v152.py) lit les comparaisons finales et produit le HTML et son CSV embarqué ; il refuse un smoke comme résultat de dix minutes. Son mode explicite `--allow-smoke` omet les tableaux de performance. Les scénarios préparés sont horde, convoi et extraction. Un essai court valide le branchement ; il ne remplace jamais un passage de dix minutes.

La paire chronométrée utilise la trace horde, les mêmes entrées, le même script et la même définition, en série après le gel des sources et l’arrêt des générateurs et autres tests navigateur. Elle a mesuré **600,0094 s avant puis 600,0093 s après**, avec **36 000 entrées et 600 s de simulation active** chacun, aucune pause de choix ni reliquat terminal et aucune erreur JavaScript ou HTTP. Les sauvegardes complètes Chromium avant/après sont strictement identiques : `7d4f71d1856d6c079cc7fa1da39c9fc5249e8c17d60013f1baf690aa1f792884`.

Le [registre archivé du banc](../../data/full-simulation-profile.v152.json) conserve les deux passages, les empreintes des modules réellement servis et la comparaison. Les p95 ci-dessous sont arrondis au dixième de milliseconde ; ils décrivent ce rejeu, pas une cadence garantie sur téléphone.

| Mesure p95 · ms | Avant v1.51 | Après v1.52 |
| --- | ---: | ---: |
| Intervalles entre frames | 66,7 | 50,1 |
| Simulation par frame rendue | 2,2 | 1,5 |
| Travail de rendu | 60,8 | 51,0 |

La baisse du p95 de rendu est de **16,1 % observés**. L’ordre avant/après et l’ordinateur partagé empêchent d’attribuer cet écart au seul code. Les compteurs de réactions restent à zéro (`images = 0`, `warmBatches = 0` après) : ce parcours ne mesure pas l’optimisation de leur préchauffage. La horde bénéficie de la protection des passagers de l’APC. Le convoi, qui attend longtemps après son arrivée, et l’extraction, qui se termine par une mort réelle à 11,9 s, restent des traces fonctionnelles Node et ne sont pas deux autres bancs navigateur de dix minutes.

L’identité stricte se vérifie séparément avant/après dans Node et dans Chromium. Leurs empreintes complètes diffèrent entre runtimes ; cinq petits écarts de coordonnées ou d’orientation sont consignés dans les instantanés publics, avec un écart de position maximal d’environ 1,4 × 10⁻¹¹ m. Le préfixe de six secondes identique ne devient pas une preuve d’identité inter-runtime à dix minutes. Le [rapport complet](../qa/FULL_SIMULATION_V152.md) détaille les traces et les limites.

Chromium sans interface utilise Canvas logiciel, un viewport tactile simulé de 390 × 844 et un DPR de 2. Le tas JavaScript et les références retenues par les caches ne mesurent ni une mémoire physique mobile ni la mémoire GPU. La température et les appareils physiques restent hors de ce banc. **Aucune durée, cadence ou valeur de p95 v1.50 n’est réutilisée comme mesure v1.52.**

## Comparaisons et reproduction

Le [générateur de galerie v1.52](../../scripts/build_fidelity_gallery_v152.py) reprend le template v1.50. Il embarque huit paires de PNG originaux : deux contacts civils, deux brancards, deux accès Cheyenne et deux réactions du Guerrier. Chaque paire conserve ses dimensions ; aucun PNG n’est recadré, redimensionné, retouché ou réencodé par l’assembleur. La galerie compare des entrées préparées, avec les vrais renderers ; elle ne remplace pas un playtest humain.

```sh
python3 scripts/build_fidelity_gallery_v152.py /workspace/scratch /workspace/scratch/Atelier-visuel-v1.52.html
node scripts/test_civilian_contacts_ui_v152.cjs /workspace/scratch/contacts152/ui
node scripts/test_stretcher_handling_art_v152.cjs /workspace/scratch/stretcher152-after
node scripts/test_stretcher_handling_ui_v152.cjs /workspace/scratch/stretcher152-ui-final
node scripts/test_dropship_transfer_art_v152.cjs /workspace/scratch/transfers-v152/after
node scripts/test_dropship_transfer_ui_v152.cjs /workspace/scratch/transfers-v152/ui
node scripts/test_warrior_clearance_art_v152.cjs /workspace/scratch/warrior-clearance152/after
```

Le [registre global v1.52](../../data/prototype-v152.json) consigne les **1 271 tests Node dans 166 fichiers**, **77 validateurs Python**, quatre tests de packaging, trois tests du rapport et **33 parcours des HTML autonomes**. Le ZIP final passe **32 groupes dans Chromium 156 et WebKit 26.5** : quinze par moteur, puis Planète 4 dans chacun. Ces parcours couvrent les cinq pages, le profil partagé, les contacts E/G, la protection F79, la pause, la sauvegarde/reprise, les trois qualités Hadley et le transfert de Planète 4. Aucune erreur JavaScript, HTTP ou requête externe n’est signalée dans ces contrôles du ZIP. Les [preuves du paquet](../../data/evidence/v152/release-chromium.json), [WebKit](../../data/evidence/v152/release-webkit.json) et [Planète 4](../../data/evidence/v152/release-planet4.json) conservent leurs périmètres.

L’archive locale testée occupe **125 729 576 octets**, avec cinq pages et **1 551 ressources partagées**. Extraire entièrement le ZIP, garder le dossier Ressources et lancer Jouer.py avec Python 3. Son SHA-256 est `7f452ca4e57c95aa1aff2edea216fb31e7c18e81d152cd35e34bb12ac51a6be9` ; les horodatages du ZIP produit par CI peuvent modifier cette empreinte. La galerie passe aussi sur bureau et viewport tactile : huit paires, seize images décodées, onglets, curseurs et taille native, sans réencoder les PNG sources.

## Cinq suites proposées

Les [cinq priorités après Contacts et transferts](05_ROADMAP.md#cinq-priorités-après-contacts-et-transferts) proposent trois hauteurs de commande, des appuis de porteurs mieux contrôlés en manœuvre, les sorties et retours de fret puis une file d’embarquement, des raccords entre impacts rapprochés et des replays étendus aux campagnes, aux secours et aux défaites, avec les mêmes entrées et migrations de sauvegarde. Chacune garde un périmètre et des contrôles concrets. L’approbation artistique et les essais sur appareils physiques de BL-COH-193 demeurent ouverts.
