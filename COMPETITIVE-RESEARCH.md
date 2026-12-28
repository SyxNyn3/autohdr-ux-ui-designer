# Competitive research — AutoHDR design bounty

Researched 2026-12-28. Sources: competitor sites, review roundups, and AutoHDR's own
knowledge base / press coverage.

## The market splits into three layers

1. **AI photo editors** (still-image edits: HDR blend, day-to-dusk, staging, declutter)
2. **Photo→video generators** (listing photos → cinematic tour/reel)
3. **Preset/template marketplaces** (creator-made looks sold per use)

AutoHDR's bounty sits at the intersection: a preset/model marketplace (layer 3)
whose outputs are photos and videos (layers 1–2), with a social feed nobody else has.

## Layer 1 — Photo editors

| Tool | How it handles "what to upload" | Notable mechanics |
|---|---|---|
| BoxBrownie | Service model: upload, human editor returns in 24h. Per-image pricing ($1.60 img, $5 day-to-dusk, $30–40 floor plans). 250k+ professionals. | Turnaround SLA, unlimited revisions, human QC — the trust baseline. |
| Styldod | Hybrid AI + human review, 24–48h, per-image pricing, unlimited revisions. | Human-in-the-loop as a selling point. |
| ListingScene | Pick edit type → ~10s result. 9 edit types, batch of 10, 3 free edits/day. | Speed + free daily allowance. |
| SofaBrain | "Pick the look" — 3 styles per edit, drag-to-compare original vs result, 1 credit/photo. | **Multiple style options per edit** — user chooses, not one output. |
| Roomesque | Staging/floorplan/dusk: upload → pick style → **4 furnished options** per photo, labelled "virtually staged" copies + original included. ~$3/photo or $15/mo. | **N options per job**, disclosure labels, original always delivered. |
| Envissage | 6 edits in one workspace (Stage, Declutter, Restyle, Twilight, Render, Describe). Before/after drag compare, 8 interior styles, 3 twilight presets. $0.20/image yearly. | Style variety surfaced as swatches; plain-language "Describe" edit. |
| Virtuance | Service-first: sends photographers, sells staging as $39/area add-on. | Bundled shoot+edit; not self-serve. |

**Pattern:** everyone shows before/after and lets the user pick among styles.
Nobody makes the user guess which photo goes where — because photo edits are 1:1.
The input-clarity problem is unique to video presets/templates.

## Layer 2 — Photo→video generators

| Tool | Input handling | Output handling |
|---|---|---|
| BrightShot | 5–15 photos; **"order like a buyer walkthrough (exterior → entry → living → kitchen → beds → baths → outdoor) or let AI sequence"**. Ken Burns moves, beat-matched music, AI voiceover (OpenAI TTS). | Auto-exports 9:16 / 16:9 / 1:1 from one project. $19/mo. 5k+ users. |
| VideoTour.ai | Up to 60 photos; **AI recognizes rooms and auto-sorts tour order; user can rearrange**. Pick motion style: Dynamic (Reels) vs Clean cinematic (luxury). Per-photo camera move picker (Zoom In/Out etc.). | 1080p, vertical+horizontal+square, 1-click social posting, branding. $29/mo for 10 videos. 40k+ professionals. |
| Reel-E | 3–40 images; music + branding saved once; **every version from one creation** (3–6 videos per listing, branded/unbranded). | Horizontal/vertical/square. $44/mo yearly. 18k+ agents. |
| ListingWiz | Up to 50 photos; pick camera motion + effects per clip; **reorder, hide, reverse, trim clips for free**; branded intro/outro, voiceover, free listing website. | Cinematic + social cuts. |
| ListedReel | One upload → auto mode plans shot list, generates, audits, grades pacing. **Before/after slider: left = uploaded photo, right = generated clip.** Manual mode (preview drafts, reshoot rejected takes) in development for paid tiers. | Flat per-video pricing, no credits. Free = 1 video, watermark. |

**Patterns worth stealing:**
- **Auto room detection + suggested order** (VideoTour.ai, BrightShot) — the
  industry answer to "which photos, in what order" is "we sort them for you,
  you can drag to fix." Our shot list is the manual equivalent; a "suggested
  order" hint or coverage checklist (exterior? living? kitchen?) would match it.
- **Per-shot camera move choice** (VideoTour.ai, ListingWiz) — presets fix the
  sequence; competitors let users pick the move per scene.
- **Draft/reshoot loop** (ListedReel manual mode) — preview each shot, reject
  and regenerate only what's bad. Our Generate is disabled; the *design* can
  still show this step.
