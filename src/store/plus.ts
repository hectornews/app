import { Platform } from "react-native";
import Purchases, { type CustomerInfo } from "react-native-purchases";
import { atom, useAtomValue } from "jotai";

export const PLUS_AVAILABLE = true;

const $_plus = atom(false);

$_plus.onMount = (set) => {
  if (
    process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY ||
    process.env.EXPO_PUBLIC_REVCAT_ANDROID_API_KEY
  ) {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.WARN);
    Purchases.configure({
      apiKey: Platform.select({
        ios: process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY,
        android: process.env.EXPO_PUBLIC_REVCAT_ANDROID_API_KEY,
      })!,
    });
    Purchases.getAppUserID().then((id) => console.debug(`[plus] ${id}`));
    const entitle = (info: CustomerInfo) => set(!!info.entitlements.active["plus"]);
    Purchases.getCustomerInfo().then(entitle);
    Purchases.addCustomerInfoUpdateListener(entitle);
    return () => Purchases.removeCustomerInfoUpdateListener(entitle);
  }
};

// export a read-only atom of the internal atom
export const $plus = atom((get) => get($_plus));

export const usePlus = () => useAtomValue($plus);
