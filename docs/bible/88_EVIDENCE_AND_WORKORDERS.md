# 88 — Audit groupé : preuves directes et ordres de production

Base 6a6d71656b36ae440ace14a062e6260bf2f5afa3. 158 lignes de vérification, de complément ou de requalification dans 8 registres. Ce nombre inclut des références déjà recensées et n'est pas un décompte de nouvelles identités.

- [concepts : 13 lignes](../../data/franchise/references/evidence-concepts-v58.json)
- [multiplayer : 65 lignes](../../data/franchise/references/evidence-multiplayer-v58.json)
- [retro : 23 lignes](../../data/franchise/references/evidence-retro-v58.json)
- [collectibles : 20 lignes](../../data/franchise/references/evidence-collectibles-v58.json)
- [comics : 18 lignes](../../data/franchise/references/evidence-comics-v58.json)
- [novels : 8 lignes](../../data/franchise/references/evidence-novels-v58.json)
- [audio : 5 lignes](../../data/franchise/references/evidence-audio-v58.json)
- [tabletop : 6 lignes](../../data/franchise/references/evidence-tabletop-v58.json)

## Références exactes
Les vingt planches Alien 3 Game Boy / Mega Drive ont été localisées : quinze pages individuelles ouvertes, cinq HTTP 403. Les trois images Game Boy Map Tiles, Prisoners et Inventory Screen ont été réellement examinées; les descriptions d'observation sont dans le [manifeste](../../data/franchise/evidence-batch-v58.json). Ni copie graphique ni droit de réutilisation. Les variantes par port restent distinctes. Le rang Stalker 9 selon AVPGalaxy ne clôt pas la divergence historique avec 7.

## Accès aux sources
Les entretiens de créateurs soutiennent les variantes Romulus, Covenant et Alien 3. Les modules RPG officiels donnent un dénominateur d'objets et de scènes, non un roster intégral. Les contenus payants ne sont pas présumés inspectés. Les illustrations de cartes, les comics, les scènes filmiques et les médias mobiles ne sont pas exhaustivement audités.

## Ordres de production
Le script `python3 scripts/build_production_workorders.py` relie les 125 fiches art aux définitions locales (dont 70 KESTREL-9), puis génère des tâches par type de livrable et pour les 47 compétences/évolutions. Il échoue si les IDs ou catégories divergent. Export CSV via `--csv`. Les états restent MISSING ou UNASSESSED; chaque livrable exige des preuves. Pas de comptage d'un sprite par direction, d'un fichier par tâche, ni d'une estimation de pourcentage global. Les 19 domaines du chapitre 87 restent ouverts et le registre documentaire de franchise n'est pas converti aveuglément en roster jouable. Le moteur et les fichiers graphiques de gameplay ne sont pas livrés par cette passe.

## Prochaines preuves bloquantes
- Noms exacts des skins Reconnaissance, quatre cartes MP Primal Hunt, versions de jeu.
- Comparaison anatomique et multi-angle des concepts et costumes, et images bloquées.
- Références nominatives des ouvrages et comics, scène par scène ou numéro par numéro.
- Versions mobiles et éditions rares, DLC récents, attractions, conventions et crossovers.
- Production des sprites atomiques, audio, gameplay, QA et revue de droits.
