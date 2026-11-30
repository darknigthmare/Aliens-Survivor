# Audit visuel multi-média Alien — Prompts & tâches de preuve v0.90

**Ces prompts ne créent aucun sprite.** Les 59 dossiers reprennent le manifeste [`data/franchise/references/all-media-specific-gaps-v90.json`](../../data/franchise/references/all-media-specific-gaps-v90.json). Ils sont conçus pour **éliminer les mauvaises images** plutôt que remplir artificiellement un backlog.

## Règles de QA obligatoires

Pour chaque nom : identifier la franchise, l'œuvre, l'édition, la version du jeu ou le numéro de comic, l'auteur/fabricant et la date. Collecter un visuel frontal/dos/profil **uniquement s'il existe dans le média**, avec URI, légende et autorisation. Ne jamais déduire une « vue authentifiée » d'une capture qui ne montre pas cet angle.

Une représentation de roman **ne possède pas** d'aspect officiel simplement parce qu'une quatrième de couverture nomme le personnage. Le prompt doit produire au mieux une **adaptation originale** après consultation du texte, jamais un « 1:1 tiré du roman ».

Une arme nécessite à terme : arme tenue, pose d'utilisation, projectile détaché **si réellement présent**, impact, rechargement et VFX. Une créature : corps, tête, queue, membres détachés, attaque annoncée, impact, mort et huit directions **si validées et compatibles** avec la caméra de Survivor. Un décor : niveaux, pièces, portes, collisions, parallax, props et ombre séparés. L'absence de preuve bloque la certification, elle ne donne pas carte blanche pour inventer.

Les droits de réutilisation d'illustrations, sprites, scènes de jeu, couvertures, musiques et figurines restent en **revue**. Les images de recherche ne doivent pas être intégrées directement dans la version publique.

## Les 59 cibles


## NOVEL25 — 16 cibles

**Prose uniquement.** Ne jamais demander une « vue officielle 1:1 » ni faire passer une interprétation en image issue du roman. Première étape : lecture et relevé de description. Puis, éventuellement, concept de jeu ORIGINAL clairement étiqueté.

### v90-001 — Mae Hendricks

