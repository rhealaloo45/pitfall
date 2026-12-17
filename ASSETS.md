# Asset & licence manifest

Everything a visitor downloads is listed here: its source, author, licence, and any changes made. Nothing comes from a game, a scraped website or an asset store.

## Code libraries (loaded at runtime from jsDelivr)

| Asset | Source | Author | Licence | Used for | Modifications |
|---|---|---|---|---|---|
| three.js r0.160.0 core (`three.module.js`) | https://cdn.jsdelivr.net/npm/three@0.160.0 | three.js authors | MIT | Rendering in all pages | None |
| three.js add-ons: `GLTFLoader` (circuit, street kit, room), `DRACOLoader` and its decoder (`libs/draco/gltf/`, the room), `BufferGeometryUtils`, `RoundedBoxGeometry`, `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass`, `OutputPass`, `GTAOPass`, `CSM` | same package, `examples/jsm/` | three.js authors | MIT (same licence file as the core) | Geometry helpers, post-processing, ambient occlusion, cascaded shadows | None |

The MIT licence requires keeping the copyright notice. It ships inside the files served from the CDN (`Copyright 2010-2023 Three.js Authors`, SPDX `MIT`). Dev-only test tooling (`three` from npm, Playwright preinstalled in CI images) is never shipped to visitors.

## Fonts

| Asset | Source | Author | Licence |
|---|---|---|---|
| Titillium Web (400/600/700/900) | Google Fonts | Accademia di Belle Arti di Urbino | SIL Open Font License 1.1 |

## 3D models: all original, generated in code

| Model | File | Notes |
|---|---|---|
| Open-wheel race car "Laloo Racing #27" | `src/vehicle/car-model.js` | Lofted bodywork, airfoil wings, halo, wheels with fictional "PITLINE" sidewalls. Inspired by modern single-seater proportions; no real team's shapes, logos or liveries. |
| City blocks, shop fronts, AC units, awnings, signs, rooftop water tanks | `src/mumbai/buildings.js`, `src/mumbai/facades.js` | Facade types are generic Mumbai building vocabularies drawn from general knowledge (grilled windows, chajjas, Art Deco bands, Indo-Gothic arches, chawl galleries). Shop names are fictional and generic (e.g. "Cutting Chai", "Vada Pav Corner"). |
| Landmarks: Gateway of India, Taj Mahal Palace, Bandra–Worli Sea Link pylons, Bandra Fort, Villa Theresa High School, K. C. College, KJSIT, Pit Wall | `src/mumbai/landmarks.js` | Stylised, game-scale interpretations of public buildings, from general public knowledge and the text sources below. No photos or models were copied. In-game panels label them as stylised. |
| Trees (rain tree, gulmohar, peepal, Ashoka, coconut palm), shrubs, lamps, taxis, autos, BEST-style buses, cars, pedestrians, boats, tetrapods | `src/mumbai/props.js` | Generic vehicles built from extruded side profiles; no manufacturer models or branding. Pedestrians are simple generic figures. |
| Cones, barricades, crates, beach ball, stumps, stools, chai glasses, pigeons, ramps | `src/mumbai/play.js` | |
| Roads, terrain, sea, sky, distant suburbs | `src/mumbai/*.js` | Shaders and geometry written for this project. |
| Original circuit (track, kart, buildings) | `circuit.html` | From the Claude Design handoff for this project. Procedural; its optional GLB hook is empty, so no external model loads. |

## Textures and images

* **Textures:** apart from the Blender room's baked textures (below), every texture is generated at runtime — painted on an HTML canvas or computed from tileable noise in JavaScript (facade and ground texture arrays, foliage atlas, carbon weave, wave normals, livery, signs, tyre sidewalls) — and uploaded with mipmaps. The sky is computed in a shader. None are image files.
* **Menu previews (`assets/previews/*.webp`):** screenshots of this project's own renderer, captured by `tests/make-previews.mjs`.
* **`assets/stills/mumbai-gp-car.webp`:** a frame from this project's own renderer (Mumbai GP), used behind "One more thing" and as the framed picture in the landing page's room.
* **The landing-page drive (`src/story/`):** street, cows, people and the room's stand-in (shown until the Blender room below has loaded) are generated in code; the car is this project's procedural car. The stand-in recreates Rhea's own desk with original stand-ins: a logo-free curved monitor and keyboard, a black-and-teal repaint of this project's car as the model car, a generic driver figurine, and "eat sleep code" set in the three.js Helvetiker font (helvetiker_bold.typeface.json, from the three.js examples, MIT).
* **`assets/stills/opening-wide.webp`, `opening-tall.webp`:** the drive's opening frame, rendered by this project (`node tests/opening-stills.mjs`); shown while the 3D starts up.
* **`assets/models/street-kit.glb`:** parked cars and taxis, street lights, benches, bins, a hydrant, traffic cones, a barrel and a barrier, and boats for Marine Drive. All CC0 (public domain): cars, street furniture and boats by [Quaternius](https://quaternius.com/); the taxi and hatchback by [KayKit / Kay Lousberg](https://kaylousberg.com/); downloaded from [Poly Pizza](https://poly.pizza/). Packed into one file with meshopt compression (glTF-Transform) and re-materialled in code (`src/story/props.js`).

## The room, modelled in Blender

* **`assets/room/*.glb` and `assets/room/{shell,walls,floor,furniture,shelves,props}*.webp`:** Rhea's room, modelled for this project in Blender 5.2 (desk, chair, monitor on an arm, desk things, shelves, a hardtail bike, Lego-style F1 cars, prints, pinboard). All original models: no real logos, team liveries, brick-maker logos or minifigures, and the book spines show subjects only (no titles, authors or publishers). The night lighting is baked in Cycles into one texture per part (denoised with Blender's built-in OpenImageDenoise), and the meshes are Draco-compressed. `-s` files are the smaller textures phones load.
* **Printed things in the room** (posters, prints, the sticky note, badge, lanyard, timetable, card, book spines): drawn by this project's scripts in the fonts that ship with Blender: Inter (SIL Open Font License 1.1) and DejaVu Sans Mono (Bitstream Vera / DejaVu font licence, free to use and redistribute). The handwriting is this project's own stroke font.
* **`assets/room/view-{night,sunset,day}*.webp`, the view out of the back window:** rendered in Blender (Cycles) from real map data around Marine Drive, Mumbai: coastline, buildings and roads from OpenStreetMap, © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), fetched through the Overpass API. The site credits OpenStreetMap in the footer and in the window's card. Building heights and colours, the promenade lights and the Chowpatty stalls are approximations added in the render.
  * Moon (night): NASA Scientific Visualization Studio, "CGI Moon Kit", `lroc_color_2k.jpg` (LRO camera data), public domain as NASA imagery.
  * Skies: [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) for sunset and [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) for day, both from Poly Haven, CC0. The sunset's sun direction was moved for the picture.
