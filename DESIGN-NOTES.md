# AutoHDR — design submission notes

What was designed and built on top of the starter kit, **why** each decision
was made, and how it maps to the bounty. Read `BRIEF.md` for the challenge,
`AGENTS.md` for the working rules, `WALKTHROUGH.md` for Matt Giacchetti's
narration, and `COMPETITIVE-RESEARCH.md` for the market intel that drove the
feature set.

## The two experiences

The bounty asks for two things, and everything below serves one of them:

1. **Tool pages** — a first-time visitor who tapped an ad link must be able to
   tell *which photos to upload, in what order, and what they'll get out*,
   without coaching, on a phone.
2. **The live feed** — photographers share work, friends open the link, see
   who shot it, hit Recreate, and the best creators climb a leaderboard over
   time.

## Design principles

- **Housing-first.** Every asset in this kit is a house. The walkthrough
  (04:28) describes a workflow that takes *a house photo plus the property
  address* and computes the sun's axis for an accurate sunset video; the README
  lists "an exterior and an address" as example inputs alongside numbers,
  booleans and catalog links. So the address is treated as a first-class
  field everywhere it appears — on posts, in filters, in publishing, in the
  Library — not decoration.
- **Show, don't tell.** For "which photos, in what order," the answer is a
  numbered shot list synced to the creator's video, not a paragraph of
  instructions. For "what will I get," it's the creator's example plus real
  posts from other photographers.
- **Honest simulation.** `AGENTS.md` requires uploads, generation,
  authentication, billing and analytics to stay disabled. Every simulated
  action says so in the UI ("Posting is simulated", "Preview a draft take"),
  and every disabled control *looks* disabled — the kit's `demo-hint.js`
  popup exists precisely because `aria-disabled` alone left buttons looking
  clickable.
- **Everything is reachable.** A persistent side rail carries the full site
  nav on every view, including the two immersive full-screen shells (tool
  detail and feed). Nothing a user accumulates — saved tools, recent views,
  saved posts, published posts — is ever lost between pages; it all lives in
  `localStorage`, the same pattern the kit already used for reactions.
- **Deep links everywhere.** Filtered feeds, individual posts, tool-filtered
  feeds and addresses are all shareable URLs — which is what makes the
  "friend opens your link" half of the brief work.

## Rules compliance

| Rule (`AGENTS.md` / `README.md`) | How it's honored |
| --- | --- |
| Keep uploads, processing, generation, auth, billing, analytics disabled | Browse Files, drop zones, cloud imports, Generate buttons, Sign In and Book a Demo all remain `aria-disabled` and now *look* disabled. The draft-preview modal is explicitly labeled simulated. |
| "Remove `aria-disabled` when you make it work" | Publishing, Recreate, saving, creator profiles, search and filters were all made to actually work (client-side), so they carry no disabled state. |
| Publishing / recognition / Recreate are "things to design" | All three are designed: composer publish flow, creator profiles + leaderboard, and the sample-page Recreate path. |
| Don't invent the model pipeline, profiles or storefronts | No fake generation, no account system, no storefront. "Profiles" here means photographer recognition inside the feed, which the brief explicitly asks about ("how does a new photographer get noticed"). |
| Files and simulated actions stay in the browser | All state is `localStorage`; media paths stay relative; nothing leaves the page. |
| Preserve access to the examples | Every original example, comparison page and sample route still works; feed links were only added. |

## Tool detail pages — "which photos, in what order"

`src/detail.jsx`, `src/detail.css`, `src/tool-feed-map.json`

- **Shot list.** Multi-input video presets show an ordered list of the exact
  photos required — number, the creator's example thumbnail tagged "Example",
  the slot name, and the requirement. Clicking a card opens that slot's file
  picker. *Why:* the brief's core question is "which five photos do they
  need?" — the shot list answers it at a glance, the way VideoTour.ai shows
  detected rooms and BrightShot states the canonical order.
- **Numbered upload slots** so input order is unambiguous even before the
  shot list is read.
