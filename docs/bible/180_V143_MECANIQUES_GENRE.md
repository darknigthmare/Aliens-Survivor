# 180 — v1.43 : mécaniques de genre, PNJ vulnérables, fin de la campagne « Après »

Statut : codé et testé en Node le 12 décembre 2026 (1 350 tests, 68 validateurs). **Rien n'a été vu dans un navigateur, aucun joueur n'y a joué, aucune valeur n'est équilibrée.** Toutes les valeurs sont provisoires ; tout visuel est BLOCKOUT. Ce chapitre applique les décisions 45 à 52 du [chapitre 175](175_AUDIT_LORE_CONCEPT_V141.md) et l'analyse du [chapitre 179](179_ECART_GENRE_SURVIVOR.md).

## 1. Survie de 30 minutes : butin, purge, mitraillage

Registre `data/gameplay-survie.v143.json`, modules `prototype/survie-butin-v143.mjs` et `prototype/survie-purge-v143.mjs`. S'applique à la Survie de Hadley et aux Survies de film ; pas au convoi ni aux modes sans fin.

| Élément | Règle | Valeur provisoire |
| --- | --- | --- |
| Casiers | Posés par un générateur dérivé de la graine ; cèdent sous les projectiles qui les traversent | 12 par partie, 4 impacts |
| Trousse de soins | Rend des points de vie | 30 |
| Balise de collecte | Aspire toute l'expérience au sol | — |
| Plaque d'identité | Crédits ajoutés au bilan, gardés en cas de mort | 12 |
| Signal de mitraillage | Un seul par partie ; annonce, puis élimination des ennemis ordinaires proches ; élites et chefs perdent la moitié de leurs points de vie restants | annonce de 3 s |
| Purge | En Vétéran et Cauchemar : annonce à 30:00, onde létale à 30:45, score gardé. En Recrue et Colonial Marine : inchangé | 45 s |

Limites : un casier n'est entamé que par un projectile qui le traverse (les armes ne le visent pas ; grenades, flammes et zones ne l'entament pas) ; « proches » est un rectangle fixe autour du joueur, pas la vue réelle ; le signal se déclenche au ramassage, sans touche ; une ancienne sauvegarde n'a ni casiers ni purge létale.

Tranché (décision 54) : l'onde part à 30:45 après une annonce à 30:00, ce qui laisse aboutir une extraction engagée à l'annonce.

## 2. Survie : événements de vague et ordres de la Compagnie

Registre `data/gameplay-evenements.v143.json`, modules `prototype/survie-evenements-v143.mjs`, `prototype/survie-ordres-v143.mjs`, `prototype/survie-v143-panel.mjs`.

**Événements.** Cinq par partie, à des minutes paires tirées de la graine (hors minutes des élites et du chef). Le détecteur les annonce trente secondes avant.

| Type | Règle |
| --- | --- |
| Encerclement | Anneau de contacts autour du joueur, avec une brèche de 80° ; 12 contacts, plus 2 par tranche de cinq minutes |
| Ruée | Nuée de parasites venue d'un côté ; 10, plus 1 par tranche de cinq minutes |

Le plafond d'ennemis et la règle d'époque du contrat sont respectés. Sous la directive de silence radio, l'annonce reste mais ne dit ni le type ni la direction.

**Ordres de la Compagnie.** À 6:30, 13:30 et 20:30, deux ordres à double tranchant sont proposés. Ils s'ajoutent aux directives choisies avant le départ. Noms et textes originaux.

| Ordre | Avantage | Coût |
| --- | --- | --- |
| Prime de risque | Crédits +20 % | Apparitions +15 % |
| Dotation renforcée | Dégâts +15 % | Rechargement +25 % |
| Rendement prioritaire | Dégâts +12 % | Soins reçus −30 % |
| Ravitaillement conditionnel | Soin immédiat de 40 | Apparitions +10 % |
| Écoute prolongée | Préavis des événements +15 s | Dégâts −8 % |
| Secteur concédé | Crédits +15 % | Effectif des événements +40 % |

Trois régimes selon la situation (décision 51) :

