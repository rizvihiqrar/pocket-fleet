# Design Notes (Pocket Fleet)

Three visual directions were considered before building. All three share the same rules: system font on a phone (Roboto on the web build), Title Case headings and buttons, 44-point touch targets, light and dark that follow the system, and a verdict that is never colour alone.

## 1. Garage Shelf (chosen)

A dark display shelf. Near-black canvas (#0e1013), raised cards (#15181d), hairline dividers (#232832) and one warm coral accent (#d97757 in dark, #A94D2B in light). Cars are the colour: photos sit on quiet cards, and the only saturated UI colours are the three shop verdicts. It was chosen because the app is used in a shop aisle, often in bad light, one-handed. A dark, low-glare canvas keeps the camera feed and the car photos as the brightest things on screen, and one accent makes the primary button obvious.

## 2. Blister Pack

A loud retro look: orange track stripes, a blue card back, chunky rounded tiles that mimic a toy card with a plastic bubble. It would be fun on a shelf of cars, and it would feel closest to the product. It was not chosen because the strong colours fight the verdict colours (green, red, amber), which are the most important signal in the app, and because it leans on the brand's own look, which this personal app does not want to imitate.

## 3. Field Guide

A calm, editorial look: warm paper background, serif headings, index-card tiles, series shown like chapters. It reads beautifully for browsing and is gentle in daylight. It was not chosen because it is a poor fit for a scanner screen with a live camera, and serif headings do not match the Roboto, system-native feel asked for. Its light theme did influence the light palette here (warm off-white canvas, #f6f4f1).

## What was built

Direction 1, with a light theme derived from it. Completion rings, the verdict card and the QR tile are the three signature pieces. Reduced motion is respected by not animating at all in v1: the only change on a scan is the frame colour and the result card appearing, so there is nothing to turn off.

## Why these fields

The first version stored only what is printed on the card. Collectors also think about the real car ("a silver 1989 Toyota Corolla"), so the app adds the fields people sort by. Each one earns its place:

| Added | Why |
| --- | --- |
| `make`, `model`, `modelYear` | The real car. Powers "all my Toyotas", "1980s cars", and the Lens paste flow. Kept apart from the release `year` of the die-cast, which stays. |
| `line` | Hot Wheels, Matchbox or other. The app is for any 1:64 brand, and the same casting exists in several lines. |
| `vehicleType` | Car, truck, van, bike or other. Collectors keep trucks apart from cars. |
| `condition` | Carded, opened, loose or damaged. It matters for value and for the "worth upgrading" decision. |
| `dateAcquired`, `price` | Optional and collapsed. Answers "when did I get it" and "what did I spend" without a second tool. |
| `tags` | A free-text escape hatch ("jdm", "gift", "from the flea market") so the fixed fields never have to cover everything. |
| `dateAdded` | Set automatically, never typed. Lets the library group by "Date Added" and answers "what did I add last month". |

Considered and left out, to avoid bloat: scale (almost everything is 1:64), country of origin, wheel type, storage location (the QR label and a collection already do that job), and a market value (it would need prices from somewhere, and the app does not scrape or copy a database).

Add Car stays quick: only the name is required, series, line, condition and the date default from the last car or from today, and every other field is under a collapsed **More Details**.

## Collections design

Manual collections hold car ids. Automatic ones hold only rules and compute their members, so there is no second copy of the truth to get out of date. The default is All Rules (AND) because "silver and 1980s" is far more common than "silver or 1980s", with an Any Rule switch for the other case. An empty rule matches nothing so a half-made rule never grabs the library. Suggestions appear after three matching cars, and a dismissed one is never offered again.

## Shared with the web version

The two apps use one data format (field names, CSV columns, JSON backup, rule fields, suggestion keys, Lens rules) so a backup made in one opens in the other. Where the native app wanted something different, the shared format won. The only extras here are a vehicle-type guess in the Lens parser and a sort-by row in the library, neither of which changes the data.
