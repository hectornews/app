import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";

import { StackHeader } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { useAuthActions, useUser } from "~/store/auth";
import { BASE_URL } from "~/utils";

const LOGIN_URL = new URL("/login", BASE_URL);

export default function LoginScreen({ navigation }: RootStackScreenProps<"Login">) {
  const user = useUser();
  const { login } = useAuthActions();

  const $webview = useRef<WebView>(null);

  const [title, setTitle] = useState(LOGIN_URL.toString());

  useEffect(() => {
    // not using `useSetNavigationOptions` here because `useLayoutEffect`
    // won't work in stack modal screens for some reason
    navigation.setOptions({
      header: () => (
        <StackHeader className="border-b-accent ios:pt-2 android:pt-safe-offset-2 border-b-4">
          <StackHeader.Content>
            <StackHeader.LeftGroup>
              <StackHeader.BackButton pop={true} />
            </StackHeader.LeftGroup>
            <StackHeader.Title centered={true} numberOfLines={1} className="mx-12 text-base">
              {title}
            </StackHeader.Title>
          </StackHeader.Content>
        </StackHeader>
      ),
    });
  }, [login, navigation, title]);

  useEffect(() => {
    if (user) navigation.pop();
  }, [navigation, user]);

  const handleNavigationStateChange = (event: WebViewNavigation) => {
    console.debug("[login]", event);
    setTitle(event.url);
    login(); // trigger cookie extraction
  };

  const handleShouldStartLoadWithRequest = (event: WebViewNavigation) => {
    if (event.url.startsWith(BASE_URL.toString())) return true;
    Alert.alert("Disallowed Navigation", "Navigation to external sites is not allowed.");
  };

  return (
    /* @ts-expect-error - WebView is not typed correctly */
    <WebView
      ref={$webview}
      style={{ flex: 1 }}
      startInLoadingState={true}
      sharedCookiesEnabled={false}
      source={{ uri: LOGIN_URL.toString() }}
      onNavigationStateChange={handleNavigationStateChange}
      onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
      onHttpError={() => Alert.alert("HTTP Error", "An error occurred while loading the page.")}
    />
  );
}
