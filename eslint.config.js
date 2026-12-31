const expo = require("eslint-config-expo/flat");

// Só fazem sentido com o React Compiler, que o app não usa, e acusam toda animação do Reanimated.
const compilerRules = ["globals", "immutability", "purity", "refs", "set-state-in-effect"];

module.exports = [
  ...expo,
  { ignores: ["dist/**", "dist-demo/**", "docs/**", ".expo/**"] },
  {
    rules: {
      ...Object.fromEntries(compilerRules.map((rule) => [`react-hooks/${rule}`, "off"])),
      "react-hooks/exhaustive-deps": "error",
      "import/namespace": "off",
    },
  },
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "error", "@typescript-eslint/no-unused-vars": "error", "@typescript-eslint/no-require-imports": "off" },
  },
];
