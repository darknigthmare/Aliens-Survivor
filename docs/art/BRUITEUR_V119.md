# Bruiteur de Sévastopol et outils de terrain

Dans **Transit de maintenance**, tournez-vous vers une coursive, lancez un bruiteur avec **V**, **LB/L1** ou le bouton **Bruiteur**, puis gagnez l’autre passage. Un Working Joe peut quitter sa veille et remonter le chemin jusqu’au son. S’il vous voit à moins de deux dalles, sa prise redevient prioritaire. Une attaque déjà amorcée suit son cours. Les deux bruiteurs se remplacent à l’établi avec **Interagir**.

Dans les simulations **Extraction** et **Archives**, le même module attire les Guerriers et les Drones qui rôdent. Le son se propage dans les passages accessibles jusqu’à huit dalles de chemin. Une cloison ou un sas fermé qui coupe tous les passages isole les deux côtés. Après épuisement des deux charges, le joueur peut choisir **Reconstituer les bruiteurs** à son prochain niveau.

## Référence et reconstruction

Alistair Hope, directeur créatif d’*Alien: Isolation*, décrit un appareil électrique improvisé équipé d’un haut-parleur à chaque extrémité. Le jeter attire l’attention des menaces proches. Le sprite reprend ces deux haut-parleurs opposés. Le boîtier, la bande adhésive, le câblage, les matières et la projection en trois quarts sont interprétés. Aucune cote vérifiée ne permet de certifier le modèle à l’échelle 1:1. [Creative Assembly, PlayStation Blog, 10 juin 2014](https://blog.playstation.com/2014/06/10/new-alien-isolation-details-revealed/)

Le lancer de 20 ticks, le stock, les cinq secondes d’émission, le condensateur qui les porte à sept et les distances d’écoute constituent des réglages de *Survivor*. L’émetteur ne blesse personne. Les anneaux au sol et le signal électronique à deux hauteurs indiquent le point d’intérêt. En effets réduits, un seul contour fixe signale l’activité.

## Fichiers de production

| Élément | Fichier | Caractéristiques |
| --- | --- | --- |
| Master illustré | [noisemaker.webp](../../masters/v119/noisemaker.webp) | 1 536 × 1 024, RGBA, compression sans perte |
| Sprite au sol et carte de réquisition | [field.png](../../assets/equipment/noisemaker/field.png) | 270 × 180, RGBA, rendu au sol 30 × 20 |
| Cri électronique | [noisemaker.wav](../../assets/audio/noisemaker.wav) | Bruitage original mono, PCM 24 kHz, 0,5 s |
| Source du son | [noisemaker_sound.py](../../masters/v119/noisemaker_sound.py) | Synthèse déterministe, deux hauteurs et modulation |

## Rangs de l’outillage

Les valeurs ci-dessous décrivent le passage du premier au deuxième rang d’arme, sans passif et avant évolution. Le même profil calcule l’effet de l’outil tenu ou secondaire et la valeur affichée sur sa carte.

| Outil | Effet au rang 1 | Effet au rang 2 |
| --- | --- | --- |
| Motion Tracker | Rayon de 500 px et balayage actif 3 s | 524 px et 3,2 s |
| Impulsion EMP | Rayon de 250 px et étourdissement 2 s | 258 px et 2,2 s |
| Neutralisant acide | Rayon de 100 px | 109 px |

La fusée indique les dégâts par demi-seconde de combustion. Les autres armes offensives indiquent les dégâts d’impact avant et après la réquisition. Les dégâts restent propres à l’équilibrage de Survivor.
