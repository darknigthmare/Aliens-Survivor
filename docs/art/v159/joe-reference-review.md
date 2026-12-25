# V159 — Revue du Working Joe en combinaison de protection

**Décision : différé pour manque de référence complète. Aucun appel de génération.**

Le sujet est `fr_joe_hazard`, variante industrielle de *Alien: Isolation* (2014, G14), distincte du Joe standard et de la version *Fireteam Elite*. L’audit retrouve 58 sujets localement refusés et 15 dossiers centraux avec recoupements ; ce sujet et ses désignations Hazard/Hazmat/Industrial/Apollo/Reactor ne figurent pas dans ces listes. Aucun nouvel essai du générateur ni contournement de refus. Le [journal des refus](joe-refusal-audit.json) conserve le recoupement utilisé.

## Images effectivement vues

| Origine | Images | Ce qu’elles permettent de constater | Limite |
| --- | ---: | --- | --- |
| Site officiel Sega japonais, concepts de personnages | 4 | Tenues de personnages, variantes conceptuelles et costumes spatiaux | Pas de costume final Hazard Joe |
| Vandal, consultation d’Apollo, chapitre 13 | 4 | Plans, consoles, ventilation, masque à gaz | Pas de corps d’androïde lisible |
| Vandal, réacteur, chapitre 14 | 4 | Plans et scènes de réacteur ; silhouette lointaine dans des effets électriques | Gants, jambes et chaussures illisibles |
| RENOTE, capture de jeu republiée | 1 | Visage pâle, capuche orange avec bord noir, fermeture centrale, épaules grises, marquage SEEGSON à droite du porteur et raccord circulaire à gauche | Buste seulement, décharge électrique et outil au premier plan ; auteur et timecode non identifiés |

Les 13 fichiers ont été inspectés sans transformation. Leurs URLs, dimensions, tailles et SHA256 figurent dans [joe-reference-review.json](joe-reference-review.json). Ils restent des références temporaires ; aucune photographie ou capture protégée n’est proposée à la redistribution dans le dépôt.

## Écart du dorsal historique

Le [PNG V145](../../../assets/characters/individual_v145/fr_joe_hazard.png) a été vu et conservé à l’identique. Sa couronne crânienne est dégagée et son dos comporte des sangles et une poche. La nouvelle vue partielle montre une capuche enveloppante au niveau de la couronne ; les éléments dorsaux ne sont pas corroborés. Cette divergence est enregistrée, sans qualifier la capture secondaire de preuve de toutes les faces et sans transformer le vieux PNG en nouvelle référence primaire.

## Ce qui manque avant la génération

Une capture primaire du modèle publié, corps entier et tenue lisible, puis une vue latérale ou oblique permettant de contrôler les manches, gants, bas de combinaison et bottes. Le dos et le volume de la capuche doivent aussi être documentés. Une pose trois quarts à 35° ne doit pas servir à inventer ces éléments à partir du Joe standard.

## Accès et limites

Le portfolio Jack Perry était déjà refusé en V152. Le résultat de recherche actuel ne fournit que l’attribution et la page ouverte une enveloppe de connexion ; aucun téléchargement alternatif de ses images n’a été tenté. JV et Gamepressure renvoient HTTP403 ; aucune autre route n’a été utilisée après ces refus. Le candidat Steam est marqué retiré par sa page ; aucune image n’a été téléchargée. Une capture 4K de PC Gamer n’a pas fini son transfert et n’a été ni enregistrée ni inspectée. Les accès historiques Xenopedia/SuperSoluce n’ont pas été relancés.

## Jeu actuel

Le registre conserve l’archétype local `brute`, rayon 11, 95 PV, vitesse 54 et dégâts de contact 16. Le code indique expressément que la résistance aux étourdissements de la variante d’origine n’est pas implémentée. Ce travail de références ne modifie aucun comportement, route, sprite ou test.