- **Ribbon labels.** Input photos inside the creator example are labelled
  with their real slot names ("First window view") instead of generic
  "Input Photo".
- **"View examples in the feed"** on every tool panel, deep-linking to
  `#/feed/<type>?tool=<id>`. `tool-feed-map.json` maps 33 catalog ids to
  feed ids across the `model-`/`clip-`/`film-`/bare-id spaces; unmapped tools
  fall back to the category feed. *Why:* "View examples" must show posts made
  with *that exact tool* — and it now does (Five Shot: 11 posts).
- **Ratings in the header** (`QClayRating` + generation/edit counts). Cards
  already showed ratings; the detail page — where the decision happens — did
  not.
- **Coverage checklist for templates.** Video-template panels show a shoot
  guide ("exterior approach, entry, living areas, kitchen, bedrooms,
  bathrooms, outdoor; 15–40 wide-angle photos") — the BrightShot-style
  canonical-coverage hint, so a photographer knows if they have enough of the
  right shots *before* uploading.
- **Cost transparency.** "Credits are only charged when you generate. Draft
  previews are free." — the no-surprise-pricing pattern from ListedReel and
  VideoTour.ai.
- **Simulated draft/reshoot preview.** "Preview a draft take" opens the
  example output with **Reshoot** and **Approve take** — ListedReel's paid
  "preview drafts + reshoot" mode, simulated per the kit rules.

## Sample/Recreate pages — "try it on my shoot"

`app.js`, `styles.css` (original kit files, no build step)

- Inputs are **numbered with slot names and time ranges** showing where each
  appears in the finished video (`1.5s–2.0s`, decimal precision for short
  clips).
- **Playback sync**: the source figure highlights as the video reaches its
  cut (via `output.timeline` per `AGENTS.md`); clicking a source seeks the
  video. *Why:* this is the literal answer to "can they put the photos in the
  right order and see where each one appears" — the hardest part of the
  brief.
- "Posts made with this tool" feed links in the sidebar, creator header and
  outputs view.

## Marketplace, navigation and "my things"

`src/side-nav.jsx`, `src/sidebar.css`, `src/library.jsx`, `src/library-data.js`,
`src/library.css`, `src/chrome.jsx`, `src/chrome.css`,
`src/shared/models/components/CatalogBrowser.jsx`, `src/app/edit/_components/EditLanding.jsx`

- **Persistent side rail.** The five create destinations plus My Library
  live in a sticky, collapsible sidebar (desktop ≥768px) instead of horizontal
  tabs that scrolled away. Collapse persists in `localStorage`; icons keep
  the collapsed rail readable. Mobile keeps the horizontal tabs and the
  in-progress-upload guard. *Why:* the audit found the tabs disappeared on
  scroll — the exact complaint that started this round.
- **Full site nav in the rail.** Studio (create tabs + Library), Explore
  (Live Feed), Company (Listings, Automations, Pricing, API, Knowledge,
  Contact, Support) and Account (Book a Demo, Sign In) groups. Company/Account
  render disabled — they don't exist in the offline kit, but a real nav shows
  where things live. `Chrome`'s `sideNav` flag removes the desktop top-menu
  destinations wherever a rail exists.
- **Immersive-view offset.** The tool detail page and live feed are
  `position: fixed` shells; the rail floats left and they shift right via
  `html[data-side-nav]` (268px open / 108px collapsed, synced from the rail's
  collapse state).
- **My Library** (`#/library`) — three shelves: **Saved tools**,
  **Recently viewed** (auto-recorded, deduped, capped at 12), **Saved posts**.
  All in `localStorage` under `autohdr-library-v1`. Saved posts store a
  render-ready snapshot because feed fixtures only exist in the community
  bundle. *Why:* the kit gave users no way to keep track of anything they
  liked — the audit's biggest gap.
- **Save actions** — "Save to My Library" on every tool panel; bookmark
  button in feed post actions.
- **Catalog search** — field above every grid filtering by tool name,
  summary, creator and card author, with a query-aware empty state. 33+
  tools and 130+ posts needed a text path besides category tabs.
- **Sample-page side rail** (`index.html` sample template, `styles.css`) —
  the Recreate/"Try on my shoot" pages are non-React (`app.js`), so they got
  a static copy of the same rail: Studio/Explore/Company/Account groups with
  the same icons, fixed left at ≥1194px (the old top-nav breakpoint), hidden
  below it where the header menu and phone dock already cover navigation.
  The desktop top-menu destinations and account buttons step aside there;
  Library was added to the mobile menu overlay. `.editor` gains left padding
  so the rail doesn't cover the tool-inputs sidebar.
- **Chrome polish** — `aria-disabled` controls now *look* disabled (they
  previously rendered identically to working buttons, which read as broken);
  Library added to desktop + mobile menus; dock pill handles the route;
  consistent icon-button hover feedback.

## Live feed — sharing, filtering, recognition

`src/feed/index.jsx`, `src/feed/feed-data.js`, `src/feed/feed.css`,
`src/feed/publish-data.js`, `src/feed/FeedDropdown.jsx`, `src/feed/FeedMediaView.jsx`

- **Tool filter** — dropdown on desktop, scrollable list in the mobile filter
  sheet, deep-linkable via `?tool=`; ids normalized across catalog/feed id
  spaces so one filter covers every post made with a tool.
- **Rating and date filters** apply to *every* sort, not just "Highest Rated".
- **Active-filter chips** under the toolbar, each dismissible.
- **`sampleShares` wired in** — each tool's ten fictional customer posts were
  never rendered; `buildPosts` now includes them, so tool-filtered feeds have
  real volume (Five Shot went 1 → 11 posts; Video Presets 130 posts). This is
  what makes rankings, long lists and "other photographers' work" real.
- **Leaderboard modal** (trophy button) — score = likes + star ratings, local
  reactions count; "This week" / "All time" spans; "New" badge for creators in
  their first week. *Why:* the brief asks how a new photographer gets noticed
  today and what makes creators want to climb a year from now — the week/all-
  time split plus the New badge answers both.
- **"Featured this week" spotlight** — top of the leaderboard: highest-scoring
  post inside the demo week with a View button deep-linking via `?post=`.
  Mirrors AutoHDR's real weekly-post mechanic (10% recurring commission +
  subscription discounts for approved weekly posts).
