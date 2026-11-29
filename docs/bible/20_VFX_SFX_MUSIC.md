# 20 — VFX, SFX et musique
## VFX
Bibliothèque par événement : muzzle flash, tracer, douille, impact métal/résine/chair, acide projectile/éclaboussure/flaque/vapeur, flammes, fumée, étincelles, portes, pluie, poussière, alarme, radar, XP, soin, bouclier, extraction, boss. Chaque effet possède ID, ancre, durée, blend, profondeur, taille monde, budget, variante low FX et télégraphie. Les hitboxes sont indépendantes des particules. Acide : contour visible et motif non chromatique ; flammes : volume et limite au sol. Projectiles séparés des sprites, aucun effet collé à une arme mobile.
## Priorités
P0 télégraphies, projectiles et dangers ; P1 impacts et feedback ; P2 ambiance. En surcharge réduire P2 puis P1, jamais P0. Pooling et caps par famille, extinction hors écran sans supprimer la simulation. Éclairage dynamique limité, pas de flash plein écran obligatoire.
## Audio
Bus master, musique, ambiance, armes, créatures, UI, radio, alertes. Priorité alertes > saisie > extraction > radar > armes > ambiance. Ducking progressif, limites de voix simultanées, variations pitch modestes, spatialisation et occlusion par portes. Radar lié aux contacts réels ; pas de faux ping fatal arbitraire. Mix mono et casque, volume par bus, sous-titres directionnels.
## Musique
Couches originales : exploration, tension, horde, crise, boss, extraction, débrief. Transitions sur mesure musicale avec fade ; silence volontaire avant embuscade. Ne pas reproduire thèmes, dialogues ou sons extraits des films sans droits.
## Livraison
WAV master 48 kHz, export OGG/format compatible navigateur, boucles sans clic, manifest licence et loudness. VFX atlas alpha + JSON, versions réduites. QA : 100 tirs simultanés, boss et alarme, mute/reprise, clipping, mobile, réduction flash, test sans son. Valeurs de mix à calibrer.
