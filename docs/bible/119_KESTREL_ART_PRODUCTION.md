# 119 — KESTREL-9 : file de production des sprites originaux v0.89

**30 novembre 2026.** Ce chapitre poursuit [v0.88 — 20 rôles avec comportement de prototype](118_KESTREL_ALL_ORIGINAL_ROLES_PROTOTYPED.md). La **source canonique de recherche** est [alien_base](https://github.com/darknigthmare/alien_base) et le jeu conserve une **copie identique du manifeste** de production.

## Ce qui a réellement été ajouté

- [Manifeste KESTREL v0.89](../../data/kestrel-sprite-production-v89.json) : identités exactes des **20 rôles originaux**, six morphologies décrites en v80 + quatorze en v83, anatomie, contre-jeu, directions, états d'animation, membres, appendices et effets à séparer.
- [Exporteur de tâches](../../scripts/export_kestrel_sprite_workorders_v89.py) : produit **des données de tâches**, et non des images. Chaque ligne prépare une association potentielle entre une créature, une direction, un état et une pièce mobile ; chaque pièce de décor est rattachée à un emplacement.
- [Validateur](../../scripts/validate_kestrel_art_v89.py) : vérifie que le fichier est exactement le blob central, qu'il couvre les 20 identifiants du roster et leurs 20 tâches artistiques existantes, préserve les 125 tâches historiques et ne prétend à aucune image achevée.

## Mesures : ce que représentent les nombres

| Indicateur | Valeur | Interprétation |
| --- | ---: | --- |
| Rôles originaux KESTREL | **20** | 20 comportements partiellement jouables, **aucune animation finie certifiée** |
| Directions par personnage | **8** | Orientation de travail ; vues et proportions attendent validation |
| Cases de turnaround | **160** | 20 × 8, pas 160 exports disponibles |
| Cases direction × animation | **2 016** | États planifiés, pas nombre de frames |
| Cases conditionnelles créature × animation × direction × partie | **15 456** | Possibilités de production/QA ; plusieurs pièces seront non applicables à certains états |
| Familles d'assets de décor | **9** | Eau, vapeur, chaleur, fret, évents, tunnels, échafaudages, rails, trappe |
| Emplacements de décor | **20** | Géométrie technique déjà existante, visuels finaux absents |
| Cases conditionnelles de décor | **99** | Pièces/variantes à vérifier par emplacement |
| **Cases de travail totales** | **15 555** | Enregistrements potentiels, **pas** 15 555 PNG produits |
| PNG finaux / vues approuvées | **0 / 0** | Aucun élément de ces lots homologué 1:1 |

La différence est essentielle : **une case de travail n'est ni une frame décidée ni une image livrée**. Avant rendu, il faut sélectionner les parties pertinentes par pose, approuver le nombre de frames, attribuer le chemin et valider provenance/droits.

## Contrat de découpage

Chaque asset produit doit être décomposé selon : `personnage / direction / animation / partie / frame`, alpha transparent, ombre et FX indépendants. Convention de chemin :

```text
assets/original/kestrel9/<role>/<direction>/<animation>/<part>_<frame_000>.png
assets/original/kestrel9/environment/<family>/<site_XX>/<part>_<frame_000>.png
```

**Important :** ces chemins sont des **modèles de nommage**, pas des fichiers existants. Un sprite définitif ne doit jamais être remplacé par une planche de contact de QA, un render d'un personnage d'un autre jeu ou un dessin d'angle hors champ présenté comme certifié.

## Séquence proposée pour la prochaine passe graphique

1. **Contrôle anatomique des 6 formes v80 :** Maçon de résine, Coureur saumâtre, Veilleur d'ovomorphes, Rempart des scories, Plieur de gaines et Réservoir corrosif. Stabiliser gabarit, taille écran et animation d'attaque.
2. **Contrôle des 14 rôles v83 :** préserver leurs différences de posture et la lisibilité à huit directions, sans requalifier un rôle en caste biologique officielle.
3. **VFX atomiques :** acide, glandes, résine, débris, poussières, ailes ou appendices uniquement lorsqu'ils sont justifiés par le design ; éléments du décor à collision séparés des images.
4. **Intégration et playtest :** associer chaque animation à la bonne IA du prototype et valider silhouettes, timing, hitboxes, échelle et couleurs. Les tests Node ne remplacent pas un test navigateur/jeu complet.
5. **Certification :** vérification du copyright, comparaison des modèles approuvés et validation QA avant toute annonce de sprite 1:1 final.

La fidélité à l'univers concerne ici **des créations originales du fan-game**, contrairement aux candidats officiels figurant dans les registres v81-v83, qui demandent un contrôle spécifique du média, de la version et des droits.

## Commandes de travail

```sh
python3 scripts/validate_kestrel_art_v89.py
python3 scripts/export_kestrel_sprite_workorders_v89.py --summary
python3 scripts/export_kestrel_sprite_workorders_v89.py --csv > /tmp/kestrel-v89.csv
# Éviter la sortie complète à l'écran : elle peut être volumineuse.
```

**Production finale :** 0 PNG, 0 vue certifiée et 0 art commercial tiers réutilisé. Les **125 tâches historiques** et les **20 personnages jouables en debug** demeurent inchangés par cet ajout.
