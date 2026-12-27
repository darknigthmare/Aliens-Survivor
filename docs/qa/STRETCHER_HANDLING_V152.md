# Brancard à deux — prise, levée et pose

La v1.52 relie les quatre poignées peintes aux deux mêmes bras des porteurs pendant l’accroupissement, la levée, la marche, la pose et la libération. Le [registre du lot](../../data/stretcher-handling.v152.json) conserve les empreintes des modules et des peintures inchangées. Le [module de pose](../../prototype/world-stretcher-pose.mjs) fournit la même géométrie à la civière et au rig des mains.

## Parcours jouable

Dans **Solo · Escouade — Exploration libre**, recruter les trois équipiers de départ avec **E** puis appeler les renforts depuis **Escouade**, ouvert avec **R** près de la plateforme. Passer les volontaires en **Suivre**, rejoindre Sacha, puis ouvrir **Secours → Brancard** avec **L**. Choisir **Brancard · Sacha** et attendre l’approche, la prise et la levée avant de marcher vers le poste médical. Une remise à l’arrêt au poste dure toujours trois secondes.

- **Prendre le relais** demande aux deux porteurs de poser la civière avant de libérer leurs mains. Le portage manuel demande ensuite sa stabilisation habituelle de quatre secondes.
- **Changer de porteurs** pose la civière, libère les anciens porteurs puis appelle deux autres volontaires valides en Suivre. Si ces volontaires deviennent indisponibles avant la fin de la pose, le secours passe en manuel.
- En manuel, **Appeler deux porteurs** reprend l’approche et la levée à deux.
- **Interrompre le portage** pose le patient avant de rendre les porteurs à leur ordre. Le patient conserve sa position, sans soin attribué ni copie.

Avant la prise, l’interruption reste immédiate. Après la prise, les nouvelles phases logiques `lower-manual`, `lower-crew` et `lower-cancel` durent au plus 0,8 seconde et partent de la hauteur actuelle. Une perte de porteur force le repli manuel existant ; un acteur à terre ne joue pas une levée. Quitter une prise déjà assurée demande la pose. Interrompre la remise au poste reprend la levée depuis la hauteur actuelle avant de pouvoir marcher.

La civière reste un seul objet, avec un seul patient. Les porteurs occupent toujours les centres à ±1,47 m. Les prises peintes se trouvent à ±1,13 m et ±0,34 m ; l’ancien calcul des mains utilisait ±1,16 m. La correction suit maintenant les centres des poignées existantes. La projection de levée décale le dessin de 0,18 m sur l’axe Y du Canvas. L’emprise de collision et les vitesses de 3,2 m/s à deux et de 1,55 m/s en manuel restent celles du portage précédent.

## Sauvegarde et combat

Aucun champ persistant n’est ajouté au brancard. Les nouvelles phases logiques utilisent ses champs `phase` et `elapsed`. Une sauvegarde ancienne garde son état et sa minuterie ; elle ne reçoit pas de phase artificielle. Les phases de pose restaurées reprennent leur horloge et leurs poignées. Les incohérences de porteur, de phase et de minuterie restent refusées.

Les mêmes deux bras rangent leur objet puis rejoignent les poignées. Le compteur cosmétique de raccord reste en table faible et n’est pas sauvegardé. Les peintures de costume, les armes figurées, leurs volumes et leurs pivots restent inchangés. Les règles de chargeur, de réserve et de cadence ne changent pas : les pauses de munitions pendant la réservation de portage restent celles du système existant, y compris pendant une pose. Les anciens porteurs reprennent leurs minuteries dès leur libération.

Un transfert médical canonique du Cheyenne suspend l’horloge du portage. Une commande de brancard demande d’abord son annulation sûre ; si le retour est bloqué, elle attend le repli. La traversée de rampe conserve son propre rendu et ne devient pas une seconde civière au sol.

## Contrôles et limites

Les sept nouveaux tests couvrent les mains des six rôles aux huit caps et dans les deux réglages d’effets, la reprise des trois intentions de pose, huit étapes d’interruption, sept phases de perte de porteur, les anciens états, les états corrompus et l’absence de mutation lors du dessin. Les tests existants de Noa, des munitions, de l’escouade et du HUD sont inclus dans le contrôle de 62 tests Node.

Les planches avant/après contiennent chacune 248 états dessinés par les vrais `drawStretcher` et `drawSquad`, à dimensions identiques : taille de jeu, zoom ×2,4, huit caps, effets réduits et raccords temporels. Ces scènes préparent les phases et leurs minuteries ; elles ne prétendent pas être des parties autonomes. Les parcours UI utilisent des sauvegardes de départ valides puis les vrais boutons et l’horloge du moteur. Ils contrôlent la pause, la reprise, les chargeurs interrompus, le relais manuel et le changement de paire.

L’accroupissement est une adaptation du rig projeté 2D existant : les calques du corps se replient et tournent. Il ne s’agit pas d’une anatomie articulée complète en 3D, d’une hauteur physique simulée, ni d’une conformité artistique 1:1 homologuée. Les contraintes de taille du sprite peuvent masquer une partie des poignées. Les essais sur viewport tactile ne remplacent pas un téléphone physique. Aucun banc de performance n’a été lancé par ce chantier.

```sh
node --test --test-isolation=none prototype/world-stretcher.test.mjs prototype/world-team-transitions.test.mjs prototype/world-stretcher-handling.test.mjs prototype/world-ward.test.mjs prototype/world-squad.test.mjs prototype/world-ammo.test.mjs prototype/expedition-interventions.test.mjs
node scripts/test_stretcher_handling_art_v152.cjs /workspace/scratch/stretcher152-before 9bcba397415d75e2ccde1c323c6afd2af1393356
node scripts/test_stretcher_handling_art_v152.cjs /workspace/scratch/stretcher152-after
node scripts/test_stretcher_handling_ui_v152.cjs /workspace/scratch/stretcher152-ui-final
python3 scripts/validate_stretcher_handling_v152.py --evidence
```
