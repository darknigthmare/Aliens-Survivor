## V1.62 — PNJ directionnels en trois quarts et synthétique original

Cinq nouveaux PNG complètent trois sujets ORI existants : le technicien et le médecin disposent de vues est/ouest dessinées séparément ; le synthétique WY reçoit une vue est. Les corps suivent la profondeur des acteurs, les cercles restent au sol et les indications de rôle ou de santé restent lisibles au-dessus des silhouettes.

- **Directions et échelle :** choix explicite des flancs sans miroir des accessoires, ancres propres aux semelles et hauteur utile commune à l’agent V160. Les rendus dorsaux et les secours existants sont conservés.
- **Production tracée :** 9 appels, 8 images retournées, 1 refus, 5 PNG retenus et 3 sorties écartées pour latéralité. Les corrections ouest du technicien et du médecin sont retenues. La correction du synthétique ouest a été refusée ; aucun essai ultérieur, aucune vue ouest retenue pour ce sujet.
- **Publication :** 53 fichiers, 8 117 057 octets ; [commit 87998f5](https://github.com/darknigthmare/Aliens-Survivor/commit/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed), parent `737d908`. Arbre exact testé et publié : `4946bc7fa96f5da313e86eeb5118765be2fc2b73`.

### Vérifications locales

**1 896/1 896 tests Node dans 214 fichiers**, **29 validateurs Python**, construction web et **6 pages autonomes**. Vérifications : 20 empreintes PNG, 8 modules exportés, 10 sélections de galerie et 3 allers-retours de projection ; **259 destinations dont les 254 historiques**. Trois scènes natives et **20 comparaisons de pixels identiques à V161** sur les chemins historiques déclarés ; **86 empreintes historiques inchangées**.

Inventaire : **222 entrées, 209 PNG distincts, 170 sujets**, 787 PNG de ressources ; couverture individuelle des ennemis en trois quarts : **36/94**.

**CI distante :** réussie — [run #387](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49253320215) · [job validate](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49253320215/job/151528607909) : **151/151 étapes réussies**, aucun échec ni étape ignorée, sur `87998f5`.

**Preuves :** [bilan V162](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/docs/bible/199_V162_PNJ_ET_SYNTHETIQUE.md), [validations et empreintes](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/docs/art/v162/validation-summary.json), [journal des générations](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/data/generation-individual-sprites-v162.json), [revue des ouest corrigés](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/docs/art/v162/west-final-review.md). Captures : [profondeur](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/docs/art/v162/npc-salvage-depth.png) et [flancs ouest](https://github.com/darknigthmare/Aliens-Survivor/blob/87998f5f96b0b1ed9849f9bbd7855f77a2f130ed/docs/art/v162/npc-salvage-west.png).

**Limites :** poses statiques ORI, sans certification film 1:1 ni calibration 3D ; géométrie des accessoires occultés non certifiée. Les contrôles Canvas/DOM préparés ne sont pas un essai navigateur, téléphone ou une partie humaine. Les images restent `GENERATED_REVIEW_PENDING`. PR conservée en brouillon ; aucune fusion ni déploiement.

---

## V1.61 — Générateurs en trois quarts et profondeur des acteurs

Le générateur de base dispose de ses états intact et détruit en trois quarts ; celui des quartiers utilise la vue intacte pendant sa relance. Les acteurs passent devant ou derrière leur volume, le voyant suit le verre central et les indications restent lisibles hors de la silhouette.

- **Deux nouveaux PNG ORI** : trois appels de génération, deux sorties retenues ; une première caméra trop haute est écartée et sa correction est tracée.
- **Rendu raccordé aux deux usages** : profondeur des acteurs, ancre commune entre les états, voyant placé sur le verre et secours sûr si l’image manque ou échoue au chargement.
- **Compatibilité visuelle** : les dorsaux historiques sont conservés ; 15 comparaisons de non-régression donnent des pixels identiques à la V160.
- **Inventaire** : 217 entrées, 204 PNG distincts et 170 sujets dans le catalogue ; 782 PNG dans les assets. La couverture ennemie trois quarts reste à **35/94**.

### Vérifications et corrections de CI

**1 883 tests Node**, **26 validateurs Python**, build web et **six pages autonomes** réussis en local. **254 destinations** contrôlées ; **sept scènes natives** et une revue artistique indépendante documentent les états, le placement et les limites.

Deux écarts de CI ont été corrigés :

- Le [premier passage](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49241687595) cherchait encore la signature littérale `dessinerTerrain(ctx,s)`. Le contrôle est adapté précisément aux callbacks de profondeur ; les six validations de terrain passent et trois contre-exemples de branchement sont rejetés.
- Le [passage suivant](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49243258637) a validé le terrain, puis révélé l’absence de Pillow sur le runner. Le workflow prépare désormais **Python 3.12** et installe **Pillow 13.0.0**, version épinglée. Le contrôle V161 et son audit passent au début du workflow, avec les étapes historiques conservées.

**Aucun module du jeu ni PNG n’a changé dans ces corrections** ; leur empreinte reste celle de la suite Node validée.

[Bilan du lot](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/bible/198_V161_GENERATEURS_ET_PROFONDEUR.md) · [Résumé des validations](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/validation-summary.json) · [Préparation de la CI](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/ci-dependency-validation.json) · [Contrôles du terrain](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/terrain-validation.json) · [Contre-exemples](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/terrain-hook-negative-controls.json) · [Générateur de base](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/generator-base-runtime.png) · [Générateur des quartiers](https://github.com/darknigthmare/Aliens-Survivor/blob/737d9081276a389dc6bc49d575c38b01e3e4c529/docs/art/v161/generator-district-runtime.png)

Tête publiée : `737d9081276a389dc6bc49d575c38b01e3e4c529`. Le lot et ses corrections représentent **48 fichiers depuis la V160** et reconstituent exactement l’arbre validé `886cff3bba0c7688b2ab575f081119478bde231f`.

**CI V161 corrigée :** réussie sur `737d908` — **150 étapes sur 150**, aucun échec ni étape ignorée. [Exécution GitHub Actions](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49245382135).

Les états restent statiques et en revue artistique. Le générateur est une création originale du jeu, sans équivalent de film certifié 1:1 ; les accessoires de secours historiques hors de ce périmètre restent à traiter. Les preuves natives ne constituent pas un essai humain dans un navigateur ou sur téléphone. La PR demeure un brouillon ; ce lot ne constitue pas un déploiement public.

---

## V1.60 — Rhino des Archives et agent colonial

Le Rhino NECA orange/ambre rejoint les Archives avec deux vues statiques ; l’agent colonial original reçoit sa vue trois quarts. Les nouveaux fichiers sont reliés au rendu, au chargement, aux sauvegardes et à l’atelier.

- **Quatre PNG** : Rhino dessus et trois quarts, agent colonial trois quarts, Panther dessus réservé à l’inspection. Le Panther n’a ni identité de combat ni destination de mission.
- **Archives uniquement** : Rhino à partir de 300 s, sans tirage aléatoire supplémentaire ; les Survies de film et Hadley conservent leurs pools.
- **Compatibilité** : 211 fiches historiques et 70 fichiers épinglés préservés ; 249 destinations anciennes inchangées parmi les 252 contrôlées.
- **Couverture individuelle trois quarts** : 35 identités sur 94 ; 59 restent sans cette vue. Les trois rendus historiques dédiés sont comptés séparément.

### Vérifications

**1 873 tests Node / 210 fichiers**, **19 validateurs Python**, build web et **six pages autonomes** réussis. Les quatre PNG ont été comparés dans les exports ; 16 contrôles d’empreintes passent. Une revue indépendante a relancé 16 tests ciblés et le validateur V160 avec succès.

[Guide et limites](https://github.com/darknigthmare/Aliens-Survivor/blob/2161bcb61d6d17383de5e30ccb95bd47f513083f/docs/bible/197_V160_RHINO_ET_AGENT_COLONIAL.md) · [Planche de rendu](https://github.com/darknigthmare/Aliens-Survivor/blob/2161bcb61d6d17383de5e30ccb95bd47f513083f/docs/art/v160/creature-runtime.png) · [Audit du catalogue](https://github.com/darknigthmare/Aliens-Survivor/blob/2161bcb61d6d17383de5e30ccb95bd47f513083f/docs/art/v160/runtime-audit-current.json) · [Journal de génération](https://github.com/darknigthmare/Aliens-Survivor/blob/2161bcb61d6d17383de5e30ccb95bd47f513083f/data/generation-individual-sprites-v160.json)

Commit publié : `2161bcb61d6d17383de5e30ccb95bd47f513083f`. Les **51 fichiers** publiés reconstituent exactement l’arbre validé `7f3ddb40d1cec9988feb47f87ce40cbaa7179c07`.

**CI V160 :** réussie sur `2161bcb` — **146 étapes sur 146**, aucun échec. [Exécution GitHub Actions](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49238433759).

Les poses restent en revue artistique : flancs ouest et cycles complets manquants, marge verticale du Rhino réduite, taille et détails cachés reconstruits. Les contrôles Canvas/DOM ne sont pas un essai sur appareil. La PR reste en brouillon ; ce lot ne constitue pas un déploiement public.

---

## V1.59 — Auriga : costume corrigé et flanc ouest

Le soldat de l’Auriga gardait un ancien costume marbré dans la vue du dessus et utilisait une silhouette de secours en regardant vers l’ouest. Cette passe ajoute deux PNG et une sélection explicite du flanc dessiné.

- **Dessus corrigé** : veste et combinaison gris-vert, zips bordeaux et écussons sur le bras gauche, contrôlés avec les photos du costume. Le PNG V145 reste consultable.
- **Ouest dédié** : corps, bottes et équipement orientés à gauche, avec l’épaule droite sans écussons. Le défaut trois quarts est V158 reste intact ; aucune image n’est retournée.
- **Chargement** : l’ouest indisponible garde le corps tactique. Une image est déjà prête ne masque pas cette condition. Les sauvegardes, règles de tir, collisions et destinations existantes restent compatibles.
- **Échelle** : hauteur utile est/ouest harmonisée à environ 62,93 unités au rayon10. La pose ouest reste plus de profil ; les angles ne constituent pas un turnaround calibré.
- **Production** : 4 appels réels, 4 images, 2 PNG retenus. Les premiers essais dorsal et ouest ont été écartés pour une prise de main ambiguë et une orientation incomplète.
- **Recherches** : Sniper FTE et Joe de protection restent différés, sans génération, faute de références complètes attribuées.

### Vérifications du lot

- Résumé complet Node : **1 862 tests réussis, 0 échec, 208 fichiers**.
- **18 validateurs Python**, dont les lots historiques et l’inventaire des776PNG.
- Build web et **6 pages autonomes** ; **8 contrôles d’empreintes des nouveaux PNG**.
- **7 panneaux natifs** avec les vrais renderers ; quatre sélections de galerie à620/350px.
- **249 destinations**, dont247historiques inchangées ; accès aux Archives et projection conservés.
- **209 définitions historiques** et63fichiers épinglés préservés.
- Catalogue : **211 entrées /198PNG /168sujets**. Couverture d’ennemis trois quarts inchangée : **33/93**,60manquants.

[Guide et limites du lot](https://github.com/darknigthmare/Aliens-Survivor/blob/b93dbd9f7e49abf146c93a63105d04ebdcce7fdd/docs/bible/196_V159_AURIGA_ET_DIRECTIONS.md) · [Bilan des contrôles](https://github.com/darknigthmare/Aliens-Survivor/blob/b93dbd9f7e49abf146c93a63105d04ebdcce7fdd/docs/art/v159/validation-summary.json) · [Planche de rendu](https://github.com/darknigthmare/Aliens-Survivor/blob/b93dbd9f7e49abf146c93a63105d04ebdcce7fdd/docs/art/v159/character-runtime.png) · [Journal de génération](https://github.com/darknigthmare/Aliens-Survivor/blob/b93dbd9f7e49abf146c93a63105d04ebdcce7fdd/data/generation-individual-sprites-v159.json)

Commit publié : `b93dbd9f7e49abf146c93a63105d04ebdcce7fdd`. Arbre Git identique à l’arbre validé : `bbb4124d3b7155518452fd5ce8f35de4284c7036`.

**CI V159 :** réussie sur `b93dbd9` — **145 étapes sur 145**, aucun échec. [Exécution GitHub Actions](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49230079142).

Les deux images restent en revue artistique. Les cycles animés, diagonales dédiées, échelle canonique et essais sur appareils physiques restent ouverts. Cette livraison conserve la PR en brouillon et ne constitue pas un déploiement public.

---

## V1.58 — Tenues cohérentes et soldat de l’Auriga

Les dorsales historiques de Call et du technicien caméra ne correspondaient plus à leurs tenues trois quarts. Le chargement du héros vérifiait aussi un ancien corps alors que son dessin pouvait sélectionner une révision. Ce lot raccorde les nouvelles tenues, utilise la ressource active pour décider du rendu et corrige le retour de projection dans l’atelier.

### Contenu livré

- **Trois nouveaux PNG, quatre entrées** : Call dessus (un seul fichier partagé entre le héros et sa copie de simulation), technicien caméra dessus, soldat de l’Auriga en trois quarts est avec costume et USM Shock Rifle référencés.
- Trois dorsales actives révisées, dimensions d’affichage compensées et anciens fichiers conservés pour comparaison.
- Chargement et échelle du héros fondés sur l’entrée réellement dessinée ; les kits, offsets et sauvegardes sont conservés.
- Retour de l’atelier vers la vue actuelle après changement de projection ; choix historiques explicites et filtres de lot préservés.
- Bible, provenance, échecs de contrôle visuel et vues encore manquantes documentés. David reste différé sans génération faute de références cohérentes de sa tenue en cape.

### Vérification

- **1 852 / 1 852 tests Node** dans 206 fichiers ; **17 validateurs Python**.
- Régression du chargement reproduite : **0/2 avant → 2/2 après**, avec le module exact de la base et le registre final.
- **12 panneaux** natifs avec les vrais rendus, sauvegardes inchangées, absence de miroir du soldat vers l’ouest.
- **8 sélections** d’atelier à deux largeurs, **3 cycles** de projection et **3 choix historiques** conservés.
- Web et **6 pages autonomes** construits ; **247 destinations**, dont les **243 historiques inchangées**. Contrôle de 16 couples entrée/export correspondant à 12 couples fichier/export distincts.
- **57 fichiers historiques épinglés inchangés.** Arbre GitHub identique à l’arbre testé : `1475643fd37bed90283bfee146d00a45927bcbfb`.

Le registre compte **209 entrées / 196 PNG distincts / 168 sujets** ; l’inventaire complet contient **774 PNG**. La couverture ennemie en trois quarts atteint **33/93**, avec **60 identités encore sans cette vue**.

### Limites vérifiées

Les images restent des poses statiques en revue artistique. Les surfaces cachées, la prise du pistolet, la caméra reconstruite et les détails incomplets des bottes ne sont pas certifiés 1:1. Le dorsal Auriga conserve ses anciens écarts. Les preuves Canvas et DOM/VM ne constituent pas un essai humain sur navigateur ou téléphone. Cette PR reste un brouillon, sans attestation de fusion ou de déploiement public.

**Commit publié :** [419c256e](https://github.com/darknigthmare/Aliens-Survivor/commit/419c256e77d8151e978dd813167cb2fc5f29027c)  
**Dossier :** [Bible V158](https://github.com/darknigthmare/Aliens-Survivor/blob/419c256e77d8151e978dd813167cb2fc5f29027c/docs/bible/195_V158_TENUES_ET_AURIGA.md) · [Bilan de validation](https://github.com/darknigthmare/Aliens-Survivor/blob/419c256e77d8151e978dd813167cb2fc5f29027c/docs/art/v158/validation-summary.json) · [Planche native](https://github.com/darknigthmare/Aliens-Survivor/blob/419c256e77d8151e978dd813167cb2fc5f29027c/docs/art/v158/character-runtime.png) · [Journal des références et générations](https://github.com/darknigthmare/Aliens-Survivor/blob/419c256e77d8151e978dd813167cb2fc5f29027c/data/generation-individual-sprites-v158.json)

**GitHub Actions V158 :** [réussi — 144 étapes sur 144](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49211340994), pour le commit `419c256e77d8151e978dd813167cb2fc5f29027c`.

---

## V1.57 — Call, équipe de récupération et flancs des véhicules

Cette passe complète trois vues de personnages existants et les flancs ouest de l'APC et du Cheyenne. Elle corrige aussi deux incohérences visibles en mission : le technicien émettait des tirs depuis sa caméra et le caisson médical pouvait disparaître derrière son porteur en trois quarts.

Publication : [`d19ba3c`](https://github.com/darknigthmare/Aliens-Survivor/commit/d19ba3cd2df88222052cbbe89cb7eeee164056dd). L'arbre publié `aa90f4f5897bb9b2e25f3731f69297aebaafb1b5` correspond exactement au contenu testé ; les 55 fichiers ont été vérifiés par leur empreinte Git.

### Changements et comportement

| Sujet | Ajout V157 | Résultat dans le jeu |
| --- | --- | --- |
| Copie de Call | Nouveau PNG trois quarts est | Identité hostile de simulation existante dans les Archives. |
| Technicien de récupération | Nouveau PNG avec caméra d'épaule | Déplacements d'escouade conservés, nouvelles émissions cinétiques et trait de tir supprimés. |
| Chef de récupération | Réemploi du commando V154 | Même PNG et mêmes réglages ; aucune tenue de chef inventée. |
| APC M577 | Nouveau flanc ouest | Grilles de service et accès avant distincts de la porte passagers est. |
| Cheyenne | Deux nouveaux PNG ouest | Trains rentrés en vol, trois appuis au sol ; états et chargements indépendants. |
| Soutien médical | Placement et profondeur corrigés | Caisson peint après sa coque, attaché au toit sélectionné ; vue dorsale inchangée dans les trois comparaisons. |

**Cinq PNG nouveaux + un réemploi = six entrées.** Les véhicules utilisent leurs vues dédiées dans les fenêtres est/ouest ±7,5°, sans miroir. Les trois descriptions est indiquent maintenant le cap et les autres poses disponibles. Les 199 définitions historiques, leurs chemins, destinations et conditions sont conservés.

### Vérifications exécutées

- **1 849 tests Node / 204 fichiers : tous réussis**, aucun échec ni test ignoré.
- **16 validateurs Python réussis**, incluant les lots V145–V157 et l'inventaire global.
- Web + **six pages autonomes** construits ; **24 contrôles d'octets** sur les six entrées.
- **243 destinations** contrôlées dans le code empaqueté ; perspective et verrouillage conservés.
- **12 sélections de galerie** à 620 et 350 px, neuf panneaux de personnages, six états/directions de véhicules et trois comparaisons médicales avec Canvas natif.
- Les trois images médicales dorsales conservent **zéro pixel différent**. Les 50 fichiers historiques épinglés restent identiques.

Le catalogue compte **205 entrées / 193 PNG distincts / 168 sujets**, et l'inventaire complet **771 PNG**. La couverture des ennemis passe de **29 à 32 sur 93**, laissant **61 vues trois quarts manquantes**.

### Sources, preuves et limites

[Bible V157](https://github.com/darknigthmare/Aliens-Survivor/blob/d19ba3cd2df88222052cbbe89cb7eeee164056dd/docs/bible/194_V157_PERSONNAGES_VEHICULES_ET_SECOURS.md) · [Bilan de validation](https://github.com/darknigthmare/Aliens-Survivor/blob/d19ba3cd2df88222052cbbe89cb7eeee164056dd/docs/art/v157/validation-summary.json) · [Galerie](https://github.com/darknigthmare/Aliens-Survivor/blob/d19ba3cd2df88222052cbbe89cb7eeee164056dd/docs/art/v157/gallery-oblique.png) · [Caisson avant/après](https://github.com/darknigthmare/Aliens-Survivor/blob/d19ba3cd2df88222052cbbe89cb7eeee164056dd/docs/art/v157/medical-vehicle-runtime.png)

Six appels de génération ont produit six sorties, dont cinq retenues et une correction de Call non sélectionnée après vérification alpha. La réutilisation du chef n'ajoute pas de fichier. Les poses restent en revue : chaussures de Call fondées sur une description, dorsales historiques discordantes, microdétails et trains du Cheyenne reconstruits, marquage `02` adapté à la continuité du véhicule du jeu. Aucun angle complet, cycle d'animation ou 1:1 calibré n'est certifié.

Les anciens projectiles sans identité de tireur restent valides ; seuls les nouveaux tirs du technicien sont supprimés. Les preuves sont natives Canvas et DOM/VM : aucune partie navigateur, mobile ou écoute physique revendiquée. GitHub Actions a également réussi sur ce commit : **143 étapes terminées, zéro échec** ([exécution 380](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49205972953)). Cette PR demeure une livraison de branche, sans fusion ni mise à jour du site public attestée.

---

## V1.56 — Castes, véhicules et effets contextuels

Cette passe complète des vues manquantes et relie les nouveaux fichiers au rendu réel des missions. Elle ajoute six PNG sélectionnés, une identité Snake réservée aux Archives, les états au sol des véhicules et trois sons originaux accompagnés d'effets visuels. Le contenu publié correspond exactement à l'arbre testé `25474e65617b07cc839246eb6040a1dedd028170`.

### Changements et comportement

| Sujet | Ajout V156 | Intégration |
|---|---|---|
| Snake NECA/Kenner Tribute | Vue dorsale et trois-quarts est | Identité de collection dans Archives, à partir de 300 s ; protégée à l'apparition et au chargement contre son emploi dans les missions film |
| Bishop, copie de simulation | Vue trois-quarts est | Identité existante ; vue dorsale historique conservée |
| APC M577 | Vue trois-quarts est | Rendu du véhicule avec échelle et point d'ancrage dédiés |
| Cheyenne UD-4L | Vue trois-quarts est, appareil posé | Sélection selon l'état au sol ; image de vol V155 conservée |
| Refroidissement APS | Une façade trois-quarts | Posée sur le processeur existant d'Hadley ; profondeur et visibilité prises en compte, collisions et entrées conservées |

- Les images de véhicules dédiées s'appliquent dans une fenêtre de direction est de ±7,5° ; les autres directions conservent leur rendu existant.
- Le moteur continu de l'APC suit la vitesse, la proximité et l'occlusion. Les sons du Cheyenne utilisent les transitions réellement acceptées de décollage et d'atterrissage.
- Le souffle au sol réagit à la pluie, se fige en pause et respecte la réduction des effets.
- Les chargeurs utilisent des URL d'assets explicites, compatibles avec les six versions autonomes.
- Le choix de caméra est conservé dans les destinations de mission ; les conditions de progression restent appliquées.
- La bible, la galerie, le registre courant, le suivi des références et les contrôles CI ont été actualisés.

### Vérification

- **1 832 tests Node réussis**, 200 fichiers, zéro échec.
- **15 validateurs Python réussis**, dont V145–V156 et l'inventaire général.
- Construction web et **six pages autonomes** réussies ; 33 contrôles d'identité des fichiers embarqués.
- **237 destinations de mission vérifiées**, à partir de 199 entrées de catalogue.
- Contrat de conservation : huit cas passés, dont sept cas négatifs ; 55 fichiers historiques protégés inchangés.
- Preuves natives : six panneaux de contenu, huit scènes d'effets, deux planches de véhicules et 12 sélections de galerie.
- Relectures indépendantes audio/effets et environnement : aucun point bloquant, limites consignées.
- Inventaire courant : **766 PNG** ; 29 identités ennemies avec vue trois-quarts utilisable sur 93, soit 64 encore sans cette vue.

<!-- v156-ci -->CI GitHub du commit `d76f2657` : **réussie, 142 étapes sur 142** — [exécution 49200308412](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49200308412).

### Portée et limites

Ces six poses statiques restent à valider visuellement pour une fidélité 1:1 certifiée. Snake est une adaptation de figurine de collection, pas une caste biologique du cinéma. Les autres directions et les cycles d'animation restent incomplets ; le train du Cheyenne change par état sans animation dédiée. La façade APS ne constitue pas une reconstruction complète de la centrale. Call reste en attente de photographies de référence exploitables.

Les trois WAV sont des créations synthétisées originales ; aucune écoute physique ni identité avec les sons du film n'est revendiquée. Les vérifications Canvas/DOM sont automatisées et ne constituent pas une session de jeu humaine sur navigateur ou mobile. Cette mise à jour conserve la PR en brouillon ; elle ne vaut pas fusion ni déploiement public.

### Dossier de vérification

- [Chapitre V156 de la bible](https://github.com/darknigthmare/Aliens-Survivor/blob/d76f2657b81ba265be0f8088a3ff589b157b413d/docs/bible/193_V156_CASTES_VEHICULES_ET_EFFETS.md)
- [Rapport récapitulatif](https://github.com/darknigthmare/Aliens-Survivor/blob/d76f2657b81ba265be0f8088a3ff589b157b413d/docs/art/v156/validation-summary.json)
- [Planche des six nouveaux visuels](https://github.com/darknigthmare/Aliens-Survivor/blob/d76f2657b81ba265be0f8088a3ff589b157b413d/docs/art/v156/gallery-views.png)
- [Rendu du contenu en situation](https://github.com/darknigthmare/Aliens-Survivor/blob/d76f2657b81ba265be0f8088a3ff589b157b413d/docs/art/v156/content-runtime.png)
- [Preuves des effets de véhicules](https://github.com/darknigthmare/Aliens-Survivor/blob/d76f2657b81ba265be0f8088a3ff589b157b413d/docs/art/v156/vehicle-effects-runtime.png)

---

<!-- V155 delivery -->
## V155 — Mantis, Cheyenne, décors et météo

Plusieurs sujets n’avaient pas de pose compatible avec la vue de mission, la pluie était comprimée en trois quarts et deux nouveaux décors laissaient apparaître leur bloc de prototype. Ce lot ajoute les images manquantes de quatre sujets, raccorde leurs conditions de rendu et complète l’ambiance de Hadley.

### Changements

- **6 PNG intégrés** : Mantis dessus nouveau et oblique historique réutilisé sans modification ; Cheyenne en vol vers l’est ; Space Jockey trois quarts corrigé ; tour de liaison de Hadley dessus et trois quarts. **7 appels réels**, 5 nouveaux PNG retenus, 1 réemploi Alien_base V10, 2 premiers résultats supersédés, aucun refus nouveau.
- **Mantis NECA Kenner Tribute 2016** : identité de figurine licenciée classée EXT, adaptée comme poursuivant exclusivement dans **Archives · simulation** après 300 s. Les sauvegardes des six Survies film vérifient le type et le skin pour conserver cette limite.
- **Cheyenne** : nouvelle pose choisie en vol, en trois quarts, dans la fenêtre est ±7,5°. Les autres caps, le sol et le chargement gardent le rendu dorsal existant.
- **Décors** : tour placée dans son empreinte existante, proportions conservées, sommet inclus dans le filtrage hors écran et pied trié avec les acteurs. La peinture de rectangle sous la tour et le bloc sous le Jockey sont remplacés lorsque leurs PNG sont prêts ; collisions, carte et secours conservés.
- **SFX/VFX** : 3 boucles WAV originales de 6 s (vent, pluie, souffle du Cheyenne), mix spatial et cycle météo existant ; pluie aérienne identique entre projections, effets au sol projetés, intérieurs et effets réduits respectés.
- **Galerie et missions** : catégorie véhicules/vaisseaux, cadrage adapté, orientation réelle affichée, choix de caméra conservé dans les destinations. Bible et journaux de provenance complétés.

### Validation locale finale

- **1 803 tests Node / 195 fichiers, tous réussis**, aucun échec ni test ignoré.
- **14 validateurs Python réussis**, lots historiques compris.
- **8 cas de contrat**, dont 7 altérations rejetées par leur garde attendue ; 52 fichiers protégés inchangés.
- Compilation web et **6 pages autonomes** ; **33 comparaisons SHA-256** conformes sur les PNG/WAV embarqués.
- **231 destinations** contrôlées dans le module de navigation réellement compilé.
- **12 sélections de galerie**, 6 panneaux de contenu et 8 scènes météo inspectés avec les vrais renderers en Canvas natif.
- Catalogue : **193 entrées / 182 chemins PNG / 165 sujets**, inventaire 760 PNG. **27 / 92 identités ennemies** ont une vue trois quarts utilisable ; 65 restent sans cette vue.

**CI V155 : réussie — 141 étapes sur 141.** [Exécution n°378](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49188676016) sur le commit `217334ac`.

### Revue et limites

[Bible V155](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/bible/192_V155_CASTES_METEO_ET_ENVIRONNEMENTS.md) · [Bilan des contrôles](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v155/validation-summary.json) · [Rendus du contenu](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v155/content-runtime.png) · [Météo](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v155/weather-runtime.png)

Les poses restent **GENERATED_REVIEW_PENDING**, sans certification artistique 1:1, caméra calibrée ou cycle d’animation complet. Le Mantis oblique est un réemploi historique, pas une nouvelle génération. Les sons sont des créations synthétisées originales. Les preuves natives ne constituent pas un playtest navigateur/téléphone ni une écoute sur matériel. Les six lacunes historiques de références restent suivies, sans relance V155.

Commit livré : [217334ac](https://github.com/darknigthmare/Aliens-Survivor/commit/217334ac339461259d939fef7ba087f83c02a545). Arbre publié identique à l’arbre local testé : `ee67093098c1d9fdedd71c65bf69c03ef1c96b23`. La PR demeure un brouillon ; aucune fusion ni mise à jour du site public n’est déclarée.
<!-- /V155 delivery -->

## V1.54 — Andy, Walter et commando en trois quarts

Trois personnages existants n’avaient pas de vue oblique dédiée. Le cartouche et la jauge du générateur de base héritaient aussi de la compression verticale du terrain, réduisant la police nominale de 11 px à environ 6,31 px.

### Changements

- Andy reprogrammé : combinaison, visage et latéralité fondés sur deux photogrammes officiels, avec complément du costume exposé pour le pantalon et les baskets. Pochette et écusson à gauche.
- Commando Weyland-Yutani d’*Alien³* : sous-costume de production et complément secondaire NECA pour l’équipement. Une seconde génération corrige le manche du couteau au tibia ; le premier résultat reste journalisé comme supersédé.
- Copie reprogrammée de Walter : tenue d’expédition d’après une photo de production Mark Rogers, visage d’après *Meet Walter*. La copie est un rôle original du jeu ; différences avec le dorsal historique documentées.
- Raccordement à **Vue de mission → Trois quarts** et à **Retrouver en jeu** : Andy dans Romulus dès 600 s et Archives dès 45 s ; commando dans Fury 161 dès 900 s et Archives dès 45 s ; Walter dans Archives dès 45 s. Seuils d’éligibilité aux pools, sans apparition garantie.
- Trois poses orientées à l’est, miroir désactivé pour préserver les asymétries. Ancrages et rayons vérifiés dans les renderers réels.
- Cartouche du générateur à 11 px écran et jauge à 3 px dans les deux vues ; socle toujours projeté. Les étiquettes partiellement visibles sont conservées au bord du champ.
- David différé faute de vue complète et cohérente de sa cape, sans appel au générateur. Les cinq lacunes de référence V153 restent suivies dans leur dossier.
- Le validateur rejette désormais les journaux portant une version ou un commit de base incohérents.

### Livraison et validation

- **4 appels réels, 4 images reçues, 3 PNG retenus**, 1 résultat supersédé ; aucun refus ni rejet complet de sprite dans ce lot.
- **187 entrées / 176 chemins / 162 sujets**, 754 PNG dans l’inventaire et 26 ennemis sur 91 avec une vue trois quarts utilisable.
- **1 774 tests Node dans 188 fichiers**, tous réussis ; **13 validateurs Python et 29 cas de contrat** réussis.
- Trois tests du générateur échouaient avant correction et passent après. Trois panneaux zénithaux comparés : zéro canal RGBA différent.
- Web + 6 pages autonomes ; 12 comparaisons SHA-256 des nouveaux assets conformes.
- Galerie autonome : 187 entrées et 225 destinations contrôlées, dont les 5 liens des nouvelles poses. Projection et verrous de progression conservés.
- Revue croisée des sources, sprites, code et planches exécutées avec Canvas natif. Aucun playtest navigateur ou téléphone revendiqué.
- CI V154 : **réussie, 140 étapes terminées avec succès**. [Workflow nº 377, commit `3cdc34e`](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49181266850).

[Bible V1.54](https://github.com/darknigthmare/Aliens-Survivor/blob/3cdc34ec128b1d8c86dfe85dac1aa38aabbeaae9/docs/bible/191_V154_PERSONNAGES_ET_GENERATEUR.md) · [Validation locale](https://github.com/darknigthmare/Aliens-Survivor/blob/3cdc34ec128b1d8c86dfe85dac1aa38aabbeaae9/docs/art/v154/validation-summary.json) · [Galerie contrôlée](https://github.com/darknigthmare/Aliens-Survivor/blob/3cdc34ec128b1d8c86dfe85dac1aa38aabbeaae9/docs/art/v154/gallery-oblique.png)

Poses statiques **GENERATED_REVIEW_PENDING** : détails masqués reconstruits, aucune certification 1:1, caméra mesurée ou animation complète. Les dorsaux historiques gardent leurs propres écarts de costume. Les scènes natives servent à vérifier le rendu ; elles ne prouvent pas de nouvelles apparitions naturelles dans ces salles. Historiques V145–V153 préservés. PR en brouillon, sans fusion ni déploiement public.

---

## V1.53 — Working Joe, Ash et extraction en trois quarts

Deux synthétiques existants n’avaient pas de vue oblique dédiée. Le cartouche d’extraction héritait aussi de la compression verticale du terrain, ce qui réduisait sa police de 11 px à environ 6,31 px.

### Changements

- Working Joe FTE : nouvelle pose de maintenance, capuche orange et salopette sombre, fondée sur une capture de l’éditeur et une capture originale du jeu. Mains vides ; miroir autorisé pour cette pose.
- Ash : photogrammes officiels du studio et complément NECA pour le bas du corps. Écusson au bras droit ; pas de miroir vers l’ouest.
- Raccordement à **Vue de mission → Trois quarts** et à **Retrouver en jeu** : Joe dans Archives dès 300 s ; Ash dans Nostromo dès 600 s et Archives dès 45 s. Pools, statistiques et sauvegardes conservés.
- Cartouche d’extraction à 11 px écran dans les deux vues, écart écran constant, cercle de portée toujours projeté. Affichage conservé lorsqu’une partie du cartouche reste visible au bord du champ.
- Cinq références encore insuffisantes, sans appel de génération : Crusher FTE, Facehugger Isolation, Joe Hazard, Synth Sniper et Synth Incinerator FTE. Vérification complémentaire de l’inventaire central alien_base, avec attribution des 663 images.

### Livraison et validation

- **2 appels réels, 2 PNG reçus et intégrés**, aucun refus ni rejet QA dans ce lot ; originaux inchangés.
- **184 entrées / 173 chemins / 162 sujets**, 751 PNG dans l’inventaire et 23 ennemis avec une vue trois-quarts utilisable.
- **1 768 tests Node sur 186 fichiers**, 12 validateurs Python, 27 cas de contrat. Trois tests du cartouche échouaient avant la correction et passent après.
- Web + 6 pages autonomes ; 8 comparaisons SHA-256 des nouveaux assets conformes.
- Galerie autonome : 184 entrées et 220 destinations contrôlées, dont les 3 liens des nouvelles poses. Projection et verrou de progression conservés.
- Revue croisée du code et des sources ; planches exécutées avec les vrais modules dans Canvas natif. Aucun pixel différent dans le panneau zénithal de plateforme comparé.
- CI V153 : **réussie, 139 étapes terminées avec succès**. [Workflow nº 376, commit `97df3e1`](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49177063573).

[Bible V1.53](https://github.com/darknigthmare/Aliens-Survivor/blob/97df3e1f6609fdccbede2d775bfd807ed9ea2f6f/docs/bible/190_V153_SYNTHETIQUES_ET_EXTRACTION.md) · [Validation locale](https://github.com/darknigthmare/Aliens-Survivor/blob/97df3e1f6609fdccbede2d775bfd807ed9ea2f6f/docs/art/v153/validation-summary.json) · [Galerie contrôlée](https://github.com/darknigthmare/Aliens-Survivor/blob/97df3e1f6609fdccbede2d775bfd807ed9ea2f6f/docs/art/v153/gallery-oblique.png)

Poses statiques **GENERATED_REVIEW_PENDING** : détails masqués reconstruits, aucune certification 1:1, caméra mesurée ou animation complète. Les preuves Canvas/DOM ne constituent pas un playtest navigateur ou téléphone. Les historiques V145–V152 sont conservés. PR en brouillon, sans fusion ni déploiement public.

---

## V1.52 — Facehuggers et Warden en trois quarts, terrain corrigé

Cette suite ajoute les vues obliques manquantes de trois ennemis existants et corrige le cache du terrain, qui pouvait recouvrir le quai de Hadley avec la texture de roche après un changement de perspective.

### Changements
- Facehugger de l’Auriga : correction d’un PNG réellement reçu puis rejeté en QA dans V1.51 ; huit pattes désormais traçables.
- Facehugger de Romulus : référence Wētā Workshop, queue corrigée après revue ; cycle dorsal feel/pass/step préservé.
- Warden FTE : casquette, tenue et fusil fondés sur la capture du jeu publié portant son nom. Pas de miroir de la prise droitier.
- Les trois PNG utilisent Vue de mission → Trois quarts et le panneau Retrouver en jeu, avec les pools et conditions d’accès existants.
- Cache du sol : échelles horizontale et verticale distinctes, limites corrigées et reconstruction à la bascule de projection.
- Provenance historical_generated_view : le fichier Auriga précédemment non exporté est vérifié contre le journal V151 fixé.
- Trois cibles différées sans appel faute de référence complète : Crusher FTE, Facehugger Isolation, Joe Hazard.

### Preuves et résultats
- 4 appels réels, 4 PNG reçus, 3 intégrés, 1 rejet QA Romulus, aucun refus dans ce lot.
- 182 entrées, 171 chemins distincts, 162 sujets ; 749 PNG dans l’inventaire et 21 ennemis avec une vue trois-quarts utilisable.
- 1 762 tests Node / 184 fichiers ; 11 validateurs Python ; 25 cas de contrat de provenance.
- Web + 6 pages autonomes ; 12 comparaisons SHA-256 des nouveaux assets conformes.
- 182 entrées et 217 destinations vérifiées dans la galerie autonome, dont les quatre liens des trois nouvelles poses.
- Cache/direct en trois quarts : écart RGB moyen 27,41 → 2,75 sur la scène contrôlée ; zénithale 0,19 inchangée. Aucun gain de performance revendiqué.
- CI V152 : **réussie** sur le commit `6e3bda5` — [workflow nº 375, 138 étapes terminées](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49166434655), dont le validateur V152.

[Bible V1.52](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/bible/189_V152_FACEHUGGERS_WARDEN_TROIS_QUARTS.md) · [Validation locale](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v152/validation-summary.json) · [Galerie contrôlée](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v152/gallery-oblique.png)

Poses statiques GENERATED_REVIEW_PENDING : aucune certification 1:1, angle calibré ou cycle complet. Les planches Canvas et contrôles DOM ne constituent pas un playtest navigateur/mobile. PR conservée en brouillon ; aucun merge ni déploiement public.

---

## V1.51 — trois vues de créatures et raccordement aux missions

Les vues manquantes limitaient le mode trois quarts, et l’atelier ne permettait pas de retrouver directement chaque sujet dans ses missions. Ce lot ajoute trois PNG individuels, relie le catalogue aux destinations réelles et corrige deux défauts du rendu oblique.

| Vue ajoutée | Présence de jeu existante |
| --- | --- |
| Bloodburster / néomorphe juvénile | Covenant dès le début ; Archives après 45 s |
| Chestburster de l’Auriga | Archives lot 3 dès 300 s |
| Garde synthétique de combat FTE | Archives lot 4 dès 300 s |

### Comportement obtenu

- **Vue de mission → Trois quarts** sélectionne les nouvelles poses et reste conservée à la reprise. Identités, statistiques, collisions et pools existants sont préservés.
- **Retrouver en jeu** dans l’atelier présente les missions et conditions d’apparition. Les **179 entrées** ont une destination documentée ; le vrai bundle autonome a été contrôlé sur **213 destinations**. Projection, noms de pages hors ligne et verrous de progression sont conservés.
- Les murs sans vue oblique disponible retrouvent leur décor de secours ; le renderer vérifie la projection avant de peindre une case sombre.
- Les marqueurs d’XP restent visibles dans la partie basse de la projection. Collecte et progression sont inchangées.
- Le nom du Garde FTE est harmonisé dans le roster, son miroir de données et la fiche Codex. L’identifiant historique reste stable.

### Livraison et revue

**6 appels réels, 5 PNG reçus, 3 PNG retenus, 2 rejets QA, 1 refus du générateur.** Le Facehugger F97 est écarté après une correction qui conserve sept pattes visibles. Le Praetorian FTE n’a pas produit d’image et n’a pas été réessayé. Le Crusher FTE est différé faute de références suffisantes, **sans appel**.

Le catalogue atteint **179 entrées / 168 chemins / 162 sujets**, avec **18 vues trois-quarts utilisables** et **746 PNG sous assets**. La couverture distingue **172 poses admissibles au renderer, 6 modèles d’inspection et 1 illustration de briefing**. Les cycles existants gardent leur priorité et les vues indisponibles leur secours.

Les trois exports sont des poses statiques `GENERATED_REVIEW_PENDING`. Les écarts aux références, les parties reconstruites et les orientations manquantes sont documentés ; aucune fidélité métrique 1:1 ni animation complète n’est certifiée.

### Validation locale

- **1 757/1 757 tests Node, 182 fichiers**, zéro échec/ignoré/annulé après synchronisation de la fiche miroir.
- **11 validateurs Python** concernés réussis.
- **Web + six pages autonomes** construits sur l’état corrigé ; **12 comparaisons SHA-256** des PNG retenus.
- Galerie contrôlée à deux largeurs ; trois planches Canvas relues ; revue indépendante du runtime et **15 cas du contrat de génération**.
- Aucune validation interactive dans un navigateur ou sur téléphone : les preuves de rendu utilisent le véritable code avec Canvas natif et des interfaces DOM de test.

**CI V151 : réussie sur le commit `f4c05b5a1ab45709127a1d207bea44e1bbac8f45`.** [Exécution GitHub Actions n°374](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49159084308) : toutes les étapes terminées, aucun échec.

[Bible V1.51](https://github.com/darknigthmare/Aliens-Survivor/blob/f4c05b5a1ab45709127a1d207bea44e1bbac8f45/docs/bible/188_V151_CREATURES_RACCORDEMENT_MISSIONS.md) · [Validation locale](https://github.com/darknigthmare/Aliens-Survivor/blob/f4c05b5a1ab45709127a1d207bea44e1bbac8f45/docs/art/v151/validation-summary.json) · [Planche de galerie](https://github.com/darknigthmare/Aliens-Survivor/blob/f4c05b5a1ab45709127a1d207bea44e1bbac8f45/docs/art/v151/gallery-oblique.png)

Publication dans la branche de travail de cette PR en brouillon. Aucune fusion ni mise à jour du site public n’est attestée.

---

## V1.50 — six vues de mission complémentaires

Offspring, Fifield infecté, Brute, Stalker, Popper et Spore Pod n’avaient pas de vraie vue de trois quarts. Ce lot ajoute leurs PNG individuels et les raccorde au choix existant **Vue de mission → Trois quarts**, au rendu des acteurs, à la galerie et aux constructions web/autonomes.

- **7 appels, 7 images reçues, 6 PNG sélectionnés, 0 nouveau refus, 1 rejet visuel.** Le premier Offspring est écarté ; sa correction rétablit les deux paires de tubes dorsaux.
- **176 entrées, 165 fichiers distincts, 162 sujets, 743 PNG sous assets.** Les cinq lots historiques restent inchangés. Aucun sujet, rayon, PV ou comportement de combat ajouté par ces changements de vue.
- Sources inspectées : Legacy Effects, M. Rezard, NECA, Cold Iron, portfolio d’Ashley Stegon et images de Covenant. Prompts, entrées et empreintes exacts conservés ; aucune photographie tierce ajoutée au dépôt.
- Édition de la Brute corrigée vers **Pathogen (2022)** ; Stalker et Popper restent jeu de base. Fifield ne reçoit pas de faux miroir de son costume asymétrique.
- Tests V149/V150 adaptés aux lots ultérieurs, en conservant les comptes et identités historiques exacts.

**Validation locale :** 1 749 tests Node sur 180 fichiers, 10 gates Python, web + 6 pages autonomes, 24 empreintes de PNG incorporés, 12 sélections de galerie et preuves Canvas du vrai rendu Survie/Expédition.

**CI du commit `31d400c` : [réussie](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49154163152)** — workflow complet terminé, aucune étape en échec.

Les sorties restent des poses statiques en revue artistique. La perspective demandée à 35° n’est pas calibrée sur un modèle 3D ; le visage de l’Offspring et plusieurs détails restent à affiner. Les anciens dorsaux ont leurs propres écarts anatomiques, consignés dans la bible. Les preuves Canvas ne sont pas un playtest navigateur/téléphone. Cette PR reste en brouillon, sans fusion ni mise à jour attestée du site public.

[Chapitre V1.50](https://github.com/darknigthmare/Aliens-Survivor/blob/31d400c36410482add2179d607cb9025be2e3975/docs/bible/187_V150_FILMS_ET_PATHOGEN_TROIS_QUARTS.md) · [Planche des six vues](https://github.com/darknigthmare/Aliens-Survivor/blob/31d400c36410482add2179d607cb9025be2e3975/docs/art/v150/gallery-oblique.png) · [Rapport des validations](https://github.com/darknigthmare/Aliens-Survivor/blob/31d400c36410482add2179d607cb9025be2e3975/docs/art/v150/validation-summary.json)

---

## V1.49 — deux vues de trois quarts et correction des cycles

Les miniatures statiques masquaient les animations zénithales du Spitter FTE et de l’essaim de Facehuggers Romulus. Le renderer retrouve la préparation et le relâchement du tir, ainsi que les poses de déplacement, en donnant priorité aux cycles existants dans cette projection.

Deux nouveaux PNG raccordent le Rogue King d’Aliens: Rogue et le Trilobite de Prometheus au réglage **Vue de mission → Trois quarts** et à l’atelier V1.49. Le premier Trilobite a été écarté pour une grande membrane dorsale injustifiée ; la correction sélectionnée rétablit un corps plus compact. Les deux sujets conservent leur identité, leurs statistiques et leurs règles d’apparition.

### Contenu réel

- 7 appels de génération, 3 images reçues, 4 refus, 2 PNG exportés et 1 candidat rejeté après revue.
- Les vues Hammerpede, Guerrier rouge, Spitter et Raven restent absentes après leur refus. Aucun refus précédent relancé.
- 170 entrées, 159 fichiers individuels distincts, 162 sujets ; 737 PNG au total. Les lots V145–V148 sont conservés.
- Poses statiques avec réserves artistiques : pas de certification 1:1, d’angle calibré ni de cycle complet ajouté.

### Validation locale

- **1 746 tests Node réussis sur 179 fichiers**, zéro échec.
- Huit gates Python concernés réussis : bible, expansion, cinq lots individuels et inventaire complet.
- Construction web et six pages autonomes réussies ; huit contrôles d’empreintes des deux PNG dans le web et les pages Survie, Expédition et galerie.
- Revue croisée des références, des silhouettes et des appuis ; preuves à travers le vrai renderer et le module galerie avec Canvas natif.
- Les mêmes positions et collisions sont conservées entre projections. La composition Expédition sert au contrôle visuel, sans prouver une apparition naturelle.
- Pas de contrôle interactif navigateur/téléphone : le serveur local reste inaccessible au navigateur de contrôle.

[Bilan V1.49](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/bible/186_V149_VUES_COMPLEMENTAIRES_ET_CYCLES.md) · [Manifeste](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/individual-sprites-v149.json) · [Journal](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/generation-individual-sprites-v149.json) · [Comparaison](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/art/v149/projection-creatures.png)

**Contrôles GitHub V1.49 : [réussis](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49145620729) sur `1f3c228` — 135 étapes terminées, job réussi.** La PR reste en brouillon ; ce lot n’atteste pas une mise à jour du site public.

---

### Historique V1.48 et lots précédents

## V1.48 — créatures supplémentaires et vues de trois quarts

Le choix de perspective introduit en V1.47 avait encore une couverture graphique partielle. Ce complément ajoute quatre PNG indépendants et raccorde deux profils précis de Dark Descent aux Archives.

### Changements

- Guardian de Dark Descent : vue zénithale et vue trois quarts, identité d'humain modifié, équipement asymétrique préservé. Le demi-plan ouest utilise le secours tactique au lieu de retourner la hache et le harnais.
- Chestburster de Dark Descent : vraie vue trois quarts, petit gabarit larvaire, profil distinct des variantes des films. Sa vue zénithale reste absente et utilise le secours existant.
- Néomorphe : nouvelle vue trois quarts, identité et comportement existants conservés.
- Guardian et Chestburster apparaissent uniquement dans Archives · simulation après cinq minutes. Le choix de caméra ne modifie ni les tirages, ni les contacts, ni les sauvegardes.
- Titan : identité et garde-fous préparés, mais profil désactivé faute d'export. Le chef historique des Archives est conservé.
- Journaux et bible : 10 appels réels, 4 images reçues, 6 refus, 2 vues différées. Les quatre PNG restent des candidats ; aucun cycle complet ou fidélité 1:1 certifiée.

### Validation locale du complément

- **1 739 tests Node sur 177 fichiers, zéro échec.**
- **81 validateurs Python distincts couverts** : 76 commandes du workflow et leurs appels internes.
- Build web et six pages autonomes réussis.
- 16 comparaisons d'empreintes : les quatre PNG sont identiques dans les sorties web, Survie, Expédition et galerie individuelle.
- Huit sélections de galerie vérifiées à deux largeurs ; preuves avec les vrais moteurs Canvas. Le navigateur de contrôle ne peut pas atteindre le serveur local : aucun essai interactif de navigateur ou téléphone revendiqué.
- 735 PNG de jeu contrôlés au total ; atelier : 168 entrées, 157 fichiers, 162 sujets.

**Contrôles GitHub réussis** pour le commit `9b18084` : [exécution 49141284090](https://github.com/darknigthmare/Aliens-Survivor/actions/runs/49141284090).

[Chapitre V1.48](https://github.com/darknigthmare/Aliens-Survivor/blob/9b180844ad03e0517fd758d205a43df5994172c9/docs/bible/185_V148_CREATURES_VUES_ET_ARCHIVES.md) · [Rapport des contrôles](https://github.com/darknigthmare/Aliens-Survivor/blob/9b180844ad03e0517fd758d205a43df5994172c9/docs/art/v148/validation-summary.json) · [Comparaison des projections](https://github.com/darknigthmare/Aliens-Survivor/blob/9b180844ad03e0517fd758d205a43df5994172c9/docs/art/v148/projection-creatures.png)

La branche n'est pas fusionnée et ce complément n'atteste pas une mise à jour du site public.

---

## V1.47 — Castes et perspective de mission

Le jeu ne proposait pas le choix de caméra demandé et plusieurs castes conservaient leur silhouette de secours. Cette passe ajoute **7 PNG individuels** et le réglage **Zénithale / Trois quarts** à l’accueil, à la préparation des missions et à la pause en Survie comme en Expédition. Le choix est conservé dans les sauvegardes et les changements de sortie de campagne.

### Sprites livrés

| Sujet | Zénithale | Trois quarts |
| --- | --- | --- |
| Crusher — Dark Descent | Nouvelle | Refusée par le générateur |
| Facehugger — Dark Descent | Nouvelle, huit pattes et transparence corrigées | Nouvelle |
| Burster — Fireteam Elite | Nouvelle | Nouvelle |
| Deacon — Prometheus | V1.46 conservée | Nouvelle |
| Newborn — Alien Resurrection | V1.46 conservée | Nouvelle |

Le Chargeur de Dark Descent réutilise explicitement le Crusher, selon l’équivalence déjà documentée en V1.45 : **8 entrées pour 7 fichiers**, sans nouveau PNG pour l’alias. Les identités de gameplay existantes sont conservées.

### Comportement de la caméra

- Sol projeté à 35° au-dessus de l’horizontale ; fichiers choisis par sujet et projection.
- Points d’appui au sol, tri de profondeur et miroir horizontal autorisé par modèle.
- Pointage et commandes convertis dans le repère du monde ; HUD et textes gardés en pixels écran.
- Sauvegarde/reprise, anciennes sauvegardes, campagnes, clavier et manette couverts par les tests.
- Galerie filtrable par lot/famille/vue, conservation du sujet entre vues et indication des vues absentes.

### État cumulé de la PR

- **149 nouveaux PNG** par rapport à la base de #120 : 137 V1.45 + 5 V1.46 + 7 V1.47.
- **731 PNG** dans l’inventaire complet, avec conservation des lots historiques.
- Catalogue individuel : **164 entrées, 153 fichiers distincts, 160 identités de sujet**.
- 16 appels image_gen pour ce lot : 10 images reçues, 6 sorties refusées, 7 sélectionnées et 3 écartées après correction ; 2 vues non tentées après le refus du même sujet.

### Vérification V1.47

- **1 721 tests Node réussis sur 175 fichiers**, zéro échec lors de la suite globale finale.
- **80 validateurs Python réussis**, inventaire, références, empreintes et contrats historiques inclus.
- Constructions web et **six pages autonomes hors ligne** réussies.
- **7 PNG identiques octet pour octet** dans le web et les pages autonomes Survie, Expédition et galerie individuelle.
- Vrais rendus Canvas de franchise et d’Expédition ; **16 sélections de galerie** exercées sur deux largeurs.
- Revue indépendante : corrections de la conservation de caméra, du stockage refusé, des textes HUD et de l’anneau d’élite.
- Deux anciens contrôles structurels du HUD adaptés à son argument de projection ; les registres historiques restent des instantanés inchangés.

### Limites observées

Les quatre variantes obliques sont de nouvelles poses statiques. Les directions frontales/arrière, les cycles complets et la fidélité artistique 1:1 restent à terminer. Le Marine, son équipement et une partie des acteurs historiques gardent un secours tactique ; les décors coupés au sol ne constituent pas une reconstruction 3D complète.

Les vues obliques du Guerrier de Romulus, du Guerrier/Prétorien/Crusher de Dark Descent restent indisponibles après refus, ainsi que les vues prévues du Prowler et du Boiler. Le Crusher dorsal reste accroupi ; une patte éloignée du Facehugger oblique est masquée. Les références et réserves sont conservées.

**Chromium réel indisponible** : exécutable absent et téléchargement officiel HTTP 403. Les preuves Canvas/DOM natives ne certifient pas le CSS, le réseau, le tactile ou la performance en navigateur. La PR demeure une version de travail en brouillon, sans déploiement de production revendiqué.

### Dossier V1.47

- [Bilan, sources, commandes et manquants](https://github.com/darknigthmare/Aliens-Survivor/blob/30a2abfb0142010920b55c176a2d86b0f7b5c714/docs/bible/184_V147_CASTES_PERSPECTIVE_MISSION.md)
- [Manifeste des vues](https://github.com/darknigthmare/Aliens-Survivor/blob/30a2abfb0142010920b55c176a2d86b0f7b5c714/data/individual-sprites-v147.json)
- [Journal exact de génération](https://github.com/darknigthmare/Aliens-Survivor/blob/30a2abfb0142010920b55c176a2d86b0f7b5c714/data/generation-individual-sprites-v147.json)
- [Validation locale](https://github.com/darknigthmare/Aliens-Survivor/blob/30a2abfb0142010920b55c176a2d86b0f7b5c714/docs/art/v147/validation-summary.json)
- [Preuves de rendu](https://github.com/darknigthmare/Aliens-Survivor/tree/30a2abfb0142010920b55c176a2d86b0f7b5c714/docs/art/v147)

Commit publié : `30a2abfb0142010920b55c176a2d86b0f7b5c714`. Son arbre Git est strictement identique à l’arbre validé localement.

---

## Historique V1.46 et V1.45

Les comptes et validations ci-dessous décrivent leurs lots respectifs.

## Complément V1.46 — cinq créatures supplémentaires

Le Deacon, le Newborn, le xénomorphe de Romulus, le Guerrier et le Prétorien de *Dark Descent* étaient encore sans export individuel. Ce complément ajoute **5 PNG transparents de 1 254 × 1 254**, avec références, pivots, dimensions et empreintes mesurées. Le registre courant les raccorde au rendu de franchise existant ; la galerie permet de filtrer `lot=146`.

Le Newborn est retenu après correction de caméra et Romulus après correction du raccord crâne/épaules. La correction du Guerrier inclinait son crâne : sa première version est conservée avec les réserves artistiques documentées.

### État cumulé de cette PR

- **142 nouveaux PNG** par rapport à la base de la PR #120 : 137 V1.45 + 5 V1.46.
- **724 PNG dans l'inventaire d'art** : 582 historiques + 137 V1.45 + 5 V1.46.
- Registre individuel courant : **156 identités, 146 chemins PNG**.
- Les manifestes, résultats de génération et preuves V1.45 restent des instantanés historiques inchangés.

### Vérification du complément V1.46

- **12 tests Node ciblés réussis**, zéro échec, comprenant l'appel au véritable rendu de franchise après chargement et son secours en cas d'erreur.
- Empreintes et inventaire vérifiés ; contrôles historiques V1.45/V1.28/V1.29 préservés.
- Constructions web et galerie autonome hors ligne réussies ; **5 PNG identiques octet pour octet** aux sources dans les deux sorties. Galerie hors ligne : 5 modules, 146 ressources.
- Rendu Canvas natif des cinq créatures, avec rayons réels, pivots, rotations et comparatif Apone/M41A.
- Bible et expansion validées. Le contrôle des liens internes accepte maintenant les paramètres de l'URL de galerie.
- **Contrôle interactif Chromium bloqué** : le lanceur existe mais son exécutable manque. Aucune capture navigateur ni nouvelle mesure de performance revendiquée.

### Limites du complément

Les références obliques sont utilisées pour reconstruire une vue dorsale à 90°. Les cinq exports restent des poses basses `GENERATED_REVIEW_PENDING` : la fidélité artistique complète et les cycles d'animation restent ouverts. **Big Chap reste manquant** après refus du générateur, ainsi que ses quatre poses historiques. La dernière correction du Guerrier a également été refusée sans nouvelle image ; aucun remplacement fictif n'est compté.

### Dossier V1.46

- [Bilan, sources, corrections et limites](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/bible/183_V146_COMPLEMENT_CREATURES.md)
- [Manifeste des cinq exports](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/individual-sprites-v146.json)
- [Journal exact des générations](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/generation-individual-sprites-v146.json)
- [Preuves de validation](https://github.com/darknigthmare/Aliens-Survivor/tree/codex/v145-individual-sprites/docs/art/v146)

La PR reste en brouillon sur sa base existante. Elle ne constitue pas un déploiement du site public.

---

## Historique V1.45

Les comptes et tests ci-dessous décrivent le lot initial V1.45 ; les 1 703 tests de cette passe antérieure ne sont pas présentés comme une nouvelle exécution complète V1.46.

## Problème et résultat

Le contenu de la PR #120 ajoutait de nombreux personnages, adversaires, armes et décors dont le rendu restait schématique. Ce lot ajoute **137 PNG individuels** et raccorde les exports compatibles aux chemins de rendu actifs, avec chargement à la demande, pivots, tailles d'armes et maintien des animations dédiées.

PR empilée sur **#120**, au commit `181c5f8` (`claude/gallant-bohr-wdo7p1`). Les décisions récentes sur le Derelict libre, son chapitre et son défi quotidien sont incluses dans cette base.

### Images livrées

| Ensemble | Nouveaux PNG |
| --- | ---: |
| Héros et archétypes | 25 |
| Humains hostiles, synthétiques et factions | 31 |
| PNJ de Survie | 7 |
| Civils de l'Expédition | 4 |
| Créatures | 21 |
| Armes et équipements | 38 |
| Décors et objets | 8 |
| Poses Runner/Isolation | 3 |
| **Total** | **137** |

Le registre individuel couvre **151 IDs pour 141 chemins PNG**, réemplois compris ; les trois nouvelles poses sont suivies séparément. Chaque fichier possède une origine, une empreinte, des paramètres de rendu et des limites artistiques documentées.

### Changements de rendu

- Apparences des nouveaux héros, ennemis, élites et PNJ ; Mina, Ivo, Elio et Sora dans l'Expédition.
- Chargement conjoint du corps et de l'arme pour éviter mains vides et double arme lors d'une transition.
- Tailles distinctes pour pistolets, outils, fusils et armes lourdes ; orientation du PNJ allié vers sa cible pendant le flash de tir.
- Sol, parois et siège du Derelict ; illustration extérieure dans le briefing ; éléments des Ingénieurs ; générateur intact/détruit.
- Deux poses Runner et une pose Isolation supplémentaires ; réemploi des frames Spitter et facehuggers Romulus.
- Galerie individuelle et sixième page du paquet hors ligne.
- Registre de réconciliation strict : **582 anciens PNG inchangés + 137 ajouts = 719 PNG**. Les preuves et mesures v129 restent historiques.

### Vérification

- **1 703 tests Node sur 172 fichiers : zéro échec.**
- **70 validateurs Python réussis**, dont l'inventaire, les empreintes, les liens d'assets, les ajouts explicites et la compilation du registre.
- Construction web et **six pages hors ligne** réussies.
- Contrôles Canvas natif avec les véritables modules : six combinaisons héros/arme autorisées et habillage du Derelict.

### Manquants et limites

Sur les **178 IDs initialement audités** : 126 sprites enregistrés/raccordés, cinq réemplois animés, deux modèles en galerie, trois anciens IDs remplacés, **40 refus de génération et deux dépendances à un modèle refusé**. Les suppléments hors inventaire initial sont suivis séparément.

Les nouveaux exports sont des poses initiales, avec revue artistique ouverte. Les cycles d'action/direction et la fidélité visuelle 1:1 complète ne sont pas déclarés terminés. Le M56 garde ses couches animées autorisées ; P5000 et plomb gardent leurs rendus monté/environnemental, avec les nouveaux modèles en galerie. Le M240 conserve son ancien rendu armé.

**Aucune partie complète n'a été validée visuellement dans un navigateur pour ce lot** : Chromium indisponible et prévisualisation distante incapable d'atteindre le serveur local. Les rendus natifs ne remplacent pas ce contrôle. Cette PR ne constitue pas un déploiement du site public.

### Dossier de livraison

- [Bilan complet, sources et manquants](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/docs/bible/182_V145_SPRITES_INDIVIDUELS.md)
- [Manifeste individuel](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/individual-sprites-v145.json)
- [Réconciliation des 178 IDs](https://github.com/darknigthmare/Aliens-Survivor/blob/codex/v145-individual-sprites/data/individual-sprite-coverage-v145.json)
- [Preuves de contrôle](https://github.com/darknigthmare/Aliens-Survivor/tree/codex/v145-individual-sprites/docs/art/evidence/v145)
