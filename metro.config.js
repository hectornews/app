const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const config = getDefaultConfig(__dirname);

// minus builds resolve `*.minus.ts(x)` in place of their regular counterparts
if (process.env.HECTOR_MINUS) {
  config.resolver.sourceExts = ["minus.ts", "minus.tsx", ...config.resolver.sourceExts];
  config.cacheVersion = "minus";
}

module.exports = withUniwindConfig(config, {
  cssEntryFile: "./global.css",
  dtsFile: "./src/uniwind-types.d.ts",
});
