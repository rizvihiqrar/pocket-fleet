[![Hot Wheels Keeper banner: scan a car, know if you already own it](docs/assets/banner.svg)](docs/assets/banner.svg)

# Hot Wheels Keeper

A phone-first collection keeper for die-cast cars. Point the camera at a small QR label you stuck on a car, and it tells you at once whether you own it, so you do not buy a duplicate. It keeps your library, wishlist and shopping list, prints QR labels, and backs up to a CSV file. It is built on Expo (React Native), runs free inside Expo Go on an Android phone and an iPhone, needs no paid developer account, and keeps everything on your device.

**[Technical guide →](TECHNICAL.md)**

[![Library, dark](docs/assets/library-dark.png)](docs/assets/library-dark.png)

*The library: cars grouped by series, each series with a completion ring and a plain "3 of 5" count.*

Not affiliated with Mattel. Hot Wheels is a trademark of its owner.

## Run It On Your Phone For Free

You need a computer (to start the app once) and your phone on the same Wi-Fi. No account, no payment.

**Computer, once**

1. Install Node.js 22 or newer from nodejs.org.
2. Open a terminal in this folder and run:

```bash
npm install
npm start
```

3. A QR code appears in the terminal. Leave it running.

**Android**

1. On the phone, open the Play Store and install **Expo Go**.
2. Open Expo Go, tap **Scan QR code**, and scan the code in the terminal.
3. When Android asks, allow the camera. The app opens.

**iPhone**

1. On the phone, open the App Store and install **Expo Go**.
2. Open the normal **Camera** app, point it at the QR code in the terminal, and tap the banner that appears. Choose **Open in Expo Go**.
3. When iOS asks, allow the camera. The app opens.

If the phone cannot find the computer, run `npx expo start --tunnel` instead (it asks to install a small helper once).

## Put It On Your iPhone Home Screen

The same app also builds as a website you can host free and install like an app. This route needs no computer once it is hosted.

1. Build it: `EXPO_BASE_URL=/hot-wheels-app npx expo export --platform web` (the folder name after the slash is your GitHub repo name).
2. Host the `dist` folder on GitHub Pages. The workflow in `.github/workflows/ci.yml` does this by itself once the folder is a GitHub repo with Pages turned on.
3. On the iPhone, open the page in **Safari** (it must be Safari).
4. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
5. Open it from the new icon. Allow the camera when asked.

The hosted version works offline after the first visit and stores your library in that browser. The Expo Go version and the home-screen version keep separate libraries, so use Backup (export and import a CSV) to move between them.

## At A Glance

- Live scanner: a Keeper QR label locks on and shows **Not Owned**, **Already Owned x2** or **On Wishlist**.
- Every verdict has an icon and words, never colour alone, and a haptic buzz on a match.
- Package barcodes are looked up in your library, and an unknown one offers **Add This Car**.
- Unsure is said out loud: **Not Sure**, with suggestions. It never guesses silently.
- Library by series with completion rings, filters (Have, Wishlist, Duplicates, TH, STH, Missing) and search.
- Add a car in a few taps: take a photo, fill a few fields, with the last series and year already filled in.
- Wishlist and a shopping list you can share as text before a store trip.
- QR labels you can print or share as a sheet, by car, by series or all.
- Stats: totals, by year, most duplicated, treasure hunts found.
- Backup and restore with CSV; the id column keeps printed labels working.
- Works fully offline. Nothing leaves the phone.
- Light and dark follow the phone, 44-point touch targets, screen-reader labels on everything.

## Screens

[![A car you already own](docs/assets/scan-owned.png)](docs/assets/scan-owned.png)

*Red, with a cross and the words "Already Owned x1": do not buy a duplicate.*

[![A car you do not own](docs/assets/scan-not-owned.png)](docs/assets/scan-not-owned.png)

*Green, with a tick and "Not Owned": safe to buy.*

[![Not sure](docs/assets/scan-not-sure.png)](docs/assets/scan-not-sure.png)

*Grey "Not Sure": it offers a manual search and never guesses.*

[![Car detail with QR label](docs/assets/detail-dark.png)](docs/assets/detail-dark.png)

*Car detail, with its stable QR label.*

[![Label sheet](docs/assets/labels.png)](docs/assets/labels.png)

*Label sheet: choose all cars, a series or one car, then print or share.*

[![Library, light](docs/assets/library-light.png)](docs/assets/library-light.png)

*The light theme follows the phone setting.*

## Honest Limits

- **No text reading from a card (OCR) in this version.** It is not available inside Expo Go. Use the "type the toy number or name" box instead. See the technical guide for the later plan.
- **Not tested on a real phone yet.** It was built and tested with unit tests, component tests with a mocked camera, and browser tests of the web build. The camera scanner and haptics need a phone check (steps are in the technical guide).
- Many loose cars have no barcode, and a card barcode is the same for every car in a case. The QR labels from this app are the reliable way to recognise a car.
- The starter catalogue is about 20 built-in sample entries with real model names but illustrative series, toy numbers and years. Add your own.

## Development

```bash
npm install
npm run typecheck
npm test
npx expo export --platform web && npm run test:e2e
```

## License

MIT. Not affiliated with Mattel.
