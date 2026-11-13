const { defineConfig, globalIgnores } = require("eslint/config");
const configExpo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  configExpo,
  {
    rules: {
      "import/no-named-as-default-member": "off",
      "react/jsx-uses-react": "off",
      "react/react-in-jsx-scope": "off",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-redeclare": "off",
      "@typescript-eslint/consistent-type-imports": "warn",
    },
  },
  globalIgnores([".expo", "ios", "android", "src/uniwind-types.d.ts"]),
]);
