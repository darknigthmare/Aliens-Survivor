"""Assemble eight original v1.51/v1.52 PNG pairs with the v1.50 gallery template.

python3 scripts/build_fidelity_gallery_v152.py CAPTURES OUTPUT.html
No cropping, resizing, image editing, re-encoding or external resource is used.
"""
import argparse
from pathlib import Path
import build_fidelity_gallery_v150 as gallery

gallery.DATA_VERSION = 'v1.52'
gallery.BASE_VERSION = 'v1.51'
gallery.ITEMS = [
    ('Contacts · Dallas', 'Toucher les commandes visibles avec Dallas',
     'Sas, clavier et loquet partagent les mêmes points entre simulation et dessin. Une courte approche balayée précède le contact. Chaque scène contient taille native et zoom ×4. Les vêtements et le SSS v1.51 gardent leurs sources ; les nouveaux gestes sont une interprétation ORI.',
     'contacts152/ui/native-zoom-before-nostromo_dallas.png',
     'contacts152/ui/native-zoom-after-nostromo_dallas.png'),
    ('Contacts · Lambert', 'Conserver les contacts sous la tenue de Lambert',
     'Les mêmes trois objets sont comparés avec une autre tenue civile. L’action engage son résultat une fois au contact ; marcher, tirer ou rencontrer un obstacle l’interrompt avant engagement. Les doigts suivent une ancre projetée 2D et des poses pré-rendues, sans IK 3D dynamique.',
     'contacts152/ui/native-zoom-before-nostromo_lambert.png',
     'contacts152/ui/native-zoom-after-nostromo_lambert.png'),
    ('Brancard · Jeu', 'Prendre, lever et poser à la taille du jeu',
     'Les deux mêmes bras prennent les quatre poignées peintes. Les six rôles passent par la prise, la levée, la pose et la libération. Le relais manuel, l’annulation et le changement de paire attendent la pose. Le patient reste unique et les règles de munitions sont conservées.',
     'stretcher152-before/stretcher-native.png',
     'stretcher152-after/stretcher-native.png'),
    ('Brancard · Détail', 'Examiner les poignées pendant la levée et la pose',
     'Le zoom ×2,4 rend les contacts et les raccords inspectables. La civière et les bras utilisent une seule géométrie des prises. Le corps reprend le rig projeté 2D existant ; le décalage de levée est une convention de dessin, sans nouvelle hauteur physique ni homologation anatomique.',
     'stretcher152-before/stretcher-zoom.png',
     'stretcher152-after/stretcher-zoom.png'),
    ('Cheyenne · Jeu', 'Attendre le seuil avant de changer de propriétaire',
     'Seize caps montrent les personnes, le patient et le fret à trois instants. Le Cheyenne garde une transaction annulable avant l’engagement final du siège ou du chargement. La sauvegarde reprend cette étape au même point, avec la coque comme occlusion et un seul objet transporté.',
     'transfers-v152/before/transfer-native.png',
     'transfers-v152/after/transfer-native.png'),
    ('Cheyenne · Détail', 'Suivre la personne, la civière et le colis sur la rampe',
     'Les vrais renderers dessinent les trajets préparés au zoom ×2. L’obstruction, la fermeture, le mouvement et le décollage demandent un arrêt ou un repli sûr. Les contrôles de collision sur la carte réelle sont distincts de cette planche ouverte. Le mécanisme demeure une interprétation ORI.',
     'transfers-v152/before/transfer-zoom.png',
     'transfers-v152/after/transfer-zoom.png'),
    ('Guerrier · Marche', 'Limiter la réaction de marche près d’une cloison',
     'La cloison fine représente l’empreinte horizontale. Le vrai drawWarrior choisit la phase demandée, une réaction existante moins ample ou le corps neutre si le recul ajoute une pénétration. Les volumes, les pieds, l’IA et les dégâts de jeu restent ceux de la simulation.',
     'warrior-clearance152/before/clearance-walk-zoom.png',
     'warrior-clearance152/after/clearance-walk-zoom.png'),
    ('Guerrier · Attaque', 'Conserver la phase d’attaque en limitant le recul visuel',
     'Cinq régions, trois phases et huit caps comparent le même instant d’attaque près d’une paroi. Aucun nouveau sprite n’est déformé. Les 1 080 échantillons en espace ouvert gardent des pixels identiques avant/après ; la contrainte n’est pas une nouvelle hitbox ou une blessure persistante.',
     'warrior-clearance152/before/clearance-attack-zoom.png',
     'warrior-clearance152/after/clearance-attack-zoom.png'),
]

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('captures', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    gallery.build(args.captures, args.output)
