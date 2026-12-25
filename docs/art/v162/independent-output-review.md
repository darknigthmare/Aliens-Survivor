# V162 — revue indépendante des trois vues complémentaires

**Verdict : aucune correction d’image indispensable ni défaut artistique bloquant trouvé.** Les trois sorties conservent les signes utiles des dorsaux ORI et une caméra apparente compatible avec l’agent colonial V160. Cela valide une continuité visuelle statique ; l’intégration, la profondeur, les occultations et les ancres en situation restent à confirmer par les captures natives du parent.

## Comparaison visuelle

| Sujet | Fidélité observée | Mains, accessoires et appuis | Limites |
|---|---|---|---|
| Synthétique WY ORI | Crâne chauve pâle, détails du cou, tenue charbon, manches retroussées, gants noirs, bandes jaunes, harnais, plaque et emblème WY, poches et bottes conservés. | Deux mains raccordées aux avant-bras ; prise arrière et soutien du garde-main cohérents. Rail, optique, évents et bouche unique reconnaissables. Deux semelles distinctes en stance large. | Face et surfaces frontales reconstruites ; modèle canonique précis de l’arme non établi. |
| Technicien | Cheveux cuivrés, combinaison bleu-gris, sangle moutarde, poche à outils rouge/clé plate, petit objet jaune de ceinture et instrument jaune/vert conservés. | Deux mains autour de l’instrument, pouce sur la commande, poignets continus ; deux bottes lisibles. Aucun poste de travail ajouté au PNG. | Détails frontaux et boutons reconstruits. Cette vue ne prouve aucun comportement de réparation. |
| Médecin | Chignon brun, veste ivoire, col bleu-vert, pantalon gris-vert, gants clairs, sacoche et patch à croix, instruments métalliques conservés. | Deux mains gantées tiennent un paquet clair à bande gris-vert ; pas d’écran ajouté. Deux appuis distincts, aucun pied coupé. | Face et plis frontaux reconstruits ; paquet non identifiable plus précisément. Aucune animation ou station de soin validée ici. |

Le dessus des têtes, épaules et chaussures reste visible avec une orientation vers la droite comme V160. Les différences de regard, de flexion des bras et de largeur de stance relèvent des poses. Aucune mesure optique ou calibration 3D ne permet de certifier un angle en degrés à partir de ces PNG.

## Alpha et proportions utiles

Les quatre images font **1199 × 1312 px**. Les bornes ci-dessous utilisent alpha ≥ 32 ; droite et bas sont exclusifs.

| Image | Bornes utiles | Taille utile | Hauteur relative à V160 | Pixels non transparents au bord du canevas | Alpha maximal de ces pixels |
|---|---|---|---|---:|---:|
| Synthétique | `[202, 48, 1088, 1281]` | 886 × 1233 | 0.9968 | 54 | 1 |
| Technicien | `[310, 38, 848, 1278]` | 538 × 1240 | 1.0024 | 26 | 1 |
| Médecin | `[335, 27, 837, 1275]` | 502 × 1248 | 1.0089 | 5 | 1 |
| Agent V160 | `[218, 37, 1020, 1274]` | 802 × 1237 | 1 | 28 | 1 |

**Aucun pixel de silhouette utile ne touche le canevas.** Les résidus au bord sont tous à alpha = 1/255, comme sur V160. Ils ne constituent pas des membres coupés. La borne alpha > 0 inclut ces traces : elle ne convient pas pour mesurer la silhouette ou ajuster l’échelle. Les hauteurs utiles diffèrent de V160 de moins de 1 %, sans normalisation déjà appliquée ici.

## Repères d’appui proposés

Coordonnées d’origine en haut à gauche. « Gauche/droite » désigne la position dans l’image. Ce sont des repères visuels dans la partie basse des semelles, vérifiés sur des pixels opaques, avec **environ ±15 px d’incertitude**. Le milieu est arithmétique. Ils ne prétendent pas retrouver un plan de sol 3D.

| Sujet | Appui gauche | Appui droit | Milieu proposé | Ancre UV proposée |
|---|---|---|---|---|
| Synthétique | (290, 1261) | (745, 1156) | (517.5, 1208.5) | [0.431610, 0.921113] |
| Technicien | (396, 1260) | (708, 1118) | (552, 1189) | [0.460384, 0.906250] |
| Médecin | (414, 1260) | (742, 1170) | (578, 1215) | [0.482068, 0.926067] |

L’ancre dorsale [0.5, 0.5] ne convient pas à ces vues debout. Le milieu proposé doit être confronté à l’emplacement réel du pied de l’acteur dans les captures du moteur. La largeur de la silhouette dépend beaucoup de l’arme ou de l’instrument ; la hauteur utile est le repère préférable pour l’échelle adulte. Les marquages et accessoires asymétriques ne doivent pas être inversés automatiquement pour fabriquer une autre direction.

## Traçabilité et portée

Les trois dorsaux ont été relus et réinspectés, puis comparés à leurs octets au commit `737d9081276a389dc6bc49d575c38b01e3e4c529` : inchangés. Le JSON joint contient les chemins, SHA-256, tailles, métriques alpha, observations par sujet et points proposés. Le rapport `source-screening-and-visual-review.json` conserve le screening local des refus jusqu’à V161 et du snapshot central épinglé ; aucun rafraîchissement central nouveau n’est revendiqué. Le parent signale trois générations réussies sans refus.

Aucune génération, retouche, mutation du dépôt ou publication n’a été effectuée pendant cette revue. Les sorties restent des créations originales ORI et des poses statiques ; ni fidélité film 1:1, ni géométrie interne, ni animation, ni validation en partie ne sont certifiées par cette seule inspection.