* The Blender files and the downloaded sources stay out of the repository.

## The street, modelled in Blender

* **`assets/street/street.glb` and `assets/street/light-*.webp`:** the drive's buildings, pavements, kerbs, trees and palms, modelled for this project by script in Blender 5.2 (`blender/scripts/street/build.py`). The Art Deco style (rounded corners, curved eyebrows over the windows, portholes) follows Marine Drive's real buildings; no photo, logo or building design was copied. The evening light is baked in Cycles (on the big surfaces as light maps, on the small parts onto their corners), and the mesh is Draco-compressed. `-s` files are the smaller textures phones load. The moving things (cars, people, cows, lights) stay as the site's own code.
* **Tiling textures** (`asphalt`, `pavers`, `plaster`): [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Interlocking Concrete Pavers](https://polyhaven.com/a/interlocking_concrete_pavers) and [Beige Wall 001](https://polyhaven.com/a/beige_wall_001), from Poly Haven, CC0, resized and converted to WebP.
* **`shops*.webp`, `leaves*.webp`, `fronds*.webp`:** the shop boards are the site's own signboards (`src/story/world.js`), redrawn larger; the leaves and palm fronds are drawn by this project's scripts.

## Audio

All sound is synthesized live with the Web Audio API (`src/core/audio.js`): engine, tyres, wind, horn, pickups, impacts and pigeon wings. There are no sample files.

## Personal content

* `assets/rhea-laloo-resume.pdf` and `src/shared/portfolio-data.js`: Rhea Laloo's own résumé and the data taken from it.

## Pre-existing repository files not used by the site

`assets/kart.glb`, `assets/rover.glb`, `assets/sedan.obj` and `assets/sedan.mtl` were in the repository before this work. No page loads them, and their provenance isn't documented here. Confirm their licences before using them.

## References consulted (text only, nothing copied into the project)

* Bandra–Worli Sea Link: tower form and height from Wikipedia and engineering write-ups found via web search (inverted-Y / diamond pylons, ~126–128 m; Bandra channel 2 × 250 m spans).
* K. J. Somaiya Institute of Technology: Wikipedia and the institute's infrastructure page (G+8 building on the Somaiya Ayurvihar campus, off the Eastern Express Highway near Sion).
* Villa Theresa High School: Gulf News (an all-girls convent school on Pedder Road). No architectural reference was available, so the building is a generic, stylised school.
* Mood boards supplied by the site owner, used for art direction only and not included in the repository.
* Bruno Simon's portfolio (bruno-simon.com), as general inspiration for playful driving portfolios. No code or assets used.
* aarya.wtf, named by the site owner as a benchmark for craft and restraint. The site could not be reached from the build environment, so it was used only as a stated quality bar; nothing was copied.
* Tech logos on the stack chips (`src/shared/tech-icons.js`): Simple Icons 16.34.0, CC0 (simpleicons.org). Each logo is its owner's trademark and is shown only to name the tech used. Brands that asked Simple Icons to remove their logos (Microsoft, OpenAI, Oracle) get a generic line icon instead.
* Line icons (techniques like Random Forest or SHAP, and the interface: search, close, copy…): Lucide 1.56.0, ISC licence (lucide.dev).
* The chub-guard playground (`src/landing/chub-engine.js`) is a browser port of the documentation checks in chub-guard 1.2.1 (Rhea's own project, MIT). It reads Context Hub docs (github.com/andrewyng/context-hub) and chub-guard's shared pattern file live from GitHub.
* `assets/og-card.jpg` (the link-preview card) and `assets/rhea-laloo-resume.pdf` (the résumé) are generated from the site itself: `npm run og` and `npm run resume`.
