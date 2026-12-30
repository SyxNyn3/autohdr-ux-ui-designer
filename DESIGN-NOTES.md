# AutoHDR design kit — implementation notes

Everything the designer (or a reviewer) needs to know about what was built on
top of the starter kit, why, and how it was verified. Read `BRIEF.md` for the
challenge, `AGENTS.md` for the working rules, `COMPETITIVE-RESEARCH.md` for the
market intel that drove the second round of features.

## Views and entry points

| Route | Entry | Source |
| --- | --- | --- |
| Models marketplace / tool detail | `index.html#/CATEGORY` and `#/CATEGORY/ID` | `src/main.jsx` → `src/detail.jsx` |
| Live feed | `index.html#/feed/CATEGORY` | `src/community.jsx` → `src/feed/index.jsx` |
| Sample tool pages ("Try on my shoot" / Recreate) | `index.html?sample=1#/TYPE/ID` | `app.js` + `styles.css` (original kit, no build) |

Build: `npm ci` once, then `npm run build` (esbuild → `editor.js`,
`community.js`). `app.js`, `styles.css`, `editor-base.css`, `data.js` are
static and need only a refresh. Preview: `npm start` (`preview.cjs`).

## Round 1 — "which photos, in what order" + feed basics

### Tool detail pages (`src/detail.jsx`, `src/detail.css`, `src/tool-feed-map.json`)

- **Shot list**: multi-input video presets show an ordered list of the exact
  photos needed — number, creator example thumbnail ("Example" tag), slot
  name, requirement. Clicking a card opens that slot's file picker.
- **Numbered upload slots** so input order is unambiguous.
- **Ribbon labels**: input photos inside the creator example are labelled with
  their real slot names instead of generic "Input Photo".
- **"View examples in the feed"** on every panel, deep-linking to
  `#/feed/<type>?tool=<id>`. `src/tool-feed-map.json` maps 33 catalog ids to
  feed ids (normalization: `model-true`→`true`, `clip-X`→`X`, `film-X`→`X`);
  unmapped tools fall back to the category feed.
- Playback sync uses `output.timeline` (`inputIndex`, `startSeconds`,
  `endSeconds`) per `AGENTS.md` — the active input highlights as the creator
  video plays.

### Sample/Recreate pages (`app.js`, `styles.css`)

- Inputs numbered with slot names and **time ranges** where they appear
  (decimal seconds for short clips, e.g. `1.5s–2.0s`).
- **Click-to-seek / playback sync**: the source figure highlights at its cut;
  clicking a source seeks the video.
- "Posts made with this tool" feed links in sidebar, creator header and
  outputs view.

### Live feed (`src/feed/index.jsx`, `feed-data.js`, `feed.css`)

- **Tool filter**: dropdown on desktop, scrollable list in the mobile filter
  sheet; deep-linkable via `?tool=`; ids normalized across the `model-`/`clip-`/
  `film-` and bare-id spaces so one filter covers every post made with a tool.
- **Rating filter** (Any / 4★+ / 3★+) and **date filter** apply to *every*
  sort, not just "Highest Rated".
- **Active-filter chips** under the toolbar, each dismissible.
- **Leaderboard modal** (trophy button): score = likes + star ratings, local
  reactions count; "This week" / "All time" spans; "New" badge for creators in
  their first week.
- **`sampleShares` wired in**: each tool's ten fictional customer posts
  (`tool.sampleShares`, referencing example assets by `assetId`) were never
  rendered — `buildPosts` now includes them, so tool-filtered feeds have real
  volume (Five Shot went 1 → 11 posts; Video Presets 130 posts).

## Round 2 — competitive-research features

Driven by `COMPETITIVE-RESEARCH.md` (BoxBrownie, BrightShot, VideoTour.ai,
ListedReel, ListingWiz, CapCut, FilterGrade, PresetScout, Luminar, plus
AutoHDR's real creator program: 10% recurring commission + subscription
discounts for approved weekly posts; creator models cost 2–5 credits).

