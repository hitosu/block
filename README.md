# BLOCK

**[Play BLOCK](https://hitosu.github.io/block/)** · [Start with ZEN-107](https://hitosu.github.io/block/#seed=ZEN-107) · [Game design](docs/design.md) · [Shop directory](docs/catalog.md)

A first-person night walk through a rainy neighbourhood. Follow a parcel drone to its next delivery, share a booth with a stranger or take the stage at Open Mic. If a crowd stops in the street, check what the cats are doing.

![Moonlight and shop signs reflected in a rain-soaked street](docs/screens/street.webp)

## Three walks to try

- [ZEN-107](https://hitosu.github.io/block/#seed=ZEN-107) · Water a bonsai, switch the planetarium projection and try a joke at Open Mic.
- [LUN-512](https://hitosu.github.io/block/#seed=LUN-512) · Feed the jellyfish and ask the Moon Oracle for a reading.
- [AMP-101](https://hitosu.github.io/block/#seed=AMP-101) · Try all four guitars at Volt Strings.

| A guest at the bar | A surprise act at Open Mic |
| --- | --- |
| ![Grove at the counter](docs/screens/bar.webp) | ![A cat takes the microphone](docs/screens/mic.webp) |
| **Ocean Vinyl** | **Arcade** |
| ![Listening booth and record sleeves](docs/screens/vinyl.webp) | ![A row of illuminated cabinets](docs/screens/arcade.webp) |
| **Jellyfish Aquarium** | **A crowd gathers** |
| ![Jellyfish tank and keeper](docs/screens/aquarium.webp) | ![Pedestrians watching a cat fight](docs/screens/fight.webp) |

## What changes between blocks?

The menu accepts **2,176,782,336 block numbers** (six letters or digits, 36⁶). This counts valid inputs. Different numbers can share layouts. A number recreates the starting neighbourhood. Conversations, queues and chance encounters unfold as you walk. The **44 perimeter doors** lead to **four neighbouring blocks**, one per side. Any door on the opposite side takes you back.

| System | Variety in v0.1.0 |
| --- | --- |
| Streets | 6 groups of 12 storefronts, with one café in each group |
| Shop catalogue | 87 entries for 72 addresses. The 15 alternatives include 8 shop variants, Volt Strings, Open Mic and 5 special attractions. Each block gets 2 of the 5 attractions, giving 10 possible pairs. |
| Food and drink | 6 cafés, 3 bars, 10 seated counters and 24 takeout spots. Each of the 37 bar and counter items has 4 sprites in 2 orientations, for 296 presentations from 148 sprites. Vending machines dispense 16 different container designs. |
| Moving cast | 35 of 55 pedestrians, 4 of 8 resident cats and 3 drones. That makes 42 active characters from a cast of 66. Each block assigns names from a pool of 655. |
| Other residents | 4 sleepers, 70 or 71 shopkeepers and 6 client designs per salon across the barber, tattoo and nail studios |
| Screens | 3–7 cabinets from 10 playable one-button games with 5 rounds each, plus 5 cinema trailers with 9 frames and a wordless soundtrack each |
| Music and craft | 16 record previews, 4 guitar riffs, 16 prints and 64 mannequin combinations |
| Attractions | 6 sky scenes and a rare secret projection, 32 fortunes, 6 jellyfish, 6 bonsai with 5 growth stages each and portraits of passing residents |

### Conversations

The [dialogue files](dialogue/) contain **4,644 line entries with 4,594 distinct texts**. A line counts once per position in a script, even where two scripts share a reply.

| Collection | Contents | Lines |
| --- | --- | ---: |
| Two-person conversations | 144 street, 64 café, 128 character pairings and 100 trade conversations. Each of the **436 scripts** has four lines. | 1744 |
| Personal stories | 128 seven-line stories from seated companions | 896 |
| Bar conversations | 48 four-line exchanges with the bartender | 192 |
| Open Mic | 64 four-line routines | 256 |
| Greetings and reactions | Individual lines for encounters and replies | 992 |
| Shop results | Owner reactions to player actions | 136 |
| Tailor | Comments on outfits, belts and fabric | 24 |
| Cyber arms | Shopkeeper comments on wins, losses and draws | 24 |
| Counter cats | Shopkeeper greetings and purrs | 24 |
| Electronics Repair | Neko's wake-up remarks | 8 |
| Flowers | Thank-you lines for a bouquet | 20 |
| Service | Orders, handovers and other exchanges | 248 |
| Planetarium | 8 comments per regular projection | 48 |
| Cat fights | Bystander reactions | 32 |

## Run locally

Use Node.js 22.12 or newer, npm and Google Chrome for building. Playing requires a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open [localhost:8080](http://127.0.0.1:8080). For a portable build run `npm run build` and open `dist/index.html` directly. Keep all files in `dist/` together. START keeps the title visible while the artwork loads and the renderer prepares the first frame.

For an HTTP server, `npm run build -- --web` writes binary media packs to the same directory. Run `npm run build` again to switch back to portable packs. Both builds keep the engine separate from the artwork and audio. Pack names depend on their contents so the browser can reuse unchanged files.

Enter a six-character code such as `M7Q-4Z2` or use REROLL. The seed controls the shop layout and initial population. A code recreates the starting district, without saving a live session. To prefill the menu append `#seed=M7Q-4Z2` to the URL.

## Controls

| Input | Action |
| --- | --- |
| Tab or map button | Toggle the map while walking |
| ? with the map open | Find shops by part of their name. Backspace deletes a character. Press ?, Enter, Tab or Esc to clear the search and keep the map open. |
| WASD, Shift | Walk, sprint |
| Click the scene, Esc | Capture or release the mouse |
| Arrow keys | Walk forward or backward and turn |
| E or action button | Talk, take the selected item, use a vending machine or sit |
| Walk or use Stand up | Leave your seat |
| R | Return to the starting view |
| Touch | Move with the stick, swipe to look and tap a nearby object directly |
| BLOCK, block number | Return to the menu with the same seed, copy a link to the current block |
| Top right controls | Toggle sound and fullscreen |

On phones, **Start** requests fullscreen and landscape orientation. If the browser keeps the screen in portrait, the game rotates the scene and touch controls together. Use the fullscreen button to leave this mode.

## Game design

- [Walking, travel and resident behaviour](docs/design.md)
- [Directory of venues, characters and objects](docs/catalog.md)
- [Shop activities, goods and interactions](docs/shops.md)

## Project layout

- `src/menu.js`, `src/main.js` and `src/services.js` handle startup, player controls and interactions.
- `src/routes.js`, `src/life.js`, `src/cafes.js`, `src/delivery.js` and `src/streetLife.js` manage paths, reservations, deliveries, animals and vending.
- `src/district.js`, `src/forms.js`, `src/retail.js`, `src/interior.js` and `src/counters.js` assemble the district and its stock.
- `src/assets/` holds source artwork. `textures.mjs` packs textures and sprite frames during the build. Use 3D geometry for architecture, fixtures, furniture and vending machines. Keep characters and small loose objects as sprites. Bake all lettering in the world into textures. Runtime fonts belong in the HTML interface.
- Edit conversations in `dialogue/` and rebuild. The browser draws visible lines in the system font, centred in one of four bubble widths. Use `npm run dialogue` to validate the text files.
- `src/render.js`, `src/grade.js` and `src/atmosphere.js` handle lighting, reflections and weather.

## Checks

Run `npm test` with Chrome installed to build and check controls, seeded simulations and interactions. Use `node tests/views.cjs` for close-ups, `node tests/cafe.cjs` for a café walkthrough and `node tests/audio.cjs` for an offline audio measurement. Screenshots go to `tmp/tests/`. Temporary fixtures, previews and audio exports stay under `tmp/`. Run `npm run format` to format the sources.

Run `npm run sprites` to rebuild the transparency gallery at `tmp/tests/sprites.html` using the same texture processing as the game. Change the background or open a sheet at full size to inspect its edges. The percentage counts bright, nearly neutral pixels on the silhouette. White hair, paper and smoke can also score highly. The six `tmp/tests/alpha-*.png` contact sheets have transparent and dark versions.

Run `node tests/shopGames.cjs` for twelve interactive shops and `node tests/arcade.cjs` for all ten cabinet games. Run `node tests/shops.cjs` for the open microphone, audience reactions and shop close-ups in AAA-004. Run `node tests/exhibits.cjs` to check the five rotating attractions and `node tests/vinyl.cjs` for the record shop.

[Sound credits](src/audio/CREDITS.md) · [Three.js license](https://github.com/mrdoob/three.js/blob/r160/LICENSE)
