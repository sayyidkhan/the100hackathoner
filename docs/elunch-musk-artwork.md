# E-Lunch Musk artwork and realistic Blender rebuild

Hackathon #086 retains the original landing-page images for its Artwork view. The interactive scene has been rebuilt after the user rejected the previous head and body and selected a realistic direction.

## Current implementation

- `public/landing/artifacts/elunch-musk.js`: interactive viewer adapter and physical materials.
- `public/landing/artifacts/elunch-kitchen-v1.bin` contains the simplified material batches and precomputed attributes in a gzip-compressed binary.
- `scripts/assets/rebuild-elunch-realistic.py`: native scene authoring and export.
- `scripts/assets/elunch-human.py`: anatomical source mesh and initial portrait render.
- `scripts/assets/elunch-portrait.py` fits the sculpt and bakes the artwork into the portrait material.
- `output/elunch-musk/rebuild/elunch-chef-scene.blend`: editable complete scene.
- `output/elunch-musk/rebuild/elunch-chef-scene.glb`: portable scene export.
- `output/elunch-musk/rebuild/scene.png`, `portrait.png`, `profile.png`, `clay-portrait.png`: actual Blender review renders.

The chef uses a cropped PrintedReality bust. The portrait script fits the sculpt to 23 landmarks from the light artwork using a regularized radial basis function. It adjusts the eye openings, smile, cheeks, chin and hat together. The fit uses measurements taken on the original sculpt in the 800 × 1000 orthographic review at 1.55 units high. The lower sculpt follows the neck profile and shares shading normals across the overlap.

The artwork supplies detail inside the facial oval. The material compensates for the strong left lighting and blends into the artist’s hair, temples, ears and profile. A 3072-pixel Cycles emission bake stores this mix in the original UV layout. The web texture is 2048 pixels across. The foreground skin retains some of the original midtones after tone mapping so the key light doesn’t darken the eye sockets and smile twice. The neck mask tapers behind the chin to preserve the beard shadow. The mouth opening is recessed into the sculpt. The exposed teeth are part of the texture. The project has a single frontal reference, so the profile remains an approximation.

The neck, shoulders, arms and hands use MakeHuman anatomical topology. Their shared base colour (`#D99677`) is the median of seven sRGB patches across the fitted forehead and cheeks. The browser preserves that hue through tone mapping while retaining directional shading. The packed model test compares the neck, each arm and the hands against the portrait texture. The serving pose uses skin weights; finger phalanges bend around the tray, and a constrained thumb solve rests the thumbs on its rim. The fitted cotton shirt and charcoal apron have separate cloth surfaces. The hat, kitchen, four meals, furniture and utensils are native Blender geometry. There is no raster face plane, external generation service or fal dependency.

The original full-resolution geometry is preserved in the compressed source OBJ. The editable kitchen contains the fitted sculpt. UV seams are split during browser export to preserve texture alignment. The source suit is cropped away, and a tapered cervical mesh connects the jaw to the shirt opening. The chef hat overlaps the upper skull. Surface colours are applied once, with the correct sRGB texture colour space. A vertex mask blends only the lower neck into the body material in both Blender and Three.js; facial texture detail remains intact. Steam rises from the presented tray while the portrait stays still. Pause and reduced-motion controls freeze the steam. The original Artwork view is unchanged.

Meal containers are continuous tapered ceramic shells; the held box tilts toward the viewer. Chicken has cut faces and roasted vertex colour, with individually modelled rice and broccoli. Native and browser materials include restrained cloth/stone bump detail.

## Artist portrait and attribution