- **Creator profiles** — clicking a photographer's avatar or name opens a
  modal with all their posts across every feed category (kit posts plus stock
  samples via the `allFeedPosts` union), leaderboard rank, score and New
  badge; click-through to any post. Works from the feed page and full viewer.
- **Publish flow** (`publish-data.js`) — Share opens a composer sheet in the
  Instagram/CapCut pattern: media preview with a "Made with …" tool chip,
  editable caption, and a **property address field**. "Post to feed" shows a
  simulated Posting… state then a "You're live" panel with a View in feed deep
  link; "Copy link" still works alongside. Published posts persist in
  `localStorage` (`autohdr-published-v1`, capped at 50), render as author
  "You" with their caption, keep working "Try on my shoot" links through the
  copied media snapshot, top the Newest sort (under the pinned Featured post),
  and appear in creator profiles, the address filter and saved posts.
  *Why:* `AGENTS.md` names publishing as a thing to design; the composer
  pattern is how Instagram and CapCut handle it, and the address field makes
  publishing housing-native.

## The housing/address system

Cross-cutting, because it's the product's domain:

- Every post carries `address` (shoot name or title in the fixtures).
- The address under each post's creator line is a **button** that filters the
  feed to that property — in the page feed and the full viewer.
- The filter sheet has an **Address** search field (street, neighborhood or
  city — substring match); deep-linkable as `?address=`; dismissible
  "Address: …" chip.
- The publish composer has an **editable address field** — a post's location
  is chosen at share time, like Instagram's location tag.
