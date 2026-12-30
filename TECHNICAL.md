# Hot Wheels Keeper: Technical Guide

[← Back to overview](README.md)

## Contents

1. [Architecture](#architecture)
2. [Libraries and what runs in Expo Go](#libraries-and-what-runs-in-expo-go)
3. [Data and storage](#data-and-storage)
4. [QR label format](#qr-label-format)
5. [Matching rules](#matching-rules)
6. [CSV format](#csv-format)
7. [Design system and accessibility](#design-system-and-accessibility)
8. [Tests](#tests)
9. [CI and hosting](#ci-and-hosting)
10. [Trying it on a real phone](#trying-it-on-a-real-phone)
11. [Limits and later phases](#limits-and-later-phases)
12. [Troubleshooting](#troubleshooting)

## Architecture

```text
App.tsx                  shell: tabs (Scan, Library, Wishlist, More) and a small route stack
src/lib/                 pure TypeScript, no React, fully unit tested
  library.ts             car model, owned/duplicate/missing rules, filters, shop verdict, shopping list
  matcher.ts             scanned code or typed text -> one answer (never a silent guess)
  label.ts               QR payload, check characters, label sheet HTML
  csv.ts                 export, import, merge by id
  qrSvg.ts, photo.ts     SVG for the print sheet, photo shrinking
src/storage/             AsyncStorage store and the React context
src/screens/             Scan, Library, Detail, Add, Wishlist, Labels, Stats, Backup, More
src/components/          ScanResult (verdict card), CameraScanner, Qr, CarPhoto, ui kit
src/share.ts             file, text and print sharing for phone and web
src/data/starterCars.ts  20 built-in sample entries
```

The screens hold no rules. The verdict, the duplicate rule, the matcher and the CSV all live in `src/lib` so they are tested without a phone.

## Libraries and what runs in Expo Go

Everything below ships inside Expo Go, so no custom build and no paid account is needed.

| Need | Library |
| --- | --- |
| Live scan | `expo-camera` (`CameraView`, `onBarcodeScanned`: qr, ean13, ean8, upc_a, upc_e, code128) |
| Storage | `@react-native-async-storage/async-storage` |
| Photos | `expo-image-picker`, `expo-image-manipulator` (shrunk to a 480 px JPEG) |
| CSV export | `expo-file-system` + `expo-sharing` (a download link on the web) |
| CSV import | `expo-document-picker` |
| Label sheet | `expo-print` (a PDF on a phone, the print dialog on the web) |
| QR codes | `react-native-qrcode-svg` on screen, `qrcode` for the print sheet |
| Haptics | `expo-haptics` |
| Font | System font on a phone; Roboto (bundled, `@expo-google-fonts/roboto`) on the web |

## Data and storage

One JSON list under `hwk.cars.v1`, one small data-URI photo per car under `hwk.photo.<id>`, and a prefs key (last series and year, used as smart defaults). Photos are kept apart from the list so a big library does not make every save slow. Nothing is sent anywhere. The Expo Go app and the installed web app are different storage areas, so move data between them with CSV.

Car fields: `id, name, series, year, toyNumber, barcode, colour, treasureHunt (none|th|sth), status (owned|wishlist|none), quantity, notes`.

## QR label format

`hwk:<id>.<check>` where `<check>` is two base-36 characters from a small hash of the id. The id is generated once and never changes, and it is a column in the CSV, so a printed label still matches after export and import. A label whose check does not match (damaged or altered) is rejected as **Not Sure** and never matches a car. The format is the same as the web keeper in `hot-wheels-keeper`, so labels printed by one app work in the other.

## Matching rules

Order of trust, in `src/lib/matcher.ts`:

1. **Keeper QR label**: exact id match.
2. **Package barcode** (12 or 13 digits, compared on the last 12): matched only when exactly one library car has that barcode. Several cars sharing it gives **Not Sure** with all of them listed. A barcode not in the library offers **Add This Car**.
3. **Typed toy number**: exact match (ignoring case, spaces and dashes). One character off is only a suggestion.
4. **Typed name**: always suggestions, never an automatic pick.

Suggestions are capped at five. Any other input says **Not Sure**.

## CSV format

Header: `id,name,series,year,toyNumber,barcode,colour,treasureHunt,status,quantity,notes`. Cells with commas, quotes or line breaks are quoted. Import accepts a byte-order mark, LF or CRLF, and blank lines; rows with no name are skipped and reported; a file with no `name` column is refused. Rows merge into the library by id, and imported rows win.

## Design system and accessibility

| Token | Dark | Light |
| --- | --- | --- |
| Canvas | #0e1013 | #f6f4f1 |
| Card | #15181d | #ffffff |
| Hairline | #232832 | #ddd8d1 |
| Accent | #d97757 | #A94D2B |

- Verdict tones (green, red, amber) always come with an icon and words.
- Buttons and tab items are at least 44 points; primary button first, Cancel second.
- Every control has an accessibility label and role; the verdict card is a polite live region.
- Light and dark follow the system setting. Title Case headings and buttons.
- Reduced motion: v1 has no animations to turn off. The frame colour and result card simply appear.
- Design directions considered: [docs/design-notes.md](docs/design-notes.md).

## Tests

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit (42 tests) | jest-expo | owned and duplicate rules, missing by series, filters, search, shopping list, CSV round trip with id kept, merge, label id stability, tampered and truncated labels, matcher order and never-guess cases |
| Component (13 tests) | jest-expo + Testing Library, camera mocked | the three verdict states plus Not Sure with icon and words, suggestions, Add This Car, haptics only on a match, typed search |
| Web (22 tests x 2 browsers) | Playwright, chromium and firefox | library and grouping, search, car detail, owning and filters, add a car with a file upload and a reload, wishlist, label sheet, CSV export (header, ids, 20 rows) and import, stats |
| Accessibility (12 per browser) | axe-core | six screens, dark and light, wcag2a, wcag2aa, wcag21a, wcag21aa and best-practice rules: zero violations |

```bash
npm test              # jest
npm run typecheck
npx expo export --platform web
npm run test:e2e      # needs the export; serves dist on port 4180
```

Deliberate breaks, each put back once: label check ignored, duplicate rule `> 1` changed to `>= 1`, `id` removed from the CSV columns, barcode matcher picking among several, the red verdict label changed, and the Missing filter returning everything. Each made its tests fail. New tests were run three times in a row (132 of 132 browser runs and 3 of 3 jest runs passed).

## CI and hosting

`.github/workflows/ci.yml` runs typecheck and jest, exports the web build, runs Playwright on chromium and firefox, and on `main` deploys `dist` to GitHub Pages with `EXPO_BASE_URL` set to the repo path. It has not run yet because this folder is not a GitHub repo. The tests use a second export without a base path.

## Trying it on a real phone

The camera, haptics, sharing sheet and print could not be tried on a real phone while building. Try, in this order:

1. Run `npm start`, open in Expo Go (see the README).
2. **Library tab**: tap **Add Sample Entries** (More, then Backup). You should see five series with rings.
3. Open a car, check its QR label shows.
4. **Scan tab**: allow the camera. Point it at the QR label on another screen or a print. Look for: a coloured frame, a result card with an icon and words, and a short buzz.
5. Mark the car owned, scan again: it should say **Already Owned x1** in red with a different buzz.
6. Print a label sheet (More, Labels, Print Or Share), stick one label on a real car, scan it in the shop light.
7. Export a CSV from Backup and share it to yourself; import it back.
8. Turn on the phone's dark mode and the screen reader once.

Look for: the camera preview staying sharp, labels scanning from about 15 cm, and the keyboard not covering the Save button on small phones.

## Limits and later phases

- **No OCR in v1.** On-device text reading (ML Kit) is not in Expo Go. It needs a custom development build: free on Android, but on an iPhone it needs a Mac with Xcode. Later phase: add a custom dev build with a text recogniser, feed the text into the same `matchText` rules, and keep the same "never guess silently" behaviour.
- Expo Go ties you to the SDK version of the Expo Go app in the store. If it is newer or older than this project, run `npx expo install --fix`.
- The web build's camera needs HTTPS (GitHub Pages is) and a recent browser. Haptics do nothing on the web.
- AsyncStorage on the web is the browser's local storage: clearing site data deletes the library, so export a CSV.
- No sync between devices; CSV is the bridge.

## Troubleshooting

| Problem | Cause | Fix |
| --- | --- | --- |
| Expo Go cannot reach the computer | Different Wi-Fi, or a firewall | Same network, or `npx expo start --tunnel` |
| "Project is incompatible with this version of Expo Go" | SDK mismatch | `npx expo install --fix` |
| Camera is black on the web | Page is not HTTPS or permission denied | Use the hosted page and allow the camera |
| Label scans as Not Sure | Damaged or altered code | Reprint the label from the car's detail page |
| A car is missing after a restore | Wrong storage area | Import the CSV in the app you want to use |
