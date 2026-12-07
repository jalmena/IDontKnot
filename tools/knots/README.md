# Tools for the knots of the library

Scripts that write computed content into the files under `content/knots`. What they write is kept in the repository and checked by the tests of the core, like content written by hand.

## A knot from its drawing

```sh
node --conditions=source tools/knots/lay.mjs overhand
pnpm exec prettier --write content
```

Makes `content/knots/<id>/knot.json` from the drawing beside it, `layout.json`, and computes its tightening too, unless the drawing says `"tightening": false`, as a lashing's does: it is drawn tight turn by turn as it is tied. The drawing gives the path of the rope in the plane, how it passes at each crossing, and its parts and the steps that tie it, placed by the crossings the rope meets. Nothing is written if the document breaks a rule; `--dry` writes nothing in any case.

A method is led with the end of the rope, unless the drawing's method says `"by": "bight"`: the rope is then laid from both its ends at once, each step's `to` is how far from each end, and the last step goes to `"middle"`, as the single column tie's does. Its drawing gives the path of its rope in space, both strands of the doubled rope, as a few knots tied round something do.

A drawing of several ropes gives them as `ropes`, each with its `id`, what its ends are and its own `path`, in place of `rope` and `path`, as the reef knot's does. Crossings are counted along each rope: a part says which `rope` it is on, and the method which `rope` is led by its end; the others lie as they are drawn from the beginning.

To add a knot: write its `layout.json` and its `entry.json` (names and instructions, by language), run the tool, and add the knot to `apps/web/src/knot/library.ts`.

## Tightening

```sh
node --conditions=source tools/knots/tighten.mjs figure-eight
pnpm exec prettier --write content
```

Computes the frames a knot passes through as it is drawn tight, from the frame it is tied in, and writes them into the knot's `knot.json` with the list `geometry.tightening`. It refuses to write a frame that breaks a rule of the geometry layer.

A drawing's `tightening` says how its knot is drawn tight where it is not as for every knot. The single column tie's, for instance: `paired` (a doubled rope), `held` (its bight's tip, which goes with the knot), `still` (its turns, which stay where they are), `towards` (its standing part drawn down, its bight up), `dressed: false` (its pair not turned in its bends once tight), `closings` (how many times at most the holes are drawn shut) and `keep` (how many shapes are kept on the way). The figure-eight loop's and the overhand loop's: `nearest: 0.8` (the rope pressed a fifth thinner where it bears on itself, where every knot is pressed a tenth) and `eye: 0` (the eye drawn up against the knot, with none of the pair running on between them).

Run it again after changing the shape a knot is tied in, or the way the core tightens (`packages/core/src/tighten.ts`): a test compares the file with what the core computes. A knot of one open rope can be tightened, or of several ropes tied together, of one thickness or not. A bend's `tightening` may say `shortEnds`: its short ends are not drawn, and what its knot gives up runs out into its standing parts alone. So may a hitch's whose end only holds, as the round turn and two half hitches' does.
