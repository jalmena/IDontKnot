# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

### Added

- Research reports on the mathematics of knots, existing software, rendering, and the product landscape, with a bibliography that records which citations were checked.
- A proposed knot document model and a validation strategy.
- Nine architecture decision records, all accepted.
- Twenty-one reference diagrams with expected values, cross-checked against independent software, and the scripts that generate them.
- The product brief, the architecture overview, the roadmap, and the contributing and security guides.
- The brand identity: mark, wordmark, colours and rules of use.
- The mathematical core, version 0: diagram validation, planarity, PD codes, the Jones polynomial, closed braids, and extraction of a diagram from a curve in space. It reproduces every reference diagram.
- A server with a health check and a diagram check.
- The first page of the application: a laboratory for torus knots and links, drawn in 3D as laid rope, in English and Spanish.
- A container image and a two-stage CI workflow.
- Six rope styles for the 3D view, one per discipline: jute, kernmantle, three-strand polyester, sisal, braided cotton and a plain line.
- Rope drawn as it is made: laid rope as three strands with their yarns and fibres, braided rope with its woven sheath, loose fibres on natural rope, room lighting and soft shadows where one rope passes over another.
- A 2D diagram of the knot beside the 3D view, with gaps where a rope passes under and numbered crossings.
- Knot documents in the core: components, named parts of a rope, the diagram, and shapes in space with the rules they must keep.
- The first knot of the library: a figure-eight knot, checked against the reference diagram.
- A page for a knot of the library, which the application now opens on: the rope in 3D or its diagram, the parts of the rope named on both and brought out when chosen, and what the core computes for it.
- The construction layer in the core: a method of tying as steps, each checked against the shape and against the operation it names.
- A knot tied step by step on its page: the figure-eight knot, with play, pause, single steps, a slider and three speeds, in English and Spanish.
- The list of the knots of the library, each with its picture in the rope that is chosen.
- Tightening in the core: the shapes an open rope passes through as its knot is drawn tight by both ends, without stretching or passing through itself; and a tool that writes them into a knot of the library as frames, which are checked like any other.
- Laying out in the core: a knot's document made from a drawing of its rope in the plane, with its parts and the steps that tie it placed by the crossings the rope meets. A tool writes a knot of the library from its drawing, and a test makes every knot again and compares.
- A second knot in the library: the overhand knot.
- A third knot, the bowline: its eye keeps its shape while the knot is drawn tight round it, as an eye round a post does.
- The licence of the content of the library: Creative Commons Attribution-ShareAlike 4.0.
- A "Tighten" button on the page of a knot, beside "Next": the knot is seen to tighten, the view closes in on it and the light moves up over it. "Loosen" brings it back.
- Disciplines: the application opens on them, and one chosen leads to its knots, grouped by category, in its rope. It can be changed at the top right of every page, and the logo leads back to the choice.
- A "Use" tab on the page of a knot: its category, what it is for in the discipline, and a button that shows it tied to a plate or round a post, in computed wood.
- Two knots: the double overhand knot, a stopper for climbing and for every day, which closes into the cinquefoil knot, 5₁; and the figure-eight loop, tied by following a figure-eight knot back, as climbers tie in. The overhand knot is now also in Shibari, at the ends of the rope.
- Knots tied round a post: a drawing can say what its rope is tied round, a straight rigid thing that becomes a component of the knot, which its tightening leaves where it is and keeps the rope out of. Two such knots: the clove hitch, in Climbing, Nautical and Pioneering, and the lark's head, in Climbing (as a girth hitch), Shibari and General. The post is shown when it is asked for, in the Use tab; the Mathematics tab gives the Jones polynomial of the rope alone, which is not knotted without its post.
- The timber hitch, in Pioneering, round a post shown when asked for, seen from a little above with its turn open towards the eye and the post upright through it, behind the bottom of the turn and in front of its top: a turn round the post, a half hitch round the standing part and three twists of the end round its own turn. It is drawn tight by its standing part alone, as the load on it draws it, its end held by nothing but the knot; what the knot gives up runs out into both its ends, so that the end lengthens as the standing part does.
- The single column tie, in Shibari (Columna simple in Spanish), round a column as thick as an arm or a leg, shown when asked for: a doubled rope, its bight led in from the left, twice round the column, its turns close together, across its front and rising behind it; then down over both turns and over the standing part, round below them, up under both, against the column, right behind where it came down, and over to the standing part, lying level on the way, its two strands side by side seen from above, and turning as it comes down to it, round which it is knotted with an overhand knot, the bight going out under itself and up in front of itself. It is tied with its bight: the rope comes in from both its ends at once, the bight turned round ahead of it, and the bight is what is named as it goes, led a little faster than an end. Only its knot is drawn tight: its turns stay where they are round the column, and its standing part is drawn down and its bight up, as a tie is cinched; the view closes in on the knot, leaving the tail of the bight out as it does the ends of a rope.
- In the core, a tightening may keep stretches of the rope still, as a tie's turns round a column, draw its ends towards given ways, and draw the holes shut a given number of times; the two strands of a pair tied round a column lie, at each place, as they were tied there (flat on the column and on the turns round it, side by side, level, or round the standing part), keep the side they lay on from one shape to the next, and bend no tighter than the rope may: the pair bends out of its own plane as tightly as one rope, in its plane only as its inner strand may, and where a strand is pinched the line is eased there and the drawing goes on.
- In the core, a method may be led by the bight: the rope is laid from both its ends at once until they meet in its middle. Its steps are checked against the shape it is shown on; the operations it uses for a tie, turns round the column and the bight passed over and under the turns, are noted, not yet checked.
- Sets of knots tied together into one thing, such as a lashing, wait for a section of their own, Structures, open to every discipline. The square lashing, round two poles, waits there (`content/structures`), out of the library.

