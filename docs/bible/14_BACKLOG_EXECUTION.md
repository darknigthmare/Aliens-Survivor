# 14 — Backlog d'implémentation traçable et critères d'acceptation

**Mesure réelle au 29/11/2026 : bible/documents et registres, pas de moteur jouable ni sprites certifiés.** Les cibles de contenu sont une liste de travail, pas une livraison visuelle.

## Priorité P0 : boucle de six minutes

| Ticket | Livrable vérifiable | Dépendances | Preuve minimum |
| --- | --- | --- | --- |
| ENG-001 | projet TS/Vite + moteur rendu sélectionné | spike architecture | build local reproductible |
| ENG-002 | simulation 60 Hz seedée + pause + sauvegarde versionnée | ENG-001 | tests déterminisme |
| ENG-003 | déplacement 8 directions, col caméra, collisions solides | ENG-001 | parcours clavier/manette/tactile |
| ENG-004 | spawn director par salles et budget | ENG-002/003 | seeds identiques et densités |
| ARS-001 | M41A autonome, projectiles/douilles séparés, reload | ENG-002 | hit targets + animation |
| BIO-001 | œuf, facehugger, Warrior, priorités, acide | ENG-003/004 | cycle et contre-mesure |
| LVL-001 | Hadley's Hope : grande salle + couloir + 3 chambres | ENG-003 | A* et doors, pas de softlock |
| PRO-001 | XP/orbes/3 choix + 1 passif + cap de slots | ARS-001 | recettes validées |
| HUD-001 | HP, XP, radar, minuteur, objectifs, pause | ENG-003 | lisible sous stress |
| BOS-001 | mini-boss + checkpoint + extraction 6 min | BIO-001/LVL-001 | victoire/défaite testables |
| ART-001 | Hicks/Warrior/M41A/FX HD en pièces et poses | pack références autorisées | revue humain + visual diff |
| QA-001 | smoke test et suites logiques + perf | tous | log reproductible + captures |

### Gate « vertical slice terminé »
Une partie de 6 minutes **réellement jouable** avec écran d'accueil, hero select, 1 Marine, 1 arme, 1 passif, 3 adversaires, mini-boss, une grande salle + chambres + couloirs, radar, XP, extraction, morts/retry, sauvegarde et tests d'acceptation. Aucun placeholder considéré comme sprite 1:1. Les 12 tickets ne sont pas clôturés par leur seule documentation.

## Priorité P1 : cœur Aliens 1986

- 8 Marines/survivants réellement différenciés, pas huit palettes.
- 6 armes et 6 passifs testés, 3 évolutions ; sentinelle installable et défendable.
- Quatre zones scénarisées Hadley's Hope/processor/nid/Sulaco, plusieurs salles à taille crédible.
- Reine multi-phase à grandes collisions, phases claires, extraction alternative et performance mesurée.
- HUD anti-encombrement, sélection de perso, codex de références hors gameplay, progression méta et sauvegarde migrable.
- Mode survie 25 min + infini, difficulté et accessibilité ; combat, UI, son et VFX sous charge réelle.

## Priorité P2 : chapitres et cohérence historique

- Alien 1979 : infiltration / fuite, Big Chap unique ; costumes et armes spécifiques.
- Alien 3 : Fiorina et Runner quadrupède.
- Resurrection : Auriga et Newborn.
- Prometheus / Covenant : virus et morphotypes propres sans confusion de taxonomie.
- Romulus et épisodes liés : reconstruction justifiée des secteurs, Offspring et personnages à revoir.
- Sources externes (Isolation, Dark Descent, Fireteam Elite, AVP, Earth, livres/courts) : catalogue d'étude uniquement avant fiches sourcées par œuvre.

## Priorité P3 : PROTOCOLE KESTREL

**10 héros + 20 niveaux + 20 ennemis + 20 rencontres de boss** originaux planifiés. Livrer par acte et contrôler chaque brique ; aucune affirmation de fidélité 1:1 à un design qui n'a pas de source officielle, mais cohérence interne et avec le ton Alien exigée.

## Dashboard à suivre

Champs de chaque ticket : `id, media, canonStatus, registryId, sourceEvidence, assetSource, licence, designStatus, artStatus, codeStatus, qaStatus, reviewedBy, buildCommit, blocker, lastCheck, evidenceUrl`.

Formule de couverture documentaire possible : dossiers avec source vérifiable / dossiers ciblés. **Ne pas appeler cette fraction « % du jeu terminé »**. Pour le jeu, compter séparément : specs, prototypes, code relié, assets intégrés, QA visuelle homologuée, gameplay testé, CI verte, production publiée.

## Politique de recette et restauration

- Les anciens IDs de données et les exports Alien_base sont immuables sans migration.
- Une sauvegarde ne doit pas être détruite par une mise à jour de la bible.
- Une fonctionnalité n'est terminée qu'après parcours de jeu filmé / testé, pas après commit de description.
- Toute erreur de référence déclenche `needs_review`, jamais une promotion silencieuse à `verified`.
- Tests requis : une run entière, difficulté max, boss, extraction, pause, hors ligne, reprise, mobile, manette, lisibilité et droits de distribution.

