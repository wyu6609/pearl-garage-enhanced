# Pearl Garage Enhanced

[Open the dashboard](https://wyu6609.github.io/pearl-garage-enhanced/)

An interactive tribute to Pearl, a 2022 Toyota RAV4 Hybrid SE AWD, with real photos and a personal maintenance log. Built with React and Vite.

The [service log](https://wyu6609.github.io/pearl-garage-enhanced/#maintenance) supports search, filtering by service, shop and year, and sorting by any visible column. Select a row for the work performed, available charges and record notes. On phones, expand the row to see amounts.

## Develop and publish

Run `npm ci` and `npm run dev` locally. GitHub Actions builds, tests and publishes a fresh Vite artifact from `main`; the legacy `docs/` snapshot is not the Pages publishing source.

## Records and privacy

Historical entries come from service documents and owner records. Each entry indicates whether the visit or work is confirmed, estimated, or inferred. The next-service date uses the recorded mileage, a 5,000-mile interval and an editable annual driving estimate. The dashboard does not book appointments or connect to a vehicle.

Toyota Service History supplies dealer visit dates and mileage. Years come from dated records and the odometer sequence. Visit details retain conflicting invoice readings. A visit alone does not establish what work was done or paid for. For the suspected tire installation, the export keeps the actual odometer blank and includes a separate estimate based on the two surrounding Toyota readings.

The repository and published history are public. Keep personal identifiers, original invoices and private links out of source files. Mileage edits and added services stay in the current browser on this device. A new service with a higher odometer reading on or after the last reading date also updates the local odometer. Use **Export** in the service log to keep a JSON backup.

The vehicle image was supplied by the owner. The app icon and workshop images are illustrations. The shared-link preview uses the original dashboard photo and omits the owner's records. This independent project is unaffiliated with Toyota.

## Explore Pearl in 3D

Open **Car Library** and select Pearl’s card to rotate its stationary RAV4 model. Other cards have their own 3D previews, and only one viewer is active at a time. The Enhanced edition does not include the older Drive, Park, or highway sequence. The Overview retains mileage, vehicle details and service planning. If WebGL is unavailable, the library keeps the illustrated profile and factory specifications available.

Factory-sized previews use documented tire and rim sizes, and factory track spacing where verified. The Prius also uses its documented front overhang; cars with unverified overhangs use an illustrative axle offset. The 2022 Pearl is a separate customized reconstruction with a factory-length wheelbase. Bodywork and finish are original approximations; none are manufacturer CAD or scans.

### Verify a change

Use Node 24 and run `npm ci`, then `npm test` for the fast simulation tests.
For the production-build browser checks, install Chromium with
`npx playwright install --with-deps chromium` and run `npm run test:e2e`.
The browser suite runs desktop and touch-sized Chromium against an isolated
build, checks the dashboard routes, and exercises save, reload, export, and
removal with synthetic data. It does not publish the app or alter `docs/`.

### Enhanced edition and browser data

The Enhanced demo uses separate browser storage keys. It does not read or
modify saved entries from the original Pearl Garage, even when both project
sites share the same GitHub Pages origin. Export remains local to the browser.

For the Enhanced project URL, select **GitHub Actions** as the Pages source in
the enhanced repository's settings. Run **Verify and publish Pearl Garage**
from Actions for the first deployment. Once configured, main pushes publish
the build that passed the browser tests; pull requests never publish.

### Car Library

Add one U.S. model year, trim and drivetrain at a time to
`src/catalog/cars.js`. Include a primary manufacturer specs link. The library
uses a shared inch-based view box for side-by-side comparisons; vehicle
outlines are original illustrations, not scanned or licensed factory meshes.
Keep comparison dimensions and availability of interactive 3D explicit.
