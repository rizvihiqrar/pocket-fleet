# Pocket Fleet: Technical Guide

[← Back to overview](README.md)

The web sibling of this app is [pocket-fleet-web](https://github.com/rizvihiqrar/pocket-fleet-web); both share one data format.

## Contents

1. [Architecture](#architecture)
2. [Libraries and what runs in Expo Go](#libraries-and-what-runs-in-expo-go)
3. [Data and storage](#data-and-storage)
4. [Fields](#fields)
4b. [Collections, rules and suggestions](#collections-rules-and-suggestions)
4c. [Paste A Lens Answer](#paste-a-lens-answer)
4d. [QR label format](#qr-label-format)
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
  library.ts             car model and cleaning, owned/duplicate/missing rules, filters, shop verdict, shopping list
  collections.ts         manual and rule-based collections, rule matching, collections CSV
  suggestions.ts         "Create A Toyota Collection" offers
  group.ts               group the library by any field
  lens.ts                pasted Lens title -> colour, year, make, model
  matcher.ts             scanned code or typed text -> one answer (never a silent guess)
  label.ts               QR payload, check characters, label sheet HTML
  csv.ts                 export, import, merge by id
  qrSvg.ts, photo.ts     SVG for the print sheet, photo shrinking
src/storage/             AsyncStorage store and the React context
src/screens/             Scan, Library, Collections (list, detail, form), Detail, Add, Wishlist, Labels, Stats, Backup, More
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

Collections are one more JSON list under `hwk.collections.v1`. Prefs (last series, year, line and condition, plus the dismissed suggestion keys) are under `hwk.prefs.v1`. The `hwk.` key prefix and the `hwk:` label prefix are kept from the first version so existing data and printed labels keep working after the rename to Pocket Fleet.

## Fields

| Field | Meaning | Notes |
| --- | --- | --- |
| `id` | Stable id | Never changes; in the QR label and the CSV |
| `name` | Required | The only required field |
| `series`, `year`, `toyNumber`, `treasureHunt` | The die-cast's own release info | `year` is the release year; labelled "Release Year" |
| `colour` | For example Silver | One colour; if a pasted title names two, the first is used |
| `make`, `model`, `modelYear` | The real car: Toyota, Corolla, 1989 | Free text, trimmed |
| `line` | `Hot Wheels`, `Matchbox`, `Other` | Defaults to the last one you used, else Hot Wheels |
| `vehicleType` | `car`, `truck`, `van`, `bike`, `other` | Defaults to `car` |
| `condition` | `carded`, `opened`, `loose`, `damaged` or blank | Defaults to the last one used |
| `dateAcquired` | `YYYY-MM-DD` | Defaults to today when adding |
| `price` | Plain number as text, optional | |
| `tags` | Free list | Stored as an array, written to CSV as `a; b` |
| `dateAdded` | `YYYY-MM-DD` the car joined the library | Set automatically; drives "Date Added" grouping and sorting |
| `barcode`, `status`, `quantity`, `notes` | As before | |

Fields are cleaned in `makeCar` the same way the web app does: line, type and condition ignore case and fall back to Hot Wheels, car and blank; dates, prices and years are kept as typed; old records without the new fields load with the defaults.

**Shared with the web app.** Field names, the CSV columns, the JSON backup, the rule fields and operators, suggestion keys and the Lens rules match the web version's `docs/data-format.md`, so a backup from one opens in the other. `__tests__/crossapp.test.ts` imports a CSV and a JSON backup made by the web app's own export code (kept in `__tests__/fixtures`) and checks they write back identically.

## Collections, rules and suggestions

- **Manual**: a list of car ids. A car can be in any number of collections. Deleting a car removes its id from every manual collection.
- **Automatic**: rules plus a match mode, **All Rules** or **Any Rule** (`match: "all" | "any"`). Members are computed from the library every time, so a car added later joins by itself and nothing is stored per car. A collection with no rules has no cars.
- **Rule fields**: colour, make, model, model year, release year (`year`), line, vehicle type, series, condition, tag. **Operators**: `is` (any field; case ignored; tag tests the tag list), `contains` (model only), `between` (model year and release year only; either order, both ends included). An empty value matches nothing, and a car with a blank year is never "between", so a half-made rule never grabs the whole library.
- **Names** must be present and unique, ignoring case.
- **Suggestions** (`suggestions.ts`): after 3 or more cars share a make, colour or model year (compared without case), the Collections tab offers "Create A Toyota Collection" with "No Thanks". The key is `field:lowercasevalue` (for example `make:toyota`); a dismissed key is stored and never offered again, and a single-rule automatic collection `field is value` also hides it. Accepting names the collection "Toyota Cars" (colours "Silver Cars", years "1989 Cars"). Suggestions are listed biggest first, then by key.
- **Group and sort** (`group.ts`): group by series, colour, make, model, model year, line, vehicle type, condition and date added (by month); sort within groups by name, series, colour, make, model, model year, release year, line, vehicle type, condition or date added. Blanks go last; date added runs newest first. The grouping combines with the filters and search. Completion rings are shown for series; other groupings show "N cars, M owned".
- **Backup**: the **full backup** is one JSON file, `pocket-fleet-backup.json`: `{ format: "pocket-fleet-backup" (the id string is part of the format shared with the web app), version: 1, exportedAt, cars, collections: [{ id, name, kind, carIds, rules, match }], dismissedSuggestions }`. The **CSV** carries the cars and a final `collections` column with the names of the manual collections each car is in (joined with `; `); importing it creates or reuses manual collections by name. Automatic rules travel only in the JSON file. **Import CSV Or Backup** detects which file it was given. Import merges by id, imported rows win, and nothing is ever deleted.

## Paste A Lens Answer

Google Lens has no public interface a phone app or web page can call, so there is no automatic photo recognition. The flow is manual by design:

1. **Open Google Lens** opens `https://lens.google.com/` (the Google app may take over on a phone).
2. The person shares the photo to Lens, copies the title it shows, and pastes it into the box.
3. `parseLensText` (`src/lib/lens.ts`) works with plain rules, no network and no model: it finds a built-in make (about 65 makes, plus aliases like Chevy, VW and Merc, longest match first), a year from 1950 to the current year, colours from a built-in list (grey and gray read as Grey; **the first colour wins**, and when two are named a note says so), the line (Hot Wheels or Matchbox) and the vehicle type; whatever is left becomes the model, with digits and dashes in upper case (`RX-7`, `GT-R`).
4. The app shows its guess in words. **Use These** only fills the form. Nothing is saved until **Save**.

If it finds no colour, make, model or year it says "Could not find a colour, make, model or year in that title" and offers nothing to apply.

Limits: it reads one title at a time, knows only the built-in makes and colours (an unknown make ends up inside the model), and cannot tell a 2-digit model number from noise. The person always confirms.

Car fields: see the table above.

## QR label format

`hwk:<id>.<check>` where `<check>` is two base-36 characters from a small hash of the id. The id is generated once and never changes, and it is a column in the CSV, so a printed label still matches after export and import. A label whose check does not match (damaged or altered) is rejected as **Not Sure** and never matches a car. The format is called a Pocket Fleet label in the app. The `hwk:` prefix is kept from the first version so labels already printed keep working.

## Matching rules

Order of trust, in `src/lib/matcher.ts`:

1. **Pocket Fleet QR label**: exact id match.
2. **Package barcode** (12 or 13 digits, compared on the last 12): matched only when exactly one library car has that barcode. Several cars sharing it gives **Not Sure** with all of them listed. A barcode not in the library offers **Add This Car**.
3. **Typed toy number**: exact match (ignoring case, spaces and dashes). One character off is only a suggestion.
4. **Typed name**: always suggestions, never an automatic pick.

Suggestions are capped at five. Any other input says **Not Sure**.

## CSV format

Header: `id,name,series,year,toyNumber,barcode,colour,treasureHunt,status,quantity,notes,make,model,modelYear,line,vehicleType,condition,dateAcquired,price,tags,dateAdded,collections`. Columns are read by name, so an old file without the new columns still imports with empty new fields. Cells with commas, quotes or line breaks are quoted. Import accepts a byte-order mark, LF or CRLF, and blank lines; rows with no name are skipped and reported; a file with no `name` column is refused. Rows merge into the library by id, and imported rows win. The `collections` column is described under Collections.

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
| Unit (see counts below) | jest-expo | owned and duplicate rules, missing by series, filters, search, shopping list, CSV round trip with every field and tags, old CSV import, merge, label id stability, tampered and truncated labels, matcher order and never-guess cases, rule matching, automatic and manual collections, collections CSV round trip, suggestions, grouping and sorting, the Lens parser (no year, two colours, `Mazda RX-7`, `Volkswagen Beetle`, lowercase, aliases, year limits) |
| Component | jest-expo + Testing Library, camera mocked | the verdict states with icon and words, suggestions, Add This Car, haptics only on a match, typed search; Add Car with the Lens flow (nothing saved before Save), More Details collapsed, Collections suggestions and No Thanks, the rule form |
| Web | Playwright, chromium and firefox | library, grouping and filters, add a car with a file upload and a reload, More Details, Lens paste, manual collections (create from selection, rename, duplicate name refused, delete), automatic collections (a new matching car joins), suggestions (once, remembered), wishlist, label sheet, CSV and collections CSV export and import, old CSV import, stats |
| Accessibility | axe-core | nine screens in dark and light (library, scan, collections, new collection form, add car, add car with Lens, wishlist, more), wcag2a, wcag2aa, wcag21a, wcag21aa and best-practice rules: zero violations |

```bash
npm test              # jest
npm run typecheck
npx expo export --platform web
npm run test:e2e      # needs the export; serves dist on port 4180
```

Deliberate breaks, each put back once: label check ignored, duplicate rule `> 1` changed to `>= 1`, `id` removed from the CSV columns, barcode matcher picking among several, the red verdict label changed, the Missing filter returning everything, the model-year range dropping its lower end, the suggestion threshold lowered to 2, the year limit widened, unset groups sorted first, rules joined with OR instead of AND, tags dropped from the CSV. Each made at least one test fail (the lower-end break was missed at first, so an inclusive-ends test was added).

## CI and hosting

`.github/workflows/ci.yml` (named Pocket Fleet CI) has two jobs. `unit` runs typecheck and jest. `build` exports the Android and iOS bundles (so a break that would stop Expo Go loading it is caught), exports the web build, and runs Playwright on chromium and firefox against it. This repo does not deploy anything: the only hosted demo is the sibling web app, [pocket-fleet-web](https://github.com/rizvihiqrar/pocket-fleet-web). `EXPO_BASE_URL` is still read by `app.config.js` if you want to host the web export under a sub-path yourself.

## Trying it on a real phone

The camera, haptics, sharing sheet and print could not be tried on a real phone while building. Try, in this order:

1. Run `npm start`, open in Expo Go (see the README).
2. **Library tab**: tap **Add Sample Entries** (More, then Backup). You should see five series with rings.
3. Open a car, check its QR label shows.
4. **Scan tab**: allow the camera. Point it at the QR label on another screen or a print. Look for: a coloured frame, a result card with an icon and words, and a short buzz.
5. Mark the car owned, scan again: it should say **Already Owned x1** in red with a different buzz.
6. Print a label sheet (More, Labels, Print Or Share), stick one label on a real car, scan it in the shop light.
7. Export a CSV from Backup and share it to yourself; import it back.
8. Collections: select a few cars and make a collection, make an automatic one (make is Toyota), add a car that matches and watch it join. Try Use Google Lens, paste a title and check the guess.
9. Turn on the phone's dark mode and the screen reader once.

Look for: the camera preview staying sharp, labels scanning from about 15 cm, and the keyboard not covering the Save button on small phones.

## Limits and later phases

- **No OCR in v1.** On-device text reading (ML Kit) is not in Expo Go. It needs a custom development build: free on Android, but on an iPhone it needs a Mac with Xcode. Later phase: add a custom dev build with a text recogniser, feed the text into the same `matchText` rules, and keep the same "never guess silently" behaviour.
- Expo Go ties you to the SDK version of the Expo Go app in the store. If it is newer or older than this project, run `npx expo install --fix`.
- The web build's camera needs HTTPS (the hosted web version is) and a recent browser. Haptics do nothing on the web.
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
