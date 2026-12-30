# Design Notes

Three visual directions were considered before building. All three share the same rules: system font on a phone (Roboto on the web build), Title Case headings and buttons, 44-point touch targets, light and dark that follow the system, and a verdict that is never colour alone.

## 1. Garage Shelf (chosen)

A dark display shelf. Near-black canvas (#0e1013), raised cards (#15181d), hairline dividers (#232832) and one warm coral accent (#d97757 in dark, #A94D2B in light). Cars are the colour: photos sit on quiet cards, and the only saturated UI colours are the three shop verdicts. It was chosen because the app is used in a shop aisle, often in bad light, one-handed. A dark, low-glare canvas keeps the camera feed and the car photos as the brightest things on screen, and one accent makes the primary button obvious.

## 2. Blister Pack

A loud retro look: orange track stripes, a blue card back, chunky rounded tiles that mimic a toy card with a plastic bubble. It would be fun on a shelf of cars, and it would feel closest to the product. It was not chosen because the strong colours fight the verdict colours (green, red, amber), which are the most important signal in the app, and because it leans on the brand's own look, which this personal app does not want to imitate.

## 3. Field Guide

A calm, editorial look: warm paper background, serif headings, index-card tiles, series shown like chapters. It reads beautifully for browsing and is gentle in daylight. It was not chosen because it is a poor fit for a scanner screen with a live camera, and serif headings do not match the Roboto, system-native feel asked for. Its light theme did influence the light palette here (warm off-white canvas, #f6f4f1).

## What was built

Direction 1, with a light theme derived from it. Completion rings, the verdict card and the QR tile are the three signature pieces. Reduced motion is respected by not animating at all in v1: the only change on a scan is the frame colour and the result card appearing, so there is nothing to turn off.