| Régime | Condition | Effet |
| --- | --- | --- |
| Libre | Alerte faible, aucun refus | Refus sans coût |
| Sanction | Alerte de 2 ou plus, ou un refus déjà fait | Chaque refus retire 10 % des crédits de fin de partie |
| Imposé | Alerte de 4 ou plus, ou troisième ordre | Un seul ordre, sans refus possible |

Limites : la sanction ne porte que sur les crédits, pas sur l'alerte ; les ordres en vigueur n'apparaissent qu'au journal ; pas de prise en charge de la manette pour le panneau ; dans les couloirs, l'anneau peut être incomplet ; le défi quotidien, le convoi, les modes sans fin et l'Extraction en sont exclus.

## 3. Montages de terrain

Registre `data/gameplay-montages.v143.json`, module `prototype/montages-v143.mjs`. Création originale de jeu : deux armes tenues au rang 8 et un coffre ouvert donnent un montage ; l'arme montée continue de tirer et libère un emplacement. Aucun bonus de statistique.

| Montage | Armes |
| --- | --- |
| Fusil à impulsion et lance-grenades | `weapon_m41a` + `weapon_u1_launcher` |
| Incinérateur et fusil à pompe | `weapon_m240` + `weapon_ithaca37` |
| Pistolet et couteau | `weapon_backup_pistol` + `weapon_combat_knife` |

Limites : une évolution admissible passe avant le montage ; une arme montée ne peut plus évoluer ; aucun visuel propre, seulement un libellé.

## 4. PNJ vulnérables

Complète le [chapitre 178 §10](178_V142_CONTENU_INSERE.md), dont la phrase « les ennemis ignorent le PNJ » ne vaut plus.

- Le PNJ a 60 points de vie (90 pour un allié combattant). Un ennemi sur trois le vise s'il est proche ; le joueur reste la cible des autres.
- Mort, il ne rapporte aucune prime et le bilan le dit.
- « Se cache » réduit de moitié les dégâts subis et la distance à laquelle il est visé ; « panique » le fait fuir plus vite.
- Deux alliés combattants sont codés : le Marine isolé et le garde armé de la colonie, qui suivent et tirent sur l'ennemi visible le plus proche.
- Neuf PNJ sur douze sont testés ; technicien, armurier et pillard restent spécifiés.

Limites : tant que le joueur ne l'a pas rejoint, le PNJ n'est ni visé ni blessé ; près du joueur, il peut mourir vite dans une mêlée.

## 5. Campagne « Après » : quatrième sortie et bilan final

- **Quatrième sortie, « Dernier relevé »** : nouveau secteur, la baie d'hypersommeil du Sulaco (plan original, non fidèle), relié au pont du hangar. Quatre objectifs dont une tenue de 120 s, extraction finale à l'aire de pose.
- **Bilan final** : état de chaque équipier, sorties engagées et interrompues, éliminations, niveau. Ton de compte rendu : un sursis, pas une clôture. Une campagne close par mort définitive n'en a pas.
- **Sauvegardes** : une campagne achevée à trois sorties se relit et propose la quatrième.
- **Durée du pilote automatique** (plancher) : 5,1, 5,7, 5,5 et 6,2 minutes.
- **Pertes selon la cadence** : aucune règle ne dépend du pas de temps. La cadence décale la trajectoire du pilote de quelques centimètres, ce qui change si l'élite atteint le groupe pendant la tenue ; changer la graine a le même effet. « Aucune perte à 30 pas par seconde » était un hasard d'échantillon.

Limites : un équipier resté en réserve toute la campagne est compté rentré ; le bilan ne dit pas à quelle sortie un équipier est tombé.

## 6. Reste à faire

