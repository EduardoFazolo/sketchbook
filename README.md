<p align="center"><img src="gallery/night-hauler/night-hauler.webp" alt="A crowned rider on a pale horse drags the night sky across a burning sunset, in a seamless loop" width="900"></p>

<h1 align="center">Sketchbook</h1>

<p align="center"><b>A drawing tool for AI agents.</b><br>
The agent writes strokes in code. You get paintings, concept art, type, fashion plates and animation.<br>
No image model, no stock, no photos. Every mark stays editable.</p>

<table>
<tr>
<td width="25%"><a href="gallery/night-laundry/study.ts"><img src="gallery/night-laundry/night-laundry.jpg" alt="A woman hauls the night over a sunset city like laundry on a line"></a></td>
<td width="25%"><a href="gallery/long-way-to-morning/study.ts"><img src="gallery/long-way-to-morning/long-way-to-morning.jpg" alt="Glowing tiled arches over still water, with daylight behind the last one"></a></td>
<td width="25%"><a href="gallery/unzipping-winter/study.ts"><img src="gallery/unzipping-winter/unzipping-winter.jpg" alt="A child unzips the snow and summer is underneath"></a></td>
<td width="25%"><a href="gallery/up-still-running/study.ts"><img src="gallery/up-still-running/up-still-running.jpg" alt="An escalator climbs out of a calm night sea to the moon"></a></td>
</tr>
</table>

Every picture on this page was drawn by an agent with this repository, and its source is one click away.

## For agents

**Start here.** Four commands take you from nothing to a picture. Then read [SKILL.md](skills/sketchbook/SKILL.md), which holds the working method and the mistakes that cost the most time.

```sh
git clone https://github.com/EduardoFazolo/sketchbook && cd sketchbook
npm install && npm link        # or call node bin/sketchbook.mjs directly
sketchbook doctor
sketchbook art new pear.ts && sketchbook art pear.ts --out pear.png
```

<table>
<tr>
<td width="38%"><img src="examples/pear.jpg" alt="The starter: one painted pear with a leaf"></td>
<td>

A picture is a file that exports strokes. The [starter](examples/pear.ts) paints this pear in 90 commented lines.

```ts
export const study = {
  title: 'Light', width: 512, height: 512, paper: '#faf2dd',
  strokes: [
    // width 0 fills a shape
    { d: 'M0 0H512V512H0Z', color: '#203945', width: 0 },
    // a positive width paints along the path
    { d: 'M64 398Q91 160 430 91', color: '#719252', width: 105,
      brush: { tip: 'filbert', load: 0.95, dry: 0.2 } },
  ],
};
```

</td>
</tr>
</table>

| You want | Run |
| --- | --- |
| A finished still | `sketchbook art pear.ts --width 2400 --out pear.png` |
| A fast look at one corner | `sketchbook art pear.ts --crop 0,0,300,300 --width 1800 --out corner.png` |
| Six variations to choose from | `sketchbook art pear.ts --sheet --out ideas.png` |
| An offline page where a person can redraw it | `sketchbook art pear.ts --html --out edit.html` |
| An animation | `sketchbook film new kite.ts`, then `sketchbook film kite.ts --out kite.mp4` |
| A posed figure, a punch, a storyboard | `sketchbook motion new reach.rt` |
| Stroke counts, tips and colors as JSON | `sketchbook art pear.ts --list` |
| Every option | `sketchbook art --help`, `sketchbook film --help`, `sketchbook motion --help` |

Results print as JSON with the output path. Mistakes print as one line. The same file always gives the same pixels, and `--test` proves it.

**Install the skill** so your agent reaches for Sketchbook on its own.

```sh
mkdir -p ~/.claude/skills && ln -s "$(sketchbook skill path)" ~/.claude/skills/sketchbook
```

Other agents can read the same text with `sketchbook skill`.

## It animates

<table>
<tr>
<td width="67%"><a href="gallery/cyber-chase/cyber-chase.ts"><img src="gallery/cyber-chase/cyber-chase.webp" alt="A courier on a motorbike races through a neon city"></a></td>
<td><a href="examples/kite.ts"><img src="examples/kite.webp" alt="A red kite in a painted sunset"></a></td>
</tr>
</table>

Export `film = { fps, seconds, draw(time, phase) }` and every frame is a complete drawing. The chase is one 370-line file with eight shots. The kite is the [starter](examples/kite.ts).

## It does more than paint

