# V165 — références des deux ennemis

**Sujets :** `fr_lethe_cultist` (contact, G23) et `fr_wy_pmc` (PMC humain léger, G13). Base de recherche : `607a8c64649855f79eeccdd66ef9d6f4439d8c60`.

## Limite des identités

Le nouveau costume de Lethe à pioche reste réservé au profil `chaser`. Le profil `fr_dd_cultist`, à tirs cinétiques, conserve son fichier et ses vues historiques. Les deux anciens dorsaux partagent un PNG, mais `reuseOf` ne crée pas de partage des nouvelles projections. Toute correction dorsale de Lethe est additive.

## Origine et force des références

| Sujet | Source principale inspectée | Complément | Limite |
|---|---|---|---|
| Lethe | [Raymond Sebastien — portfolio personnel](https://sebray.artstation.com/projects/JvgEP0), concepts humains de Darwin Era | [Guide AvPGalaxy](https://www.avpgalaxy.net/games/aliens-dark-descent/enemies/), modèle entier à pioche | Pas de dos final complet ; origine/timecode du visuel secondaire non retracé |
| PMC W-Y léger | [Galerie PMC Xenopedia](https://avp.fandom.com/wiki/Weyland-Yutani_PMC), captures du jeu de face, profil et jusqu’aux bottes | Feuille de production WY GRUNT avec logos SEGA/Fox/Gearbox/TimeGate, réhébergée | Pas de primaire directement hébergé pour le corps final ; crédit individuel de cette feuille non visible |

Le dossier JSON donne les URLs de chaque image, son SHA-256, son attribution, ce qui a été réellement observé et ce qui reste incertain. Les 17 téléchargements ont été inspectés ; les images tierces ne sont pas ajoutées au dépôt. Le journal de génération précise séparément les pièces effectivement jointes à chaque appel.

## Détails à conserver

- **Lethe :** calot brun, lunettes rondes, T-shirt et pantalon olive, deux ceintures, poche sur la hanche droite anatomique, bande claire sur la cuisse gauche, bottes noires et pioche. Les vues opposées doivent préserver ces côtés physiques.
- **PMC :** casquette claire W-Y sur cagoule noire, écharpe orange, plaques d’armure grises, sangles et poches sombres, manches retroussées et avant-bras nus, arme compacte tenue à droite. Les captures finales priment sur la casquette noire du concept.
- Les silhouettes et petits détails du dos et des semelles sont partiellement reconstruits. Les futurs exports restent `GENERATED_REVIEW_PENDING`, même lorsque leur ancrage et leur intégration technique sont acceptés.

## Références exclues

- `raymond-sebastien-cultist-research05.jpg` : Guardian V01 mutant rejeté, et non Fanatic humain ordinaire.
- `ACMPMC.jpg`, `ACMPMC2.jpg`, `ACMPMC3.jpg` : variantes Brute, Elite et Engineer. Ne pas importer leurs équipements dans le Grunt léger.
- `PMCs1.jpg`, `PMCunmasked.jpg`, `PMCunmasked2.jpg` : bande dessinée ; ces images ne sont pas des captures G13.
- Le Sniper FTE et le survivant générique de Sevastopol restent différés, faute de nouvelles références identifiées suffisantes.

## Historique des refus

Les 25 sources épinglées du screening V164 ont été vérifiées par empreinte. Son journal ajoute neuf sorties réussies et aucun refus. Le snapshot central contrôlé est v10 du 5 décembre 2026 ; aucun rafraîchissement live n’a été effectué dans cette recherche. Aucun refus ne concerne les deux sujets ou leurs alias contrôlés. Les mentions V160 des cultistes sont des reports pour référence manquante, sans tentative. Les refus du synthétique ORI, du xénomorphe G13 `fr_acm_soldier` et des castes xénomorphes G23 restent distincts et ne sont pas réinterprétés.

## Raccordement

Les deux sujets existent dans `mission_salvage` : escouades de faction éligibles après 45 secondes, sous réserve du tirage et des possibilités de placement. Lethe conserve son rayon 9 et le PMC son rayon 10. Les sources G23 et G13 n’impliquent aucune nouvelle mission consacrée à ces jeux.

La preuve native et les tests sont documentés séparément. Une scène Canvas automatisée n’est pas une session de jeu effectuée par un humain.
