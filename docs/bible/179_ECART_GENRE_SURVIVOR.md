# 179 — Écart avec le genre : mécaniques de survivor-like à adapter

Statut : analyse du 12 décembre 2026. Rien de ce chapitre n'est codé. Il compare notre prototype au jeu de référence du genre, *Vampire Survivors*, pour repérer les mécaniques de genre qui manquent. Seules des mécaniques sont adaptées : aucun nom, personnage, niveau, visuel ou musique de ce jeu n'est repris.

## 1. Niveau de preuve

- **Jeu de référence** : systèmes relevés sur son wiki communautaire (ramassages, statistiques, niveaux, aventures) et dans la presse pour la coopération locale. Les événements de vague, les secrets et le bestiaire sont rappelés de mémoire, non relus.
- **Notre jeu** : état lu dans le code par recherche ciblée, sans partie lancée. « Absent » veut dire « aucune occurrence trouvée dans les fichiers lus ».

## 2. Ce que nous avons déjà

Boucle de 30 minutes avec chef tardif et extraction ; armes automatiques à huit rangs et six emplacements ; passifs ; évolutions par coffre ; renouveler, passer, écarter ; réquisitions permanentes plafonnées ; déblocages ; héros à capacité active ; alerte (équivalent de la malédiction) ; second souffle ; soin au sol ; élites et chef à minute fixe ; modes sans fin ; campagne à sauvegarde distincte.

## 3. Ce qui manque

| Mécanique de genre | Chez nous | Adaptation dans l'univers | Coût | Avis |
| --- | --- | --- | --- | --- |
| Fin de partie létale à 30:00 | Partiel : message de purge et apparitions accélérées, aucune mort garantie | Surchauffe du processeur atmosphérique ou autodestruction : compte à rebours, puis onde létale | Petit | Adapter |
| Objets cassables à butin | Absent : les caisses ne tombent que des éliminations | Casiers, caisses de matériel, distributeurs à ouvrir | Moyen | Adapter |
| Événements de vague annoncés | Partiel : meutes, embuscades de conduit, grappes d'œufs ; ni encerclement ni mur | Encerclement par les conduits, ruée de parasites, annoncés par le détecteur trente secondes avant | Moyen | Adapter |
| Aspiration totale de l'expérience | Partiel : caisse d'aspiration brève | Balise de collecte | Petit | Adapter |
| Nettoyage d'écran | Absent | Passage de mitraillage du vaisseau de largage ou décompression d'un sas, rare et annoncé | Petit à moyen | Adapter |
| Gel du temps | Absent | Fuite cryogénique : fort ralentissement de la meute, pas un gel | Petit | Adapter autrement |
| Modificateurs gagnés en partie | Partiel : directives choisies avant le départ | Ordres spéciaux de la Compagnie reçus par le relais, à double tranchant | Moyen | Adapter |
| Monnaie ramassée au sol | Absent : crédits calculés en fin de partie | Plaques d'identité, enregistreurs de vol, échantillons | Petit | Adapter |
| Objets posés sur la carte | Partiel : trois caches à expérience | Armurerie, râtelier, infirmerie contenant un objet réel | Petit | Adapter |
| Unions de deux armes | Absent | Montages de terrain plausibles, deux ou trois recettes | Moyen | Adapter |
| Partie accélérée | Partiel : contrat court à part | Survie de quinze minutes | Petit | Adapter |
| Dépassement des rangs | Partiel : récompense plafonnée | Réglages d'armurier sans plafond, en mode sans fin seulement | Petit | Adapter, limité |
| Exclure des armes avant la partie | Absent | Manifeste de chargement au briefing | Petit | Plus tard |
| Carte retournée | Absent | Le même lieu après la purge : pénombre, ennemis plus résistants | Moyen | Plus tard |
| Marchand en partie | Absent | Largage de réquisition payant, unique | Moyen | Adapter autrement |
| Objets qui débloquent un système | Partiel : déblocages par succès | Disques de données ou cartes d'accès, trois ou quatre au plus | Moyen | Adapter autrement |
| Coopération locale | Absent, déjà prévue en priorité 2 | Escouade de deux à quatre | Gros | Reporter |
| Chance, avidité | Absent | — | Petit | Ne pas adapter : peu lisible, l'alerte suffit |
| Bonus permanents sans plafond | Absent | — | — | Ne pas adapter : contraire au plafond de puissance |
| Secrets et codes | Absent | — | Petit | Ne pas adapter : risque de clin d'œil hors ton |

## 4. Ordre proposé

1. Objets cassables avec table de butin : la brique qui porte les ramassages.
2. Purge réellement létale à 30:00.
3. Événements de vague annoncés par le détecteur.
4. Balise de collecte.
5. Mitraillage ou décompression, rare.
6. Ordres spéciaux de la Compagnie.
7. Crédits et objets posés sur la carte.
8. Montages de terrain.
9. Survie de quinze minutes.
10. Réglages d'armurier sans plafond, en mode sans fin.

## 5. Risque de ton

Chaque ramassage fort augmente la puissance du joueur, contre la rareté et la peur qui portent l'univers. Règle proposée : un effet fort reste rare, annoncé, et justifié par un matériel ou un lieu de l'univers.

## 6. Décisions du propriétaire (12 décembre 2026)

| Question | Décision |
| --- | --- |
| Mécaniques à adapter d'abord | Les quatre : objets cassables et ramassages, événements de vague annoncés, ordres de la Compagnie, montages de terrain |
| Purge à 30:00 | Selon la difficulté : mort certaine en Vétéran et Cauchemar, pression seulement en dessous |
| Nettoyage d'écran | Une fois par partie, rare et annoncé |
| Ordres de la Compagnie | Ils s'ajoutent aux directives. Trois régimes selon la situation : refusable, refusable avec sanction, imposé |
| Plafond de puissance permanente | Levé en mode sans fin seulement ; intangible ailleurs |
| Prochain lot | Survie et campagne en parallèle |

## 7. Écart relevé en passant

Le commentaire de `prototype/survival.mjs` annonce 0,5 % de caisses par élimination ; la valeur codée est 0,16 %. À corriger d'un côté ou de l'autre.