- **Multi-aspect export** (everyone) — 9:16 for Reels/TikTok is table stakes;
  directly relevant to the brief's vertical-screen-recording requirement.
- **Flat per-video pricing** (ListedReel) vs credits — AutoHDR uses credits;
  showing the credit cost *before* generate (we do) matches VideoTour.ai.

## Layer 3 — Preset/template marketplaces & creator economy

| Platform | Creator mechanics |
|---|---|
| **CapCut Template Creator** | Tiered programs (Explorer → Emerging → Elite). **Paid per export/use of your template** — "the more users export, the more you earn." Challenges, template boosts, merch, brand collabs. 10M+ US videos/month from templates. Top creators reportedly earn ~$900+/template, $60–80k/mo. |
| **FilterGrade** | 50/50 revenue split (free tier) up to +25% via affiliates; 7–10 day approval; huge category spread (LUTs, presets, templates). |
| **PresetScout** | 90/10 split, instant Stripe payouts, **live before/after slider is the listing itself** — "previews that sell." No exclusivity. |
| **Luminar Marketplace** | Application-based artists sell skies/presets/LUTs; ~100+ artists, 100k+ potential customers. |
| **Real-estate preset sellers** (AndreiRestrepo, PhotoWhoa, Visual Flow) | Sell packs on their own sites; marketing = before/after carousels + YouTube tutorials + "get featured" programs. Visual Flow's "Get Featured" = free exposure for creators who post edits — **exactly the recognition mechanic the brief asks about.** |

**AutoHDR's own creator economy** (from knowledge base + press):
- Creator Portal: **10% recurring monthly commission** (paid every 15 days) +
  **25% or 50% off own subscription for approved weekly posts**.
- Creator models named after photographers (Kasl, Folio, Pure, LUMA, Melt, Pulse,
  True, Luxe, Iris…) cost **2–5 credits/photo** vs 1 for standard models.
- Referral: 50% of referred credits back in credits + 25% off for them;
  separate cash affiliate program (30-day attribution).
- "Add to My Presets" (+) from marketplace or Transformation History — free;
  credits only on Generate.
- API exposes `input_ports` per preset — the slot concept is already canonical.

## What this means for our design — gaps & opportunities

Already covered by what we built:
- Ordered shot list ↔ industry's "which photos" problem (nobody else shows this well).
- Input↔video playback sync ↔ ListedReel's per-photo before/after.
- Feed + Recreate ↔ CapCut's template-reuse loop, but with ratings/leaderboard.
- sampleShares ↔ the long-tail volume competitors fake with marketing shots.

Gaps worth considering next (designer's call):
1. **Suggested/canonical order hint** for templates — "exterior first, room by room"
   (BrightShot/VideoTour pattern). A one-line hint per slot or a coverage
   checklist would answer "do I have enough of the right shots?" (brief 02:40).
2. **Style/options per preset** — SofaBrain/Roomesque give N options per job.
   Our presets are single-output; "User Generated Outputs" is the workaround.
3. **Per-shot alternates** — VideoTour lets you pick the camera move per scene.
4. **Draft/reshoot preview** — ListedReel's manual mode; our Generate could
   show a "preview draft → approve/reshoot" step even while simulated.
5. **Creator recognition loop** — CapCut tiers + Visual Flow "Get Featured" +
   AutoHDR's real 10% recurring/weekly-post program. Our leaderboard has
   week/all-time + New badge; could add "Featured this week" spotlights and
   make the weekly-post requirement visible ("post N times this week to keep
   your royalty boost") — that's the "climb a year from now" answer.
6. **Ratings on tool cards/detail** — catalog already has rating/ratingCount;
   surfacing it on cards and the detail header would feed the "filter by
   rating" story from both directions.
7. **Format variants** — vertical crop preview for the affiliate use case.
8. **Cost transparency** — credits shown pre-generate (done); VideoTour/ListedReel
   compete on "no surprise credits" — worth a line like "5 credits · ~30s".

## Bottom line

The bounty's real differentiation is the **feed + recreate + creator economy** —
no competitor has it. The tool-page problem competitors solve with auto-sorting
and per-shot choice; our ordered shot list + playback sync is arguably clearer
than all of them for fixed presets. The feed is where the bounty is won or lost:
recognition mechanics (leaderboard, New badges, featured spotlights) should echo
AutoHDR's actual creator program (weekly posts → royalty boost) so the demo
mirrors the real incentive structure.
