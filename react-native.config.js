module.exports = {
  dependencies: {
    // minus builds (e.g. F-Droid) must not link RevenueCat, which pulls in Google Play Billing and Play Services
    ...(!!process.env.HECTOR_MINUS && {
      "react-native-purchases": { platforms: { android: null } },
    }),
  },
};