1. **Coverage checklist for templates** — video-template panels show a
   shoot guide ("exterior approach, entry, living areas, kitchen, bedrooms,
   bathrooms, outdoor; 15–40 wide-angle photos"), the BrightShot-style
   canonical coverage hint.
2. **Ratings on the detail header** — `QClayRating` under the tool title with
   generation/edit counts (catalog `rating`/`ratingCount` already existed;
   cards had them, the detail page did not).
3. **"Featured this week" spotlight** — top of the leaderboard modal: the
   highest-scoring post inside the demo week, with thumbnail, creator, score,
   and a **View** button that deep-links to the post via `?post=` (new
   `jumpToPost` picks the feed category that actually lists the post).
   Mirrors the real program's weekly-post mechanic.
4. **Simulated draft/reshoot preview** — "Preview a draft take" button on every
   panel opens a modal with the example output, **Reshoot** ("Re-shooting this
   take…" → fresh take) and **Approve take**. Explicitly labelled simulated —
   the ListedReel "preview drafts + reshoot" pattern without real generation.
5. **Cost transparency** — "Credits are only charged when you generate. Draft
   previews are free." under the generate button (no-surprise pricing).

## Round 3 — navigation, "my things", and discovery

Driven by a full-site navigation audit: the kit had no place for a user's own
accumulations, dead-end creator identities, no search, and marketplace tabs
that scrolled away.

1. **Persistent side rail** (`src/side-nav.jsx`, `src/sidebar.css`) — the five
   create destinations (New Upload, Photo Models, Video Templates, Photo
   Presets, Video Presets) plus My Library live in a sticky, collapsible
   sidebar on desktop (≥768px) instead of the horizontal tabs that disappeared
   on scroll. Collapse state persists in `localStorage`; icons keep the
   collapsed rail readable. Mobile keeps the horizontal `Tabs` (with the
   in-progress-upload guard preserved). Shared by the marketplace landing and
   My Library so nav never vanishes between them.
2. **My Library** (`src/library.jsx`, `src/library.css`, `src/library-data.js`,
   route `#/library`) — three shelves: **Saved tools**, **Recently viewed**
   (auto-recorded on every tool visit, deduped, capped at 12), **Saved posts**.
   All state in `localStorage` under `autohdr-library-v1`, same pattern as feed
   reactions. Saved posts store a render-ready snapshot because feed fixtures
   only exist in the community bundle.
3. **Save actions** — "Save to My Library" toggle on every tool panel
   (`src/detail.jsx`) and a bookmark button in feed post actions
   (`src/feed/index.jsx` `FeedActions`).
4. **Creator profiles** — clicking a photographer's avatar or name in the feed
   opens a profile modal: their posts across *all* feed categories (kit posts
   plus stock samples via the new `allFeedPosts` union), leaderboard rank,
   score, "New" badge, and click-through to any post. Works from both the feed
   page and the full viewer.
5. **Catalog search** (`CatalogBrowser.jsx`, `catalog.css`) — search field
   above the grid filtering by tool name, summary, creator and display-card
   author; shows a query-aware empty state.
6. **Chrome polish** (`src/chrome.css`) — `aria-disabled` controls now *look*
   disabled (they previously rendered identically to working buttons), Library
   added to desktop + mobile menus, dock pill handles the library route, and
   header/dock icon buttons got consistent hover feedback.

## Round 4 — everything in the side menu + housing/address layer

1. **Full site nav in the rail** (`src/side-nav.jsx`, `src/chrome.jsx`,
   `src/main.jsx`, `src/community.jsx`, `src/sidebar.css`) — the rail now
   carries every top-menu destination in three groups: **Studio** (the five
   create tabs + My Library), **Explore** (Live Feed), **Company** (Listings,
   Automations, Pricing, API, Knowledge, Contact, Support) and **Account**
   (Book a Demo, Sign In). Company/Account entries render disabled — they
   don't exist in the offline kit, but a real nav shows where they live.
   `Chrome` takes a `sideNav` flag that removes the desktop top-menu
   destinations wherever a rail exists. The rail now also appears on the two
   immersive fixed-shell views — tool detail (`.dt-page`) and the live feed —
   which shift right via `html[data-side-nav]` offsets (268px open / 108px
   collapsed, synced from the rail's collapse state). Feed empty state and
   comparison review pages use the normal `kit-side-layout` flow.
2. **Housing/address functionality** (`src/feed/index.jsx`, `feed.css`,
   `src/library.jsx`, `src/library.css`) — every post's property address is
   now a first-class filter:
   - The address under each post's creator line is a button that filters the
     feed to that address (works in the page feed and the full viewer).
   - The filter sheet has an **Address** search field (street, neighborhood
     or city — substring match on `post.address`); the filter is deep-linkable
     as `?address=` and shows as a dismissible "Address: …" chip.
   - Saved-post snapshots and creator-profile post rows display the address,
     and My Library's Saved posts shelf shows it too.
3. **Publish flow** (`src/feed/publish-data.js`, `src/feed/index.jsx`,
   `feed.css`) — the Share sheet is now a composer in the Instagram/CapCut
   pattern: media preview with a "Made with …" tool chip, editable caption,
   and a **property address field** (prefilled, feeds the address filter —
   matching the walkthrough's house-photo + address workflow). "Post to feed"
   shows a simulated Posting… state, then a "You're live" panel with a View in
   feed deep link. Published posts persist in `localStorage`
   (`autohdr-published-v1`, capped at 50), render as author "You" with their
   caption under the identity block, keep working "Try on my shoot" links via
   the copied media snapshot, top the Newest sort (under the pinned Featured
   post), and show up in creator profiles and the address filter. Copy link
   still works alongside posting. Clearly labeled simulated — nothing uploads.

## Bounty demands checklist

| Demand | Status |
| --- | --- |
| Tool pages: what went in / what came out / what to upload, in order | Done — shot list, numbered slots, timeline sync |
| Cover photo models, photo presets, video templates, video presets | Done — `detail.jsx` handles all four |
| Creator's example + what other photographers made | Done — Examples/Outputs tabs + feed links; `sampleShares` populate "other photographers" |
| "View examples" → posts made with that exact tool | Done — `?tool=` deep links, verified 11 posts for Five Shot |
| Feed: share a photo, video or entire shoot | Done — all post types render; Share copies a deep link |
| Friend opens it, sees who shot it, hits Recreate | Done — creator name/avatar/"Sample" badge, "Try on my shoot" → sample page |
| Filter by tool, rating and time | Done — all three, deep-linkable, chips |
| New photographer noticed today | Done — leaderboard "New" badge, Featured-this-week spotlight |
| Climb the leaderboard a year from now | Done — all-time span, score = likes + ratings, local reactions persist in `localStorage` |
| Phone and desktop | Done — verified at ~460px and desktop widths |
| Vertical recording: room for affiliate's face | Done — mobile feed page keeps `padding-bottom: 190px` + `env(safe-area-inset-bottom)` clear of media; identity/actions/dots sit above that zone (`editor-base.css` ~line 5361–5386) |
| Simulate uploads/results with included files | Done — all uploads/generation/auth/billing disabled per `AGENTS.md` |
| One public link, no sign-in | **Pending** — needs deployment (GitHub Pages once the repo is public, or any static host) |

## Known limits (by design)

- Recreate ends at the simulated sample page; publishing a *new* feed post
  from your own upload stays disabled (kit rule: keep uploads simulated). The
  friend-opens-the-link direction is covered by the share deep link.
- Ratings on detail pages come from `catalog.json`/`display.json`; they are
  not yet wired to live feed reactions.
- The repo is ~500 MB of media (largest file 26 MB) — fine for GitHub, but the
  first push will be slow. `node_modules` is gitignored; rebuild with
  `npm ci && npm run build` after cloning.
