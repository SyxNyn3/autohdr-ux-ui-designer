import { useEffect, useState } from "react";
import { ChevronRightIcon } from "@/shared/icons/ChevronRightIcon";
import { EDIT_LANDING_TABS } from "@/app/edit/_config/edit-landing";
import "./sidebar.css";

// One consistent stroke icon per destination so the collapsed rail still
// reads at a glance.
const SIDE_ICONS = {
  upload: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
  ),
  "photo-models": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>
  ),
  "video-templates": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"/></svg>
  ),
  "photo-presets": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 18 5-5 3 3 3.5-3.5 4 4"/></svg>
  ),
  "video-presets": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H4z"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>
  ),
  library: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>
  ),
};

const COLLAPSED_KEY = "autohdr-side-collapsed";

const FEED_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="4"/><path d="m10 8 5 4-5 4z" fill="currentColor" stroke="none"/></svg>
);
const DEAD_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>
);

// Destinations that exist in the product but not in this offline kit. They
// stay visible — a real nav shows where things live — but render disabled so
// nothing looks clickable that isn't.
const COMPANY_LINKS = ["Listings", "Automations", "Pricing", "API", "Knowledge", "Contact", "Support"];
const ACCOUNT_LINKS = ["Book a Demo", "Sign In"];

// Persistent rail shared by the marketplace landing and My Library: the five
// create destinations plus Library stay pinned while content scrolls, and the
// collapse state persists across visits.
export function SideNav({ selectedId, onPick }) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSED_KEY) === "1"; } catch { return false; }
  });
  // Tablet and phone: the rail becomes an off-canvas drawer behind a
  // left-edge tab, so every Studio destination stays one tap away no
  // matter how far the page is scrolled.
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = () => setMobileOpen(false);
    const key = (event) => {
      if (event.key === "Escape") close();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("hashchange", close);
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("hashchange", close);
      window.removeEventListener("keydown", key);
    };
  }, [mobileOpen]);
  // Immersive views (tool detail, live feed) are position:fixed shells, so
  // their CSS needs the rail width as a data attribute on <html>.
  useEffect(() => {
    document.documentElement.dataset.sideNav = collapsed ? "collapsed" : "open";
    return () => { delete document.documentElement.dataset.sideNav; };
  }, [collapsed]);
  const toggle = () =>
    setCollapsed((value) => {
      const next = !value;
      try { localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0"); } catch { /* session only */ }
      return next;
    });
  const item = (id, label, icon, href) => {
    const current = href ? location.hash.split("?")[0] === href : selectedId === id;
    const inner = (
      <>
        {icon}
        <span className="kit-side-label">{label}</span>
      </>
    );
    return href ? (
      <a key={id} className="kit-side-item" href={href} aria-current={current ? "page" : undefined} onClick={() => setMobileOpen(false)}>{inner}</a>
    ) : (
      <button key={id} type="button" className="kit-side-item" aria-current={current ? "page" : undefined} onClick={() => { setMobileOpen(false); onPick(id); }}>{inner}</button>
    );
  };
  return (
    <>
      <aside className="kit-side" data-collapsed={collapsed} data-open={mobileOpen} aria-label="Create destinations">
      <div className="kit-side-head">
        <span className="kit-side-title">Studio</span>
        <button
          type="button"
          className="kit-side-toggle"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          onClick={toggle}
        >
          <ChevronRightIcon />
        </button>
      </div>
      <nav>
        {EDIT_LANDING_TABS.map((tab) => item(tab.id, tab.label, SIDE_ICONS[tab.id], null))}
        {item("library", "My Library", SIDE_ICONS.library, "#/library")}
        <p className="kit-side-group">Explore</p>
        <a className="kit-side-item" href="#/feed/shoot" aria-current={location.hash.startsWith("#/feed") ? "page" : undefined} onClick={() => setMobileOpen(false)}>
          {FEED_ICON}
          <span className="kit-side-label">Live Feed</span>
        </a>
        <p className="kit-side-group">Company</p>
        {COMPANY_LINKS.map((label) => (
          <span key={label} className="kit-side-item kit-side-dead" aria-disabled="true">
            {DEAD_ICON}
            <span className="kit-side-label">{label}</span>
          </span>
        ))}
        <p className="kit-side-group">Account</p>
        {ACCOUNT_LINKS.map((label) => (
          <span key={label} className="kit-side-item kit-side-dead" aria-disabled="true">
            {DEAD_ICON}
            <span className="kit-side-label">{label}</span>
          </span>
        ))}
      </nav>
      </aside>
      {mobileOpen && <div className="kit-side-backdrop" onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <button
        type="button"
        className="kit-side-trigger"
        aria-expanded={mobileOpen}
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setMobileOpen((value) => !value)}
      >
        {mobileOpen ? (
          <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M5.8 5.8 12.2 12.2M5.8 12.2 12.2 5.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        )}
        <span className="kit-side-trigger-label">Menu</span>
      </button>
    </>
  );
}