[Elon Musk bust by PrintedReality](https://pinshape.com/items/50171) is listed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The OBJ, MTL and texture were downloaded through the signed-in Pinshape browser on 2026-12-08. Unmodified originals and the modification record are in `output/elunch-musk/rebuild/source/printed-reality/`.

The project exhibit visibly credits the artist and links the source and licence. Preserve that credit when redistributing the scene. Changes include cropping the bust, fitting the expression, blending the supplied artwork into the UV texture, placement on the chef and web geometry simplification. This adaptation is not endorsed by the artist.

## Source assets and licensing

Original product image: `client/public/landing/scene3-reveal-light.png` in the local `elunch-musk` repository, copied unchanged to `public/landing/assets/projects/086-elunch-musk-chef-light-v2.png`. The dark counterpart is also unchanged.

The anatomical topology, shape targets and rig weights are official MakeHuman core assets, licensed CC0. Source files and a pinned Git commit manifest are retained under `output/elunch-musk/rebuild/source/`. See [MakeHuman's asset licence](https://static.makehumancommunity.org/about/license.html) and the downloaded `LICENSE.md` there. Only asset data is used; MakeHuman application code is not bundled.

The fit reads the existing `source/reference-landmarks.json` measurements. The earlier anatomical face fitting script is retained for provenance.

## Rebuild and verification

Run `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/assets/rebuild-elunch-realistic.py` from this repository. Append `-- --web-only` to the Blender command to skip review renders and the editable scene save during web iteration. Then run `node scripts/assets/pack-elunch.mjs` to pack the exported `web-source.json` and `contacts.raw` together and encode the baked `portrait-albedo.png` as WebP. The local source data make rebuilds independent of network access and MediaPipe.

Checks: `node --test scripts/tests/elunch-musk.test.mjs`, `npm run build`, and browser inspection of light/dark themes, rotation and framing. Tests cover finite geometry, valid indices, scene bounds, four meals, material batching, wrist thickness, finger separation, collar coverage, contact shading and skin colour.

Previous model and authoring files are preserved in `output/elunch-musk/archive/pre-rebuild/`. They are no longer imported by the site. The rejected stylized draft is also archived there.

Local preview: `http://127.0.0.1:4321/hackathons/86/?view=3d#project-exhibit`.

## Proportion and pose refinement

The portrait was enlarged and lowered to shorten the exposed neck. The band arches at the forehead and the crown follows the taller shape in the original artwork. Shoulder breadth was reduced, sleeves extended and hemmed, with restrained cloth folds. The hand pose keeps the wrists aligned with the forearms and the thumbs against the tray rim. Four meals have more rice detail and diagonally presented chicken slices; the shelf bowl is now a hollow vessel. Web lighting uses a softer key, brighter fill, and less yellow tint.

## Hat and hand fit

The toque band is measured from the skull perimeter with a small cloth clearance, a lower sewn edge, and a connected pleated crown. The forearm distributes the palm rotation from elbow to wrist. The hand rig uses a uniform scale of 0.72, with the wrist drawn in toward the tray corner. The packed model tests check fingertip reach, the depth of the grip in profile and thumb placement. Three fingers support the tilted dish underneath, the index finger curls over its front edge and the thumb rests against the rim. The neck widens at the collar and curves into the nape behind the jaw. The shirt has a relaxed chest, folds at the sleeve hems and tension lines that converge at the armpits.

The web model carries a separate contact shade value for each skin vertex. Short rays sample nearby fingers, the dish, sleeves, jaw and collar. The shader applies that shade after the skin colour adjustment, keeping the base colour available for comparison with the portrait. Two scales of grain use model coordinates so the texture stays in place when the viewer rotates the kitchen.

## Repository contents

The current editable `.blend`, review renders, authoring scripts, licensed source assets and web assets are checked in. `Musk.obj.gz` preserves the original portrait OBJ losslessly; the authoring script extracts it into a temporary directory when the uncompressed local copy is absent. The recorded SHA-256 applies to the decompressed original OBJ.

Rejected drafts, intermediate fitting outputs, browser screenshots and the duplicate `.glb` export remain local and are ignored by Git. The complete scene rebuild regenerates the GLB and review renders.

## Standing chef

The chef wears charcoal trousers fitted to the posed MakeHuman hips and legs, with two closed kitchen clogs on the oak plinth. The lower cabinets extend to the lowered floor, leaving a clear aisle behind the island. Rotating toward either end widens the framing to include the shoes. Reset view restores the closer front composition of the chef presenting the meal.

The rear wall, shelves and oven form a separate run from the island. The counter, hob and prepared portions move together so the standing chef can hold the fourth tray over the work surface without his apron entering its edge. Clearance checks run against the packed triangles used by the browser.

## Rear kitchen details

The original light and dark artwork guide the rear counter layout. A black kettle and wire-clasp pantry jar sit to the left, with a pepper mill and knife block beside the oven. The lower oak shelf has a stoppered bottle and dark bowl. The upper shelf holds a small potted basil plant. The 3D viewer uses a transparent material for the glass jar and bottle. The chef, his serving pose and the four meals retain their placement.

## Studio finishes and lighting

The island uses vertical timber grain, brass pulls, a rounded stone edge and a recessed shadow line. A maple board with whole and sliced lemons balances the induction glass. The two floating shelves have warm recessed lights. The oven doors have separate glazing, racks, handles and timer indicators. The original flat artwork remains available through the Artwork control.

The Blender export runs `scripts/assets/elunch-occlusion.py` against the scene geometry. It traces short hemisphere rays into a shared 512 × 512 grayscale texture for the worktops, backsplash, wall, shelves and board. The smaller props and food carry a single shade value per vertex. If the furniture dimensions change, update the plane coordinates in that script and rebuild both files together.

The viewer generates seamless grain and stone textures locally. These share the first UV set with their bump maps. The contact texture uses the second UV set and stays fixed as the camera orbits. The kitchen has its own studio reflections and light settings in `public/landing/scene.js`. The browser and Blender use different lighting and procedural shaders, so use the interactive exhibit for final visual checks.
