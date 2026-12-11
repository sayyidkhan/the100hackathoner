# E-Lunch Musk artwork and realistic Blender rebuild

Hackathon #086 retains the original landing-page images for its Artwork view. The interactive scene has been rebuilt after the user rejected the previous head and body and selected a realistic direction.

## Current implementation

- `public/landing/artifacts/elunch-musk.js`: interactive viewer adapter and physical materials.
- `public/landing/artifacts/elunch-kitchen-v1.bin` contains the simplified material batches and precomputed attributes in a gzip-compressed binary.
- `scripts/assets/rebuild-elunch-realistic.py`: native scene authoring and export.
- `scripts/assets/elunch-human.py`: anatomical source mesh and initial portrait render.
- `scripts/assets/fit-elunch-human.py`: offline fitting of the anatomical face to measured reference proportions.
- `output/elunch-musk/rebuild/elunch-chef-scene.blend`: editable complete scene.
- `output/elunch-musk/rebuild/elunch-chef-scene.glb`: portable scene export.
- `output/elunch-musk/rebuild/scene.png`, `portrait.png`, `profile.png`, `clay-portrait.png`: actual Blender review renders.

The portrait is an actual sculpted head by PrintedReality, cropped from its original bust and fitted to the chef in Blender. The original UV texture is retained, including across the profile; the browser uses the same UVs and a physical material. The portrait now has a restrained smile sculpted into the lip corners and cheeks. It remains an approximation of the landing-page expression, rather than an exact reconstruction.

The neck, shoulders, arms and hands use MakeHuman anatomical topology. The serving pose uses skin weights; finger phalanges bend around the tray, and a constrained thumb solve rests the thumbs on its rim. The fitted cotton shirt and charcoal apron have separate cloth surfaces. The hat, kitchen, four meals, furniture and utensils are native Blender geometry. There is no raster face plane, external generation service or fal dependency.

The head retains its full source geometry in the editable file with a reversible decimation modifier for export. UV seams are split during browser export to preserve texture alignment. The source suit is cropped away, and a tapered cervical mesh connects the jaw to the shirt opening. The chef hat overlaps the upper skull. Surface colours are applied once, with the correct sRGB texture colour space. A vertex mask blends only the lower neck into the body material in both Blender and Three.js; facial texture detail remains intact. Steam rises from the presented tray while the portrait stays still. Pause and reduced-motion controls freeze the steam. The original Artwork view is unchanged.

Meal containers are continuous tapered ceramic shells; the held box tilts toward the viewer. Chicken has cut faces and roasted vertex colour, with individually modelled rice and broccoli. Native and browser materials include restrained cloth/stone bump detail.

## Artist portrait and attribution

[Elon Musk bust by PrintedReality](https://pinshape.com/items/50171) is listed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The OBJ, MTL and texture were downloaded through the signed-in Pinshape browser on 2026-12-08. Unmodified originals and the modification record are in `output/elunch-musk/rebuild/source/printed-reality/`.

The project exhibit visibly credits the artist and links the source and licence. Preserve that credit when redistributing the scene. Changes include cropping the bust, uniform scaling, placement on the chef, and web geometry simplification. This adaptation is not endorsed by the artist.

## Source assets and licensing

Original product image: `client/public/landing/scene3-reveal-light.png` in the local `elunch-musk` repository, copied unchanged to `public/landing/assets/projects/086-elunch-musk-chef-light-v2.png`. The dark counterpart is also unchanged.

The anatomical topology, shape targets and rig weights are official MakeHuman core assets, licensed CC0. Source files and a pinned Git commit manifest are retained under `output/elunch-musk/rebuild/source/`. See [MakeHuman's asset licence](https://static.makehumancommunity.org/about/license.html) and the downloaded `LICENSE.md` there. Only asset data is used; MakeHuman application code is not bundled.

Earlier MediaPipe fitting scripts and measurements are retained for provenance, but are no longer used for the portrait.

## Rebuild and verification

Run `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/assets/rebuild-elunch-realistic.py` from this repository. Then run `node scripts/assets/pack-elunch.mjs` to simplify the exported web-source.json and regenerate the binary and WebP portrait. The local source data make rebuilds independent of network access and MediaPipe.

Checks: `node --test scripts/tests/elunch-musk.test.mjs`, `npm run build`, and browser inspection of light/dark themes, rotation and framing. Tests cover finite geometry, valid indices, scene bounds, four meals, material batching, and the skin-colour multiplication regression.

Previous model and authoring files are preserved in `output/elunch-musk/archive/pre-rebuild/`. They are no longer imported by the site. The rejected stylized draft is also archived there.

Local preview: `http://127.0.0.1:4321/hackathons/86/?view=3d#project-exhibit`.

## Proportion and pose refinement

The portrait was enlarged and lowered to shorten the exposed neck. The hat has a shorter crown and band, with clearance around the skull. Shoulder breadth was reduced, sleeves extended and hemmed, with restrained cloth folds. Bone transforms now fit both endpoints, and smaller hands support a larger tray from beneath with thumbs toward the rim. Four meals have more rice detail and diagonally presented chicken slices; the shelf bowl is now a hollow vessel. Web lighting uses a softer key, brighter fill, and less yellow tint.

## Hat and hand fit

The toque band is measured from the skull perimeter with a small cloth clearance, a lower sewn edge, and a connected pleated crown. Each finger chain has an individual contact target under the tilted tray; thumb targets follow the side rim. The updated fit was checked from front and side in the browser.

## Repository contents

The current editable `.blend`, review renders, authoring scripts, licensed source assets and web assets are checked in. `Musk.obj.gz` preserves the original portrait OBJ losslessly; the authoring script extracts it into a temporary directory when the uncompressed local copy is absent. The recorded SHA-256 applies to the decompressed original OBJ.

Rejected drafts, intermediate fitting outputs, browser screenshots and the duplicate `.glb` export remain local and are ignored by Git. The complete scene rebuild regenerates the GLB and review renders.

## Standing chef

The chef wears charcoal trousers fitted to the posed MakeHuman hips and legs, with two closed kitchen clogs on the oak plinth. The lower cabinets extend to the lowered floor, leaving a clear aisle behind the island. Rotating toward either end widens the framing to include the shoes. Reset view restores the closer front composition of the chef presenting the meal.

The rear wall, shelves and oven form a separate run from the island. The counter, hob and prepared portions move together so the standing chef can hold the fourth tray over the work surface without his apron entering its edge. Clearance checks run against the packed triangles used by the browser.

## Rear kitchen details

The original light and dark artwork guide the rear counter layout. A black kettle and wire-clasp pantry jar sit to the left, with a pepper mill and knife block beside the oven. The lower oak shelf has a stoppered bottle and dark bowl. The upper shelf stays empty. The 3D viewer uses a transparent material for the glass jar and bottle. The chef, his serving pose and the four meals retain their placement.
