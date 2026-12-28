"""Build eight original before/after comparisons without changing source PNGs.

python3 scripts/build_fidelity_gallery_v151.py CAPTURES OUTPUT.html
Reuses the existing gallery template; no image processing or network access.
"""
import argparse
from pathlib import Path
import build_fidelity_gallery_v150 as gallery

gallery.DATA_VERSION = 'v1.51'
gallery.BASE_VERSION = 'v1.50'
gallery.ITEMS = [
    ('SSS · Bustes', 'Diffusion dans la peau des quatre civils',
     'Même géométrie, caméra, vêtements et couleurs de base. La peau reçoit un SSS Cycles pré-rendu. Chaque cellule compare le zoom ×3 et la taille de jeu ; une différence discrète peut disparaître au rééchantillonnage.',
     'civilian-materials151/before/torsos.png', 'civilian-materials151/after/torsos.png'),
    ('SSS · Sas', 'Commander le sas avec les mêmes appuis',
     'Les sept étapes et huit caps de Dallas conservent leurs mains, leur commande ORI et leur couverture alpha. Le shader modifie les RGB de peau avant export, sans changer l’interaction.',
     'civilian-materials151/before/nostromo_dallas-door.png', 'civilian-materials151/after/nostromo_dallas-door.png'),
    ('SSS · Prise', 'Prendre la cartouche avec Parker',
     'La diffusion est calculée dans Blender, puis incorporée aux images. Les cuisses, les pieds, la cartouche et les pivots gardent leur géométrie. Ce n’est pas un éclairage SSS dynamique dans Canvas.',
     'civilian-materials151/before/nostromo_parker-pickup.png', 'civilian-materials151/after/nostromo_parker-pickup.png'),
    ('SSS · Protection', 'Protéger la tête avec Lambert',
     'Les mains et les oreilles utilisent le même matériau de peau. La pause, les sept étapes et le retour neutre restent commandés par les états existants ; aucune défense supplémentaire.',
     'civilian-materials151/before/nostromo_lambert-protect.png', 'civilian-materials151/after/nostromo_lambert-protect.png'),
    ('Spray · Jeu', 'Suivre l’impulsion du vrai projectile',
     'Même tir, même cible, même instant neuf ticks après impact. Le spray acide se dirige selon le projectile. La sauvegarde entière, les PV, les réserves et les éliminations sont identiques.',
     'field-spray151/before-native.png', 'field-spray151/after-native.png'),
    ('Spray · Détail', 'Examiner les gouttes à ×6',
     'Le même recadrage de 80 × 60 pixels est affiché à ×6 par le banc de capture. L’angle décrit l’impulsion du projectile ; aucune normale anatomique ni nouvelle hitbox n’est inventée.',
     'field-spray151/before-zoom.png', 'field-spray151/after-zoom.png'),
    ('Allégé · Jeu', 'Réduire le coût décoratif',
     'Le mode allégé passe les projections ordinaires à trois particules et retire leur halo. Les cues prioritaires conservent leur qualité standard. Il ne modifie ni simulation ni file de sauvegarde.',
     'field-spray151/before-light-native.png', 'field-spray151/after-light-native.png'),
    ('Allégé · Détail', 'Conserver les repères sans surcharge',
     'Même recadrage ×6, mêmes entrées et mêmes PV. La différence porte sur les particules décoratives ; les contours d’impact et les alertes du moteur restent des couches distinctes.',
     'field-spray151/before-light-zoom.png', 'field-spray151/after-light-zoom.png'),
]

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('captures', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    gallery.build(args.captures, args.output)
