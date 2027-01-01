[![Pocket Fleet banner: an unofficial Hot Wheels collection keeper](docs/assets/banner.svg)](docs/assets/banner.svg)

# Pocket Fleet: A Hot Wheels Collection Keeper (Unofficial)

A phone-first, unofficial keeper for Hot Wheels cars. It works with Hot Wheels, Matchbox and other 1:64 brands. Point the camera at a small Pocket Fleet QR label you stuck on a car, and it tells you at once whether you own it, so you do not buy a duplicate. Describe each car by its real make, model, year and colour (a silver 1989 Toyota Corolla), then sort the shelf your own way: by hand-picked collections, by automatic rules, or by grouping the whole library. It prints QR labels, keeps a wishlist and shopping list, and backs up to CSV. Built on Expo (React Native), it runs free inside Expo Go on an Android phone and an iPhone, needs no paid developer account, and keeps everything on your device.

**[Technical guide →](TECHNICAL.md)**

This is the Expo (React Native) version. Its sibling, [pocket-fleet-web](https://github.com/rizvihiqrar/pocket-fleet-web), is the web app you can host and install from Safari.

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

The web version of Pocket Fleet is a sibling project, [pocket-fleet-web](https://github.com/rizvihiqrar/pocket-fleet-web). It is hosted free at https://rizvihiqrar.github.io/pocket-fleet-web/ (the link works once its first deploy is live). You can put it on your home screen like an app, with no computer and no Expo Go.

1. On the iPhone, open the web page in **Safari** (it must be Safari).
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open it from the new icon. Allow the camera when asked.

The web version and this Expo Go version store data in different places, so use Backup to move between them. Both use the same data format, so a full backup (JSON) from one opens in the other.

## At A Glance

- Live scanner: a Pocket Fleet QR label locks on and shows **Not Owned**, **Already Owned x2** or **On Wishlist**, with an icon and words, never colour alone, and a haptic buzz on a match.
- Package barcodes are looked up in your library, and an unknown one offers **Add This Car**. Unsure is said out loud: **Not Sure**. It never guesses silently.
- Each car has colour, make, model, model year, line (Hot Wheels, Matchbox, other), vehicle type, condition, date acquired, optional price and tags, plus series, release year, toy number and TH/STH.
- Add a car quickly: only the name is required, and everything else sits under **More Details** with smart defaults.
- **Paste A Lens Answer**: open Google Lens, paste its title ("silver 1989 Toyota Corolla"), and the app fills colour, year, make and model for you to confirm.
- **Collections**: make your own ("Japanese Cars"), or set rules ("make is Toyota and model year 1980 to 1989", all rules or any rule) and matching cars join by themselves.
- Smart suggestions: after three cars share a make, colour or model year, it offers "Create A Toyota Collection" once.
- Group the whole library by series, colour, make, model, model year, line, vehicle type, condition or date added, sort it, and combine that with the Have, Wishlist, Duplicates, TH, STH and Missing filters.
- Completion rings by series, search, wishlist and a shopping list you can share as text.
- QR labels you can print or share as a sheet, by car, by series or all. Stats by year, most duplicated and treasure hunts.
- Backup and restore: a CSV for the cars (with each car's collection names) and one full JSON backup with collections, rules and dismissed suggestions. It uses the same data format as the web version, so backups swap between the two. Old CSV files still import.
- Works fully offline. Nothing leaves the phone. Light and dark follow the phone, 44-point touch targets, screen-reader labels on everything.

## Screens

[![Collections tab with suggestions](docs/assets/collections.png)](docs/assets/collections.png)

*Collections: a suggestion appears once three cars share a make, and your own collections show completion rings.*

[![Automatic collection rules](docs/assets/collection-rules.png)](docs/assets/collection-rules.png)

*An automatic collection from rules: silver cars with a model year from 1980 to 1989. New matching cars join by themselves.*

[![Manual collection](docs/assets/collection-manual.png)](docs/assets/collection-manual.png)

*A manual collection: the cars you ticked, a car can be in many collections.*

[![Selecting cars in the library](docs/assets/library-select.png)](docs/assets/library-select.png)

*Select Cars in the library, then add them to a collection or start a new one.*

[![Library grouped by make](docs/assets/library-by-make.png)](docs/assets/library-by-make.png)

*Group the library by make (or colour, model, year, line, type, condition, date added).*

[![Paste a Lens answer](docs/assets/lens-guess.png)](docs/assets/lens-guess.png)

*Paste A Lens Answer: the app shows its guess and fills the form only when you press Use These.*

[![More details on Add Car](docs/assets/add-more-details.png)](docs/assets/add-more-details.png)

*Add Car after using the guess. Only the name is required; the rest is under More Details.*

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
- **No Google Lens connection.** Lens has no public interface a phone app can call. The app opens Lens for you and reads the title you paste; it cannot read the photo itself.
- Many loose cars have no barcode, and a card barcode is the same for every car in a case. The QR labels from this app are the reliable way to recognise a car.
- The starter catalogue is about 20 built-in sample entries with real model names but illustrative series, toy numbers and years. Add your own.

## Development

```bash
npm install
npm run typecheck
npm test
npx expo export --platform web && npm run test:e2e   # browser tests of the web export
```

## License

MIT. Not affiliated with Mattel.