1. Revoir en navigateur ce que le §7 n'a pas vu, les correctifs du §8 et tout le §9, puis régler en jeu.
2. Fait le 12 décembre (décisions 52 et 53) : dans le mode Infini, le réglage d'armurier reste proposé au-delà de dix rangs. Le plafond tient partout ailleurs, Archives comprises. La preuve de la v1.31 a été refaite dans son scénario seulement : le repli sur les munitions se prouve désormais aux Archives ; aucun registre historique n'a été modifié.
3. Défauts du §7 : tous traités (§10 et §11) ; D4 et D7 restent à revoir à l'écran, D8 n'est qu'amélioré.
4. Carte retournée : codée (§12), jamais jouée.
5. Survie de quinze minutes : fait (§12) ; équilibrage non mesuré.
6. Largage : panneau propre fait (§12) ; manette testée par le code seulement.
7. Coder les PNJ de service et ambigus restants.

## 7. Constat en navigateur (12 décembre 2026)

Constat automatisé, partiel, fait **avant** les correctifs du §8 et le lot du §9 : Chromium piloté par script, fichiers servis par interception, fenêtre 1280×800, graine 12345. Aucune erreur de console ni requête en échec. Ce n'est ni un test de jeu par un joueur ni un équilibrage. Les captures restent hors du dépôt.

Conditions à connaître : le pilote sans aide meurt à 2:45 en Vétéran et vivait encore à 11:08 en Recrue quand le script s'est arrêté. Tout ce qui est vu après 11:08, purge comprise, vient d'une partie **assistée** (points de vie remis au maximum à chaque pas). Le contact avec le PNJ vient lui aussi d'une partie assistée. Les sauvegardes avancées de la campagne « Après » viennent du pilote scripté, pas d'une partie jouée à l'écran. L'état du moteur a été lu par une ligne ajoutée en mémoire à la vue ; le dépôt n'est pas modifié.

| Point | Résultat |
| --- | --- |
| Casiers, objets au sol, ligne de bilan des plaques | Vu |
| Passage de mitraillage | **Non vu** : aucun casier n'a donné le signal sur cette graine |
| Annonce d'un événement de vague | Vu avec défauts (D3, D5) : anneau, brèche, compte à rebours, message |
| Vague déclenchée | Vu avec défaut (D1) |
| Ordres : régime libre, sanction, imposé | Vu : panneau, touches 1 et X, refus consigné, ordre imposé à un seul bouton. Touche 2 non essayée |
| Purge | Bandeau et rappels vus (partie assistée) ; **l'onde à 30:45 n'est pas vue**, seul son bilan l'est |
| Montages | **Non vu à l'écran** ; lu dans le journal du moteur seulement |
| PNJ | Vu après contact, avec défaut (D4). Mort du PNJ, prime de sauvetage et silhouette avant contact non vues |
| « Après » : lancement, départ de la sortie 4, bilan final | Vu avec défauts (D2, D7). La baie d'hypersommeil n'a pas été visitée |
| Accueil | Vu : lien de la campagne « Après », quatre cartes fermées. Cartes sans fin : six liens lus dans la page, capture non regardée |

Défauts relevés (aucun bloquant) :

- **D1** : l'effectif posé est très inférieur à la règle. Relevé : 5 contacts en Recrue à 6:00 ; 6 au lieu de 20 en Vétéran à 22:00 avec 173 ennemis présents ; 1 au lieu de 15 à 28:00 avec 259 présents. Cause lue dans le code : chaque pose exige une case libre et de la place sous le plafond d'ennemis. En fin de partie l'événement annoncé ne se voit plus. Non corrigé.
- **D2** : Échap sur l'écran de lancement « Après » ouvrait la pause par-dessus et bloquait le bouton. Corrigé le 12 décembre, non revu à l'écran.
- **D3** : le libellé de la ruée est recouvert par les ennemis et ses flèches passent sous le journal. Non corrigé.
- **D4** : la jauge de vie du PNJ ne se distingue pas. Non corrigé.
- **D5** : le message dit « Détecteur » quand le cadran affiche qu'aucun détecteur n'est porté. Non corrigé.
- **D6** : accord (« 1 parasites »). Corrigé le 12 décembre.
- **D7** : au bilan final l'équipe est listée deux fois, avec deux libellés pour un même équipier. Non corrigé.
- **D8** : accueil, titres coupés sur quatre ou cinq lignes dans la colonne Cartographie. Non corrigé.
- **D9** : le refus est numéroté 3 alors que la règle parle des touches 1, 2 et X. Non corrigé.

