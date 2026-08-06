import { Platform } from "react-native";
import Purchases, { type CustomerInfo } from "react-native-purchases";
import { atom, useAtomValue } from "jotai";

const $_plus = atom(false);

$_plus.onMount = (set) => {
  if (process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY) {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.WARN);
    if (Platform.OS === "ios") {
      Purchases.configure({ apiKey: process.env.EXPO_PUBLIC_REVCAT_IOS_API_KEY });
    }
    Purchases.getAppUserID().then(console.log); // DEBUG

    const _set = (info: CustomerInfo) => {
      set(info.entitlements.active["plus"] !== undefined);
    };
    Purchases.getCustomerInfo().then(_set);
    Purchases.addCustomerInfoUpdateListener(_set);
    return () => Purchases.removeCustomerInfoUpdateListener(_set);
  }
};

// export a read-only atom of the internal atom
export const $plus = atom((get) => get($_plus));

export const usePlus = () => useAtomValue($plus);
