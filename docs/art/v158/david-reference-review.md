# David — contrôle de références V158

## Décision

**Différé pour manque de références ; aucune génération.** L’identité est bien `fr_david`, `C17`, David dans *Alien: Covenant* (2017). Le dépôt reste inchangé pour ce sujet. Le futur fichier demandé reste `assets/enemies/individual_v158/fr_david__three_quarter_east.png`, sans création de fichier vide.

L’audit de refus autorise la recherche : aucun David dans les 12 journaux locaux V146–V157 ni dans le snapshot central v10 du 5 décembre 2026 (15 sujets bloqués). V154 avait différé la même pose pour manque de référence, sans appel au générateur. L’absence de refus ne comble pas ce manque.

## Constat visuel

Le dorsal V145 a été inspecté : cape taupe brune à plis, cheveux blonds courts, vêtement sombre dessous et bottes sombres. Son statut est `GENERATED_REVIEW_PENDING` ; ses détails ne constituent pas une preuve de costume du film.

| Image inspectée | Résultat pour la pose demandée |
| --- | --- |
| david_framestore_cloak.jpg | David de dos, cape et capuche dans la salle des têtes. Une table masque la moitié inférieure. Le devant, la fermeture, le visage, les cheveux et les pieds ne sont pas visibles. |
| david_studio.jpeg | Gros plan du David aux cheveux courts et avec pansements dans la phase de déguisement final. Aucune cape ni jambe visible. Ne pas assembler ce visage avec la cape antérieure comme une tenue unique attestée. |
| abc-promo.jpg | Fassbender en tunique technique bleue/sombre à capuche, lampe tenue devant lui. Cette tenue ne correspond pas à la cape grossière du sujet recherché. Le contexte de la séquence de lampe est attribué à Walter par la décomposition de bande-annonce AVPGalaxy ; aucune assimilation à David en cape. |
| wbur-scene-2.jpg | Silhouettes de membres armés de l’équipage dans les herbes face à une lumière orangée. Aucun David identifiable en cape ; aucune preuve de sa tenue. |
| wbur-scene-4.jpg | Rangée de capsules du vaisseau, aucun personnage visible en pied. Aucune preuve du costume de David. |

Les trois nouvelles images ont été téléchargées publiquement avec HTTP 200. Les deux photos déjà accessibles en V154 ont été réinspectées à partir des octets originaux conservés. Les dimensions, SHA-256, URL d’origine et décisions d’exclusion figurent dans [david-reference-review.json](david-reference-review.json).

## Variantes exclues

Le [lot Propstore Hat and Jacket](https://propstoreauction.com/lot-details/index/catalog/456/lot/172257/456-David-s-Michael-Fassbender-Hat-and-Jacket-ALIEN-COVENANT-2017) concerne explicitement le déguisement final de David en Walter. Il ne prouve pas la cape. Le [lot Engineer Cloaks](https://propstoreauction.com/lot-details/index/catalog/361/lot/106572/Lot-35-ALIEN-COVENANT-2017-Engineer-Cloaks) n’attribue aucune cape à David : il ne permet pas de choisir arbitrairement sa fermeture ou son tombé.

Les médias WeylandUplink, AVPGalaxy et Medium refusés HTTP 403 en V154 n’ont pas été relancés. Le média MPC vide en V154 n’a pas été relancé non plus. Le repérage textuel ne vaut pas inspection de leurs photos.

## Éléments nécessaires pour reprendre

- Vue nette et inspectable de David en cape montrant l’ouverture ou fermeture frontale, le col et le visage dans la même phase du film.
- Vue de la cape entière, de son ourlet et du vêtement inférieur, des jambes et des pieds ; ne pas supposer des bottes à partir du sprite généré V145.
- Confirmation photographique de la longueur et de la couleur des cheveux pour cette tenue sans mélanger le déguisement final de David en Walter.

Les 35° de caméra, le plein corps et la face est resteraient une reconstruction de jeu, même avec ces références. Aucun miroir, changement d’identité, prompt soumis, image produite, réglage d’ancrage ou affirmation de fidélité 1:1 n’est enregistré.

## Preuves

- [david-reference-review.json](david-reference-review.json) : décision structurée, références inspectées, hashes et champs de génération explicitement vides.
- [david-refusal-audit.json](david-refusal-audit.json) : empreintes des journaux locaux et du snapshot central.
- Les récupérations de presse, leurs URL et leurs empreintes sont consignées dans le rapport structuré.
- Les photos sources et pages HTML ont été inspectées localement ; elles ne sont pas redistribuées dans le dépôt.
