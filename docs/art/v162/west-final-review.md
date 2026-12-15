# V162 — revue finale des deux corrections ouest

**Le technicien et le médecin corrigés sont acceptables pour rétention artistique. Aucun défaut visuel bloquant restant n’a été trouvé.** Les erreurs certaines de transfert vers le côté proche ont disparu. Les détails du côté éloigné sont occultés, ce qui est plausible pour cette vue ; leur géométrie cachée n’est pas prouvée par une image.

## Vérification ciblée

| Sujet | Correction observée | Continuité conservée | Limite explicite |
|---|---|---|---|
| Technicien | La hanche gauche proche est dégagée : la poche à outils et l’objet jaune ne sont plus au mauvais côté. La sangle reste du côté de l’épaule droite éloignée. | Cheveux, combinaison, ceinture, appareil jaune/vert, deux mains et deux bottes cohérents. Aucun élément Auriga ni poste ajouté. | L’équipement de hanche droite est caché par le tronc et le bras ; cette occultation est plausible. Ne pas déclarer sa géométrie cachée vérifiée. |
| Médecin | La croix a disparu du bras gauche proche. La sangle part toujours de l’épaule gauche vers la hanche droite. | Chignon, veste, col, pantalon, gants, instruments de poitrine et paquet à bande conservés. Deux mains et deux appuis lisibles. | Le patch droit est occulté. La mince portion de sacoche derrière le tronc ne prouve pas une inversion ; conserver les côtés physiques dans les métadonnées. |

Le pouce gauche proche du technicien reste sur la molette. Cette prise est possible et aucune dominance obligatoire n’est établie pour ce PNJ. Les costumes et l’angle restent cohérents avec les est et les dorsaux ; aucun transfert de costume depuis le modèle Auriga constaté.

## Alpha et dimensions

Toutes deux font **1199 × 1312 px**. Bornes alpha ≥ 32, droite et bas exclusifs.

| Image finale | Bornes utiles | Taille utile | Pixels non transparents au bord | Alpha maximal au bord | Marge utile basse |
|---|---|---|---:|---:|---:|
| Technicien ORI ouest corrigé | `[341, 32, 842, 1301]` | 501 × 1269 | 38 | 1 | 11 px |
| Médecin ORI ouest corrigé | `[335, 42, 821, 1277]` | 486 × 1235 | 30 | 1 | 35 px |

**Aucune silhouette utile ne touche le canevas.** Les faibles traces de bord sont à alpha = 1/255. La botte du technicien conserve 11 px de marge basse et reste entière. Les corrections ont modifié la hauteur utile : recalculer l’échelle et utiliser les appuis ci-dessous, sans reprendre les valeurs du premier ouest.

## Appuis remesurés

Coordonnées en pixels d’origine, gauche/droite dans l’image. Estimations visuelles dans les semelles, vérifiées sur des pixels d’alpha 252–255, avec environ ±15 px d’incertitude. Ce n’est pas une calibration 3D.

| Sujet | Appui gauche | Appui droit | Milieu | Ancre UV proposée |
|---|---|---|---|---|
| Technicien ORI ouest corrigé | (465, 1136) | (747, 1281) | (606, 1208.5) | [0.505421, 0.921113] |
| Médecin ORI ouest corrigé | (433, 1175) | (736, 1261) | (584.5, 1218) | [0.487490, 0.928354] |

La cible commune de hauteur utile annoncée par le parent est 62.9282296651 px à l’échelle de référence, mesurée depuis V160 ; aucune taille canonique en mètres n’en est déduite. Cette revue n’a pas appliqué cette échelle dans le moteur ni exécuté de validation en partie.

## Synthétique ouest exclu

Le parent signale le refus de sécurité violence de la tentative corrective, requête `4550b77d-8e4f-40d3-a05a-9d008afa886b`. Les essais sont arrêtés définitivement. La première vue ouest reste rejetée par la QA artistique ; aucune vue ouest du synthétique n’est retenue. Sa vue est précédemment acceptée est conservée. Aucun nouvel appel n’a été fait par ce réviseur.

## Preuves

Le JSON joint contient les chemins exacts, SHA-256, tailles, métriques alpha, références des versions initiales, constats de correction et nouveaux appuis. Les empreintes des sources est et dorsales ont été revérifiées : inchangées. Les rapports est et ouest initial n’ont pas été remplacés.

Aucune génération, retouche, modification du dépôt ou publication pendant cette revue. Les deux PNG restent des vues statiques ORI, soumises à la validation de leur intégration et de leurs occultations dans le moteur.
