/** @type {import("prettier").Config} */
module.exports = {
  tabWidth: 2,
  printWidth: 100,
  semi: true,
  singleQuote: false,
  bracketSameLine: true,
  trailingComma: "all",
  plugins: [
    require.resolve("@ianvs/prettier-plugin-sort-imports"),
    require.resolve("prettier-plugin-tailwindcss"), // must be at the end
  ],
  importOrder: [
    "^react",
    "^@(react|(.+)/react)",
    "^expo",
    "<THIRD_PARTY_MODULES>",
    "",
    "^~(.+)",
    "",
    "^[.]",
    "",
    "^#(.+)",
  ],
};
