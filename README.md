<p align="center"><a href="https://aansensei.dev/gacha/"><img src="images/readme/home.jpg" width="840" alt="The main screen: a young woman with koi patterned hair and a halo floats above a bright sea, with two buttons, Pull x1 and Pull x10"></a></p>

<h1 align="center">Feeling Lucky</h1>

<p align="center">A gacha you play by fishing. The diamonds are free, the odds are real, and most of the sea is garbage.<br><a href="https://aansensei.dev/gacha/"><b>Pull something</b></a></p>

## How a pull works

First you draw your own bait on an order form. Whatever you draw is rolled into a round ball in a random colour, because the fish cannot tell. Then the camera falls from the sky into the water, a shadow comes to the hook, and you reel it in. The colour of the water gives the catch away before you see it. The two best tiers have their own scenes, and pressing Skip does not skip them when the card is new.

| Tier | Chance | What bites |
| --- | ---: | --- |
| **UR** | 0.6% | Fish that learned machine learning |
| **SSR** | 2.4% | Fish with statistics |
| **SR** | 12% | Fish with problems |
| **R** | 22% | Things from the sea floor, but special |
| **HN** | 29% | Things from the sea floor |
| **N** | 34% | Jokes only programmers have to live with |

Ten pulls in a row always hold at least one SR. After 73 pulls without a UR the chance climbs by 6 points a pull, and pull 90 always lands. Some cards appear one tier too low and then crack open. That is theatre: the result is decided when the button is pressed.

<p align="center"><img src="images/readme/ur.jpg" width="415" alt="A UR card: a mermaid with a lantern swims down a glowing reef beside a whale"> <img src="images/readme/haul.jpg" width="415" alt="The result of ten pulls as ten slanted strips"></p>

## What is inside

- **1,000 cards.** 800 fish drawn by code from 40 species, 183 pieces of junk and jokes, 15 characters, one job application and one energy drink.
- **Wisdom from the Deep.** Every card comes with one real tip about data science or programming. The characters have their own.
- **A sea in one shader.** Sky, clouds, waves and the deep are a single WebGL fragment shader. Everything above it is canvas, SVG and CSS.
- **A bank of free diamonds.** It approves everybody.
- **An album** with filters, search and sorting in both directions. It only draws the cards on the screen.
- **Pictures to keep.** Any card, a haul of ten or your Fishing Licence with its 15 achievements can be saved or shared as a picture. They are drawn in your browser and nothing is uploaded.
- **Sound made by code.** Every effect comes out of `tools/make_sounds.py`. Effects and music have their own switches, and both start with the first tap.
- **No framework, no build step, no tracking.** Your cards and diamonds stay in your own browser.

It works with a mouse, a finger or a keyboard, on a phone held upright or on a wide screen, and it calms down for visitors who prefer less motion.

## Run it

```
python tools/live.py
```

Then open <http://localhost:4321/gacha/>. The page reloads when a file changes.

```
node tools/check.mjs
```

checks all 1,000 cards and simulates a million pulls against the odds above.

## Where things are

| Path | What it does |
| --- | --- |
| `js/gacha.js` | The odds, the sea, the pull and its scenes |
| `js/fish.js`, `js/junk.js` | The cards and their drawings |
| `js/tips.js` | The advice that comes with every card |
| `js/bank.js` | The bank, the album and the card view |
| `js/bait.js` | The order form and the bait you draw |
| `js/share.js` | The pictures to save and share, and the achievements |
| `js/sound.js` | The sound and its switch |
| `art/` | The pictures of the characters |
| `css/` | The look, one file for each part, and the pointer |
| `tools/` | The preview server, the check, the sounds, the pointer and the cut-outs |

No real money, no fish and no statistical significance were harmed.

## License

[MIT](LICENSE)
