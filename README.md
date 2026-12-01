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
| Exterior | Both halves of the twin villa on their plots, with the garden, plunge pools, beach and lagoon. |
| Ground floor | A cut-away of the ground floor, labelled with each room's clear area. |
| First floor | A cut-away of the first floor (concept layout). |
| Plan check | A top-down view with the original drawing multiplied over the model and the drawing's dimension strings. |

## What comes from where

- **From the drawing:** the plot outline (254.98 m², 10.21 m to the lagoon, 24.13 m deep, 11.02 m to the street) and the setbacks (6.11, 4.22, 2.50, 2.29, 5.09, 3.16 and 10.30 m). Also every ground-floor wall, opening, door swing, the U-shaped stair and the furniture layout. The sheet was straightened (it is drawn 33° off north) and scaled with its own dimension strings. Accuracy is about ±10 cm.
- **From the brochure:** four bedrooms plus nanny's quarters, two storeys, and the white render with rubble-stone cladding, bronze railings, timber pergola and roof terrace. The pool position comes from the site plan.
- **Concept (not drawn anywhere I had):** the first-floor layout, the roof terrace and the stair head. They sit on the ground-floor structure and stair, and they're labelled as concept in the page.

## Files

- `index.html`: the whole app (three.js r160, no build step).
- `plan-f050r.jpg`: the ground-floor drawing, rotated to the plot axis, used for the plan check overlay.