## 8. Correctifs des défauts du chapitre 178 (12 décembre 2026)

Codés et testés hors navigateur ; **aucun n'a été revu à l'écran**.

- **Casiers** : ouverts au contact (décision 55), l'ouverture par projectile est gardée.
- **Contrat verrouillé** : le message nomme le contrat demandé, sa condition, et dit qu'Extraction est proposé à la place.
- **Cartes fermées** : bandeau « Simulation · lieu », flèche BLOCKOUT vers la balise puis vers l'extraction (pas de flèche pendant le combat contre le chef).
- **Carte sans fin** : titre « Sans fin : lieu ».
- **Ordres en vigueur** : encart en haut à droite, jusqu'à quatre ordres. Position choisie sans l'avoir vue ; un chevauchement est possible.
- **Archétypes** : une ligne indique les opérateurs liés à une autre arme.
- **Couteau** : arc de coup bref.
- **Campagne « Après »** : note hors sujet retirée de la pause ; mode de mort et difficulté dans le bandeau de terrain.

## 9. Second lot de mécaniques de genre (12 décembre 2026)

Registre `data/gameplay-genre2.v143.json`. Activation explicite par la vue : sans elle, les parties de référence sont inchangées (comparaison sur 600 pas). Contrats admis : Hadley et Survies de film, hors défi quotidien. Valeurs PROVISOIRES, visuel BLOCKOUT, **rien vu en navigateur**.