**Œuvre exacte :** Alien: Seventh Circle · **Type :** `character` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. Prose cannot certify a model silhouette **Sources :** [titan7](https://titanbooks.com/71734-alien-seventh-circle/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-002 — The Jackals

**Œuvre exacte :** Alien: Seventh Circle · **Type :** `marine_group` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. Prose cannot certify a model silhouette **Sources :** [titan7](https://titanbooks.com/71734-alien-seventh-circle/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-003 — Guelph Station

**Œuvre exacte :** Alien: Seventh Circle · **Type :** `station` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. Prose cannot certify a model silhouette **Sources :** [titan7](https://titanbooks.com/71734-alien-seventh-circle/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-004 — Dark pathogen attack

**Œuvre exacte :** Alien: Seventh Circle · **Type :** `biohazard_incident` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. Prose cannot certify a model silhouette **Sources :** [titan7](https://titanbooks.com/71734-alien-seventh-circle/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-005 — Scavenger family

**Œuvre exacte :** Alien: Seventh Circle · **Type :** `unnamed_characters` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. Prose cannot certify a model silhouette **Sources :** [titan7](https://titanbooks.com/71734-alien-seventh-circle/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-006 — Cynthia Goodwin

**Œuvre exacte :** Alien: Perfect Organisms · **Type :** `character` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. Title does not establish a new organism **Sources :** [titanP](https://titanbooks.com/71030-alien-perfect-organisms/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-007 — Chariot

**Œuvre exacte :** Alien: Perfect Organisms · **Type :** `ship` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** TITAN_PROSE. Title does not establish a new organism **Sources :** [titanP](https://titanbooks.com/71030-alien-perfect-organisms/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-008 — Roman Fade

**Œuvre exacte :** Alien: Perfect Organisms · **Type :** `character` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. Title does not establish a new organism **Sources :** [titanP](https://titanbooks.com/71030-alien-perfect-organisms/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-009 — New Providence

**Œuvre exacte :** Alien: Perfect Organisms · **Type :** `colony` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** TITAN_PROSE. Title does not establish a new organism **Sources :** [titanP](https://titanbooks.com/71030-alien-perfect-organisms/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-010 — Corinth Bloch

**Œuvre exacte :** Alien: Perfect Organisms · **Type :** `character` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. Title does not establish a new organism **Sources :** [titanP](https://titanbooks.com/71030-alien-perfect-organisms/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-011 — Tyler Matterton

**Œuvre exacte :** Alien: Cult · **Type :** `character` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-012 — Serena

**Œuvre exacte :** Alien: Cult · **Type :** `synthetic` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-013 — Alexandria Colony

**Œuvre exacte :** Alien: Cult · **Type :** `colony` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-014 — Hume City

**Œuvre exacte :** Alien: Cult · **Type :** `city` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-015 — FBI Esoteric Crime Unit

**Œuvre exacte :** Alien: Cult · **Type :** `faction` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-016 — Unnamed Alexandria cult

**Œuvre exacte :** Alien: Cult · **Type :** `faction` · **Statut :** `missing_granular_character_location_index`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TITAN_PROSE. The cult is unnamed in synopsis; no formal invented label **Sources :** [titanC](https://titanbooks.com/8789-alien-cult/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## RPG25_26 — 15 cibles

**Plateau / édition.** Séparer tokens, modèles 28 mm, cartes de jeu, fiches, illustrations de livre et modules Foundry. Ne pas présumer que les mêmes noms désignent le même moule ni que les précommandes sont livrées.

### v90-017 — Fidanza starfreighter

**Œuvre exacte :** Alien RPG: Rapture Protocol · **Type :** `ship` · **Statut :** `indexed_at_title_need_component_roster`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** FREE_LEAGUE_RPG. Foundry map tokens and boxed art are not automatically identical **Sources :** [flR](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/) et [flV](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-018 — Jeremiah VI mining base

**Œuvre exacte :** Alien RPG: Rapture Protocol · **Type :** `location` · **Statut :** `indexed_at_title_need_component_roster`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** FREE_LEAGUE_RPG. Foundry map tokens and boxed art are not automatically identical **Sources :** [flR](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/) et [flV](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-019 — Five pre-generated characters

**Œuvre exacte :** Alien RPG: Rapture Protocol · **Type :** `character_roster` · **Statut :** `indexed_at_title_need_component_roster`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** FREE_LEAGUE_RPG. Foundry map tokens and boxed art are not automatically identical **Sources :** [flR](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/) et [flV](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-020 — Rapture agendas

**Œuvre exacte :** Alien RPG: Rapture Protocol · **Type :** `card_set` · **Statut :** `indexed_at_title_need_component_roster`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** FREE_LEAGUE_RPG. Foundry map tokens and boxed art are not automatically identical **Sources :** [flR](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/) et [flV](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-021 — Rapture Foundry module

**Œuvre exacte :** Alien RPG: Rapture Protocol · **Type :** `digital_module` · **Statut :** `indexed_at_title_need_component_roster`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_RPG. Foundry map tokens and boxed art are not automatically identical **Sources :** [flR](https://freeleaguepublishing.com/shop/alien-rpg-2/rapture-protocol/) et [flV](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-022 — Twenty 28mm miniature sculpts

**Œuvre exacte :** Alien RPG Miniatures: Rapture Protocol · **Type :** `miniatures_family` · **Statut :** `indexed_title_need_mold_views`.

**Ordre de travail :** Examiner emballage, SKU, vue face/profil/dos, peinture, moule et accessoires ; certifier uniquement les vues réellement photographiées. **Périmètre du nom :** FREE_LEAGUE_MINIATURES. Sculpt never equals screen-used film geometry by default **Sources :** [flM](https://freeleaguepublishing.com/shop/alien-rpg-2/miniatures-set-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-023 — Skirmish rules

**Œuvre exacte :** Alien RPG Miniatures: Rapture Protocol · **Type :** `gameplay_system` · **Statut :** `indexed_title_need_mold_views`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_MINIATURES. Sculpt never equals screen-used film geometry by default **Sources :** [flM](https://freeleaguepublishing.com/shop/alien-rpg-2/miniatures-set-rapture-protocol/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-024 — Romulus-origin RPG equipment

**Œuvre exacte :** Alien RPG Evolved Core Rules · **Type :** `weapon_family` · **Statut :** `indexed_title_need_named_components`.

**Ordre de travail :** Comparer modèle exact, pose, feu primaire/secondaire, projectile détaché, impact/VFX, sans attribuer les propriétés d'un autre jeu. **Périmètre du nom :** FREE_LEAGUE_RPG. Rules revision is not a new alien caste **Sources :** [flE](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-evolved-edition-core-rules/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-025 — Tartarus Sector

**Œuvre exacte :** Alien RPG Evolved Core Rules · **Type :** `campaign_region` · **Statut :** `indexed_title_need_named_components`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_RPG. Rules revision is not a new alien caste **Sources :** [flE](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-evolved-edition-core-rules/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-026 — Last Survivor solo

**Œuvre exacte :** Alien RPG Evolved Core Rules · **Type :** `game_mode` · **Statut :** `indexed_title_need_named_components`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_RPG. Rules revision is not a new alien caste **Sources :** [flE](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-evolved-edition-core-rules/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-027 — Revised combat rules

**Œuvre exacte :** Alien RPG Evolved Core Rules · **Type :** `gameplay_system` · **Statut :** `indexed_title_need_named_components`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_RPG. Rules revision is not a new alien caste **Sources :** [flE](https://freeleaguepublishing.com/shop/alien-rpg-2/foundry-vtt-module-evolved-edition-core-rules/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-028 — Jeremiah VI Marine mission

**Œuvre exacte :** Alien RPG: Operation Leading Edge · **Type :** `campaign_stage` · **Statut :** `title_indexed_preorder_no_release_claim`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** FREE_LEAGUE_PREORDER. Publisher marked pre-order Q4 2026; no finished model frames **Sources :** [flO](https://freeleaguepublishing.com/shop/alien-rpg-2/operation-leading-edge/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-029 — Two double-sided maps

**Œuvre exacte :** Alien RPG: Operation Leading Edge · **Type :** `map_family` · **Statut :** `title_indexed_preorder_no_release_claim`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** FREE_LEAGUE_PREORDER. Publisher marked pre-order Q4 2026; no finished model frames **Sources :** [flO](https://freeleaguepublishing.com/shop/alien-rpg-2/operation-leading-edge/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-030 — Five pregenerated Colonial Marines

**Œuvre exacte :** Alien RPG: Operation Leading Edge · **Type :** `character_roster` · **Statut :** `title_indexed_preorder_no_release_claim`.

**Ordre de travail :** Extraire nom et description textuelle, costume et anatomie seulement si le texte/visuel les atteste ; portrait concept original si la source ne fournit pas de modèle. **Périmètre du nom :** FREE_LEAGUE_PREORDER. Publisher marked pre-order Q4 2026; no finished model frames **Sources :** [flO](https://freeleaguepublishing.com/shop/alien-rpg-2/operation-leading-edge/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-031 — Cardboard unit and creature tokens

**Œuvre exacte :** Alien RPG: Operation Leading Edge · **Type :** `tabletop_token_family` · **Statut :** `title_indexed_preorder_no_release_claim`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** FREE_LEAGUE_PREORDER. Publisher marked pre-order Q4 2026; no finished model frames **Sources :** [flO](https://freeleaguepublishing.com/shop/alien-rpg-2/operation-leading-edge/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## MARVEL26 — 5 cibles

**Comics.** Capturer référence précise de l'édition et du numéro, distinguer dessin intérieur, variant cover et publicité. Le style et les morphologies ne deviennent ni les modèles de film ni une nouvelle caste.

### v90-032 — King Killer #1–5

**Œuvre exacte :** Alien: King Killer · **Type :** `issue_roster` · **Statut :** `already_indexed_issues_not_qa`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** MARVEL_PRINT. King Killer is comic title, not a biologically documented King caste **Sources :** [marvel](https://www.marvel.com/comics/series) et [marvel26](https://www.marvel.com/comics/creators/14102/martin_biro) et [archiveComic](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/evidence-comics-v58.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-033 — Friendliest Facehugger #1–7

**Œuvre exacte :** Alien: The Friendliest Facehugger Infinity Comic · **Type :** `digital_issues` · **Statut :** `already_indexed_issues_not_qa`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** MARVEL_DIGITAL. At least seven listed, not certified final total or separate Xenomorph type **Sources :** [marvel](https://www.marvel.com/comics/series) et [marvel26](https://www.marvel.com/comics/creators/14102/martin_biro) et [archiveComic](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/evidence-comics-v58.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-034 — Alien vs. X-Men issue roster

**Œuvre exacte :** Alien vs. X-Men · **Type :** `cross_over_panel_family` · **Statut :** `already_indexed_issues_not_qa`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** MARVEL_CROSSOVER. Marvel crossover story not cinematic canon **Sources :** [marvel](https://www.marvel.com/comics/series) et [archiveComic](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/evidence-comics-v58.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-035 — Alien vs. Captain America issue roster

**Œuvre exacte :** Alien vs. Captain America · **Type :** `cross_over_panel_family` · **Statut :** `already_indexed_issues_not_qa`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** MARVEL_CROSSOVER. Marvel crossover story not film's biological species atlas **Sources :** [marvel](https://www.marvel.com/comics/series) et [archiveComic](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/evidence-comics-v58.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-036 — CGD Alien story segment

**Œuvre exacte :** Alien, Predator & Planet of the Apes CGD 2026 · **Type :** `anthology_segment` · **Statut :** `anthology_alien_segment_not_separated`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** MARVEL_CROSSOVER. Do not mix multiple separate properties into one movie continuity **Sources :** [marvel](https://www.marvel.com/comics/series) et [archiveComic](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/evidence-comics-v58.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## PINBALL16 — 4 cibles

**Pinball.** Plans et mécanismes d'une table précise. Relever playfield, mode de score, mini-jeu, décor et VFX indépendamment, sans prétendre qu'il s'agit de la véritable colonie LV-426 ou de la vraie station Sevastopol.

### v90-037 — Aliens pinball table

**Œuvre exacte :** Aliens vs. Pinball · **Type :** `licensed_game_stage` · **Statut :** `work_level_index_gap_model_qa_pending`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** ZEN_GAME. Three distinct pinball tables with independent adaptations, commercial audio is not reusable **Sources :** [zen](https://zenstudios.com/news/aliens-vs-pinball-launches-today/) et [zenTable](https://zenstudios.com/games/pfx3-aliens-vs-pinball/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-038 — Alien Isolation pinball table

**Œuvre exacte :** Aliens vs. Pinball · **Type :** `licensed_game_stage` · **Statut :** `work_level_index_gap_model_qa_pending`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** ZEN_GAME. Three distinct pinball tables with independent adaptations, commercial audio is not reusable **Sources :** [zen](https://zenstudios.com/news/aliens-vs-pinball-launches-today/) et [zenTable](https://zenstudios.com/games/pfx3-aliens-vs-pinball/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-039 — AVP pinball table

**Œuvre exacte :** Aliens vs. Pinball · **Type :** `licensed_game_stage` · **Statut :** `work_level_index_gap_model_qa_pending`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** ZEN_GAME. Three distinct pinball tables with independent adaptations, commercial audio is not reusable **Sources :** [zen](https://zenstudios.com/news/aliens-vs-pinball-launches-today/) et [zenTable](https://zenstudios.com/games/pfx3-aliens-vs-pinball/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-040 — Pinball voice and music set

**Œuvre exacte :** Aliens vs. Pinball · **Type :** `licensed_audio` · **Statut :** `work_level_index_gap_model_qa_pending`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** ZEN_GAME. Three distinct pinball tables with independent adaptations, commercial audio is not reusable **Sources :** [zen](https://zenstudios.com/news/aliens-vs-pinball-launches-today/) et [zenTable](https://zenstudios.com/games/pfx3-aliens-vs-pinball/).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## TIGER94 — 2 cibles

**LCD rétro.** Inventorier états des segments LCD fixes, écran et overlay, évitant les spritesheets imaginaires à 8 directions d'un écran qui ne les comporte pas.

### v90-041 — Tiger fixed LCD enemy segments

**Œuvre exacte :** Operation: Aliens · **Type :** `fixed_lcd_asset` · **Statut :** `lcd_specific_assets_missing`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TIGER_HANDHELD. Fixed LCD graphic segments not 16-bit sprites **Sources :** [tiger](https://pexy.io/game/operation-aliens-tiger-handheld/) et [archiveRetro](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/game-classic-platforms-v73.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-042 — Tiger printed shell and HUD

**Œuvre exacte :** Operation: Aliens · **Type :** `physical_handheld` · **Statut :** `lcd_specific_assets_missing`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** TIGER_HANDHELD. Fixed LCD graphic segments not 16-bit sprites **Sources :** [tiger](https://pexy.io/game/operation-aliens-tiger-handheld/) et [archiveRetro](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/game-classic-platforms-v73.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## FATE21 — 2 cibles

**Jeu de plateau.** Inventaire des pions, cartes et objectifs de jeu, distinct du modèle filmique des acteurs et du Nostromo.

### v90-043 — Nostromo crew game pieces

**Œuvre exacte :** Alien: Fate of the Nostromo · **Type :** `miniature_group` · **Statut :** `title_indexed_components_not_mapped`.

**Ordre de travail :** Examiner emballage, SKU, vue face/profil/dos, peinture, moule et accessoires ; certifier uniquement les vues réellement photographiées. **Périmètre du nom :** RAVENSBURGER_BOARDGAME. Board-game art not film costume or ship photo **Sources :** [fate](https://boardgamegeek.com/boardgame/332321/alien-fate-nostromo) et [archiveTabletop](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/tabletop-v49.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-044 — Mission objectives and cards

**Œuvre exacte :** Alien: Fate of the Nostromo · **Type :** `boardgame_components` · **Statut :** `title_indexed_components_not_mapped`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** RAVENSBURGER_BOARDGAME. Board-game art not film costume or ship photo **Sources :** [fate](https://boardgamegeek.com/boardgame/332321/alien-fate-nostromo) et [archiveTabletop](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/tabletop-v49.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## KENNER98 — 2 cibles

**Figurine.** Voir provenance du moule / SKU / année / dos de boîte. Une photo commerciale n'autorise pas à copier l'image dans le jeu.

### v90-045 — Hive Wars Acid Alien boxed figure

**Œuvre exacte :** Aliens Hive Wars figures · **Type :** `collector_variant` · **Statut :** `toy_sculpt_variant_mold_qa`.

**Ordre de travail :** Examiner emballage, SKU, vue face/profil/dos, peinture, moule et accessoires ; certifier uniquement les vues réellement photographiées. **Périmètre du nom :** KENNER_COLLECTIBLE. 1998 packaging photos are seller references without image reuse permission **Sources :** [kenner](https://www.2000collectabletoys.jp/product/16351) et [figure](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-046 — Night Cougar versus Panther mold

**Œuvre exacte :** Aliens Hive Wars figures · **Type :** `sculpt_comparison` · **Statut :** `toy_sculpt_variant_mold_qa`.

**Ordre de travail :** Examiner emballage, SKU, vue face/profil/dos, peinture, moule et accessoires ; certifier uniquement les vues réellement photographiées. **Périmètre du nom :** KENNER_COLLECTIBLE. 1998 packaging photos are seller references without image reuse permission **Sources :** [kenner](https://www.2000collectabletoys.jp/product/16351) et [figure](https://www.figurerealm.com/actionfigure?action=seriesitemlist&id=189&ssid=-1).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## AUDIBLE — 3 cibles

**Audio.** Vérifier les épisodes, voix, sons, situations et licences; la bande-son n'établit aucune géométrie d'apparence officielle.

### v90-047 — Out of the Shadows episode roster

**Œuvre exacte :** Alien Audible Original Dramas · **Type :** `audio_adaptation` · **Statut :** `three_titles_indexed_no_per_episode_assets`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** AUDIO_ADAPTATION. Audio does not provide official turnaround angles **Sources :** [audible](https://www.audible.fr/series/Alien-The-Audible-Original-Dramas-Livres-Audio/B071DDRV7F).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-048 — River of Pain episode roster

**Œuvre exacte :** Alien Audible Original Dramas · **Type :** `audio_adaptation` · **Statut :** `three_titles_indexed_no_per_episode_assets`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** AUDIO_ADAPTATION. Audio does not provide official turnaround angles **Sources :** [audible](https://www.audible.fr/series/Alien-The-Audible-Original-Dramas-Livres-Audio/B071DDRV7F).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-049 — Sea of Sorrows episode roster

**Œuvre exacte :** Alien Audible Original Dramas · **Type :** `audio_adaptation` · **Statut :** `three_titles_indexed_no_per_episode_assets`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** AUDIO_ADAPTATION. Audio does not provide official turnaround angles **Sources :** [audible](https://www.audible.fr/series/Alien-The-Audible-Original-Dramas-Livres-Audio/B071DDRV7F).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## FILM_TV — 3 cibles

**Film/série.** Faire signer les captures aux bons plans, épisodes, versions, CGI/pratique ou concept. Ne pas mélanger animatroniques et variantes de maquillage sans preuve.

### v90-050 — Alien 3 theatrical versus alternate cut

**Œuvre exacte :** Films / Alien Earth / Romulus · **Type :** `edition_comparison` · **Statut :** `existing_titles_need_per_scene_view_validation`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** SCREEN_MEDIA. No new biological caste inferred from cut or VFX variants **Sources :** [archiveFilm](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/films-multireference-v66.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-051 — Romulus concept versus finished shots

**Œuvre exacte :** Films / Alien Earth / Romulus · **Type :** `model_correlation` · **Statut :** `existing_titles_need_per_scene_view_validation`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** SCREEN_MEDIA. No new biological caste inferred from cut or VFX variants **Sources :** [archiveFilm](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/films-multireference-v66.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-052 — Alien Earth episode creature and props

**Œuvre exacte :** Films / Alien Earth / Romulus · **Type :** `series_asset_inventory` · **Statut :** `existing_titles_need_per_scene_view_validation`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** SCREEN_MEDIA. No new biological caste inferred from cut or VFX variants **Sources :** [archiveFilm](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/films-multireference-v66.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## MOBILE — 2 cibles

**Build mobile.** Garder J2ME, BREW, port iOS/Android et différentes résolutions séparés, même avec nom d'ennemi identique.

### v90-053 — Unleashed J2ME enemies and weapons

**Œuvre exacte :** Aliens Unleashed J2ME and BREW · **Type :** `platform_assets` · **Statut :** `existing_mobile_title_device_frames_pending`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** MOBILE_EDITION. One handset/build does not certify another **Sources :** [archiveMobile](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/global-mobile-v57.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-054 — Unleashed BREW enemies and weapons

**Œuvre exacte :** Aliens Unleashed J2ME and BREW · **Type :** `platform_assets` · **Statut :** `existing_mobile_title_device_frames_pending`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** MOBILE_EDITION. One handset/build does not certify another **Sources :** [archiveMobile](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/global-mobile-v57.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## RETRO — 2 cibles

**Jeu rétro.** Chaque ROM/port/région est une source distincte. Comparer couleurs, proportions, mouvements, projectiles, stages, noms sur HUD.

### v90-055 — Alien 3 console-port stages

**Œuvre exacte :** Aliens classic PC and console ports · **Type :** `port_specific_stage_assets` · **Statut :** `existing_game_titles_per_port_sprites_pending`.

**Ordre de travail :** Inventorier plan, salles, portes, véhicules, accessoires, atmosphère et collisions uniquement à partir d'une carte/capture authentique de cette édition. **Périmètre du nom :** VINTAGE_GAME_EDITION. No mixing console palette/build with a different cartridge **Sources :** [archiveRetro](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/game-classic-platforms-v73.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

### v90-056 — Aliens A Comic Book Adventure DOS backgrounds

**Œuvre exacte :** Aliens classic PC and console ports · **Type :** `retro_background_assets` · **Statut :** `existing_game_titles_per_port_sprites_pending`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** VINTAGE_GAME_EDITION. No mixing console palette/build with a different cartridge **Sources :** [archiveRetro](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/game-classic-platforms-v73.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## CUT — 1 cibles

**Unreleased.** Quarantaine des concepts/ROM inédits : aucune promotion dans le jeu livré sans preuve et décision éditoriale.

### v90-057 — Check Six unreleased xenomorph concepts

**Œuvre exacte :** Colonial Marines Check Six pre-release · **Type :** `cut_creature_reference` · **Statut :** `already_indexed_unshipped_art_qa`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** UNRELEASED_CONCEPT. Never present unshipped demo as released gameplay **Sources :** [archiveCut](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/global-cancelled-v57.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## CARDS — 1 cibles

**Carte.** Le nom, l'illustration et l'effet de carte sont des éléments séparés. Une reine illustrée ne crée pas une nouvelle lignée biologique.

### v90-058 — Legendary Queen Mother card variants

**Œuvre exacte :** Legendary Encounters Alien · **Type :** `card_illustration_variants` · **Statut :** `deck_level_existing_per_card_identity_gap`.

**Ordre de travail :** Indexer illustration précise, numéro/variant, auteur, personnage, créature, stage et arsenal ; interdire la fusion à un design filmique du même nom. **Périmètre du nom :** LICENSED_CCG. Painted card design not biological queen lineage **Sources :** [archiveCard](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/legendary-v52.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**


## ATTRACTION — 1 cibles

**Lieu réel.** Distinguer attraction officielle, revival non licencié, costume d'acteur, décor physique et affiche promotionnelle.

### v90-059 — Alien War Xeno costume builds

**Œuvre exacte :** Alien War and Alien Escape · **Type :** `live_suit_variants` · **Statut :** `venue_level_existing_costume_photo_gap`.

**Ordre de travail :** Comparer l'identité, les accessoires, les variantes de support et les interactions; détailler corps/équipement/effets uniquement avec preuves. **Périmètre du nom :** LIVE_ATTRACTION. Licensed vs unlicensed revival cannot be combined **Sources :** [archiveAttraction](https://github.com/darknigthmare/alien_base/blob/main/data/research/aliens-survivor/2026-11-30/source/data/franchise/references/global-attractions-v57.json).

**Contrôle anti-faux :** rechercher homonymes, figurinisation, cut-content, repaint, autre édition ou image promotionnelle avant rapprochement. En cas de doute, garder `NOT_1_TO_1_APPROVED`. **Actuellement : 0 frame approuvée, 0 sprite produit, aucun droit d'image acquis.**

