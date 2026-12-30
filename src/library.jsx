import { useSyncExternalStore } from "react";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { catalog } from "./fixtures";
import { SideNav } from "./side-nav";
import { catalogAsset } from "@/shared/models/components/catalog-results";
import { CatalogModelCard } from "@/shared/models/components/CatalogModelCard";
import { modelCardAppearance } from "@/shared/listing/components/model-card-appearance";
import {
  readLibrary,
  subscribeLibrary,
  toggleSavedPost,
  toggleSavedTool,
} from "./library-data";
import "./library.css";

// "My Library" — the place a photographer's own things live: tools they
// saved, tools they recently opened, and feed posts they bookmarked. All
// state is local (library-data.js); cards reuse the marketplace components
// so a saved tool looks and links exactly like it does in the catalog.

function displayFor(id) {
  const index = catalog.findIndex((asset) => asset.id === id);
  return index >= 0 ? catalogAsset(catalog[index]) : null;
}

function ToolCard({ id, removable, hasDraft, onRemove }) {
  const asset = displayFor(id);
  if (!asset) return null;
  return (
    <div className="kit-lib-card" data-asset-id={asset.id}>
      <CatalogModelCard asset={asset} compact />
      {hasDraft && (
        <span className="kit-lib-draft" title="Your shoot inputs are saved — reopening this tool restores them">
          Shoot saved
        </span>
      )}
      {removable && (
        <button
          type="button"
          className="kit-lib-unsave"
          aria-label={"Remove " + asset.title + " from library"}
          onClick={onRemove}
        >
          ×
        </button>
      )}
    </div>
  );
}

function PostCard({ post, onRemove }) {
  return (
    <div className="kit-lib-post">
      <a className="kit-lib-post-media" href={post.href} aria-label={post.title}>
        {post.thumb ? <img src={post.thumb} alt="" loading="lazy" /> : <span className="kit-lib-post-fallback">▶</span>}
      </a>
      <div className="kit-lib-post-body">
        <a className="kit-lib-post-title" href={post.href}>{post.title}</a>
        <span className="kit-lib-post-creator">{post.creatorName}</span>
        {post.address && <span className="kit-lib-post-address">{post.address}</span>}
        <button
          type="button"
          className="kit-lib-unsave kit-lib-unsave-inline"
          onClick={onRemove}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function Section({ title, hint, count, empty, children }) {
  return (
    <section className="kit-lib-section" aria-label={title}>
      <header className="kit-lib-section-head">
        <h2>{title}</h2>
        {hint && <p>{hint}</p>}
      </header>
      {count ? children : (
        <div className="kit-lib-empty">
          <p>{empty}</p>
        </div>
      )}
    </section>
  );
}

export default function Library() {
  const library = useSyncExternalStore(subscribeLibrary, readLibrary, readLibrary);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const savedTools = Object.values(library.savedTools).sort((a, b) => b.at - a.at);
  const recents = library.recents;
  const savedPosts = Object.values(library.savedPosts).sort((a, b) => b.at - a.at);
  const toolGrid = (items, removable) => items.length ? (
    <div className={modelCardAppearance.grid + " kit-lib-grid"}>
      {items.map((item) => (
        <ToolCard
          key={item.id}
          id={item.id}
          removable={removable}
          hasDraft={Boolean(library.drafts?.[item.id])}
          onRemove={removable ? () => toggleSavedTool({ id: item.id, title: item.title }, item.tab) : undefined}
        />
      ))}
    </div>
  ) : null;
  const body = <>
      <header className="kit-lib-head">
        <h1>My Library</h1>
        <p>Tools you saved, places you've been, and posts you bookmarked — kept in this browser.</p>
      </header>
      <Section
        title="Saved tools"
        hint="Presets, templates and models you bookmarked"
        count={savedTools.length}
        empty="Nothing saved yet. Open any tool and hit Save to keep it here."
      >
        {toolGrid(savedTools, true)}
      </Section>
      <Section
        title="Recently viewed"
        hint="The last tools you opened"
        count={recents.length}
        empty="No recently viewed tools yet."
      >
        {toolGrid(recents, false)}
      </Section>
      <Section
        title="Saved posts"
        hint="Feed posts you bookmarked"
        count={savedPosts.length}
        empty="No saved posts yet. Hit the bookmark on any feed post to keep it here."
      >
        {savedPosts.length ? (
          <div className="kit-lib-posts">
            {savedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onRemove={() => toggleSavedPost({ id: post.id, title: post.title })}
              />
            ))}
          </div>
        ) : null}
      </Section>
      <nav className="kit-lib-links" aria-label="Browse more">
        <a href="#/photo-models">Browse models</a>
        <a href="#/video-presets">Browse video presets</a>
        <a href="#/feed/shoot">Open the live feed</a>
      </nav>
    </>;
  // The same side rail the marketplace uses, so navigation never disappears
  // when the user moves between catalog and their own library.
  return (
    <main className="kit-library">
      {isMobile ? body : (
        <div className="kit-side-layout">
          <SideNav onPick={(id) => { location.hash = "#/" + id; }} />
          <div className="kit-side-main kit-lib-body">{body}</div>
        </div>
      )}
    </main>
  );
}
