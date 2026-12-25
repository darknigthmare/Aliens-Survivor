# 33 — Équilibrage, accessibilité et plateformes

**Statut :** complété en v1.42 (12 décembre 2026) à partir du code v1.41. Les colonnes « État réel » décrivent ce qui existe dans `prototype/` ; les colonnes « Cible » restent des intentions, non réalisées. Aucun élément n'est certifié par playtest ni par revue visuelle.

Chapitres de rattachement : [11](11_SYSTEMES_EQUILIBRAGE.md) et [16](16_UI_AUDIO_ACCESSIBILITE.md).

## 1. Difficultés

Quatre niveaux existent (`difficulty.mjs`). Ce sont des règles originales du jeu.

| Niveau | Apparitions | Contacts spéciaux | Élites | Embuscades | Bonus permanents | Score |
| --- | --- | --- | --- | --- | --- | --- |
| Recrue | −20 % | ×0,6 | Un jalon sur deux | ×0,5 | Entiers | ×0,75 |
| Colonial Marine | Référence | ×1 | Standard | ×1 | Entiers | ×1 |
| Vétéran | +15 % | ×1,2 | Une élite intercalaire sur deux intervalles | ×1,25 | Entiers | ×1,25 |
| Cauchemar | +30 % | ×1,45 | Élites intercalaires partout | ×1,5 | Divisés par deux | ×1,5 |

- La difficulté change le budget et la composition, jamais la lisibilité d'une attaque annoncée.
- Elle s'applique aux Survies, aux Opérations et aux Survies de film. Depuis la v1.42, la campagne a sa propre table : la difficulté se choisit au lancement avec le mode de mort, fixe le plafond et la cadence de la horde, et ne change plus ensuite ([177 §2](177_V142_CODE_LORE_CAMPAGNE.md)).
- Aucun contenu narratif n'est réservé à une difficulté.

## 2. Mesures d'équilibrage

| Mesure | État réel v1.41 |
| --- | --- |
| Statistiques de partie (survie, dégâts, réussite) | Présentes (`survival-report.mjs`, `operation-stats.mjs`, `success-stats.mjs`) |
| Partie complète simulée par héros | Présente en test |
| Diversité des builds, offres mortes | Non mesurées |
| Playtest humain consigné | Aucun |

Cibles provisoires : trois builds viables par difficulté, aucune offre inutile, aucun moment sans choix viable.

## 3. Accessibilité

| Réglage | État réel v1.41 | Cible |
| --- | --- | --- |
| Effets réduits | Réglage du jeu, et respect du réglage système | Couvre tout flash et tout tremblement |
| Volume | Réglage général | Bus séparés : musique, effets, radio |
| Voix radio | Activable ; légende écrite de la radio en expédition | Sous-titres partout |
| Commandes | Clavier, souris, manette, boutons tactiles | Remappage complet |
| Taille du texte, contraste, daltonisme | Absents | À ajouter |
| Vitesse de jeu, aide à la visée, niveau de gore | Absents | Assistances indépendantes, sans pénalité |
| Pause | Présente | Inchangé |

## 4. Plateformes

| Sujet | État réel v1.41 | Cible |
| --- | --- | --- |
| Support | Navigateur de bureau | PC d'abord ; mobile en paysage ensuite |
| Plein écran | Présent (`display-mode.mjs`) | Écran large contrôlé |
| Tactile | Boutons à l'écran en combat et en expédition | Disposition réglable |
| Hors ligne | Parties locales, sauvegarde dans le navigateur ; pas d'installation hors ligne | Jeu installable, sauvegarde exportable |
| Mesure sur mobile | Aucune | 30 images par seconde |
| Coopération, classements | Absents | Hors priorité |

## 5. Tests attendus

Fatigue visuelle, daltonisme, son coupé, perte de focus de la fenêtre, reprise après interruption, mémoire faible, batterie.
