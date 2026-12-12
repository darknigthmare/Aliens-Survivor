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

Point à trancher : l'onde part à 30:45 après une annonce à 30:00, ce qui laisse aboutir une extraction engagée à l'annonce. L'autre lecture serait une onde à 30:00 précises.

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

1. Voir tout ce chapitre dans un navigateur et le régler en jeu.
2. Lever le plafond des réglages d'armurier en mode sans fin (décision 52) : **non codé, bloqué**. Un essai a été retiré : la preuve verrouillée de la v1.31 établit que le contrat Infini est plafonné et propose des munitions une fois le plafond atteint. Le lever demande l'accord du propriétaire pour régénérer cette preuve.
3. Message clair quand une adresse est verrouillée (décision 42), non codé.
4. Faire viser les casiers, ou les rendre sensibles aux zones.
5. Afficher les ordres en vigueur à l'écran ; manette pour le panneau.
6. Coder les PNJ de service et ambigus restants.
