"""Crée une archive locale jouable avec Python 3, sans dépendance externe."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
from build_standalone import OFFLINE_PAGES, build
from launch_offline import PAGES

INSTRUCTIONS = """ALIENS SURVIVOR — PROTOTYPE

1. Décompressez toute l’archive dans un dossier.
2. Avec Python 3 installé, ouvrez Jouer.py ou lancez la commande depuis ce dossier.
   Windows     py Jouer.py
   macOS/Linux python3 Jouer.py
3. Le navigateur ouvre http://127.0.0.1:8134/ sur votre ordinateur.
   Si nécessaire, copiez cette adresse dans un navigateur récent.
4. Laissez le lanceur ouvert pendant la partie. Sauvegardez avant de le fermer avec Ctrl+C.

Aucun accès Internet n’est nécessaire pendant le jeu. Conservez le dossier
Ressources à côté des pages s’il est présent. Les cinq pages partagent
le profil local si vous conservez le même navigateur, le même profil et la même
adresse. Le mode privé peut effacer les parties quand vous le fermez.
Les parties du site en ligne restent séparées.

La Survie de Hadley et le convoi APC débloquent l’expédition de survie de Hadley
dès la première victoire dans l’un des deux contrats. L’exploration libre est
accessible dès le départ. En expédition, ouvrez les coffres des élites à pied.
Après 15 minutes, appelez le dropship et défendez le cercle pendant 30 secondes.
"""


def package(output, standalone=False):
    if set(OFFLINE_PAGES.values()) != PAGES:
        raise ValueError("Les pages du jeu et celles du lanceur diffèrent.")
    output.parent.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(dir=output.parent) as tmp:
        folder = Path(tmp)
        archive = folder / "game.zip"
        with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=5) as bundle:
            for entry, name in OFFLINE_PAGES.items():
                build(folder / name, entry, None if standalone else folder / "Ressources")
                bundle.write(folder / name, name)
            if not standalone:
                for resource in sorted((folder / "Ressources").iterdir()):
                    bundle.write(resource, resource.relative_to(folder))
            bundle.write(Path(__file__).with_name("launch_offline.py"), "Jouer.py")
            bundle.writestr("LIRE-MOI.txt", INSTRUCTIONS)
        with ZipFile(archive) as check:
            bad = check.testzip()
            if bad:
                raise ValueError(f"Fichier illisible dans le ZIP {bad}")
        archive.replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--standalone", action="store_true", help="Embarquer les ressources dans chaque HTML, sans dossier partagé")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".zip":
        parser.error("Le fichier de destination doit être un ZIP.")
    package(args.output, standalone=args.standalone)
