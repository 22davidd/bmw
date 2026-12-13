# M Studio

M Studio is an independent, client-side BMW visualization project. Pick a model by clicking the car name. The studio opens on the M3 G80 with Isle of Man Green paint. The six cars are generated locally from numeric body sections, glazing profiles, door cuts, lamp contours, wheel designs and cockpit geometry.

## Run the finished site

The entire production site is in `dist/`. The server only needs to serve files. To test it locally from the unpacked project root, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

On Windows with the Python launcher, use `py -m http.server 8080 --bind 127.0.0.1`. Open [the compiled app](http://127.0.0.1:8080/dist/) in a browser with WebGL 2 and graphics acceleration. Loading from an HTTP origin is important for JavaScript modules and browser storage. The production files need no Node runtime or package install.

## Deploy on GitHub Pages

### Deploy the prebuilt version

1. Create a repository or a dedicated Pages branch. Put **the contents of `dist/`** in the root of the publishing branch. Keep `index.html`, `assets/`, `models/`, `licenses/`, `roundel.svg` and `.nojekyll` together.
2. In **Settings → Pages**, choose **Deploy from a branch**, select that branch and **/(root)**, then save.
3. Open the published Pages URL. Relative resource references work under a project subdirectory and on a domain root.

### Build automatically with GitHub Actions

1. Commit the complete unpacked project at the repository root, including the hidden `.github/workflows/pages.yml` file. Keep its exact location.
2. In **Settings → Pages → Source**, select **GitHub Actions**.
3. Push to `main` or run **Deploy M Studio to Pages** manually from the Actions tab. The job installs pinned dependencies, runs the Node tests, builds the site and publishes only `dist/`.

[GitHub Pages publishing options](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## Use the studio

- **Move around** by dragging with the mouse or one finger. Use the wheel or pinch to zoom. Double-click to return to the default exterior or cockpit angle. With the canvas focused, use the arrow keys, plus, minus or Home.
- **Views** offers six exterior and five interior camera positions. Inside, drag to look around from the selected position. Use **Open parts** outside to operate each hinged assembly individually or all at once.
- **Exterior** includes 18 color presets, metallic and matte surface models and a custom color picker under Individual. Pick bumpers, a splitter, skirts, a rear spoiler, a diffuser and tips in **Bodywork & aero**. Fit blades or a spoiler to see their carbon finish. Rim changes and tire profiles preserve the outer rolling diameter.
- **Interior** changes seat type, upholstery, color, steering wheel, inlay and lighting. View the seats to inspect different stitch patterns. The E46 omits the ambient light setting.
- **Tuning** shows the engine and drivetrain for the selected trim. **Test suspension** applies a damped vertical impulse to the sprung body. Track changes are total axle width. Camber is in degrees.
- **Compare** toggles the full-size view between the current build and a factory or saved reference. The table shows both performance summaries and the settings that differ. Close comparison before editing.
- **Save build** creates an independent named snapshot in **My garage**. Each model also remembers its most recent draft. Garage deletion requires a second click. Reset restores the selected model's starting preset. Undo and redo apply to the active editing session.
- The **camera** exports a clean PNG of the current view. The corner icon hides the header and panel for focus mode. Escape dismisses a menu or exits focus or comparison. On small screens the configuration sheet scrolls separately from the vehicle.

## Build and test

Use Node.js 22.12 or newer on the 22 line, or Node 24, and npm. The compiled build already contains its runtime dependencies. The source ships with an npm lockfile.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Use `npm run dev -- --host 127.0.0.1` for live development. Vite emits relative paths using the build script. Most of the JavaScript payload is the local Three.js renderer, loaded as a separate module. The loading bar counts finished startup tasks, including type loading, scene creation and a GPU fence after the first complete frame. It is a milestone indicator.

The optional browser test uses Python and Playwright, independently of the app. It starts an ephemeral localhost server and exercises the compiled site under a subdirectory with both desktop and touch emulation.

```sh
python3 -m pip install -r tests/requirements.txt
python3 -m playwright install chromium
python3 tests/browser.py
```

Set `CHROMIUM` to an existing Chromium executable to use that browser instead. Set `CAPTURES` to an existing directory to keep the visual test frames.

## Architecture

| Files | Responsibility |
| --- | --- |
| `src/catalog.js` | Six chassis definitions, paint and trim data, factory configurations, validation and estimate formulas |
| `src/mesh.js`, `src/body.js` | Parametric surfaces, body sections, sill and glazing joins, moving assemblies and geometry batching |
| `src/fascia.js`, `src/cabin.js`, `src/wheels.js` | Kidney shapes, lamps, cooling ducts, engine bay, trunk, furnishings, displays and running gear |
| `src/finish.js`, `src/studio.js` | Local procedural textures, physical materials, radiance map, shadows, floor shader, mesh replacement and disposal |
| `src/view.js` | On-demand render loop, touch and pointer controls, transitions, suspension demo and PNG export |
| `src/main.js`, `src/controls.js`, `src/icons.js`, `src/style.css` | Interface, saved builds, comparison and responsive layout |
| `public/models/` | Six lightweight preview renders for the model picker. The 3D meshes are generated by source modules at runtime. |

## Baselines and estimates

The factory presets use European specifications and metric horsepower. For the F87 and F82 the acceleration baselines assume the optional dual-clutch gearbox. The F87 uses normal peak torque. The G80 preset is the 510 hp rear-drive Competition. The F90 and F92 presets use Competition specifications. Equipment and colors are illustrative combinations across model years.

| Chassis | Reference trim | hp | Nm | 0–100 km/h |
| --- | --- | ---: | ---: | ---: |
| [F87](https://www.press.bmwgroup.com/global/article/attachment/T0238042EN/368917) | M2 Coupé | 370 | 465 | 4.3 s |
| [F82](https://www.press.bmwgroup.com/bulgaria/article/attachment/T0179565BG/265218) | M4 Coupé | 431 | 550 | 4.1 s |
| [F92](https://www.press.bmwgroup.com/global/article/attachment/T0330570EN/477179) | M8 Competition Coupé | 625 | 750 | 3.2 s |
| [E46](https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m-engines.html) | M3 Coupé | 343 | 365 | 5.2 s |
| [F90](https://www.press.bmwgroup.com/global/article/attachment/T0295532EN/430426) | M5 Competition Sedan | 625 | 750 | 3.3 s |
| [G80](https://www.press.bmwgroup.com/global/article/attachment/T0321405EN/466906) | M3 Competition Sedan | 510 | 650 | 3.9 s |

The estimates are illustrative. Turbocharged presets apply stage-specific power multipliers of 1.13, 1.22 and 1.33. The naturally aspirated E46 uses 1.035, 1.08 and 1.16. Torque follows a separate curve. Sprint time starts from the reference time divided by the power multiplier raised to 0.48 for rear drive or 0.60 for all-wheel drive. Small heuristic penalties account for ride height, spring settings, tire profile and camber. See `stats()` in `src/catalog.js` for the exact calculation. These estimates have no dyno or road-test validation.

## Scope and limits

- These are authored visual approximations. They share modeling utilities. Each chassis has its own dimensional profile, glasshouse and fascia data. Interiors, seats, engine bays, trunk linings, lamps, underside, accessory designs and wheel patterns are simplified. Manufacturer CAD, production material scans and factory accessory fitment data were unavailable.
- The studio uses physically based shaders, generated softbox reflections, directional shadows and analytic contact shadows. Mirrors and gloss reflect the studio environment. The interior camera moves among fixed positions with free yaw, pitch and zoom. Displays are decorative. This is a configurator and supplies no driving or engine-control functions.
- The app allows combinations beyond the factory catalog. Extreme wheel setups and some open-panel or close camera angles may reveal clipping or small seams. It performs no collision, homologation, paint-match or fitment validation.
- A modern WebGL 2 device is required. Startup and animation depend on graphics performance. Hardware-accelerated browsers are strongly preferred. Saving uses origin-local browser storage and does not sync. Clearing site data removes drafts and saved builds. A private window may limit persistence.
- See [asset and attribution notes](public/licenses/ASSETS.md) for branding and third-party notices.

## Regenerate picker artwork

Run the development server and open [the preview exporter](http://127.0.0.1:5173/tools/render-previews.html). It uses the same scene builder to render each factory configuration at 504 × 248. Download a WebP and place it in `public/models/` under its chassis code before a new build. This development tool is excluded from production.

See [verification notes](TESTING.md) for the completed checks and remaining device coverage.
# bmw
