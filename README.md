# Vaasal (வாசல்)

Draw a kolam, watch how the line travels, and send it to someone as a link.

**Live at https://vaasal.amplify.app**

A kolam is a pattern drawn with rice flour on the doorstep of Tamil homes every
morning: one line looped around a grid of dots. It is gone by noon. A photo
keeps the finished pattern but not the order the line was drawn in, and the
order is what you need to learn it. Vaasal keeps the order.

*Vaasal* means doorstep.

Built for the AWS "Amplify Your Ideas" competition, category
`#personal-expression`.

## What it does

- **Draw.** Tap the gap between two dots, or slide a finger across several. The
  line either crosses over or curls back around its dot. Symmetry modes change
  the matching gaps for you.
- **One-line check.** The best kolams are a single line with no beginning and no
  end. Vaasal counts the separate lines as you draw, colours each one, and can
  join them into one with the fewest changes it can find.
- **Draw from a photo.** Choose a photo of a kolam and its dots come up fresh on
  the board, with the line showing faintly. Put a finger on the yellow dot and
  follow it. When the photo has only dots, or the line is too worn to read, you
  draw on the dots with a free hand and the line tidies itself behind your
  finger. The photo never leaves the phone.
- **Watch it drawn.** Any kolam can be played back the way a hand would draw it,
  slowed down, paused, or scrubbed back and forth.
- **Learn it.** Follow the line with your finger from the yellow dot. The line
  only moves forward along the real stroke, so what you practise is the order a
  hand draws it in. Three levels of help, down to drawing from memory. The
  opening screen is this, with the kolam of the day.
- **Share as a link.** A whole kolam fits in a short code in the address
  (for example `/k/d5-vb0`). Nothing is uploaded: the link is the kolam. Sent in
  a chat, the link shows a picture of that kolam before anyone opens it.
- **Kolam of the day.** The same new kolam for everyone each morning, India time.
- **Gallery.** Anyone can read the public wall. To put a kolam on it you make an
  account, give the name to show, and can mark it as one you saw on a real
  doorstep. You can take your own kolams down again.
- **Help.** What each thing is for and how to do it, with moving examples drawn by
  the same engine, at `/help`.
- **English and Tamil.**

Drawing, the one-line check, learning and playback run in the browser and need
no account. Only the gallery uses the backend, and when the backend cannot be
reached the rest of the app carries on without it.

## How it works

A kolam is stored as one bit for every gap between two neighbouring dots:
crossing or curl. Where the line goes straight on between four dots and makes a
flower, one more bit says so. Everything else is worked out from those bits.

| File | What it does |
|---|---|
| `src/kolam/grid.ts` | The dots (square, the 1-3-5-3-1 diamond, or six-sided as in 4-5-6-7-6-5-4) and the gaps between them |
| `src/kolam/engine.ts` | Follows the line around the dots and finds every closed loop |
| `src/kolam/geometry.ts` | Turns loops into smooth curves, in drawing order |
| `src/kolam/symmetry.ts` | Which gaps change together under each symmetry |
| `src/kolam/solver.ts` | Joins loops into one line; makes random one-line kolams |
| `src/kolam/codec.ts` | Kolam to link code and back |
| `src/kolam/daily.ts` | The kolam of the day |
| `src/kolam/follow.ts` | Following the line with a finger: where you are, and how far a touch can pull you |
| `src/kolam/stroke.ts` | Drawing with a finger: which gaps a tap or a slide passes over |
| `src/kolam/freehand.ts` | Drawing with a free hand: the kolam line that comes nearest to where the finger went |
| `src/lib/findDots.ts` | Finds the dots of a kolam in a photo, and which layout they make |
| `src/lib/readLine.ts` | Reads which way the line goes in each gap |
| `src/lib/homography.ts` | Lays the board over a photo taken at an angle |
| `src/lib/photo.ts` | Opens a photo in the browser and puts these three to work |

Reading a photo uses no AI model and no server. Everything that stands out from
the floor is cut into pieces, the small round ones that sit in even rows are the
dots, and then each gap between two dots gets one question: is there open floor
all the way through, or is there a line in the way? If the answers are not clear
the app says so and gives you the dots to draw on.

The tests check the engine against a known result for these curves: a block of
`m` by `n` dots with every gap crossed falls into exactly `gcd(m, n)` loops.
They make up photos of kolams, slanted, badly lit and with worn flour, and check
that the same kolam comes back, and that a picture with no kolam in it is not
taken for one. They also draw with a shaky finger, and check that a finger
following the line can draw a whole kolam but cannot hop across a crossing to a
later part of it.

Reading kolams as rules is not new. Gift Siromoney and colleagues at Madras
Christian College described them with formal grammars in the 1970s, and Marcia
Ascher wrote about the tradition for mathematicians.

### The look

The site is drawn as a doorway on a festival morning, in four flat colours: the
red ochre wash of a threshold (kaavi), lime white, turmeric and mango leaf. A
garland of mango leaves runs across the top, painted red and white bands divide
the page, and a kolam is always white on red. One type family, Anek Tamil, is
used narrow and heavy for both Tamil and English. There are no shadows, soft
gradients or rounded corners. All of it is in `src/index.css`.

