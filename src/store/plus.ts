import { Platform } from "react-native";
import Purchases, { type CustomerInfo } from "react-native-purchases";
import { atom } from "jotai";

import { store } from "./store";

const $_plus = atom(false);
export const $plus = atom((get) => get($_plus));

const callbackSetPlus = (info: CustomerInfo) => {
  const entitled = info.entitlements.active["plus"] !== undefined;
  store.set($_plus, entitled);
};

if (process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY) {
  Purchases.setLogLevel(Purchases.LOG_LEVEL.WARN);
  if (Platform.OS === "ios") {
    Purchases.configure({ apiKey: process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY ?? "" });
  }
  Purchases.getAppUserID().then(console.log); // DEBUG

  Purchases.getCustomerInfo().then(callbackSetPlus);
  Purchases.addCustomerInfoUpdateListener(callbackSetPlus);
}