- Address displays in saved-post snapshots, creator-profile rows and My
  Library's Saved posts shelf.
- *Why:* the walkthrough's signature example is "a photo of a house and the
  address of the house"; a feed where every post is tagged to its property is
  the housing-native version of Instagram's location tag — and it makes
  "show me everything at 840 Cedar Lane" a one-click question.

## Round 5 — playback restraint + layout fixes

1. **One preview video at a time** (`src/shared/utils/preview-turnstile.js`,
   `src/shared/listing/components/ModelCardImage.jsx`) — catalog grids with
   `autoPlayWhenVisible` (video templates, video presets, and everything on
   mobile) previously let *every* visible card's video decode simultaneously
   — dozens of videos at once, which dragged the page, worse when zoomed.
   Cards now register with a turnstile that grants playback to one card at a
   time, rotating down the visible list in DOM order; each card plays through
   one loop (dwell = clip duration, clamped 2.5–12s, 6s fallback) before the
   turn passes. Hovering a card claims the turn until the pointer leaves —
   the only interruption to the rotation. Hidden-tab and reduced-motion rules
   are unchanged. Verified: 9 template cards → exactly 1 playing, rotating
   (`film-the-one` → `film-morning-veil`).
2. **Library shelves scale in unison** (`src/library.css`) — Saved posts used
   `auto-fill minmax(220px)` while tool shelves use a fixed 3-column grid, so
   post photos stayed big while tool cards shrank. Posts now share the same
   `grid-cols-3 / max-md:grid-cols-2` columns and 2:1 media ratio as the tool
   cards.
3. **Catalog intro overlap fix** (`editor-base.css`) — on wide/fullscreen
   widths the centered intro title grew into the "Use in your AI Agent |
   Platform | Shooting Breakdowns" links, which shared its grid cell by
   design (`grid-area: 1/1`). The links now stack centered under the title at
   every width, matching the existing ≤1100px layout.

## Round 6 — ambient line fix + navigation polish

4. **Card-title shimmer scoped to coming-soon cards only**
   (`src/shared/listing/components/model-card-appearance.js`,
   `src/shared/listing/components/ModelCard.jsx`) — the kit's
   `.coming-soon-title` class carries an infinite `coming-soon-sheen`
   light sweep, but it was wired into the shared title class, so *every*
   catalog card title shimmered continuously; overlapping sweeps in grids
   read as a flickering line. The class now applies only when
   `family.comingSoon` is true — unused in today's catalog, so all titles
   render solid white.
5. **Ambient particle column widened** (`src/chrome.jsx`) — the fixed
   `RisingStars` background canvas was `w-150` (600px) centered, so all 60
   rising particles were confined to a narrow vertical strip behind the
   content. Seen through the glass/translucent cards it read as a
   flickering vertical line down the middle of every page — the "glitch"
   reported on both catalog and detail views. The canvas is now `w-full`,
   spreading the same particles across the whole viewport where they read
   as ambient texture instead of a line.
6. **Tab switches always land at the top** (`EditLanding.jsx`) — desktop
   catalog navigation previously kept the old scroll position, so switching
   Studio tabs could drop the user mid-page. `router.push` now scrolls to
   top on every catalog navigation (tabs, categories, sort), matching the
   mental model that a new destination starts at its intro.
7. **Real homepage hero on New Upload** (`EditLanding.jsx`,
   `src/sidebar.css`, `media/autohdr-hero.mp4`) — the actual signed-out
   homepage intro pulled from autohdr.com's CDN (`hero-intro-1080.mp4`,
   the "zeros and ones turn into a house" piece README points at), saved
   locally so the kit stays offline. Plays muted/looping in a 16:9 band
   matching the upload column width at every breakpoint, directly above
   Browse Files / Dropbox / Google Drive. An earlier canvas recreation
   was scrapped in favor of the genuine asset.

## Round 7 — comments + mixed input types

