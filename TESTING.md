# Verification notes

The application was built and run locally under a repository-style subdirectory. The ZIP contains the static result and the source that produced it.

| Check | Result |
| --- | --- |
| Dependency lock and production build | Installed with npm, built with Vite and repeated in a clean project directory. |
| Node tests | All 14 passed. Checks cover six sets of specifications and tuning estimates, stock and modified geometry, finite attributes, index bounds, hood and trunk movement, door counts and swing, axle adjustments, saved configuration validation and independent component replacement. |
| Rendering | Inspected WebGL renders of all six cars. Checked front three-quarter, rear, side, cabin, open panels, modified paint and aero, upholstery and trim. |
| Browser flows | Chromium 141 with software WebGL 2. Tested nested-path loading, saving, reset, undo, redo, compare, restore, reload persistence, deletion, configuration changes, PNG download and touch-emulated model selection. No runtime, failed-resource or external-request errors were reported by the browser suite. |
| Interface sizes | Checked desktop layouts at 1440 × 900, 1366 × 768, 1280 × 720 and 1200 × 760, and narrow layouts at 390 × 844 and 393 × 852. |
| Packaging | Relative styles, scripts, fonts and six local model cards checked. Deployment workflow included. |

The tests were run in stages. The browser suite uses reduced motion for repeatability. A separate normal-motion pass covered pointer orbit, transitions, individual color, window tint, running lights, body accessories, walnut trim, wheel shape and quilted bucket seats. The final wheel-well and rear light adjustments were followed by a rebuild, geometry tests and a targeted browser check.

## Verification limits

The tests use Chromium and software rendering on Linux. A desktop GPU, actual phones, Safari and Firefox were outside this test environment. Startup and animation can be slow with software WebGL. No hardware frame-rate claim is made. The workflow was checked locally and has not run on GitHub. Not every combination of options was inspected. The README documents approximate geometry, visual fitment limitations, the performance formula and the boundary of the simulation.
