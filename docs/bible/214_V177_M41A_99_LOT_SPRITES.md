# 214 — M41A à 99 coups et lot de sprites prêt à lancer (V1.77)

Statut : M41A **INTEGRATED**, testé, mesuré par bot, pas encore joué par une personne. Lot de sprites **préparé, non généré** : aucun appel payant.

## M41A : 99 coups (décision 73, propriétaire, 23 décembre 2026)

La fiche de l'arme donne 99 coups, souvent chargés à 95 pour éviter l'enrayage : [IMFDb](https://www.imfdb.org/wiki/M41_Pulse_Rifle), qui cite le *Colonial Marines Technical Manual*, et [Weyland-Yutani Wiki](https://weyland.fandom.com/wiki/Pulse_Rifle). Sources secondaires, manuel non consulté. Le jeu retient 99.

| Réglage | Chargeur | Cadence | Recharge | Survie médiane du bot | Survie moyenne |
|---|---|---|---|---|---|
| Avant | 30 | 14 ticks | 1,5 s | 340 s | 342 s |
| **Retenu** | **99** | **14 ticks** | **2,5 s** | **340 s** | **318 s** |
| Écarté | 99 | 14 ticks | 3 s | 338 s | 307 s |
| Écarté | 99 | 14 ticks | 3,5 s | 339 s | 318 s |

Mesure : bot vulnérable, Survie de Hadley, 52 graines communes. L'écart moyen du réglage retenu est de −24 s ± 47 s : non significatif. Une recharge de 5 s, qui égalait les dégâts soutenus, faisait tomber la médiane de 339 à 186 s sur 40 graines : un long silence coûte plus que les dégâts perdus. Partie de référence du Sulaco : 132 éliminations en 168 s, contre 131 en 171 s.

- Une ancienne partie enregistrée se relit : 10 coups sur 30 deviennent 33 sur 99.
- Le passif « chargeur tactique » ajoute toujours 1 ou 2 coups : sur 99, il ne vaut presque plus rien pour le M41A. À revoir si le propriétaire le souhaite.
- Le M41A MK2 et les autres fusils ne changent pas.

## Lot de sprites

`scripts/lot_sprites_v177.py` et `data/lot-sprites.v177.json` : 35 vues de trois quarts pour 20 sujets, tirées des sprites de dessus **déjà dans le jeu**. Aucune photo ni image de film en entrée.

1. Devis, sans rien dépenser : `python3 scripts/lot_sprites_v177.py`
2. Un premier essai payant : `… generer DOSSIER --max 1 --payer`, à regarder avant de continuer
3. Le reste : `… generer DOSSIER --max 34 --payer`
4. Import dans le jeu : `… importer DOSSIER`, puis revue de chaque sprite en jeu

Devis : environ 0,07 $ par image, 2,40 $ le lot, prévoir 4 $ avec les reprises. Sortie : jetons relevés sur les lots v1.70 et v1.71. Entrée : estimation. Tarif de sources secondaires (30 $ le million de jetons image en sortie, 8 $ en entrée), à vérifier sur la page d'OpenAI le jour venu : [Economize](https://www.economize.cloud/resources/open-ai/pricing/gpt-image-2/), [forum OpenAI](https://community.openai.com/t/gpt-image-2-output-pricing-calculator-online-and-in-your-code/1382699/3).

Il faut aussi une clé pour `api.openai.com` sur l'environnement : elle n'y figure pas au 23 décembre 2026.

**Ce que des crédits ne débloquent pas.** 47 sujets du manque ont déjà été refusés, pour une vue au moins, par le filtre de sécurité du service, ou partagent le modèle d'un sujet refusé : Big Chap, Ingénieur, Reine clonée, Crusher, Boiler, Rôdeur, Prétorien, et les armes de film sans image. L'outil les liste et ne les envoie jamais ; les invites ne sont pas reformulées pour passer. Un refus n'est pas toujours définitif : Newborn, Deacon et Burster, refusés d'abord (v1.45), ont été acceptés dans un lot suivant. Reproposer ces 47 sujets reste une décision du propriétaire, à prendre avec OpenAI et ses autorisations ; l'autre voie est un artiste.

L'appel réel (`images/edits` avec image d'entrée) n'a pas été essayé. Le détourage, l'ancre, l'échelle et le choix du flanc sont vérifiés sur images factices par `scripts/validate_lot_sprites_v177.py`.

## Dessins par code, en attendant

- Tenues alignées sur les sprites de dessus du jeu : armures blanches Weyland-Yutani, David blond en cape, chemise bleue de Rook, pioche de l'adepte, synthétiques de combat blancs, clone raté à quatre pattes. La v1.76 les avait dessinés de mémoire.
- Lumière venue du haut, ombre du bas et grain, calculés une fois par pose. Vu en planche fixe.
