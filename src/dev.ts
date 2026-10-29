import { registerDevMenuItems } from "expo-dev-client";

import store, { $offline } from "~/store";

export const registerSimulatedOffline = () => {
  const register = () => {
    registerDevMenuItems([
      {
        name: `${store.get($offline) ? "Disable" : "Enable"} simulated offline`,
        callback: () => store.set($offline, (value) => !value),
        shouldCollapse: true,
      },
    ]);
  };
  store.sub($offline, () => {
    console.debug(`[network] simulating ${store.get($offline) ? "offline" : "online"}`);
    register();
  });
  register();
};

registerSimulatedOffline();
