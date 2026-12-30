// The three views share one static entry point, including in a downloaded kit.
(() => {
  // Direct opens land on New Upload — the hero/upload page is the front door,
  // not a catalog tab.
  if (!location.hash && !location.search) history.replaceState(null, "", "#/upload");
  function view() {
    const hash = location.hash.split("?")[0];
    if (/^#\/feed(?:\/|$)/.test(hash) || /^#\/(photo|video)-presets\/example-/.test(hash)) return "community";
    if (/^#\/video-templates\/vice-city(?:\/|$)/.test(hash) ||
        (new URLSearchParams(location.search).has("sample") && hash.split("/").length >= 3)) return "sample";
    return "editor";
  }
  const current = view();
  // A return from a feed example must not route the next editor card to the sample renderer.
  const url = new URL(location.href);
  if (current !== "sample" && url.searchParams.has("sample")) {
    url.searchParams.delete("sample");
    url.searchParams.delete("example");
    history.replaceState(history.state, "", url);
  }
  window.addEventListener("hashchange", () => {
    if (view() !== current) location.reload();
  });
  const template = document.getElementById("sample");
  if (current === "sample") {
    document.body.className = "";
    document.body.append(template.content);
  }
  template.remove();
  window.KIT = {};
  const styles = current === "sample" ? ["styles.css"] : ["editor-base.css", current + ".css"];
  for (const file of styles) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = file;
    document.head.append(link);
  }
  const scripts = current === "editor" ? ["editor.js"] :
    ["data.js", "examples.js", current === "sample" ? "app.js" : "community.js"];
  for (const file of scripts) {
    const script = document.createElement("script");
    script.async = false;
    script.src = file;
    document.head.append(script);
  }
})();
