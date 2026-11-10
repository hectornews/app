import { useEffect, useState } from "react";
import { Alert, Platform, Text, View } from "react-native";
import Purchases, { type PurchasesStoreProduct } from "react-native-purchases";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { Image } from "expo-image";
import { PlusIcon } from "lucide-react-native";

import { Spinner, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { usePlus } from "~/store/plus";
import { useColorVariables } from "~/utils";

export default function PaywallScreen({ navigation }: RootStackScreenProps<"Paywall">) {
  const plus = usePlus();
  const colors = useColorVariables();
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [product, setProduct] = useState<PurchasesStoreProduct | null>(null);

  useFocusEffect(() => {
    (async () => {
      const pid = Platform.select({
        ios: process.env.EXPO_PUBLIC_PRODUCT_PLUS_MONTHLY_IOS_ID,
        android: process.env.EXPO_PUBLIC_PRODUCT_PLUS_MONTHLY_ANDROID_ID,
      });
      const products = await Purchases.getProducts([pid!]);
      if (products.length === 1) setProduct(products[0]);
    })();
  });

  const handlePurchase = async () => {
    if (!product) return;
    setPurchasing(true);
    await Purchases.purchaseStoreProduct(product)
      .catch((error) => Alert.alert("Purchase Failed", String(error)))
      .finally(() => setPurchasing(false));
  };

  const handleRestore = async () => {
    setRestoring(true);
    await Purchases.restorePurchases()
      .catch((error) => Alert.alert("Restore Failed", String(error)))
      .finally(() => setRestoring(false));
  };

  useEffect(() => {
    if (!plus) return;
    setTimeout(() => navigation.pop(), 250);
    Alert.alert("Thank you for your support!\nEnjoy Hector Plus!");
  }, [navigation, plus]);

  usePreventRemove(purchasing, () => {});

  if (!product) {
    return (
      <View className="h-40 flex-1 items-center justify-center">
        <Spinner />
      </View>
    );
  }
  return (
    <View className="flex-1 items-center p-8">
      <View className="flex-row items-center">
        <Image source={require("@/logo.png")} style={{ width: 48, height: 48 }} />
        <PlusIcon size={20} color={colors.accent} strokeWidth={6} />
      </View>
      <Text className="text-accent mt-4 text-center text-4xl font-bold">Hector Plus</Text>
      <View className="my-6 gap-1.5">
        <View className="gap-1.5">
          {["🤖  AI-generated discussion summaries"].map((line) => (
            <Text key={line} className="text-on-surface-primary text-lg font-medium">
              {line}
            </Text>
          ))}
        </View>
        <View className="gap-1.5 opacity-50">
          {["🔔  Push notifications for new replies", "📰  Personalized story feed"].map((line) => (
            <Text key={line} className="text-on-surface-primary text-lg font-medium">
              {line}
            </Text>
          ))}
        </View>
      </View>
      {purchasing || restoring ? (
        <View className="flex-row items-center gap-2">
          <Spinner />
          <Text className="text-on-surface-ghost text-center text-base font-medium">
            {purchasing && "Purchasing..."}
            {restoring && "Restoring..."}
          </Text>
        </View>
      ) : (
        <View className="w-full gap-2.5">
          <Text className="text-on-surface-secondary text-center text-sm font-medium">
            Billed monthly. Cancel anytime.
          </Text>
          <Touchable
            activeScale={1.05}
            defaultScale={1}
            onPress={handlePurchase}
            className={cn(
              "w-full rounded-3xl py-3",
              Platform.OS === "ios" && "from-accent bg-linear-30 to-rose-500/75",
              Platform.OS === "android" && "bg-amber-500/90",
            )}>
            <Text className="text-center text-lg font-bold text-white">
              Upgrade for {product.priceString}/month
            </Text>
          </Touchable>
          <Touchable activeOpacity={0.5} onPress={handleRestore} className="mt-2">
            <Text className="text-on-surface-secondary text-center text-base font-bold">
              Restore Purchase
            </Text>
          </Touchable>
        </View>
      )}
    </View>
  );
}
