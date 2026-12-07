# Product brief

Draft, discovery in progress. Decisions are recorded here as the Product Owner takes them, so that none is asked twice.

## What it is

IDontKnot is an interactive knot encyclopedia and an experimental laboratory. It has three complementary sides:

- **Explore**: discover, inspect and compare knots and rope structures.
- **Experiment**: manipulate rope, explore mathematical representations, create new configurations.
- **Learn**: understand how knots are constructed through interactive tutorials.

Its differentiator is that the system reasons about knots through a mathematical model. It does not merely draw them.

## Principles

- Six disciplines are first-class from the start: climbing, mountaineering and arboriculture; nautical; shibari; pioneering, lashings and rope structures; general and decorative; mathematical knot theory. A new discipline must not need an architectural change.
- No gamification: no streaks, points or engagement mechanics.
- Safety: a description is never presented as proof that a knot is safe. Claims are sourced and carry an evidence class. No strength or working load is computed or invented.
- English by default, Spanish selectable from the first release, more languages possible. Translations are kept apart from knot data.
- Self-hosted, Docker-compatible, configured by environment variables, with no cloud dependency. The running application is not exposed publicly.

## Decisions taken

| Date | Topic | Decision |
| --- | --- | --- |
| 2026-11-23 | Library structure | One library. Each knot has one page. A discipline is a lens that filters the library, changes the visual theme and brings forward that discipline's names, uses and safety notes. Discovery by purpose lives inside as filters. |
| 2026-11-23 | Tutorials in the first release | Guided manipulation: the user drags the working end, and each move (over, under, through a loop, round an object) is recognised and checked against the step. The rope follows constraints, not physics. Step-by-step playback is always available and is built first. |
| 2026-11-23 | Accounts | Reading is open to anyone who can reach the instance. Creating or editing knots and saving configurations needs an account. |
| 2026-11-23 | Shibari | Always visible, like the other five disciplines. No gate. Its content carries consent, circulation and nerve-compression information as part of each knot's documentation. |
| 2026-11-23 | Repository | Public. This reverses the initial plan of a private repository. |
| 2026-11-23 | CI | GitHub-hosted runners. No self-hosted runner. |
| 2026-11-23 | Licence | AGPL-3.0-only for all code, as in Nevus. |
| 2026-11-23 | Devices | Desktop and tablet are equal first-class targets: mouse and touch are both designed for from the start. A tablet propped beside a real rope is the typical learning setup. Phones work, with simplified manipulation. |
| 2026-11-23 | Editor | Opens to users after the tutorials. It exists earlier as an internal authoring tool for library content. The first release can save, import and export configurations, not draw them from scratch. |
| 2026-11-23 | First content | Few and complete: about a dozen essential knots spread over the six disciplines, each with every layer (3D view, diagram, guided tutorial, uses, limits, sources). |
| 2026-11-23 | Name | The product is written **IDontKnot**. |
| 2026-11-23 | Logo brief | The mark should integrate the initials IDK as `:DK`: the I split into two segments like a colon. Read vertically, as an emoticon, it is a happy person (eyes, smile) with hands together as if tying a knot. |
| 2026-11-24 | Brand identity | Mark: the `:DK` figure in rope-weight strokes with flat ends, a hand on each side of the knot. Typeface: Bitter. Colours: a near-black forest green, ivory and a satin gold, with flat gold at small sizes and in the interface. Detailed in `docs/design/brand/README.md`. |
| 2026-11-24 | Reviewing alternatives | Alternatives are shown and chosen locally. Only the chosen result and a short record of the decision go into the repository. |
| 2026-11-24 | Decision records | The seven architecture decision records proposed with the research are accepted. |
| 2026-11-24 | Server | TypeScript on Node, so that the server validates knots with the same core as the browser. |
| 2026-11-24 | Library content | Files in the repository, reviewed by pull request and packaged into the image. What users create is stored in the instance's database. |
| 2026-11-24 | Rope style and discipline | Each discipline has a rope style it is drawn with. Where the discipline is chosen, the rope selector sits beside it and follows the discipline unless a "customise" checkbox is ticked. Rope names carry no discipline. |
| 2026-11-24 | Library order by discipline | The same knots, ordered by their importance in the chosen discipline; knots a discipline does not use can be hidden. |
| 2026-11-24 | Rope drawing | Each rope is drawn as it is made, with treated jute for shibari. How light each rope is, and how strongly the grooves of laid rope are marked, were chosen from rendered alternatives. |
| 2026-11-24 | First knot | The figure-eight knot is the first knot of the library, and the one a knot page is built round. |
| 2026-11-24 | Parts of a rope | The names of the parts (standing part, loops, tail) are written on both the 3D view and the diagram. Choosing a part brings it out in both. |
| 2026-11-24 | Home page | The application opens on the library ("Explore"). The torus knot laboratory is "Experiment". |
| 2026-11-24 | Page layout | Every page shows everything on one screen of a laptop, and all pages share one layout: the view on the left with the title of the page inside it, and beside it a panel of the same height with the controls and what the core computes. Both boxes keep to one grid of margins and columns. The knot is centred and fills the view. |
| 2026-11-24 | Diagram | The 2D diagram is not shown beside the 3D view: a switch on the view shows one or the other in the same place. |
| 2026-11-24 | Material | The choice of rope is labelled "Material" and sits inside the view, opposite the title. It is one choice for the whole application, kept from page to page. |
| 2026-11-24 | Words on controls | Controls carry words, not icons. Icons were tried and declined. |
| 2026-11-24 | Margins of the picture | The knot keeps clear of the edges of the view by twice the margin of the writing, leaves the title its own line, and sits a little above the middle of the space left. |
| 2026-11-24 | Checks | A check that passes says nothing. One that fails is shown at the bottom edge of the panel. |
| 2026-11-25 | Tying a knot | A knot is tied on screen by leading the end of the rope along the finished knot, step by step, with the instruction of each step beside it. |
| 2026-11-25 | Organisation | The application is organised by knot, not by activity: the same knot is not found in two sections. It opens on the list of knots. A knot that is chosen opens above the list, which stays under it as a row on the same screen. The menu has two entries, "Knots" and "Laboratory". This replaces the entry of 2026-11-24 on the home page. |
| 2026-11-25 | Tightening | A knot can be tightened on screen: a "Tighten" button to the right of "Next", in the same style, which shows the knot being drawn tight at once, and then reads "Loosen". The knot is drawn very tight. While it tightens the key light moves from the side to above it, so that strands lying together are told apart; the loose knot keeps the light it had. |
| 2026-11-25 | Rope fed while tying | While a knot is tied step by step the rope does not appear at its end: its standing part feeds it, and it slides along the way of the knot as the end is led. This refines the entry on tying a knot. |
| 2026-11-25 | How tight | A tight knot presses its rope a tenth thinner where it bears on itself. Chosen from four rendered degrees, from rope that keeps all its thickness to rope pressed by three tenths. |
| 2026-11-25 | Names while tying | While a knot is tied step by step, the names of the parts of the rope appear as the rope forms them. |
| 2026-11-25 | Cut ends | The end of a laid rope shows the cut end of each strand, not a disc across the rope. |
| 2026-11-25 | Rope ends | Each rope ends as rope of its kind does: natural fibre a little frayed, with a few short fibres and no more; synthetic laid rope melted into one end; rope with a core and a sheath cut across, with its core showing. |
| 2026-11-25 | First dozen knots | Figure-eight knot, overhand knot, bowline, figure-eight loop, trefoil knot, reef knot, sheet bend, carrick bend, clove hitch, lark's head, single column tie and square lashing. They are built in the order of what they ask of the application: first the knots of one rope, then those of two ropes, then those tied to an object. |
| 2026-11-25 | Licence of the content | Creative Commons Attribution-ShareAlike 4.0 for everything under `content/`: shapes, names, instructions, texts and pictures. The code stays under AGPL-3.0-only. |
| 2026-11-25 | Knot page | Exploring a knot and learning to tie it happen in one place. One tab, "The knot", holds the parts of the rope and how it is tied; a second tab, "Mathematics", holds what the core computes. The knot is shown tied until it is played. |
| 2026-11-26 | Disciplines first | The application opens on the disciplines until one is chosen, and the choice is remembered. Afterwards it can be changed at the top right of every page. Choosing a discipline leads to its knots, grouped by category, and draws them in its rope, which the "Material" choice can still change; no "customise" checkbox. A knot that several disciplines use stays one page with one shape: what is said of its use, and what it is shown tied to, depend on the discipline. This replaces the entries of 2026-11-23 on the library structure and of 2026-11-24 on the rope of a discipline and on the order of the library. |
| 2026-11-26 | The name of the application | Pressing the logo leads back to the choice of discipline. |
| 2026-11-26 | Use | A third tab on the page of a knot, "Use", between "The knot" and "Mathematics": the category of the knot, what it is for in the discipline, and a button that shows in the view what it is tied to, named by what it shows ("Show the post"). |
| 2026-11-26 | Categories | Stopper knot, loop, bend, hitch, binding knot, lashing, tie, mathematical knot. Each knot has one; a discipline's knots are listed under them, in that order. |
| 2026-11-26 | Polyester | The three-strand polyester of Nautical is satin and ivory, not bright white: chosen from four rendered degrees. |
| 2026-11-26 | Things a knot is tied to | An eye is shown round a post, which stands nearly upright and passes over the upper side of the eye and under the lower. A stopper is shown against a plate that its standing part runs through, by the middle of the plate whether the knot is tied or tight, and stands out beyond. The things stay where they are: as the knot is tightened, it is the rope that moves, so that the knot rests against the plate and the eye stays round the post. This holds for most knots, unless one needs otherwise. Things are drawn in realistic wood, and in realistic metal when a thing of metal comes. |
| 2026-11-26 | Joined ends | A knot whose rope has an end inside it, such as the bowline, shows its Jones polynomial with its ends joined over the whole knot and under it, the two closures that do not depend on the way the join takes. |
| 2026-11-26 | After a load | Whether a knot jams after it has taken a load, or still unties easily, is said for every knot: it is the last sentence of what it is for, in the Use tab. |
| 2026-11-26 | Three knots for every discipline | At least three knots in each discipline, from the first dozen: Climbing, the figure-eight loop, the clove hitch and the lark's head (as a girth hitch); Nautical, the figure-eight knot, the bowline, the clove hitch and the reef knot; Shibari, the overhand knot (at the ends of the rope), the lark's head and the single column tie; Pioneering, the bowline, the clove hitch and the square lashing; General, the overhand and figure-eight knots, the bowline, the reef knot and the figure-eight loop; Mathematics, the overhand and figure-eight knots and the double overhand knot. The double overhand knot takes the place of the closed trefoil, which is the knot the overhand knot already closes into. Then the sheet bend and the carrick bend. |
| 2026-11-26 | Posts when asked for | The post a knot is tied round appears only when it is asked for, in the Use tab, as the plate and the post of the other knots do. |
| 2026-11-26 | Cautions | The Use tab of every knot has its sections in this order: Category; What it is for, with whether it jams after a load as its last sentence; Cautions, what to take care of with it; and In use, what it is tied to, where there is something to show (not for the overhand knot in Shibari, nor in Mathematics). Every knot states its cautions. The figure-eight loop in Climbing is shown through a ring of metal; the lark's head in Shibari, round the two strands of the rope before. |
| 2026-11-26 | Tying with the bight | Not every knot is tied by leading its end: a method may be led by the bight, the middle of the rope doubled, the two halves going together, as the single column tie is tied; and other ways later. The single column tie of Shibari is the classic one: two turns of the doubled rope, the bight over the working ends, under all the turns, and two loops round the working ends. Only its knot is drawn tight; its turns stay loose. |
| 2026-11-26 | Structures | Sets of knots tied into one thing, such as a lashing, will have a section of their own, Structures, open to every discipline. The square lashing waits for it, out of the library; in Pioneering the timber hitch takes its place. |
| 2026-11-27 | The single column tie | As the Product Owner described it: the bight is led in from the left, twice round the column, across its front and closing behind it, rising; then down over both turns and over the standing part, and up under both turns, out at the top; and an overhand knot of the bight and the standing part, the bight going round the standing part and out under itself. In Spanish it is the Columna simple. It is tied round a column as thick as an arm or a leg, not a limb itself. Its turns lie close together; the bight comes back up under them right behind where it went down over them, so that its two strands lie side by side all the way, neither riding on the other; from the turns over to the standing part it lies level, and turns as it comes down to the standing part; and it leaves the overhand knot under itself and then upwards, in front of itself. Only its knot is drawn tight: the turns stay where they are, and the bight is drawn up and the standing part down. |
| 2026-11-30 | The single column tie, combed | Its two strands lie side by side all along, tied and tight, and neither crosses the other. Chosen from rendered options: where the bight comes down to the standing part, the strand that lay at the back on the way over is on the outside of the knot and the other on its inside, and the end goes up with them on the same sides. The standing part and the end of the bight run straight, not waving. Its knot is drawn tight until its rope gives no more, chosen from three degrees of tightness: the rope pressed a tenth thinner, as in every knot, not more. |
| 2026-12-01 | The reef knot | Two ropes, each in its own colour of the rope, its two bights round and open: chosen from three rendered shapes. It is tied with one rope lying still as a bight and the end of the other led round it, up through it, round behind both its legs and back down through it: the Product Owner found that simpler to follow than both ends moving at once, which was the other way shown. |
| 2026-12-02 | The sheet bend | Its bight is of the thicker of two ropes, as it is used to join ropes of different thickness: chosen from two rendered ones, the other of two ropes alike. The bight lies still and the end of the other is led round it in three steps, both short ends on one side. It is drawn tight by its standing parts. |
| 2026-12-02 | The carrick bend | The flat, symmetric shape of the manuals: a loop of one rope lies still, the end of the other led round it over and under all the way, the two short ends across the knot from each other. Drawn tight by its four ends, it stays flat. Accepted as rendered. |
| 2026-12-02 | The reef knot round what it binds | Shown when asked for in its Use tab: round a furled sail in Nautical and round a parcel in brown paper in General, of the three ways shown (both, the sail alone, the parcel alone). |
| 2026-12-02 | The overhand loop, in Shibari | Asked for by the Product Owner as "nudo simple con doble cabo", "as simple as taking a bight and tying an overhand knot with it". The bight is left as a small eye beyond the knot, accepted as rendered; it is tied with the bight. Named Gaza simple in Spanish, of three names shown: the one asked for took two lines in the list. |
| 2026-12-03 | The loops, drawn tighter | The Product Owner found that the overhand loop could be drawn much tighter, and the figure-eight loop too. Chosen for both from three rendered degrees: the rope pressed a fifth thinner where it bears on itself, not the tenth of every other knot, and the eye, which keeps its size, drawn up against the knot, with no pair running on between them. |
| 2026-12-03 | The knots after the first dozen | Chosen by the Product Owner, of those proposed. Of one rope: the stevedore knot (Nautical, Mathematics), the alpine butterfly (Climbing, General), the round turn and two half hitches (Nautical, Pioneering) and the double column tie (Shibari). Of two: the granny knot (General, Mathematics), the double fisherman's bend (Climbing) and the Prusik (Climbing). How each is tied is looked up first, and its shape accepted as rendered. |
| 2026-12-03 | The stevedore knot and the granny knot | Both accepted as rendered. The stevedore knot is drawn as it is tied: a loop, the end round the standing part twice in all, and back down through the loop. The granny knot has the reef knot's curves and its own crossings, its standing parts in opposite corners. In Spanish it is the Nudo de abuela, the name it was chosen by and the one the sources give; the reef knot's caution, which called it Nudo de vaca, now says the same. |
| 2026-12-07 | The round turn and two half hitches | Accepted as rendered, with its four steps as the sources give them: twice round the post, a half hitch round the standing part, and another the same way, further from the post. Only its standing part draws it tight; its end keeps its length. In Spanish it is the Vuelta y dos cotes, chosen of three names shown: the usual one, Vuelta redonda y dos cotes, did not fit beside the choice of rope on its page and took two lines in the list. |
| 2026-12-07 | The double fisherman's bend | Tied with one rope lying still, its knot already made and loose, and the end of the other led through that knot and then round both: chosen by the Product Owner over leading the two ends one after the other, as it is usually taught, which the application cannot show yet. Accepted as rendered, with its four steps. In Spanish it is the Pescador doble, the shorter of two names shown. |
| 2026-12-08 | The Prusik | A loop of cord is tied by passing it through itself, which the application cannot show. Asked how to show it and the alpine butterfly, the Product Owner chose steps, to be seen before they are settled. The Prusik is shown tied with the end of an open cord, which is then closed with a double fisherman's bend: three turns, the bar across them, three turns back under it, and out; it is a way it is tied, and what the application leads. Accepted as rendered, round one rope thicker than its cord. |
| 2026-11-26 | Drawn tight | A knot is drawn tight until no hole is seen in it; it is drawn tight in one even pull, at the speed chosen for tying it, and its rope never passes through itself. |

## Open decisions

- Visual identity, remaining: a variant for light surfaces, themes by discipline, iconography and motion.
- The typeface of the wordmark: the Product Owner would like the name to sit closer to the mark (asked on 2026-11-25; to be studied from rendered alternatives).
- 3D interaction details, editor capabilities and content organisation.
- App store integration: name, identifier, port, category, store card.

## Not goals

- Gamification.
- Computing strength, security or any safety judgement.
- Hosting the application for the public.
