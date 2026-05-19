module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      "babel-plugin-react-compiler", // make `React.meomo` work
      "react-native-worklets/plugin", // make react-native-reanimated more performant
    ],
  };
};