### Readable without JavaScript

`npm run build` also writes the home, help, about and gallery pages out as real HTML
(`src/entry-server.tsx`, `scripts/prerender.mjs`), so a search engine, a link
preview or an automated reader gets the words, the links and the kolams
without running any script. The studio and practice addresses are served
`shell.html`, the empty page, so they open straight on their own screen.

### The picture on a shared link

A chat app runs no JavaScript and does not accept an SVG, so a kolam's link has
to arrive with its title and a finished picture already in the page. A small
Node.js server on Amplify does only this:

| File | What it does |
|---|---|
| `server/site.ts` | Answers `/k/<code>` and `/picture/<code>.png` |
| `server/picture.ts` | Draws the kolam straight onto pixels and packs a PNG, with no image library |
| `server/tags.ts` | Writes the title and picture tags into the page |
| `server/main.mjs` | Starts it; Amplify runs this file |

The kolam is worked out from the code in the address, so nothing is looked up
and nothing is stored. A picture takes a few hundredths of a second to draw and
is then kept at the edge. If drawing ever fails, the link still opens: the plain
page is sent and the browser draws the kolam as always.

### The gallery backend

The gallery is the Amplify Gen 3 backend: managed Postgres, sign-in, and a Data
API in front of the table. None of it goes through the server above.

| File | What it does |
|---|---|
| `amplify.jsonc` | App settings: build, the addresses served by `shell.html`, sign-in |
| `migrations/` | The `kolams` table with its grants and row level security rules |
| `src/lib/backend.ts` | The one connection to the backend, loaded only when the gallery is opened |
| `src/lib/gallery.ts` | Read the wall, add a kolam, remove your own |
| `src/lib/session.tsx` | Sign up, sign in, sign out |
| `tests/gallery-rules.test.ts` | Runs the migrations in an in-process Postgres and checks every rule |

The rules, enforced in the database and not in the page:

- Anyone, signed in or not, can read kolams that are not hidden.
- A signed-in person can add kolams as themself and remove their own.
- Nobody can edit a row, add one in another person's name, or set `hidden`.
- A row stores only the kolam's link code and a few short text fields. The code
  must have the shape of a kolam code, and the app checks again that it decodes
  to a real kolam before showing it.
- One account can hold at most 60 kolams.

`tests/gallery-rules.test.ts` uses PGlite with hand-made stand-ins for the roles
and `auth.uid()` that the Amplify backend provides. It proves the SQL and the
rules. It does not replace a check against the deployed backend.

## Run it

Needs Node.js 22.12 or later.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine, picture and server tests, and the gallery rules in an in-process Postgres
npm run build    # type-check, build to dist/, and write the static pages
npm run serve    # after a build: the server for kolam links, on http://localhost:3000/k/d5-vb0
```

Run this way the app has no backend, so the gallery shows only the starter
patterns and "Add to the gallery" is hidden. To use a backend from a laptop,
put its address and publishable key in `.env.local` (not committed):

```bash
AMPLIFY_BACKEND_URL=https://...
AMPLIFY_BACKEND_PUBLISHABLE_KEY=...
```

`aws amplifygen3 backend info -e preview` prints both for a deployed backend.
With Docker running, `aws amplifygen3 local run` starts a local backend and the
dev server together and sets them for you.

## Deploy

The app is a set of static pages, a small server for kolam links, and an Amplify
Gen 3 backend. `npm run build:amplify` packages the first two together; Amplify
runs it on each deploy. Deploying needs AWS CLI 2.44 or later, which includes
`aws amplifygen3`.

```bash
aws login                              # sign in to the AWS account
aws amplifygen3 app list               # check the credentials work
npm run build                          # make sure it builds
aws amplifygen3 deploy                 # deploy to the preview environment
aws amplifygen3 deploy -e production   # after checking preview
```

The first deploy creates the app and its database, applies `migrations/`, and
builds the site with the backend's address and key set.

**Live:** https://vaasal.amplify.app (production, first deployed
17 December 2026, Mumbai region).

**Preview:** https://preview-xolw--vaasal.amplify.app, where changes are
checked before they go to production. Each environment has its own database
and its own accounts.

To check the gallery's rules against a deployed backend, through the same SDK
the app uses:

```bash
node scripts/check-gallery.mjs --anon   # signed-out checks only, creates nothing
node scripts/check-gallery.mjs          # also signs up two test users; preview only
```

Both need `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` set; the
second also needs `CHECK_PASSWORD`. See the top of the script.

On the free plan a backend nobody has used for 7 days is paused until
`aws amplifygen3 backend resume` is run. The site itself stays up, and the
gallery says it cannot be reached.

## Built with the Agent Toolkit for AWS

The `aws-amplify` skill was installed through the Agent Toolkit for AWS and
used for this build.

- [`docs/proof/agent-toolkit-install.txt`](docs/proof/agent-toolkit-install.txt):
  the install record.
- [`docs/proof/amplify-cli-usage.txt`](docs/proof/amplify-cli-usage.txt): the
  Amplify commands run for this project with their output, the checks made
  against the deployed backend, and what the skill changed in how it was built.

## Licence

MIT. See [LICENSE](LICENSE).