- **Survie de quinze minutes** : la chronologie de 30 minutes jouée à une horloge de direction doublée (chef à 12:00, extraction à 12:30, purge à 15:00, onde à 15:45 en Vétéran et Cauchemar). Choix au déploiement ou par l'adresse. Bilan à part : crédits versés, mais ni meilleur score, ni déblocage, ni progression.
- **Lieux nommés** : deux ou trois par carte parmi armurerie (+1 rang d'arme), infirmerie (soin complet), atelier (+1 rang de passif), posés par un générateur dérivé de la graine. Ce sont des emplacements, pas des salles dessinées.
- **Largage de réquisition** : une fois par partie, près du relais, touche L ; 40 crédits de la partie ; arrivée annoncée après 20 s ; choix de trois améliorations.
- **Carte retournée** : non codée.

Limites : en Survie courte, élites et chef gardent leurs points de vie de 30 minutes ; événements et ordres gardent leurs minutes, donc une partie n'arrive pas ; le guide et le libellé de phase lisent l'horloge réelle ; « Rejouer » suit le réglage courant. Le largage ne demande pas un relais activé et réutilise le panneau de montée de niveau, dont les boutons Renouveler, Passer et Écarter n'ont pas été vérifiés dans ce cas.

## 10. Correctifs des défauts du §7 (13 décembre 2026)

Codés et testés hors navigateur ; **aucun n'a été revu à l'écran**.

| Défaut | Cause | État |
| --- | --- | --- |
| D1, effectif des vagues | deux causes : la recherche de case (cinq points par contact, sans repli) et le plafond de 260 ennemis | recherche corrigée par un repli en anneaux, jamais à moins de 170 px du joueur (valeurs provisoires, `VAGUES_REPLI_V144`). Mesure sur carte vide à 22:00 : encerclement 70 → 92 % de l'effectif sur l'ancien plan, 86 → 98 % en quartiers. **Le plafond n'est pas changé** : à 259 présents la vague reste à 0 ou 1 contact |
| D3, libellé de la ruée | dessiné avant les ennemis, donc sous la foule | partiel ici ; terminé au §11 |
| D5, « Détecteur » | chaîne fixe sans lien avec l'équipement | l'annonce commence par « Alerte : » (mot **à confirmer**) |
| D9, refus numéroté 3 | le refus prenait le rang suivant les ordres, et tout chiffre le cliquait | le refus s'affiche « X · Refuser » ; les chiffres ne choisissent que des ordres |
| D4, D7, D8 | non cherchées | traités au §11 |

## 11. Fin des défauts D3, D4, D7, D8 (décision 68, 13 décembre 2026)

| Défaut | Cause | Correctif | État |
| --- | --- | --- | --- |
| D3, libellé de la ruée | `dessinerVaguesV143` est dessiné en coordonnées du monde, avant la boucle des ennemis | la passe du monde ne garde que le marquage au sol (anneau, arc de brèche, ligne d'arrivée) ; une passe d'écran `dessinerVaguesEcranV143` dessine les libellés RUÉE, ENCERCLEMENT et BRÈCHE sur plaque, et les flèches, après les ennemis. Elle est greffée à la fin de `dessinerTerrainEcran` (`terrain-v144.mjs`), donc **sans ligne de plus dans `view.mjs`**. Les plaques évitent le HUD et le journal (`ZONES_VAGUE`, valeurs provisoires) ; une flèche qui y tomberait est omise. Silence radio : toujours ni libellé ni direction | **vu à l'écran** (capture assistée, Hadley, une soixantaine d'ennemis autour du pilote) : RUÉE et ENCERCLEMENT lisibles au-dessus de la foule. Les flèches d'une ruée venue du nord tombent dans la bande du HUD et sont omises ; la plaque BRÈCHE NORD touche presque la plaque de quartier |
| D4, jauge du PNJ | jauge de 18 × 3 px, gris foncé, deux couleurs proches | jauge de 34 × 5 px sur fond noir à liseré clair, vert, ambre, rouge (seuils 1/3 et 2/3), `LOT3_PNJ_JAUGE` (provisoire), fonction pure `jaugePnj` | corrigé et testé, **non revu** |
| D7, équipe listée deux fois | le bilan final remplissait la liste de la sortie et y ajoutait celle de fin de campagne | au bilan final, la liste de la sortie et son titre sont masqués ; le bilan d'une sortie ordinaire ne change pas | corrigé et testé, **non revu** |
| D8, titres coupés | titre et précision partagent une rangée flex sans retour à la ligne | `flex-wrap`, base de 22ch pour le titre et de 26ch pour la précision (styles communs de l'accueil) | **vu** : titres sur 1 à 3 lignes au lieu de 4 ou 5 ; la précision reste haute à droite (3 à 5 lignes). Amélioré, pas idéal |

Tests : `correctifs-v144k.test.mjs` (5 tests) et un test du bilan dans `campagne-apres-panel.test.mjs`. Suite complète : 1 680 tests, 77 validateurs, aucun échec. Aucune partie de référence déterministe n'a bougé ; `core.mjs` et `view.mjs` ne sont pas modifiés.

## 12. Survie courte, carte retournée, panneau du largage (15 décembre 2026)

Lève les limites du §9. Codé et testé hors navigateur ; valeurs PROVISOIRES.

- **Survie de quinze minutes** : les points de vie suivaient déjà l'horloge de direction. Désormais les événements, les ordres, le guide et le libellé de phase la lisent aussi, avec des comptes à rebours en temps réel ; le titre de la partie annonce « (15 min) ». Équilibrage non mesuré.
- **Carte retournée** (`prototype/carte-retournee-v144.mjs`, registre `data/gameplay-retournee.v144.json`) : après une Survie de Hadley ou du Derelict, hors défi quotidien, le bouton du bilan « Relancer ce lieu, retourné » ou `&retournee=1` relance le même contrat avec la même graine, la directive existante « panne » (pénombre) et une alerte de départ relevée d'un niveau (plafond 5). Seul chiffre nouveau : ce +1. Effets repris de l'alerte existante : PV des nouveaux contacts, et aussi plus d'apparitions, d'XP et de crédits. Bilan à part : crédits seulement. Le registre v1.43, verrouillé, dit encore « non codée ».
- **Panneau du largage** (`prototype/largage-panneau-v144.mjs`) : titre propre ; Renouveler, Passer et Écarter masqués ; R, X et B refusés. Clavier vérifié en navigateur ; manette par le code seulement. Le largage demande toujours d'être à portée du relais (48), activé ou non.

À confirmer : la carte retournée (panne et alerte +1) et ses effets annexes ; l'exigence du relais pour le largage ; l'équilibrage de la Survie courte.