### Changed

- A post is drawn as thick as the knot was tied round, where every post was drawn at one size: the timber hitch's is a little thicker, as it was laid.
- Checking that a rope does not pass through itself looks only at the points of it near each other, where it compared every point with every other: a frame of a long rope is checked several times faster.
- Knots open and are drawn tight faster, long ropes most of all. Reading the crossings of a curve tries only the segments that lie over the same part of the drawing, where it tried every pair: the page of the single column tie opens in a third of the time. A rope that is moving, as while its knot is drawn tight, is drawn more lightly, with fewer rows and sides and without its loose fibres, and in full again when it comes to rest; its materials are made once, not for every picture; and the surface of a laid rope and the shapes between two frames are worked out with less waste. What is computed is the same.
- A knot of more crossings than its Jones polynomial can be computed for, such as a tie of a doubled rope, still opens; its polynomial is left out.
- A knot is drawn tight in one even pull: the shapes it passes through are kept as far apart as each other in how much it changes, where most of the change used to come first and a second pull last; and more of them where one stretch of rope goes round another. It is drawn tight at the speed chosen for tying it, and a knot that changes more, such as the double overhand knot, takes a little longer, at most 1.6 times as long. Between two shapes the rope no longer passes through itself: where two stretches would come too near, they are kept apart on the sides they lie on in the shapes either side.
- Knots of one rope are drawn tight until no hole is seen in them from the front: the overhand, double overhand and figure-eight knots, the bowline, the clove hitch and the lark's head. The rope bears on itself along a stretch rather than at a point, its bends are eased, the knot lies as on a table, its ends run straight and an eye stays open, and last the rope round each hole left is drawn into it. The figure-eight loop too, as tight as the others: its two strands are drawn tight as a pair side by side, each bearing on the strands of the rest of the knot, where they used to be taken as one round rope as wide as the pair; once the knot is tight, the outer strand of each bend is turned back behind the inner, a little at a time, and the holes that leaves are closed.
- The things a knot is tied to stay where they are while it is tightened and loosened: the rope moves instead, so that the knot rests against its plate and an eye stays round its post. A standing part runs on through the middle of its plate, tied and tight alike, and a post stands nearly upright through its eye, over one side and under the other. The wood is computed ahead and kept in the browser.
- What a knot is for ends, for every knot, with whether it jams after it has taken a load or still unties easily.
- The Use tab has the same sections for every knot: its category; what it is for, ending with whether it jams after a load; its cautions, which every knot now states; and, where there is something to show, what it is tied to. Two new things to show: a ring of metal, which the eye of the figure-eight loop goes through as climbers tie in, and the strands of the rope before, round which the lark's head joins the next rope in Shibari. In Shibari the lark's head is what joins one rope to the next. A knot tied round a post is framed round the post's place, shown or not, and its picture in the list too.
- A post is a round of turned timber, its grain straight along it with long pores and fine fibre, and oiled rather than varnished: it looked painted.
- A knot tied in a bight, such as the figure-eight loop, is drawn tight dressed: the middle line of its two strands is drawn tight as one rope, as wide as the pair, and the pair is laid along it again: side by side where it runs straight, and in each bend turned so that its outer strand passes behind the inner, as a climber dresses it. And the lark's head is framed in the middle of its rope.
- Beside the view, the steps of a knot take the room the panel has and scroll when there are more, keeping the step being tied in sight. Two names that would run into each other, as those of the standing part and the tail of a knot tied in a bight do, are written one over the rope and one under it.
- A knot with an end inside it, such as the bowline, shows its Jones polynomial with its ends joined over the whole knot and under it.
- The three-strand polyester is satin and ivory: it looked too bright to be real.
- Faster to load: the server compresses what it sends (the script of the interface goes from 1.1 MB to 324 kB), the pictures of knots are kept in the browser, the images of several ropes are computed side by side, and a knot's page no longer spends most of a second preparing its tightening.
- A knot whose rope has an end inside it, as the tail of a bowline is inside its eye, no longer claims what knot it would be with its ends joined: the core refuses that claim for such a document (rule T5), and its page leaves it out.
- The torus knot laboratory moved to `/lab`.
- Both pages share one layout that fits one screen of a laptop: the view with the title of the page inside it, and a panel of the same height beside it.
- The diagram is shown in place of the 3D view, by a switch on the view, instead of beside it.
- The surface of each rope is computed once: the browser keeps it for the next visit, every view of the page shares it, and a rope seen before is drawn at once. The files of the build are served so that the browser keeps them too.
- A check that passes is no longer announced; one that fails is shown at the bottom of the panel.
- While a knot is tied step by step, the names of the parts of its rope appear as the rope forms them.
- While a knot is tied, its rope is fed from its standing part and slides along the way of the knot as its end is led. It used to stand still and appear at its end.
- Each rope ends as rope of its kind does where it is cut: jute, sisal and cotton a little frayed, laid polyester melted into one rounded end, and rope with a core and a sheath cut across, its core showing inside the dark rim of the sheath. The end of a laid rope was closed by a disc across the whole rope, which showed when the end was seen from in front.
- A knot tightens steadily: its loops no longer close ahead of the rest of it and open again on the way.
- Knots are drawn tighter: their ends are drawn apart until the knot gives no more rope, and the rope is pressed a tenth thinner where it bears on itself, which a frame of a knot document can now say.
- Shadows are aimed at what the view looks at, so that they stay fine however far the rope runs out of it.
- The application is organised by knot. It opens on the list of knots; a knot that is chosen opens above the list, which stays under it as a row. Its page has two tabs: the knot, with the parts of its rope and how it is tied, and what the core computes. The menu is now "Knots" and "Laboratory".
- The choice of rope is called "Material", sits inside the view opposite the title, and is kept from one page to the next.
