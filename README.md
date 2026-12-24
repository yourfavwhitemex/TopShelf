# TOP SHELF

Weigh it, bag it, make the rush. A pixel-art shop arcade game set over one long weekend in 1996. A MexGaming game.

Play: https://topshelf.victorianuestra.com/

## How to play

- Customers walk in with a **ticket**. Tap a jar or a packaged item to fetch it. You can **tap ahead**: up to six jobs queue up
  and the budtender works through them. Tap a queued job to cancel it.
- Flower goes to the **scale**. Hold to pour. One bud is a tenth of a gram, and buds already falling still land, so let go early.
  Green is right, the gold line is exact, the orange stripe is a heavy pour. Then **seal the jar**.
- When everything is packed the ticket turns green. Tap it (or the customer) to **bag it**.
- **Heavy pours** earn a fatter tip, unless the boss's **camera** is looking. Amber means it is turning, red means it can see the scale.
  Get caught and you lose $10, your streak and your shot at Gold.
- **Sunny** is patient, **Jules** tips extra for exact weight, **Milo** tips extra for heavy pours.
- Bigger orders pay more. Jars start lighter every shift, so they can **run out**, and a customer who loses their pick settles for less.
- **Grow room**: plant, water, harvest. Harvests top up the jars at your next clock-in, and what you don't sell keeps. Damp plants keep
  growing while the game is closed. During a shift the STAFF door is a pit stop: orders go on hold, but plants only grow while the shop
  clock runs.
- Six shifts from Friday Rush to Last Call, then **After Hours**: no closing time, three walkouts and it's over.
- Gold: no walkouts, two exact weighs, never caught.

Keyboard: 1–3 tickets · Q W E R / A S D F / Z X C V jars · 4–6 packaged · hold Space to pour, Enter to seal, Backspace to take 0.1 g out ·
G grow room · P pause.

## Files

No build step. `index.html`, `game.css`, and ES modules in `js/`:
`rules.js` (every number and name), `game.js` (the shift), `world.js` (drawing and camera), `gfx.js` (WebGL2 sprite renderer and lighting,
with a canvas fallback: add `?flat`), `bench.js` (the scale), `ui.js` (tickets, menus, input), `audio.js`, `fx.js`, `native.js` (vibration and the save's
second copy, when it runs inside the iOS app; add `?app` to preview app-only screens).
Art in `art/`, sounds in `snd/`, fonts in `fonts/`. Served with GitHub Pages; `CNAME` sets the domain.

## Credits

- Effects: [pixelfx](https://github.com/patch-gg/pixelfx), MIT (see `vendor/pixelfx/`)
- Lighting after [LutLight2D](https://github.com/NullTale/LutLight2D), MIT. Wipes after [Universal Transition Shader](https://github.com/cashew-olddew/Universal-Transition-Shader), CC0
- Music and 8-bit sounds: 8Bit SFX & Music Pack by Hunter Audio Production, licensed for use in this game. Please don't reuse the sound files separately
- Chips and cards: Kenney Casino Audio, CC0. Stamp, bag, receipt, keys: [Hangtag UI](https://github.com/finktheartist/hangtag-ui) and [Aura Clash UI](https://github.com/finktheartist/aura-clash-ui), MIT
- Fonts: Jersey 10 and Jersey 25, SIL Open Font License (`fonts/OFL.txt`)
