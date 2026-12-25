# 29 — Biomes, props et simulation environnementale

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitre de rattachement : [10 — Niveaux et missions](10_STAGES_MISSIONS.md).

## 1. Biomes

Un biome appartient à une œuvre et à une époque ([06](06_CANON.md)). Il ne se mélange pas à un autre hors des Archives et des simulations.

| Biome | Œuvre | État réel v1.41 |
| --- | --- | --- |
| Colonie : habitat, administration, Medlab, Opérations | F86 | Monde de Hadley, contrats de combat |
| Processeur atmosphérique et ruche | F86 | Monde de Hadley, Opération de la Reine |
| Surface rocheuse sous tempête | F86 | Extérieur de Hadley, météo (`world-atmosphere.mjs`) |
| Remorqueur spatial | F79 | Monde du Nostromo |
| Prison et fonderie | F92 | Monde de Fiorina 161 |
| Vaisseau militaire de recherche | F97 | Monde de l'Auriga, Route de la Betty |
| Vallée, épave et cité | P12, C17 | Monde de Planète 4 et monde de *Prometheus* |
| Station commerciale | G14 | Monde de Sévastopol |
| Station de recherche abandonnée | F24 | Monde de la Renaissance |
| Forêt extraterrestre originale | ORI | Non réalisée |

Chaque biome cible une palette, des matériaux, une lumière, une ambiance sonore, un danger propre et une liste de modules compatibles. Seuls la lumière et le danger sont partiellement en place.

## 2. Props

| Famille | Exemples | État réel v1.41 |
| --- | --- | --- |
| Fonctionnels | Portes, terminal, générateur, poste de soins, caisses | Présents ; portes sous pression des ennemis (`door-pressure.mjs`) |
| Réseau | Cellules électriques, chaleur, pression, fuites | Présent à Hadley (`world-grid.mjs`) |
| Chantier | Treuil, berceaux, Power Loader | Présent en campagne (`world-works.mjs`) |
| Décor | Mobilier, câbles, casiers, signalétique, résine, débris | Dessins partiels, sans état |
| Destructibles | Props marqués | Non réalisé |

Règles :

- Collision, occlusion, interaction et dessin sont quatre données séparées.
- États possibles : intact, actif, en panne, détruit, réparé. Un prop ne déclare que ceux qu'il utilise.
- Pas de destruction des ancres fixes d'un lieu de film.

## 3. Simulation environnementale

| Système | État réel v1.41 | Règle |
| --- | --- | --- |
| Électricité par secteur | Réseau de Hadley, phases et réserves | Une panne change l'éclairage et les portes prévues, jamais une issue sans solution |
| Chaleur et fuites | Rayons de feu et de fuite calculés par cellule | Danger signalé, zone bornée |
| Acide | Flaques au sol (`acid.mjs`) | Dégât de zone lisible ; pas de percement de pont |
| Obscurité | Pénombre et lampe d'épaule (`deck-light.mjs`), directive Panne | La menace reste visible au radar |
| Météo | Tempête de Hadley, version réduite si les effets sont réduits | Décorative, sans effet caché sur le tir |
| Persistance | États gardés dans la sauvegarde d'expédition | À étendre aux contrats de combat |

## 4. Tests attendus

Porte sans courant franchissable par un autre chemin ; acide sur un prop ; éclairage réduit avec radar lisible ; sortie accessible après chaque panne ; même état après sauvegarde et reprise.
