# V162 — revue indépendante des premiers candidats ouest

**Les trois sorties ouest initiales sont à corriger avant rétention.** Le problème est la continuité anatomique des côtés, malgré des costumes et une caméra globalement cohérents. Il s’agit d’un rejet artistique de ces candidats, pas d’un refus de l’outil de génération.

## Convention et références

Dans les vues est examinées, le côté proche est le côté droit anatomique. Dans les vues ouest, le côté proche est le gauche. Les accessoires doivent conserver leur côté physique, même si cela les occulte. Comparaison effectuée avec chaque dorsal V145, sa nouvelle vue est V162, l’agent V160 et le modèle de caméra ouest Auriga V159.

## Corrections nécessaires

| Sujet | Défaut établi | Correction ciblée |
|---|---|---|
| Synthétique WY | La main proche gauche tient la poignée/gâchette ; la droite éloignée soutient le garde-main. La crosse est aussi portée côté gauche proche. Cela inverse la prise établie. | Recomposer les deux bras : **main droite éloignée à la gâchette**, crosse à l’épaule droite éloignée, **main gauche proche sous le garde-main**. Conserver l’arme ORI et la direction ouest ; pas de miroir global. |
| Technicien | La poche à outil rouge/clé plate et l’objet jaune de ceinture sont sur la **hanche gauche proche**, alors que les références les placent à droite. | Déplacer ce groupe sur la **hanche droite éloignée**, quitte à l’occulter partiellement ou entièrement. Garder un seul exemplaire de chaque accessoire et le trajet de sangle cohérent. |
| Médecin | La croix de manche est passée sur le **bras gauche proche**. Le dorsal et l’est l’établissent sur le bras droit. | Retirer ce patch du bras proche et le conserver sur le **bras droit éloigné**, seulement dans la mesure où il est visible. Ne pas ajouter une seconde croix pour symétriser le costume. |

### Précisions sur les sangles et les prises

La sangle du technicien passe du côté de l’épaule droite éloignée, ce qui est cohérent avec l’est ; c’est le groupe poche/outils/objet jaune qui se retrouve au mauvais côté. Le pouce proche actionne maintenant la molette avec la main gauche : cette prise à deux mains reste possible, et aucune dominance obligatoire n’est établie pour ce PNJ. Elle peut être harmonisée si la pose doit être strictement identique, mais ne constitue pas un second blocage nécessaire.

Chez le médecin, la sangle part correctement de l’épaule gauche proche vers le côté droit éloigné. Les instruments de poitrine restent à droite. La mince portion olive derrière le tronc ne permet pas de déterminer à elle seule l’attache anatomique de la sacoche ; elle peut correspondre à une sacoche droite occultée. **Je ne conclus donc pas à un second transfert certain de sacoche.** Lors de la correction du patch, préserver la sacoche sur la hanche droite éloignée et son trajet depuis l’épaule gauche, sans agrandir artificiellement sa face pour la rendre visible.

Les tenues, cheveux, gants et objets restent ceux des trois ORI. Aucun transfert de casquette, de zips rouges, d’uniforme ou de fusil clair Auriga observé. Deux mains et deux pieds sont présents pour chaque personnage ; pas de membre supplémentaire ni de rupture de poignet flagrante. Le paquet médical reste un paquet clair à bande, sans écran ajouté.

## Alpha et proportions

Les trois canevas font **1199 × 1312 px**. Les bornes utilisent alpha ≥ 32, droite et bas exclusifs.

| Candidat ouest | Bornes utiles | Taille utile | Hauteur / V160 | Pixels non transparents au bord | Alpha maximal au bord |
|---|---|---|---|---:|---:|
| Synthétique WY ORI | `[138, 47, 985, 1282]` | 847 × 1235 | 0.9984 | 16 | 1 |
| Technicien ORI | `[341, 36, 831, 1285]` | 490 × 1249 | 1.0097 | 143 | 1 |
| Médecin ORI | `[342, 43, 817, 1260]` | 475 × 1217 | 0.9838 | 15 | 1 |

**Aucun pixel de silhouette utile ne touche le canevas.** Les résidus au bord restent à alpha = 1/255 ; aucun pied n’est coupé. La différence de hauteur utile du médecin (environ −1,62 % contre V160) se traite par normalisation de l’échelle et ne justifie pas une correction d’image. Ne pas employer les bornes alpha > 0 pour cette mesure.

## Semelles : mesures provisoires de ces candidats

Repères dans la partie basse des semelles, validés sur des pixels d’alpha 250–252. Origine en haut à gauche, incertitude visuelle d’environ ±15 px ; gauche/droite désigne ici la position dans l’image. Ce sont des estimations 2D, sans calibration de sol 3D.

| Sujet | Appui gauche | Appui droit | Milieu | UV provisoires |
|---|---|---|---|---|
| Synthétique WY ORI | (445, 1178) | (902, 1263) | (673.5, 1220.5) | [0.561718, 0.930259] |
| Technicien ORI | (463, 1120) | (742, 1265) | (602.5, 1192.5) | [0.502502, 0.908918] |
| Médecin ORI | (434, 1157) | (735, 1244) | (584.5, 1200.5) | [0.487490, 0.915015] |

**Ces appuis décrivent les sorties initiales à corriger. Il faudra les remesurer après correction et ne pas les promouvoir automatiquement en ancres finales.** La hauteur utile commune visée par l’intégration peut rester celle de V160 ; cette revue n’a pas appliqué ni vérifié l’échelle dans le moteur.

## Traçabilité

Le JSON joint contient les chemins exacts, SHA-256, tailles, métriques alpha, régions approximatives des défauts et corrections par sujet. Les sources est et dorsales ont été revérifiées contre les empreintes du rapport est : inchangées. Le rapport est reste intact.

Aucune génération, retouche, modification du dépôt ou publication n’a été effectuée pendant cette revue.
