# F-050-R · Water Twin (TW-A): 3D model

An interactive 3D model of villa **F-050-R** in *The Island* (Water Twin, type TW-A). It was built from the sales drawing ("Annex 2: engineering drawing of the sold unit") and the brochure.

Open `index.html` through any static web server. For example:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>. The page loads three.js from jsDelivr. It needs `plan-f050r.jpg` next to it for the plan check.

## Views

| View | What it shows |
| --- | --- |
| Exterior | Both halves of the twin villa on their plots, with the pool, the parking for two cars, the beach and the lagoon. |
| Ground floor | A cut-away of the ground floor, labelled with the room sizes printed on the sheet. |
| First floor | A cut-away of the first floor: the master suite, bedrooms 02 and 03, bathroom 02 and the 22 m² terrace. |
| Plan check | A top-down view of each floor (Ground, First, Roof) with the original sheet multiplied over the model. |

## Sources

- **Ground floor:** the dimensioned unit drawing for F-050-R ("Annex 2"). It gives the plot outline (254.98 m², 10.21 m to the lagoon, 24.13 m deep, 11.02 m to the street) and the setbacks (6.11, 4.22, 2.50, 2.29, 5.09, 3.16 and 10.30 m). It also gives every wall, opening, door swing, the stair and the furniture. The sheet is drawn 33° off north; I straightened it and scaled it using its own dimensions. Accuracy is about ±10 cm.
- **First floor and roof:** the Water Twin (Right) floor-plan sheet. I scaled it from its printed room sizes and lined it up with the ground floor on the stair, which sits in the same place on every floor. The pool, the parking for two cars, the room names and sizes, the built-up area (200 m²) and the terraces (100 m²) also come from this sheet.
- **Facade:** the brochure render. It shows white render with rubble-stone cladding, bronze railings and timber pergolas.

## Files

- `index.html`: the whole app (three.js r160, no build step).
- `plan-f050r.jpg`: the ground-floor unit drawing, rotated to the plot axis.
- `plan-f050r-first.jpg`, `plan-f050r-roof.jpg`: the first-floor and roof plans, in the same frame.

## Walkthrough camera move

`index.html?walk` turns the page into a frame renderer for an eye-level walkthrough. The camera is at 1.5 m and starts at the open front door. It passes through the entrance lobby, the kitchen and the living/dining room, then goes back through the hall to bedroom 01, easing to a slow drift in each room. The path is `WALK_KEYS` in `index.html`.

To render one frame per room (`stills`) or the full 30-second camera move (`video`), run `tools/render-walkthrough.js`.
