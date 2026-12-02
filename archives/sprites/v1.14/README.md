# Archive de sprites v1.14

Les deux fichiers `.001` et `.002` forment le ZIP original de 19 137 693 octets. Il contient 27 fichiers, dont les sprites du Marine au M56, du M577 et des décors de la colonie.

Pour reconstituer et vérifier l’archive depuis ce dossier sous Linux ou macOS :

```sh
cat Aliens-Survivor-sprites-v114.zip.001 Aliens-Survivor-sprites-v114.zip.002 > Aliens-Survivor-sprites-v114.zip
shasum -a 256 Aliens-Survivor-sprites-v114.zip
```

Sous Windows, ouvrez une invite de commandes dans ce dossier :

```bat
copy /b Aliens-Survivor-sprites-v114.zip.001+Aliens-Survivor-sprites-v114.zip.002 Aliens-Survivor-sprites-v114.zip
certutil -hashfile Aliens-Survivor-sprites-v114.zip SHA256
```

SHA-256 du ZIP : `fa3b06c32ea0646cdcec9159620f48bf4aaec4f56fa5bc1151943bcc4236c1e3`.

[Voir la planche des sprites](../../../docs/art/SPRITES_V114.webp)