8. **Feed comments** (`src/feed/comments-data.js`, `src/feed/index.jsx`,
   `src/feed/feed.css`) — every post's action row now has a Comment button
   with a live count, opening a comment sheet in the same modal pattern as
   Share. Threads combine **deterministic seeded comments** (0–3 per post,
   hashed from the post id so they're stable across reloads, tagged "·
   sample") with the visitor's own replies, which persist in `localStorage`
   (`autohdr-feed-comments-v1`) as author "You" — the same honest-simulation
   contract as publishing. *Why:* the walkthrough's core promise is that
   photographers "love getting a ton of likes and comments"; likes existed
   but comments — the social half of that sentence — did not.
9. **Mixed input types on tool pages** (`src/catalog.json`,
   `src/detail.jsx`, `src/detail.css`) — ports can now declare a `kind`
   other than `"photo"`. The Five Shot Sunlit Architecture Montage gained a
   sixth input, **Property address** (`kind: "address"`), matching the
   walkthrough's signature workflow (house photo + address → sun-position
   research). Address slots render as labeled text fields in both the
   numbered slot grid and the shot list — same position numbers, same
   ordering, same clear affordance — instead of photo pickers. Values store
   in the same `selected[]` slot array, so remove/clear and future generate
   flows treat them uniformly. *Why:* `README.md` says inputs can be "text,
   video, audio, a number, a yes/no choice, a link" — the UI now proves it
   scales past photos, on the exact preset Matt's brief spotlights.
10. **Local test listing** (`media/listings/`, gitignored) — all 36 MLS
    photos of 4314 Evanston Blvd N, North Charleston SC pulled from the
    syndicated listing (Zillow itself is bot-walled) so the designer can
    run the recreate flow with an actual house shoot. They join every
    "Choose a sample photo" picker only when the URL carries `?listing=1`
    (e.g. `#/video-presets/…?listing=1`), so the public build never
    references files it doesn't ship. Pair them with the preset's new
    address slot for the walkthrough's exact house-photo + address
    scenario.
11. **Shoot drafts** (`src/library-data.js`, `src/detail.jsx`,
    `src/library.jsx`) — "Save to My Library" used to bookmark only the
    bare tool, so a photographer who filled all five slots and typed the
    address got back an empty preset — the shoot they made appeared to
    vanish. Every slot selection (photo picks *and* text inputs like the
    address) now auto-persists as a per-tool draft in localStorage;
    reopening the tool restores the exact shoot, and Library cards carry
    a "Shoot saved" badge so it's visible which tools have inputs waiting.
    *Why:* saving is where a real photographer's work would live — the
    draft makes the bookmark honest about what was actually saved.

## Round 8 — the ad, inside the product

12. **Campaign post pinned atop the feed** (`src/feed/feed-data.js`,
    `src/feed/index.jsx`) — `media/autohdr-instagram.mp4`, the real
    Instagram ad the brief is built around, now renders as the first post
    in both the default (Entire Photoshoots) feed and the Video Presets
    feed. It plays as a normal video post — likes, comments, share, save
    all work on it — with a caption calling out the 0:36 Five Shot moment,
    "Try on my shoot" deep-linking into that preset's sample page, and a
    "The Pool Pavilion" address that resolves to real feed posts. Pinned
    via the same featured mechanism as the weekly spotlight. *Why:* the
    bounty's whole narrative is "saw the ad → wanted to recreate the
    shot" — showing the ad as the feed's opening post makes that story
    visible in one scroll instead of implied by docs.

## Round 9 — responsive navigation overhaul

13. **SideNav becomes an off-canvas drawer ≤1023px** (`src/side-nav.jsx`,
    `src/sidebar.css`) — the Studio rail (New Upload, Photo Models, Video
    Templates, Photo Presets, Video Presets, My Library, Live Feed) used to
    disappear entirely on phones/tablets, forcing users to hunt for the
    burger menu — which only holds site-level links (most disabled per the
    no-auth rule). Now a slim "Menu" tab sits on the left screen edge at
    every scroll position; tapping slides the full rail in over a blurred
    backdrop. It closes on backdrop tap, Escape, hash change, or any item
    pick, locks body scroll while open, and always renders expanded (the
    persisted desktop collapse state is neutralized so labels never hide).
    Immersive shells (feed, tool detail) and the marketplace all share the
    same component, so the drawer is available everywhere. *Why:* "switch
    destination mid-scroll" is the core mobile job; a persistent edge tab
    is the pattern users already know (Material nav drawer).