<table>
<tr>
<td width="50%"><a href="gallery/last-candle/study.ts"><img src="gallery/last-candle/last-candle.jpg" alt="Concept art: a giant wax king shelters a village and the last flame"></a><br><b>Concept art.</b> Drawn flat in 2D. Every contour and fold is a path placed by hand.</td>
<td width="50%"><a href="gallery/costermonger/examples.ts"><img src="gallery/costermonger/examples.jpg" alt="Posters and packaging set in an original typeface"></a><br><b>Type.</b> An original display face, <a href="gallery/costermonger/specimen.jpg">Costermonger</a>, drawn letter by letter.</td>
</tr>
<tr>
<td><a href="gallery/open-book/study.ts"><img src="gallery/open-book/open-book.jpg" alt="A fashion plate with front and side views and fabric swatches"></a><br><b>Fashion.</b> One outfit, front and side, with its construction.</td>
<td><a href="gallery/sleeping-hills/study.ts"><img src="gallery/sleeping-hills/sleeping-hills.jpg" alt="A farm on the back of a sleeping fox"></a><br><b>Illustration.</b> Fur that runs like plowed rows.</td>
</tr>
<tr>
<td><a href="gallery/last-light/study.ts"><img src="gallery/last-light/last-light.jpg" alt="A kite over a sunset street seen from the rooftops"></a><br><b>Places.</b> Laid out in metres, seen through one camera, lit by one sun.</td>
<td><a href="gallery/colored-pencil/pears.ts"><img src="gallery/colored-pencil/pears.jpg" alt="Two pears in colored pencil"></a><br><b>Colored pencil.</b> One of three built-in styles. Also a <a href="gallery/colored-pencil/nap.jpg">nap</a> and a <a href="gallery/colored-pencil/sneaker.jpg">sneaker</a>.</td>
</tr>
</table>

More in the gallery: [Under the snow](gallery/under-the-snow/under-the-snow.jpg) and [Mall pool](gallery/mall-pool/mall-pool.jpg).

## It designs game HUDs

<p align="center"><a href="gallery/huds/two-funerals/two-funerals.ts"><img src="gallery/huds/two-funerals/two-funerals.jpg" alt="A boss fight in black ink. Pallbearers carry the boss's coffin toward a grave as his health bar" width="900"></a></p>

**Two Funerals.** The boss health bar is his own funeral, walking to an open grave. Yours is a plot of turf that a gravedigger is digging up.

<table>
<tr>
<td width="50%"><a href="gallery/huds/the-wren/study.ts"><img src="gallery/huds/the-wren/the-wren.jpg" alt="A submarine cockpit with painted dials and a lost yellow sub inside a whale skeleton"></a><br><b>The Wren.</b> No floating bars. Hull stress is a string across the window that sags as the sea squeezes.</td>
<td width="50%"><a href="gallery/huds/combo-plank/combo-plank.ts"><img src="gallery/huds/combo-plank/combo-plank.jpg" alt="A skater grinds a red rail while a skateboard loaded with trick stickers tilts below the score"></a><br><b>Combo Plank.</b> Every trick is a sticker on a deck that tips with your balance. Drop an end and it snaps.</td>
</tr>
</table>

## It draws icon sets

<table>
<tr>
<td width="33%"><a href="gallery/icons/commerce"><img src="gallery/icons/commerce/sheet.jpg" alt="Thirty green app icons, each with one copper dot"></a><br><b>Penny.</b> 30 for shops, payments and everyday apps. <a href="gallery/icons/commerce/svg">SVG</a> and <a href="gallery/icons/commerce/png">PNG</a>.</td>
<td width="33%"><a href="gallery/icons/rpg"><img src="gallery/icons/rpg/sheet.jpg" alt="Twenty-four inked fantasy items with short histories"></a><br><b>In lieu of coin.</b> 24 for fantasy RPGs: weapons, relics, food and curses. <a href="gallery/icons/rpg/png">PNG</a>.</td>
<td width="33%"><a href="gallery/icons/future"><img src="gallery/icons/future/sheet.jpg" alt="Thirty green and red interface icons on glazed clay tiles"></a><br><b>Saggar.</b> 30 for futuristic UI, from a fleet built of fired clay. <a href="gallery/icons/future/svg">SVG</a> and <a href="gallery/icons/future/png">PNG</a>.</td>
</tr>
</table>

The PNGs are 512 px with a transparent background. To change a set, edit its `icons.ts` and export it again. Your own set works the same way: export `size` and `icons`. Icons made only of fills also come out as SVG.

```sh
SET=gallery/icons/commerce/icons.ts SIZE=256 OUT=out/icons npx bun host/raster.ts gallery/icons/export.ts
```

## What it is made of

- **Bristle brushes** that run out of paint, split and pick up the color underneath. `flat` `round` `filbert` `fan` `bristle` `leaf`
- **Light tips** for night, fog and water. `glow` `mist` `glitter` `ripple`
- **Map tips** that grow forests, mountain ranges, coasts and rivers along a path
- **Figures** with fixed bones, planted feet and real contact, for poses and fights
- **An editor in one HTML file**, so a person can move, repaint and save any drawing

It needs Node 22.18 or newer. `npm install` brings the rest. Rust is only needed for `.rt` sources and FFmpeg only for video. It draws on the CPU, so it runs anywhere.

## Reading order

1. [SKILL.md](skills/sketchbook/SKILL.md): how to make something good
2. [The guide](docs/GUIDE.md): every field, brush, style and limit
3. [The gallery](gallery): finished sources to learn from
4. [Impact and timing](docs/IMPACT.md), [books, rigs and the editor](host/README.md), [Rattle](rattle/README.md): when you need them

Changing the tool itself? Read [AGENTS.md](AGENTS.md) and run `npm test`.

## License

[MIT](LICENSE). Use it, change it, sell what you make with it. Pictures you draw are yours.
