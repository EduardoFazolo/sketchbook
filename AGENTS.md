# Working on Sketchbook

To draw with it, read [the skill](skills/sketchbook/SKILL.md). This page is for changing the tool.

- `bin/sketchbook.mjs` is the only entry. `host/` paints and holds the editor. `rattle/` compiles `.rt` sources. `examples/` are the starters that `new` copies. `gallery/` is finished work with its source.
- Run `npm test` before you finish. It draws real pictures and takes under a minute. The same source must always give the same pixels.
- A change to a command, flag, brush, style or field updates `--help`, [the guide](docs/GUIDE.md) and a test together.
- Keep errors to one line that says what to do instead.
- Add general brushes and controls, never premade objects. A tree brush for maps is a mark. A finished castle is not.
- Gallery pieces are original work, drawn only with Sketchbook, with a source that redraws them.
- Host applications can set `OPENMOG_BIN` to run `.rt` through their own compiler, called as `<bin> rattle <file> [--input <file>]`.
