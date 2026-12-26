process.env.EXPO_PUBLIC_API_URL = "http://api.test";

module.exports = {
  preset: "jest-expo",
  resolver: "react-native-reanimated/jest/resolver.js",
  setupFilesAfterEnv: ["<rootDir>/test-utils/jest.setup.ts"],
  testPathIgnorePatterns: ["/node_modules/"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|lucide-react-native|react-native-svg|react-native-reanimated|react-native-worklets)",
  ],
};
