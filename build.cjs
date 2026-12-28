const path = require("node:path");
const esbuild = require("esbuild");

// The generated browser bundle works from a static host or by opening index.html.
esbuild.buildSync({
  absWorkingDir: __dirname,
  nodePaths: process.env.NODE_PATH?.split(path.delimiter) ?? [],
  entryPoints: {
    editor: "src/main.jsx",
    community: "src/community.jsx",
    examples: "src/examples.js",
  },
  outdir: ".",
  // Keep a single React instance even when using dependencies from a workspace.
  alias: {
    "@": path.join(__dirname, "src"),
    react: path.dirname(require.resolve("react/package.json")),
    "react-dom": path.dirname(require.resolve("react-dom/package.json")),
  },
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  jsx: "automatic",
  charset: "utf8",
  minify: true,
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