14. **Sticky marketplace tab bar ≤767px** (`EditLanding.jsx`,
    `sidebar.css`) — the horizontal New Upload / Photo Models / Video
    Templates / Photo Presets / Video Presets tabs now stick under the
    fixed site header (~68px) with a blurred gradient, so switching
    destinations never requires scrolling back to the top.
15. **Search on every mobile category + sticky** (`CatalogBrowser.jsx`,
    `sidebar.css`) — the search field previously rendered only inside the
    results view, which on phones is hidden behind the category grid — so
    it only appeared on Photo Models. It now renders above the grid on
    every kind; typing immediately swaps the grid for matching results.
    On phones it also sticks below the tab bar while scrolling results.

## Round 10 — brief-narration gap pass

Matt's full walkthrough named gaps the first rounds missed. This round
closes them:

16. **Visual input requirements on every tool page** (`detail.jsx`,
    `detail.css`, `catalog.json`) — the "big old blob of text" problem.
    Each required input now renders a shot card with numbered slot,
    thumbnail, a "Needs" chip row (what the photo must contain) and an
    "Avoid" chip row (what makes it fail), plus a shoot-guide strip that
    sequences the whole input set. All 70 catalog tools were annotated.
    *Why:* a first-time user from an Instagram ad should know what to
    upload without reading a paragraph.
17. **HDR bracket education on photo models** — photo-model pages explain
    single frame vs. bracket sets (dark/mid/bright merged) where the
    model accepts them.
18. **Video-template fitness card** — house type, minimum photo count and
    a style summary (same song/cuts/edit every time) so users know if the
    template fits their shoot before generating.
19. **Mixed workflow input kinds** (`catalog.json`, `detail.jsx`) —
    video presets now prove the dynamic UI scales beyond files: Pool
    Terrace Lifestyle takes a `number:` port (e.g. guest count) and a
    `toggle:` port rendered as switches, alongside the existing
    image/text/address kinds. `recordToolDraft` in `library-data.js` was
    fixed to persist `kind`+`value` for every field type — previously
    only `kind:"address"` survived a reload, silently dropping numbers
    and toggles from saved shoots.
20. **"This Month" feed filter** (`feed/index.jsx`) — Matt's timeframe
    list was today/week/month/all-time; the dropdown now matches.
21. **Photo-level recognition** (`feed/index.jsx`, `feed.css`) — the
    leaderboard gained "Top photo this month" and "Top photo of all
    time" award cards (clickable → the post), a "Featured this week"
    spotlight, week/month/all-time board tabs, and Gold/Silver/Bronze
    medals on the top three creators — the "feel like a video game"
    layer.
22. **Share scope in the composer** — posts that belong to a shoot now
    offer "This photo / This video" vs. "Entire shoot · N assets" in the
    share sheet, covering Matt's three share types (single photo, single
    video, whole listing). Sibling lookup uses `allFeedPosts` (the union
    across every category incl. stock samples) — `allPosts` alone missed
    the samples.json posts and the option never appeared for them.
23. **Tag facets across the marketplace** (`CatalogBrowser.jsx`,
    `catalog.css`) — Matt's scale worry ("20 twilights… a million
    presets — how do people find what they want?") is answered with a
    chip row above the results: every style/content tag a tool carries
    ("Twilight", "Luxury Homes", "Speed Ramps", "Day to Night"…)
    becomes a tappable facet, scoped to the selected category and
    counted from the live catalog so chips always describe what's
    actually there. Multi-select ANDs (`Cinematic` + `Day to Night` +
    `Cars` correctly empties), resets on category/kind change, scrolls
    sideways on phones, and hides itself when a kind has ≤2 tags
    (photo models, whose only tags duplicate its tabs). Verified:
    19 facets on Cinematic Movements, house-type facets on templates.

