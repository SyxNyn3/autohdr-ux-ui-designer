import { useMemo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/shared/components/Button";
import { Modal } from "@/shared/components/Modal";
import { Tabs } from "@/shared/components/Tabs";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { FeedDropdown } from "./FeedDropdown";
import { FeedMediaView } from "./FeedMediaView";
import s from "./OutputFeed.styles";
import {
  FEED_CATEGORIES,
  buildPosts,
  postsForCategory,
  readFeedReactions,
  subscribeLocalFeed,
  updateFeedReaction,
} from "./feed-data";
import {
  readLibrary,
  subscribeLibrary,
  toggleSavedPost,
} from "../library-data";
import {
  publishPost,
  readPublished,
  subscribePublished,
} from "./publish-data";
import {
  addComment,
  commentsFor,
  readCommentStore,
  subscribeComments,
} from "./comments-data";
import "./feed.css";
const FEED_DAY_MS = 864e5;
function readLocation() {
  const [path, query] = window.location.hash.split("?");
  const category = path.split("/")[2];
  const params = new URLSearchParams(query);
  return {
    category:
      FEED_CATEGORIES.some((item) => item.value === category) ||
      ["photo", "video"].includes(category)
        ? category
        : "shoot",
    post: params.get("post"),
    media: params.get("media"),
    tool: params.get("tool"),
    address: params.get("address"),
  };
}
const TIME_RANGES = [
  { value: "all", label: "All Time" },
  { value: "month", label: "This Month" },
  { value: "week", label: "This Week" },
  { value: "today", label: "Today" },
];
const RANGE_MS = { today: FEED_DAY_MS, week: 7 * FEED_DAY_MS, month: 30 * FEED_DAY_MS };
const SORT_LABELS = {
  newest: "Newest",
  highest: "Highest Rated",
  liked: "Most Liked",
};
const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4★ & up" },
  { value: "3", label: "3★ & up" },
];
function Feed({ kit, onOpen }) {
  const [route, setRoute] = useState(readLocation);
  const { category, post: initialPostId, media: initialMediaId } = route;
  // Locally published posts ("Post to feed") merge into the same pipeline as
  // kit posts so filters, sorting, profiles and deep links all treat them
  // like any other post. They persist in localStorage via publish-data.js.
  const published = useSyncExternalStore(subscribePublished, readPublished, readPublished);
  const publishedPosts = useMemo(
    () =>
      published.map((entry) => ({
        id: entry.id,
        category: entry.feedCategory,
        title: entry.caption || entry.address || "Shared post",
        caption: entry.caption,
        address: entry.address,
        creatorName: "You",
        likes: 0,
        rating: 0,
        ratingCount: 0,
        publishedAt: entry.publishedAt,
        sample: false,
        published: true,
        media: entry.media,
      })),
    [published],
  );
  const allPosts = useMemo(
    () => [...buildPosts(kit), ...publishedPosts],
    [kit, publishedPosts],
  );
  // Creator profiles cover every post a photographer has anywhere in the
  // feed — kit posts plus the stock samples, which live outside allPosts.
  const allFeedPosts = useMemo(() => {
    const seen = new Map();
    for (const item of FEED_CATEGORIES)
      for (const post of postsForCategory(allPosts, item.value))
        if (!seen.has(post.id)) seen.set(post.id, post);
    return [...seen.values()];
  }, [allPosts]);
  const base = useMemo(() => postsForCategory(allPosts, category), [allPosts, category]);
  const FEED_SAMPLE_DAY = Math.max(...base.map((post) => post.publishedAt));
  // Tools that actually produced posts in this category, for the tool filter.
  // Sample media use catalog ids ("model-true", "clip-…") while kit posts use
  // data ids ("true", "five-shot-…") — normalize both to the same key so one
  // filter covers every post made with that tool.
  const normTool = (id) => String(id || "").replace(/^(model|clip|film|preset)-/, "");
  const toolOptions = useMemo(() => {
    const found = new Map();
    for (const post of base)
      for (const asset of post.media) {
        if (!asset.assetId) continue;
        const id = normTool(asset.assetId);
        const entry = found.get(id) || {
          id,
          name: asset.assetName,
          count: 0,
        };
        entry.count += 1;
        found.set(id, entry);
      }
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [base]);
  // A ?tool= deep link (e.g. from a tool page) only counts when it names a
  // tool with posts here; anything else is ignored so the feed never empties
  // because of a stale or foreign id.
  const routeTool = normTool(route.tool);
  const toolFilter = toolOptions.some((tool) => tool.id === routeTool) ? routeTool : "";
  // Housing feed: every post carries the property address it was shot at.
  // The address filter is free text (deep-linkable) so "840 Cedar" or a
  // neighborhood name narrows the feed to one property or area.
  const addressFilter = route.address || "";
  useEffect(() => {
    function onHashChange() {
      setViewer(null);
      setRoute(readLocation());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);
  // Jump straight to a post's page: pick the feed category that actually
  // lists it, then reuse the ?post= deep link the scroller already honors.
  const jumpToPost = (post) => {
    const values = FEED_CATEGORIES.map((item) => item.value);
    let cat = values.includes(post.category) ? post.category : "";
    if (!cat)
      cat =
        [...values, "shoot"].find((value) =>
          postsForCategory(allPosts, value).some((item) => item.id === post.id),
        ) || "shoot";
    history.replaceState(null, "", "#/feed/" + cat + "?post=" + encodeURIComponent(post.id));
    setRoute(readLocation());
    setBoardOpen(false);
  };
  const [sort, setSort] = useState("newest");
  const [range, setRange] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [boardOpen, setBoardOpen] = useState(false);
  const [creatorName, setCreatorName] = useState("");
  const [active, setActive] = useState("");
  const [viewer, setViewer] = useState(null);
  const reactions = useSyncExternalStore(subscribeLocalFeed, readFeedReactions, readFeedReactions);
  const scroller = useRef(null);
  const mobile = useMediaQuery("(max-width: 767px)");
  const rated = (post) => {
    const rating = reactions[post.id]?.rating;
    return rating
      ? (post.rating * post.ratingCount + rating) / (post.ratingCount + 1)
      : post.rating;
  };

  const liked = (post) => post.likes + Number(reactions[post.id]?.liked ?? false);
  const isFeatured = (post) =>
    (category === "shoot" &&
      (post.id === "sample-complete" || post.id === "ad-instagram-001")) ||
    (category === "video-presets" &&
      (post.id === "ad-instagram-001" || post.id.startsWith("post-example-")));
  // The date range now applies to every sort: "filter by time" is a feed
  // filter, not only a window for the rating leaderboard sort.
  const inRange = (post) =>
    range === "all" ||
    post.publishedAt >= FEED_SAMPLE_DAY - RANGE_MS[range];
  const posts = base
    .filter(inRange)
    .filter(
      (post) =>
        !toolFilter || post.media.some((asset) => normTool(asset.assetId) === toolFilter),
    )
    .filter((post) => !ratingFilter || rated(post) >= Number(ratingFilter))
    .filter(
      (post) =>
        !addressFilter ||
        (post.address || "").toLowerCase().includes(addressFilter.toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === "liked") return liked(b) - liked(a);
      if (sort === "highest") return rated(b) - rated(a);
      return Number(isFeatured(b)) - Number(isFeatured(a)) || b.publishedAt - a.publishedAt;
    });
  const postIds = posts.map((post) => post.id).join("|");
  const activeIndex = Math.max(
    0,
    posts.findIndex((post) => post.id === (active || initialPostId)),
  );
  const decorate = (post) => ({
    ...post,
    shareCategory: category,
    viewInputs: post.original ? onOpen : undefined,
  });
  useEffect(() => {
    document.body.classList.add("autohdr-immersive-feed");
    return () => document.body.classList.remove("autohdr-immersive-feed");
  }, []);
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          visible.set(
            entry.target.dataset.feedPage ?? "",
            entry.isIntersecting ? entry.intersectionRatio : 0,
          );
        const candidate = [...visible.entries()].sort((a, b) => b[1] - a[1])[0];
        setActive(candidate?.[1] ? candidate[0] : "");
      },
      { root, threshold: [0, 0.3, 0.6, 0.8, 1] },
    );
    root.querySelectorAll("[data-feed-page]").forEach((element) => {
      observer.observe(element);
    });
    return () => observer.disconnect();
  }, [postIds]);
  useEffect(() => {
    if (!initialPostId || !scroller.current) return;
    const target = [...scroller.current.querySelectorAll("[data-feed-page]")].find(
      (element) => element.dataset.feedPage === initialPostId,
    );
    target?.scrollIntoView({ block: "start" });
  }, [initialPostId, category]);
  const changeCategory = (value) => {
    const hash = "#/feed/" + value;
    try {
      history.replaceState(history.state, "", hash);
    } catch {
      location.hash = hash;
    }
    setRoute({ category: value });
    setActive("");
    scroller.current?.scrollTo({ top: 0 });
  };
  // The tool filter lives in the URL so a filtered feed can be shared or
  // linked straight from a tool page ("View examples").
  const changeTool = (value) => {
    const params = new URLSearchParams();
    if (value) params.set("tool", value);
    if (addressFilter) params.set("address", addressFilter);
    const hash = "#/feed/" + category + (params.size ? "?" + params : "");
    try {
      history.replaceState(history.state, "", hash);
    } catch {
      location.hash = hash;
    }
    setRoute({ category, tool: value || null, address: addressFilter || null });
    scroller.current?.scrollTo({ top: 0 });
  };
  // Clicking a property address filters the feed to that address; clearing it
  // restores the full category. Kept in the URL so an address-filtered feed
  // can be shared like any other filtered view.
  const changeAddress = (value) => {
    const params = new URLSearchParams();
    if (toolFilter) params.set("tool", toolFilter);
    if (value) params.set("address", value);
    const hash = "#/feed/" + category + (params.size ? "?" + params : "");
    try {
      history.replaceState(history.state, "", hash);
    } catch {
      location.hash = hash;
    }
    setRoute({ category, tool: toolFilter || null, address: value || null });
    scroller.current?.scrollTo({ top: 0 });
  };
  const changeSort = (value) => {
    setSort(value);
    scroller.current?.scrollTo({ top: 0 });
  };
  const sorts = ["newest", "highest", "liked"];
  const categoryTitle =
    category === "shoot"
      ? "Photoshoots"
      : (FEED_CATEGORIES.find((item) => item.value === category)?.label ??
        (category === "photo" ? "Photos" : "Videos"));
  const changeRange = (value) => {
    setRange(value);
    scroller.current?.scrollTo({ top: 0 });
  };
  return (
    <section className={s.shell + " kit-live-feed"} aria-label="Feed">
      <h1 className="sr-only">{categoryTitle}</h1>
      <header className={s.toolbar}>
        <span className={s.mobileTitle}>{categoryTitle}</span>
        <div className={s.desktopCategories}>
          <Tabs
            tabs={FEED_CATEGORIES.map(({ value, label }) => ({
              id: value,
              label,
            }))}
            value={category}
            onChange={changeCategory}
            containerClassName="w-fit"
          />
        </div>
        <Button
          variant="glass"
          size="icon"
          className={s.filterButton}
          aria-label="Filter and sort feed"
          onClick={() => setFiltersOpen(true)}
        >
          <FilterIcon />
        </Button>
        <Button
          variant="glass"
          size="icon"
          className={s.filterButton}
          aria-label="Creator leaderboard"
          onClick={() => setBoardOpen(true)}
        >
          <TrophyIcon />
        </Button>
        <div className={s.desktopSort}>
          <FeedDropdown
            options={sorts.map((item) => ({
              value: item,
              label: SORT_LABELS[item],
            }))}
            value={sort}
            onChange={(value) => changeSort(value)}
            ariaLabel="Sort outputs"
          />
          <FeedDropdown
            options={TIME_RANGES}
            value={range}
            onChange={changeRange}
            ariaLabel="Filter by date posted"
          />
          {toolOptions.length > 1 && (
            <FeedDropdown
              options={[
                { value: "", label: "All tools" },
                ...toolOptions.map((tool) => ({
                  value: tool.id,
                  label: tool.name,
                })),
              ]}
              value={toolFilter}
              onChange={changeTool}
              ariaLabel="Filter by tool"
            />
          )}
          <FeedDropdown
            options={RATING_OPTIONS}
            value={ratingFilter}
            onChange={setRatingFilter}
            ariaLabel="Filter by rating"
          />
        </div>
      </header>
      {(toolFilter || ratingFilter || addressFilter) && (
        <div className="kit-feed-chips">
          {addressFilter && (
            <button type="button" className="kit-feed-chip" onClick={() => changeAddress("")}>
              Address: {addressFilter} ×
            </button>
          )}
          {toolFilter && (
            <button type="button" className="kit-feed-chip" onClick={() => changeTool("")}>
              {toolOptions.find((tool) => tool.id === toolFilter)?.name || "Tool"} ×
            </button>
          )}
          {ratingFilter && (
            <button
              type="button"
              className="kit-feed-chip"
              onClick={() => setRatingFilter("")}
            >
              Rated {ratingFilter}★+ ×
            </button>
          )}
        </div>
      )}
      <section
        ref={scroller}
        className={s.scroller}
        aria-label="Scroll through photoshoots"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const direction =
            event.key === "ArrowDown" || event.key === "PageDown"
              ? 1
              : event.key === "ArrowUp" || event.key === "PageUp"
                ? -1
                : 0;
          if (!direction && event.key !== "Home" && event.key !== "End") return;
          const root = event.currentTarget;
          const pages = [...root.querySelectorAll("[data-feed-page]")];
          if (!pages.length) return;
          event.preventDefault();
          const current = Math.max(
            0,
            pages.findIndex((page) => page.dataset.feedPage === active),
          );
          const next =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? pages.length - 1
                : Math.max(0, Math.min(pages.length - 1, current + direction));
          root.scrollTo({
            top:
              root.scrollTop +
              pages[next].getBoundingClientRect().top -
              root.getBoundingClientRect().top,
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          });
        }}
        tabIndex={0}
      >
        {posts.map((post, i) => (
          <article
            key={post.id}
            className={s.page}
            data-feed-page={post.id}
            aria-label={post.address}
            inert={Boolean(viewer || filtersOpen || activeIndex !== i)}
          >
            {Math.abs(i - activeIndex) <= 1 && (
              <FeedPage
                post={decorate(post)}
                feedPosts={allFeedPosts}
                mobile={mobile}
                active={!viewer && !filtersOpen && activeIndex === i}
                initialMediaId={post.id === initialPostId ? initialMediaId : undefined}
                onOpen={(index) => setViewer({ post: decorate(post), index })}
                onCreator={setCreatorName}
                onAddress={changeAddress}
              />
            )}
          </article>
        ))}
        {!posts.length && (
          <div className={s.empty}>
            <h2>No outputs yet</h2>
            <p>Try another category or time range.</p>
          </div>
        )}
      </section>
      {filtersOpen && (
        <Modal
          open
          onClose={() => setFiltersOpen(false)}
          className="w-[min(600px,94vw)]"
          contentClassName="p-6 text-white"
        >
          <div className={s.filterHeading}>
            <h2>Your feed</h2>
            <Button
              variant="glass"
              size="icon"
              aria-label="Close filters"
              onClick={() => setFiltersOpen(false)}
            >
              ×
            </Button>
          </div>
          <div className={s.filterColumns}>
            <div>
              <h3>Category</h3>
              {FEED_CATEGORIES.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={category === item.value ? s.chosen : ""}
                  onClick={() => changeCategory(item.value)}
                >
                  {item.label}
                  <span>{category === item.value ? "✓" : ""}</span>
                </button>
              ))}
              {toolOptions.length > 1 && (
                <>
                  <h3 className="kit-feed-filter-gap">Tool</h3>
                  <div className="kit-feed-tool-list">
                    <button
                      type="button"
                      className={toolFilter ? "" : s.chosen}
                      onClick={() => changeTool("")}
                    >
                      All tools
                      <span>{!toolFilter ? "✓" : ""}</span>
                    </button>
                    {toolOptions.map((tool) => (
                      <button
                        type="button"
                        key={tool.id}
                        className={toolFilter === tool.id ? s.chosen : ""}
                        onClick={() => changeTool(tool.id)}
                      >
                        {tool.name}
                        <span>{toolFilter === tool.id ? "✓" : ""}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div>
              <h3>Sort By</h3>
              {sorts.map((item) => (
                <div key={item}>
                  <button
                    type="button"
                    className={sort === item ? s.chosen : ""}
                    onClick={() => changeSort(item)}
                  >
                    {SORT_LABELS[item]}
                    <span>{sort === item ? "✓" : ""}</span>
                  </button>
                </div>
              ))}
              <h3 className="kit-feed-filter-gap">Minimum rating</h3>
              {RATING_OPTIONS.map((item) => (
                <button
                  type="button"
                  key={item.value || "any"}
                  className={ratingFilter === item.value ? s.chosen : ""}
                  onClick={() => setRatingFilter(item.value)}
                >
                  {item.label}
                  <span>{ratingFilter === item.value ? "✓" : ""}</span>
                </button>
              ))}
              <h3 className="kit-feed-filter-gap">Posted</h3>
              <FeedDropdown
                className={s.timeRanges}
                options={TIME_RANGES}
                value={range}
                onChange={changeRange}
                ariaLabel="Filter by date posted"
              />
              <h3 className="kit-feed-filter-gap">Address</h3>
              <input
                type="search"
                className="kit-feed-address"
                defaultValue={addressFilter}
                key={addressFilter}
                placeholder="Street, neighborhood or city"
                aria-label="Filter by property address"
                onChange={(event) => changeAddress(event.target.value)}
              />
            </div>
          </div>
          <Button variant="glass" className="mt-5" onClick={() => setFiltersOpen(false)}>
            Show results
          </Button>
        </Modal>
      )}
      {viewer && (
        <Modal
          open
          onClose={() => setViewer(null)}
          bare
          className={s.viewerDialog}
          contentClassName={s.viewer}
        >
          <FullViewer
            post={viewer.post}
            feedPosts={allFeedPosts}
            initialIndex={viewer.index}
            onClose={() => setViewer(null)}
            onCreator={(name) => {
              setViewer(null);
              setCreatorName(name);
            }}
            onAddress={(address) => {
              setViewer(null);
              changeAddress(address);
            }}
          />
        </Modal>
      )}
      {boardOpen && (
        <Leaderboard
          posts={allPosts}
          onClose={() => setBoardOpen(false)}
          onJump={jumpToPost}
        />
      )}
      {creatorName && (
        <CreatorProfile
          name={creatorName}
          posts={allFeedPosts}
          onClose={() => setCreatorName("")}
          onJump={(post) => {
            setCreatorName("");
            jumpToPost(post);
          }}
        />
      )}
    </section>
  );
}
// Score = likes plus the sum of star ratings. Local likes/ratings count too,
// so a visitor's own reaction moves the board in this browser.
function Leaderboard({ posts, onClose, onJump }) {
  const reactions = useSyncExternalStore(subscribeLocalFeed, readFeedReactions, readFeedReactions);
  const [span, setSpan] = useState("week");
  const sampleDay = Math.max(...posts.map((post) => post.publishedAt));
  const weekAgo = sampleDay - 7 * FEED_DAY_MS;
  const monthAgo = sampleDay - 30 * FEED_DAY_MS;
  const rows = useMemo(() => {
    const found = new Map();
    for (const post of posts) {
      const reaction = reactions[post.id] ?? {};
      const likes = post.likes + Number(Boolean(reaction.liked));
      const stars = post.rating * post.ratingCount + (reaction.rating ?? 0);
      const score = likes + stars;
      for (const key of ["all", "week", "month"]) {
        const cutoff = key === "week" ? weekAgo : key === "month" ? monthAgo : -Infinity;
        if (post.publishedAt < cutoff) continue;
        const id = key + "|" + post.creatorName;
        const entry =
          found.get(id) ||
          {
            span: key,
            name: post.creatorName,
            avatar: post.avatar,
            score: 0,
            posts: 0,
            first: Infinity,
            tools: new Set(),
          };
        entry.score += score;
        entry.posts += 1;
        entry.first = Math.min(entry.first, post.publishedAt);
        entry.tools.add(post.title);
        found.set(id, entry);
      }
    }
    return [...found.values()]
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
        isNew: entry.first >= weekAgo,
        topTool: [...entry.tools][0],
      }));
  }, [posts, reactions, weekAgo, monthAgo]);
  // Rows arrive sorted by score; re-rank inside the selected span so each
  // board numbers from 1.
  const board = rows
    .filter((row) => row.span === span)
    .slice(0, 10)
    .map((row, index) => ({ ...row, rank: index + 1 }));
  // Photo-level awards: the brief asks for "top rated photo of the month /
  // all time" alongside the people leaderboard — recognition for the work
  // itself, not just the photographer.
  const photoAwards = useMemo(() => {
    const scoreOf = (post) => {
      const reaction = reactions[post.id] ?? {};
      return (
        post.likes +
        Number(Boolean(reaction.liked)) +
        post.rating * post.ratingCount +
        (reaction.rating ?? 0)
      );
    };
    let month = null, all = null;
    for (const post of posts) {
      const score = scoreOf(post);
      if (!all || score > all.score) all = { post, score };
      if (post.publishedAt >= monthAgo && (!month || score > month.score)) month = { post, score };
    }
    return { month, all };
  }, [posts, reactions, monthAgo]);
  // "Featured this week" mirrors the real creator program's weekly-post
  // spotlight: the highest-scoring post published inside the demo week.
  const spotlight = useMemo(() => {
    let best = null;
    for (const post of posts) {
      if (post.publishedAt < weekAgo) continue;
      const reaction = reactions[post.id] ?? {};
      const score =
        post.likes +
        Number(Boolean(reaction.liked)) +
        post.rating * post.ratingCount +
        (reaction.rating ?? 0);
      if (!best || score > best.score) best = { post, score };
    }
    return best;
  }, [posts, reactions, weekAgo]);
  return (
    <Modal
      open
      onClose={onClose}
      className="w-[min(520px,94vw)]"
      contentClassName="kit-feed-board p-6 text-white"
    >
      <div className="kit-feed-board-head">
        <div>
          <h2>Creator leaderboard</h2>
          <p className="kit-feed-board-sub">
            Score = likes + star ratings. New photographers are marked their first week.
          </p>
        </div>
        <Button variant="glass" size="icon" aria-label="Close leaderboard" onClick={onClose}>
          ×
        </Button>
      </div>
      <div className="kit-feed-board-tabs" role="tablist">
        {[
          { value: "week", label: "This week" },
          { value: "month", label: "This month" },
          { value: "all", label: "All time" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={span === item.value}
            className={span === item.value ? "kit-feed-board-tab kit-feed-board-tab-on" : "kit-feed-board-tab"}
            onClick={() => setSpan(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {spotlight && (
        <div className="kit-feed-spot">
          {spotlight.post.media[0]?.src && (
            <img src={spotlight.post.media[0].src} alt="" className="kit-feed-spot-thumb" />
          )}
          <span className="kit-feed-spot-body">
            <em className="kit-feed-spot-tag">Featured this week</em>
            <strong>{spotlight.post.title}</strong>
            <small>
              {spotlight.post.creatorName} · {Math.round(spotlight.score)} pts
            </small>
          </span>
          <button type="button" className="kit-feed-spot-go" onClick={() => onJump(spotlight.post)}>
            View
          </button>
        </div>
      )}
      <div className="kit-feed-awards">
        {[
          { award: photoAwards.month, tag: "Top photo this month" },
          { award: photoAwards.all, tag: "Top photo of all time" },
        ].map(({ award, tag }) =>
          award?.post ? (
            <button
              key={tag}
              type="button"
              className="kit-feed-award"
              onClick={() => onJump(award.post)}
            >
              {award.post.media[0]?.src && (
                <img src={award.post.media[0].src} alt="" className="kit-feed-award-thumb" />
              )}
              <span className="kit-feed-award-body">
                <em>{tag}</em>
                <strong>{award.post.title}</strong>
                <small>{award.post.creatorName}</small>
              </span>
            </button>
          ) : null,
        )}
      </div>
      <ol className="kit-feed-board-list">
        {board.slice(0, 10).map((row) => (
          <li key={row.name + row.rank} className="kit-feed-board-row">
            <span className="kit-feed-board-rank">{row.rank}</span>
            {row.avatar ? (
              <img src={row.avatar} alt="" className="kit-feed-board-avatar" />
            ) : (
              <span className="kit-feed-board-avatar kit-feed-board-avatar-text">
                {row.name.slice(0, 1)}
              </span>
            )}
            <span className="kit-feed-board-name">
              {row.name}
              {row.isNew && <em className="kit-feed-board-new">New</em>}
              {row.rank <= 3 && (
                <em className={"kit-feed-board-badge kit-feed-board-badge-" + row.rank}>
                  {["Gold", "Silver", "Bronze"][row.rank - 1]}
                </em>
              )}
              <small>
                {row.posts} {row.posts === 1 ? "post" : "posts"}
                {row.topTool ? ` · ${row.topTool}` : ""}
              </small>
            </span>
            <span className="kit-feed-board-score">{Math.round(row.score)}</span>
          </li>
        ))}
        {!board.length && <li className="kit-feed-board-empty">No scored posts yet.</li>}
      </ol>
    </Modal>
  );
}
// Creator profile — clicking a photographer's name or avatar opens their
// work: every post they made, their leaderboard rank and whether they're new.
// This is the "get noticed" loop made visible: a new photographer can see
// exactly where they stand and what to post next.
function CreatorProfile({ name, posts, onClose, onJump }) {
  const reactions = useSyncExternalStore(subscribeLocalFeed, readFeedReactions, readFeedReactions);
  const sampleDay = Math.max(...posts.map((post) => post.publishedAt));
  const weekAgo = sampleDay - 7 * FEED_DAY_MS;
  const mine = posts
    .filter((post) => post.creatorName === name)
    .sort((a, b) => b.publishedAt - a.publishedAt);
  const totals = new Map();
  for (const post of posts) {
    const reaction = reactions[post.id] ?? {};
    const score =
      post.likes +
      Number(Boolean(reaction.liked)) +
      post.rating * post.ratingCount +
      (reaction.rating ?? 0);
    totals.set(post.creatorName, (totals.get(post.creatorName) || 0) + score);
  }
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const rank = ranked.findIndex(([entry]) => entry === name) + 1;
  const score = totals.get(name) || 0;
  const first = mine.length ? Math.min(...mine.map((post) => post.publishedAt)) : 0;
  const avatar = mine.find((post) => post.avatar)?.avatar;
  return (
    <Modal
      open
      onClose={onClose}
      className="w-[min(480px,94vw)]"
      contentClassName="kit-feed-board p-6 text-white"
    >
      <div className="kit-feed-board-head">
        <div className="kit-creator-head">
          {avatar ? (
            <img src={avatar} alt="" className="kit-feed-board-avatar" />
          ) : (
            <span className="kit-feed-board-avatar kit-feed-board-avatar-text">
              {name.slice(0, 1)}
            </span>
          )}
          <div>
            <h2 className="kit-creator-title">
              {name}
              {first >= weekAgo && <em className="kit-feed-board-new">New</em>}
            </h2>
            <p className="kit-feed-board-sub">
              {mine.length} {mine.length === 1 ? "post" : "posts"}
              {rank > 0 ? ` · #${rank} on the leaderboard` : ""}
              {` · ${Math.round(score)} pts`}
            </p>
          </div>
        </div>
        <Button variant="glass" size="icon" aria-label="Close profile" onClick={onClose}>
          ×
        </Button>
      </div>
      <ol className="kit-creator-posts">
        {mine.map((post) => (
          <li key={post.id}>
            <button type="button" className="kit-creator-post" onClick={() => onJump(post)}>
              {post.media[0]?.src ? (
                <img src={post.media[0].src} alt="" loading="lazy" />
              ) : (
                <span className="kit-creator-post-fallback">▶</span>
              )}
              <span className="kit-creator-post-body">
                <strong>{post.title}</strong>
                <small>
                  {post.address ? post.address + " · " : ""}
                  {new Date(post.publishedAt).toLocaleDateString()}
                </small>
              </span>
            </button>
          </li>
        ))}
        {!mine.length && <li className="kit-feed-board-empty">No posts yet.</li>}
      </ol>
    </Modal>
  );
}
function FeedPage({ post, feedPosts, mobile, active, initialMediaId, onOpen, onCreator, onAddress }) {
  const [index, setIndex] = useState(0);
  const pages = useRef(null);
  const pageSize = mobile ? 1 : 6;
  const count = Math.ceil(post.media.length / pageSize);
  const linkedMediaIndex = post.media.findIndex((media) => media.id === initialMediaId);
  const openedLinkedMedia = useRef(false);
  useEffect(() => {
    if (linkedMediaIndex >= 0 && pages.current)
      pages.current.scrollTo({
        left: Math.floor(linkedMediaIndex / pageSize) * pages.current.clientWidth,
        behavior: "auto",
      });
  }, [linkedMediaIndex, pageSize]);
  useEffect(() => {
    if (
      active &&
      linkedMediaIndex >= 0 &&
      !mobile &&
      !matchMedia("(max-width: 767px)").matches &&
      post.media.length > 1 &&
      !openedLinkedMedia.current
    ) {
      openedLinkedMedia.current = true;
      onOpen(linkedMediaIndex);
    }
  }, [active, linkedMediaIndex, mobile, post.media.length, onOpen]);
  const go = (next) =>
    pages.current?.scrollTo({
      left: Math.max(0, Math.min(count - 1, next)) * pages.current.clientWidth,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  return (
    <>
      <section
        className={s.mediaPages}
        ref={pages}
        aria-label="Photoshoot assets"
        tabIndex={count > 1 ? 0 : void 0}
        onKeyDown={(event) => {
          if (
            event.target !== event.currentTarget ||
            (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
          )
            return;
          event.preventDefault();
          go(index + (event.key === "ArrowRight" ? 1 : -1));
        }}
        onScroll={(event) => {
          const width = event.currentTarget.clientWidth;
          if (width > 0)
            setIndex(
              Math.max(0, Math.min(count - 1, Math.round(event.currentTarget.scrollLeft / width))),
            );
        }}
      >
        {Array.from({ length: count }, (_, pageIndex) => {
          const media = post.media.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
          return (
            <div
              className={s.mediaPage}
              key={media[0].id}
              inert={pageIndex !== Math.min(index, count - 1)}
            >
              {Math.abs(pageIndex - Math.min(index, count - 1)) <= 1 && (
                <>
                  {media.length === 1 ? (
                    <FeedMediaView
                      key={media[0].id}
                      media={media[0]}
                      active={active && index === pageIndex}
                    />
                  ) : (
                    <div className={s.grid} data-count={media.length}>
                      {media.map((asset, assetIndex) => (
                        <button
                          type="button"
                          className={s.tile}
                          key={asset.id}
                          onClick={() => onOpen(pageIndex * pageSize + assetIndex)}
                          aria-label={`Open ${asset.assetName}, asset ${pageIndex * pageSize + assetIndex + 1}`}
                        >
                          {asset.other ? (
                            <span>{asset.assetName}</span>
                          ) : (
                            <>
                              <img
                                src={asset.poster ?? asset.src}
                                alt={asset.assetName}
                                loading="lazy"
                              />
                            </>
                          )}
                          <span className={s.tileCaption}>
                            {asset.video ? "▶ " : ""}
                            {asset.assetName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </section>
      {count > 1 && (
        <>
          <Button
            variant="glass"
            size="icon"
            className={`${s.pageArrow} ${s.previous}`}
            aria-label="Previous photos"
            disabled={index === 0}
            onClick={() => go(index - 1)}
          >
            ‹
          </Button>
          <Button
            variant="glass"
            size="icon"
            className={`${s.pageArrow} ${s.next}`}
            aria-label="Next photos"
            disabled={index >= count - 1}
            onClick={() => go(index + 1)}
          >
            ›
          </Button>
          <nav className={s.dots} aria-label="Photoshoot pages">
            {Array.from(
              { length: count },
              (_, dot) =>
                Math.abs(dot - index) < 4 && (
                  <button
                    key={post.media[dot * pageSize].id}
                    type="button"
                    className={dot === index ? s.currentDot : ""}
                    aria-label={`Go to ${mobile ? "asset" : "page"} ${dot + 1}`}
                    aria-pressed={dot === index}
                    onClick={() => go(dot)}
                  />
                ),
            )}
          </nav>
        </>
      )}
      <FeedIdentity post={post} mediaIndex={Math.min(index * pageSize, post.media.length - 1)} onCreator={onCreator} onAddress={onAddress} />
      <FeedActions
        post={post}
        feedPosts={feedPosts}
        mediaIndex={mobile ? Math.min(index, post.media.length - 1) : void 0}
      />
    </>
  );
}
function FeedIdentity({ post, mediaIndex, onCreator, onAddress }) {
  const media = post.media[mediaIndex];
  return (
    <div className={s.identity}>
      <div className={s.identityRow}>
        <button
          type="button"
          className={s.creatorHit + " kit-creator-hit"}
          aria-label={"View " + post.creatorName + "'s profile"}
          onClick={() => onCreator?.(post.creatorName)}
        >
          {post.avatar ? (
            <img src={post.avatar} alt="" className={s.avatar} />
          ) : (
            <span className={s.avatar}>{post.creatorName.slice(0, 1)}</span>
          )}
        </button>
        <div className={s.names}>
          <button
            type="button"
            className={s.creatorName + " kit-creator-name"}
            onClick={() => onCreator?.(post.creatorName)}
          >
            <span className={s.creatorLine}>
              {post.creatorName}
              {post.sample && (
                <small
                  className={s.sampleBadge}
                  title="Sample profile, address and activity. Real example media."
                >
                  Sample
                </small>
              )}
            </span>
          </button>
          <a href={media.href}>{media.assetName}</a>
        </div>
        <Button as="a" href={media.href} variant="glass" size="sm" className={s.tryButton}>
          {media.comparison ? "View example" : "Try on my shoot"}
        </Button>
      </div>
      <p>
        <button
          type="button"
          className="kit-feed-address-link"
          title="Show everything shot at this address"
          onClick={() => onAddress?.(post.address)}
        >
          {post.address}
        </button>
        {!media.comparison && post.viewInputs && (
          <button className="kit-feed-inputs" type="button" onClick={() => post.viewInputs(media)}>
            View inputs
          </button>
        )}
      </p>
      {post.caption && <p className="kit-feed-caption">{post.caption}</p>}
    </div>
  );
}
function FeedActions({ post, feedPosts, mediaIndex }) {
  const reactions = useSyncExternalStore(subscribeLocalFeed, readFeedReactions, readFeedReactions);
  const reaction = reactions[post.id] ?? {};
  const library = useSyncExternalStore(subscribeLibrary, readLibrary, readLibrary);
  const postSaved = Boolean(library.savedPosts[post.id]);
  const [shareOpen, setShareOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const commentStore = useSyncExternalStore(subscribeComments, readCommentStore, readCommentStore);
  const thread = commentsFor(post.id, commentStore);
  const [composerPhase, setComposerPhase] = useState("compose");
  const [shareScope, setShareScope] = useState("post");
  const [caption, setCaption] = useState("");
  const [address, setAddress] = useState("");
  const [doneId, setDoneId] = useState("");
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  const average = reaction.rating
    ? (post.rating * post.ratingCount + reaction.rating) / (post.ratingCount + 1)
    : post.rating;
  const url = () => {
    const params = new URLSearchParams({ post: post.id });
    if (mediaIndex != null) params.set("media", post.media[mediaIndex].id);
    // Rebuild the link from the selected sample. Keep local paths and preview URLs private.
    const route = "#/feed/" + post.shareCategory + "?" + params;
    const {protocol, host, origin} = window.location;
    const base = protocol === "https:" && host === "bounty.autohdr.com"
      ? origin + "/designer-kit/index.html"
      : "index.html";
    return base + route;
  };
  // "Share the whole shoot" — the brief's three share types are a single
  // photo, a single video, or an entire listing. Posts that belong to a
  // shoot can expand to every asset published under the same shootId; the
  // shoot-category post already carries them all, so prefer it and fall
  // back to unioning sibling posts.
  const shootMedia = (() => {
    if (!post.shootId || !feedPosts?.length) return null;
    const siblings = feedPosts.filter((p) => p.shootId === post.shootId);
    if (!siblings.length) return null;
    const whole = siblings.find((p) => p.category === "shoot")?.media;
    const pool = whole?.length ? whole : siblings.flatMap((p) => p.media || []);
    const seen = new Set();
    const deduped = pool.filter((m) => m?.id && !seen.has(m.id) && seen.add(m.id));
    return deduped.length > post.media.length ? deduped : null;
  })();
  const sharedMedia =
    shareScope === "shoot" && shootMedia ? shootMedia : post.media;
  const sharedCategory =
    shareScope === "shoot" && shootMedia ? "shoot" : post.shareCategory || "shoot";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopied(true);
      return true;
    } catch {
      setMessage("Select the link above and copy it manually.");
      return false;
    }
  };
  return (
    <div className={s.actions}>
      <div className={s.socialButtons}>
        <button
          type="button"
          aria-label={reaction.liked ? "Unlike photoshoot" : "Like photoshoot"}
          aria-pressed={Boolean(reaction.liked)}
          onClick={() => updateFeedReaction(post.id, { liked: !reaction.liked })}
          className={reaction.liked ? s.liked : ""}
        >
          <HeartIcon filled={Boolean(reaction.liked)} />
          <span>{post.likes + Number(Boolean(reaction.liked))}</span>
        </button>
        <button
          type="button"
          aria-label="Share photoshoot"
          onClick={() => {
            setCaption(post.title || "");
            setAddress(post.address || "");
            setShareScope("post");
            setComposerPhase("compose");
            setDoneId("");
            setShareOpen(true);
          }}
        >
          <ShareIcon />
          <span>Share</span>
        </button>
        <button
          type="button"
          aria-label={"Comments — " + thread.count}
          onClick={() => {
            setCommentText("");
            setCommentsOpen(true);
          }}
        >
          <CommentIcon />
          <span>{thread.count || "Comment"}</span>
        </button>
        <button
          type="button"
          aria-label={postSaved ? "Remove from My Library" : "Save to My Library"}
          aria-pressed={postSaved}
          className={postSaved ? "kit-feed-bookmark kit-feed-bookmark-on" : "kit-feed-bookmark"}
          onClick={() =>
            toggleSavedPost({
              id: post.id,
              title: post.title,
              creatorName: post.creatorName,
              avatar: post.avatar,
              address: post.address,
              thumb: post.media[mediaIndex ?? 0]?.src,
              href:
                "#/feed/" +
                post.shareCategory +
                "?post=" +
                encodeURIComponent(post.id),
            })
          }
        >
          <svg viewBox="0 0 24 24" fill={postSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
          <span>{postSaved ? "Saved" : "Save"}</span>
        </button>
      </div>
      <fieldset className={s.rating} aria-label="Rate this photoshoot">
        <div>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              aria-label={`Rate ${star} out of 5`}
              aria-pressed={reaction.rating === star}
              className={(reaction.rating ?? 0) >= star ? s.ratedStar : ""}
              onClick={() => updateFeedReaction(post.id, { rating: star })}
            >
              ★
            </button>
          ))}
        </div>
        <span>
          {average ? average.toFixed(1) : "No ratings"}
          {reaction.rating ? " · Saved" : ""}
        </span>
      </fieldset>
      {shareOpen && (
        <Modal
          open
          onClose={() => setShareOpen(false)}
          className="w-[min(420px,94vw)]"
          contentClassName="gap-3 p-6 text-white"
        >
          {composerPhase === "done" ? (
            <div className="kit-feed-published" role="status">
              <span className="kit-feed-published-check" aria-hidden="true">✓</span>
              <h2>You're live</h2>
              <p>Your post is at the top of the feed, tagged to its address.</p>
              <div className="kit-feed-published-actions">
                <Button
                  variant="glass"
                  onClick={() => {
                    setShareOpen(false);
                    location.hash =
                      "#/feed/" +
                      (sharedCategory || "shoot") +
                      "?post=" +
                      encodeURIComponent(doneId);
                  }}
                >
                  View in feed
                </Button>
                <Button variant="dark" onClick={() => setShareOpen(false)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className={s.filterHeading}>
                <h2>Share photoshoot</h2>
                <Button
                  variant="glass"
                  size="icon"
                  aria-label="Close sharing"
                  onClick={() => setShareOpen(false)}
                >
                  ×
                </Button>
              </div>
              {shootMedia && (
                <div className="kit-feed-scope" role="radiogroup" aria-label="What to share">
                  {[
                    { value: "post", label: "This " + (post.media[mediaIndex ?? 0]?.video ? "video" : "photo") },
                    { value: "shoot", label: "Entire shoot · " + shootMedia.length + " assets" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={shareScope === option.value}
                      className={
                        shareScope === option.value
                          ? "kit-feed-scope-opt kit-feed-scope-on"
                          : "kit-feed-scope-opt"
                      }
                      onClick={() => setShareScope(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="kit-feed-compose-preview">
                {(() => {
                  const media = sharedMedia[mediaIndex ?? 0] || sharedMedia[0];
                  return media?.src ? (
                    <img src={media.poster ?? media.src} alt="" />
                  ) : (
                    <span aria-hidden="true">▶</span>
                  );
                })()}
                <span className="kit-feed-compose-tool">
                  {shareScope === "shoot" && shootMedia
                    ? "Entire shoot · " + shootMedia.length + " assets"
                    : "Made with " +
                      (post.media[mediaIndex ?? 0]?.assetName || "this tool")}
                </span>
              </div>
              <label className="kit-feed-field">
                <span>Caption</span>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(event) => setCaption(event.target.value)}
                  placeholder="Tell photographers what you shot"
                />
              </label>
              <label className="kit-feed-field">
                <span>Property address</span>
                <input
                  type="text"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Street, neighborhood or city"
                />
              </label>
              <p className="kit-feed-compose-note">
                Posting is simulated — the post stays in this browser and never
                uploads your photos.
              </p>
              <div className="kit-feed-compose-actions">
                <Button variant="glass" onClick={copy}>
                  {copied ? "Link copied" : "Copy link"}
                </Button>
                <Button
                  variant="dark"
                  disabled={composerPhase === "posting"}
                  onClick={() => {
                    setComposerPhase("posting");
                    // Simulated publish delay so the "Posting…" state reads
                    // like a real share sheet before the post goes live.
                    setTimeout(() => {
                      const entry = publishPost({
                        feedCategory: sharedCategory,
                        caption,
                        address,
                        toolName:
                          shareScope === "shoot" && shootMedia
                            ? ""
                            : post.media[mediaIndex ?? 0]?.assetName || "",
                        media: sharedMedia,
                      });
                      setDoneId(entry.id);
                      setComposerPhase("done");
                    }, 900);
                  }}
                >
                  {composerPhase === "posting" ? "Posting…" : "Post to feed"}
                </Button>
              </div>
              {message && (
                <p role="status" className="text-xs text-white/60">
                  {message}
                </p>
              )}
            </>
          )}
        </Modal>
      )}
      {commentsOpen && (
        <Modal
          open
          onClose={() => setCommentsOpen(false)}
          className="w-[min(440px,94vw)]"
          contentClassName="gap-3 p-6 text-white"
        >
          <div className={s.filterHeading}>
            <h2>Comments</h2>
            <Button
              variant="glass"
              size="icon"
              aria-label="Close comments"
              onClick={() => setCommentsOpen(false)}
            >
              ×
            </Button>
          </div>
          <ul className="kit-feed-comments">
            {thread.all.length === 0 && (
              <li className="kit-feed-comments-empty">
                No comments yet — start the conversation.
              </li>
            )}
            {thread.all.map((comment) => (
              <li key={comment.id} className="kit-feed-comment">
                <span className="kit-feed-comment-avatar" aria-hidden="true">
                  {comment.author === "You" ? "Y" : comment.author.slice(0, 1)}
                </span>
                <div>
                  <p className="kit-feed-comment-head">
                    <strong>{comment.author}</strong>
                    {comment.seeded && <em>· sample</em>}
                  </p>
                  <p>{comment.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <form
            className="kit-feed-comment-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!commentText.trim()) return;
              addComment(post.id, commentText);
              setCommentText("");
            }}
          >
            <input
              type="text"
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
              placeholder="Add a comment — stays in this browser"
              aria-label="Add a comment"
            />
            <Button variant="dark" size="sm" type="submit" disabled={!commentText.trim()}>
              Post
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function FullViewer({ post, feedPosts, initialIndex, onClose, onCreator, onAddress }) {
  const [index, setIndex] = useState(Math.max(0, Math.min(post.media.length - 1, initialIndex)));
  const filmstrip = useRef(null);
  useEffect(() => {
    const keydown = (event) => {
      if (
        event.defaultPrevented ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((current) =>
          Math.max(
            0,
            Math.min(post.media.length - 1, current + (event.key === "ArrowRight" ? 1 : -1)),
          ),
        );
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [post.media.length]);
  useEffect(() => {
    const strip = filmstrip.current;
    const selected = strip?.querySelector('[aria-pressed="true"]');
    if (strip && selected)
      strip.scrollTo({
        left:
          selected.offsetLeft - strip.offsetLeft - (strip.clientWidth - selected.clientWidth) / 2,
        behavior: "auto",
      });
  }, [index]);
  const media = post.media[index];
  return (
    <>
      <div className={s.viewerHeader}>
        <Button variant="glass" size="sm" onClick={onClose}>
          ‹ Back to photoshoot
        </Button>
        <span>
          {index + 1} / {post.media.length}
        </span>
        <Button variant="glass" size="icon" aria-label="Close viewer" onClick={onClose}>
          ×
        </Button>
      </div>
      <div className={s.viewerMedia}>
        <FeedMediaView key={media.id} media={media} active />
        {post.media.length > 1 && (
          <>
            <Button
              variant="glass"
              size="icon"
              className={`${s.pageArrow} ${s.previous}`}
              disabled={index === 0}
              aria-label="Previous asset"
              onClick={() => setIndex((current) => Math.max(0, current - 1))}
            >
              ‹
            </Button>
            <Button
              variant="glass"
              size="icon"
              className={`${s.pageArrow} ${s.next}`}
              disabled={index === post.media.length - 1}
              aria-label="Next asset"
              onClick={() => setIndex((current) => Math.min(post.media.length - 1, current + 1))}
            >
              ›
            </Button>
          </>
        )}
      </div>
      <div className={s.viewerFooter}>
        <FeedIdentity post={post} mediaIndex={index} onCreator={onCreator} onAddress={onAddress} />
        <FeedActions post={post} feedPosts={feedPosts} mediaIndex={index} />
      </div>
      <nav ref={filmstrip} className={s.filmstrip} aria-label="Photoshoot filmstrip">
        {post.media.map((item, itemIndex) => (
          <button
            type="button"
            key={item.id}
            aria-label={`View asset ${itemIndex + 1}: ${item.assetName}`}
            aria-pressed={index === itemIndex}
            className={index === itemIndex ? s.selectedThumb : ""}
            onClick={() => setIndex(itemIndex)}
          >
            {item.other ? (
              <span>{item.assetName}</span>
            ) : (
              <>
                <img src={item.poster ?? item.src} alt={item.assetName} loading="lazy" />
              </>
            )}
          </button>
        ))}
      </nav>
    </>
  );
}
function FilterIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M3 7h5m4 0h9M3 17h9m4 0h5" />
      <circle cx="10" cy="7" r="2" />
      <circle cx="14" cy="17" r="2" />
    </svg>
  );
}
function HeartIcon({ filled }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  );
}
function TrophyIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5H4.5a1.5 1.5 0 0 0 0 3H8m8-3h3.5a1.5 1.5 0 0 1 0 3H16" />
      <path d="M12 13v3m-3.5 4h7l-.6-3h-5.8l-.6 3Z" />
    </svg>
  );
}
function CommentIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
    </svg>
  );
}
function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="m21 3-7 18-4-8-8-4 19-6Zm0 0L10 13" />
    </svg>
  );
}
export { Feed as default };
