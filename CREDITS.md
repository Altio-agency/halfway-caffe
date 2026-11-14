# Photo credits

All photographs are free-licence images from [Pexels](https://www.pexels.com/license/) (free to use, no attribution required, but they may not be sold unaltered). They are **demo placeholders** for this template. A buyer must replace them with their own photos or a licence they have read.

Originals are kept out of the repo (`assets-src/`) and converted to responsive WebP by `npm run images`. Only WebP ships.

| File name | Description | Source page |
|---|---|---|
| `barista-hands` | Barista pouring milk into a cup on a speckled counter | https://www.pexels.com/photo/7487381/ |
| `beans-gauge` | Roasted coffee beans with a metal probe | https://www.pexels.com/photo/4940744/ |
| `beans-pour` | Freshly roasted beans pouring out of a roaster into a tray | https://www.pexels.com/photo/4264047/ |
| `beans-wok` | Beans hand-roasting in a pan | https://www.pexels.com/photo/2711959/ |
| `blue-door` | Blue arched Moroccan door | https://www.pexels.com/photo/6431895/ |
| `blue-street` | Blue painted houses with steps in a Moroccan town | https://www.pexels.com/photo/18767569/ |
| `breakfast` | Breakfast plate with avocado, egg and a pancake next to black coffee | https://www.pexels.com/photo/34314067/ |
| `cold-brew` | Iced cold brew in a glass on a sunlit table | https://www.pexels.com/photo/2775860/ |
| `croissant` | Golden butter croissant on a wooden board | https://www.pexels.com/photo/19296861/ |
| `croissant-2` | A croissant on a napkin on a pale wooden table | https://www.pexels.com/photo/9725746/ |
| `filter-coffee` | Pour-over dripper with used grounds next to a small cup | https://www.pexels.com/photo/29498509/ |
| `flat-white` | Flat white with latte art held in one hand | https://www.pexels.com/photo/302899/ |
| `hero-latte` | Top-down latte with a rosetta in a yellow cup, held in two hands | https://www.pexels.com/photo/6205779/ |
| `honey-latte` | Latte art being finished above a steaming cup | https://www.pexels.com/photo/4927237/ |
| `iced-coffee` | Iced coffee poured over ice at a cafe counter | https://www.pexels.com/photo/28901490/ |
| `iced-marble` | Iced coffee in a glass on a marble table in the sun | https://www.pexels.com/photo/17576001/ |
| `interior-cafe` | Bright cafe with small wooden tables and black chairs | https://www.pexels.com/photo/33794446/ |
| `interior-night` | Cafe tables and chairs lit warmly in the evening | https://www.pexels.com/photo/16051801/ |
| `interior-top` | Cafe seen from above with wooden tables and chairs | https://www.pexels.com/photo/4913484/ |
| `interior-window` | Cafe with tall windows, plants and wooden chairs | https://www.pexels.com/photo/34896773/ |
| `lunch-arch` | Cafe interior with a large arched window and plants | https://www.pexels.com/photo/29795731/ |
| `mint-tea` | Moroccan mint tea in a glass with sugar cubes on the saucer | https://www.pexels.com/photo/3889844/ |
| `pour-over` | Gooseneck kettle pouring water over a V60 dripper | https://www.pexels.com/photo/15672170/ |
| `pour-yellow` | Barista pouring milk into a yellow cup | https://www.pexels.com/photo/6205641/ |
| `roaster` | Coffee beans turning in a roasting drum | https://www.pexels.com/photo/894695/ |
| `sandwich-baguette` | Baguette sandwich with ham and cucumber in a paper bag | https://www.pexels.com/photo/30790363/ |
| `sandwich-ciabatta` | Ciabatta sandwiches with salad on a wooden board | https://www.pexels.com/photo/5112594/ |
| `sandwich-seeded` | Toasted sandwich on baking paper | https://www.pexels.com/photo/6169449/ |
| `tartine` | Avocado tartine with a poached egg on a plate | https://www.pexels.com/photo/30427313/ |
| `teapot` | Silver Moroccan teapot with two tea glasses and fresh mint | https://www.pexels.com/photo/30906049/ |
| `wrap` | Halved wrap sandwich on a wooden board | https://www.pexels.com/photo/6605340/ |

When adding a photo: pick a high-quality free-licence original (2400 px or more on the long edge), add it to `scripts/photos.json`, run `npm run images`, and add the source here (run `node scripts/credits.mjs` to regenerate this table).

## Icons and share image
`apps/web/public/apple-touch-icon.png`, `icon-192.png` and `icon-512.png` are generated from `favicon.svg` by `npm run icons -w @halfway/web`. They are the only PNG files, because iOS and Android home-screen icons must be PNG. `og-share.webp` is cropped from the `interior-cafe` photo above.