### Responsive breakpoint map (final)

- **≥1024px (desktop):** unchanged — sticky side rail in the marketplace,
  floating rail on immersive pages, full top nav.
- **768–1023px (tablet):** same layout as desktop, but the rail is the
  drawer; immersive shells stay edge-to-edge (content offsets now only
  apply ≥1024px).
- **≤767px (phone):** horizontal sticky tab bar on the marketplace,
  drawer via the edge tab on immersive pages, sticky search, single-
  column catalog, mobile bottom dock — all verified at ~460px.

## Bounty demands checklist

| Demand | Status |
| --- | --- |
| Tool pages: what went in / what came out / what to upload, in order | Done — shot list, numbered slots, timeline sync |
| Cover photo models, photo presets, video templates, video presets | Done — `detail.jsx` handles all four |
| Creator's example + what other photographers made | Done — Examples/Outputs tabs + feed links; `sampleShares` populate "other photographers" |
| "View examples" → posts made with that exact tool | Done — `?tool=` deep links, verified 11 posts for Five Shot |
| Feed: share a photo, video or entire shoot | Done — all post types render; composer posts locally, copy link shares |
| Photographers love "likes and comments" | Done — likes, star ratings, saves, and now comment threads (seeded + local replies) |
| Friend opens it, sees who shot it, hits Recreate | Done — creator name/avatar/"Sample" badge, "Try on my shoot" → sample page |
| Filter by tool, rating and time | Done — all three, deep-linkable, chips (plus address) |
| New photographer noticed today | Done — leaderboard "New" badge, Featured-this-week spotlight |
| Climb the leaderboard a year from now | Done — all-time span, score = likes + ratings, local reactions persist |
| Phone and desktop | Done — verified at ~460px and desktop widths |
| Vertical recording: room for affiliate's face | Done — mobile feed keeps ~190px + safe-area clear of media; identity/actions/dots sit above that zone |
| Simulate uploads/results with included files | Done — uploads/generation/auth/billing stay disabled per `AGENTS.md`; publish/draft/library are labeled simulations |
| One public link, no sign-in | Done — live at https://syxnyn3.github.io/autohdr-ux-ui-designer/ (GitHub Pages, `main` branch) |

## Verification performed

- `npm run build` clean after every round; both bundles regenerated.
- Browser-verified live: shot lists and numbered slots, playback sync and
  click-to-seek, all four categories, tool/rating/date/address filters and
  chips, leaderboard + spotlight deep link, creator profiles, save/bookmark →
  Library round-trip, catalog search, sidebar collapse persistence, immersive
  offsets on detail + feed, composer publish → "You're live" → `?post=pub-…`
  deep link, address filter isolating a published post, localStorage
  persistence across reloads, comment posting → count update → localStorage,
  seeded comment threads, address input syncing between slot grid and shot
  list on the Five Shot preset. Full matrix pass with the local Evanston
  listing: all five tool kinds (multi-slot video preset, 2-slot video
  preset, video template, photo preset, photo model) filled with real
  listing photos + address, saved, and verified restoring after reloads
  and cross-navigation; Library shows "Shoot saved" badges and correct
  card counts.
- Mobile widths (~460px) checked on feed, detail and marketplace; the
  affiliate-face safe area preserved.

## Known limits (by design)

- Publishing snapshots existing kit media under "You" — a post made from a
  *real user upload* stays impossible because uploads themselves are disabled
  by the rules. The composer says so.
- Ratings on detail pages come from `catalog.json`/`display.json`; they are
  not wired to live feed reactions.
- The repo is ~500 MB of media (largest file 26 MB) — fine for GitHub, but the
  first push will be slow. `node_modules` is gitignored; rebuild with
  `npm ci && npm run build` after cloning.
