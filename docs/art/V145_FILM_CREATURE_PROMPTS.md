# V145 — Legacy film-creature additions and anatomy correction

Five accepted edit calls. All output PNG pixels are preserved unchanged from image_gen; only byte-for-byte copies are made. No 1:1 conformity or final animation approval. Historical v128 manifests stay unchanged.

## fr_iso_facehugger_anatomy_correction

Reference: `/workspace/scratch/130c752ddf7f/aliens-survivor/assets/enemies/individual_v145/fr_iso_facehugger.png`

Output target: `assets/enemies/individual_v145/fr_iso_facehugger.png`

Status: GENERATED_REVIEW_PENDING

```text
Edit this one already generated overhead east-facing facehugger sprite. Correct ONLY its limb count: the current drawing has SIX legs; it must have EIGHT separate finger-like jointed walking legs in FOUR pairs. Keep the existing central dorsal body, the two side sacs, its beige coloration, the long annulated tail to the left, its detailed hand-painted 2D finish and the exact directly-overhead orthographic camera. Add the missing fourth leg to the upper side and fourth leg to the lower side, attached naturally near the front of the central torso. Spread all eight fingers enough that a viewer can count exactly FOUR above the center axis and exactly FOUR below; no overlaps hiding a finger, no extra digits beyond the eight legs. Every leg tip and the complete tail must fit comfortably in a genuinely transparent square canvas. Preserve east facing (front at right, tail left), dorsal surface up. No background, shadow, text, label, border, human, egg, UI or effects. One corrected single creature only.
```

## runner_passing_v145

Reference: `/workspace/scratch/130c752ddf7f/aliens-survivor/assets/enemies/xeno_runner/alien3_1992/stalk_a.png`

Output target: `assets/enemies/xeno_runner/alien3_1992/passing.png`

Status: GENERATED_REVIEW_PENDING

```text
Edit the supplied single Runner creature sprite into one intermediate PASSING animation pose for the existing Alien3 Runner slow walk cycle. Preserve the reference image's exact bronze-brown chitin, smooth elongated dome, lean ribbed torso, no dorsal breathing tubes, long tail, slightly elevated profile camera, east-facing direction, lighting, overall scale and canvas registration. Keep the hip center and body in the same position; do not rotate the camera. Change the four legs into a compact passing position: the near front forearm is bent vertically and its hand passes beneath the shoulder; the near hind knee swings forward and its foot passes beneath the hips; far front and far hind limbs support the body in the complementary intermediate stance. All four distinct limbs remain anatomically connected and readable. The tail may follow through by a very small amount, with the entire blade tip visible. Preserve transparent background and original square composition, no floor, shadow, particles, text, panels or duplicate creature. Exactly one compatible game animation frame.
```

## runner_stalk_b_v145

Reference: `/workspace/scratch/130c752ddf7f/aliens-survivor/assets/enemies/xeno_runner/alien3_1992/stalk_a.png`

Output target: `assets/enemies/xeno_runner/alien3_1992/stalk_b.png`

Status: GENERATED_REVIEW_PENDING

```text
Edit the supplied single Runner creature sprite into the OPPOSITE CONTACT frame, STALK_B, of the same Alien3 Runner slow walk cycle. Preserve the exact bronze-brown smooth elongated dome, lean body, four limbs, no back breathing tubes, long segmented tail, detailed 2D rendering, lighting, slightly elevated profile camera facing east, scale and square transparent canvas. Keep pelvis/head/torso in the same image positions. Only reverse the leg support compared with the reference: the NEAR front arm now reaches BACK under the chest, with elbow folded and near hand planted beneath/behind the shoulder; the NEAR hind leg reaches FORWARD under the abdomen and plants closer to the front of the hips. The FAR front arm extends FORWARD to the right, and the FAR hind leg extends BACK to the left. The reverse contact must be visibly unambiguous: do not repeat the reference's near front hand extended to the right and near hind foot extended left. Keep four connected limbs only. Small natural tail follow-through, full tail and tips inside frame. No camera change, scene, floor, shadow, text, border, effects or duplicate. One independent frame only.
```

## stompy_passing_v145

Reference: `/workspace/scratch/130c752ddf7f/aliens-survivor/assets/enemies/xeno_stompy/isolation_2014/stalk_a.png`

Output target: `assets/enemies/xeno_stompy/isolation_2014/passing.png`

Status: GENERATED_REVIEW_PENDING

```text
Edit the supplied isolated Alien: Isolation creature sprite into one intermediate PASSING animation frame for its existing slow bipedal walk cycle. Preserve this exact dark graphite smooth-domed creature identity, four dorsal tubes, very long legs, long tail, detailed materials and lighting, slightly elevated oblique profile camera facing right, square transparent canvas, overall sprite scale and center. Do not zoom the creature up to fill the canvas. Keep its head, upper torso and pelvis at their current coordinates. Change the gait from the wide stride to a compact passing pose: the planted supporting leg is nearly vertical beneath the pelvis; the other leg bends at the knee and swings forward with its foot lifted just above the ground line beside the support foot. Both arms shift subtly into a complementary relaxed walking swing. Keep two arms and two legs clearly separate and connected, complete tail visible to the left with only minor follow-through. No floor, shadow, scenery, lettering, panel, particles or second creature. One animation frame preserving original canvas registration and transparent RGBA.
```

## runner_passing_alpha_cleanup_v145

Reference: `/workspace/scratch/130c752ddf7f/generated_images/exec-e78c4efc-478a-4ccd-907c-57da02f6162d.png`

Output target: `assets/enemies/xeno_runner/alien3_1992/passing.png`

Status: GENERATED_REVIEW_PENDING

```text
Clean the background of this single Runner animation sprite. Remove completely the accidental grey-white cloudy area across the TOP and every stray colored background fleck. Everything outside the creature's precise silhouette must be genuine fully transparent alpha. Preserve the creature itself exactly: its current bronze-brown surface, detailed head, four limbs, current passing gait pose, long curled tail, east-facing slightly elevated profile camera, framing, position and scale. Do not alter or redesign any anatomy or pose, do not add a floor or shadow. Keep every limb and full tail tip. Return one isolated clean transparent RGBA PNG of the same creature at the same canvas size; no text, panels, outlines, scene, haze or additional objects.
```

## Accepted output selection

- Facehugger Isolation: corrected eight-limb output replaces the initial six-limb candidate. The original source remains in the generation journal.
- Runner passing: the first result contained an opaque cloudy top-background artifact; the final cleanup output is selected.
- Runner stalk_b and Isolation passing: original accepted edit outputs selected.
- New states are recorded in `data/film-creature-additions.v145.json`; no historical refusal or missing-file statement is rewritten.
