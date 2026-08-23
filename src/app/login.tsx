import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { useNavigation } from "@react-navigation/native";

import { BASE_URL } from "~/client/utils";
import { StackHeader } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { useAuthActions } from "~/store/auth";

const LOGIN_URL = new URL("/login", BASE_URL);

export default function LoginScreen() {
  const navigation = useNavigation<RootStackScreenProps<"Login">["navigation"]>();

  const { login } = useAuthActions();

  const $webview = useRef<WebView>(null);

  const [title, setTitle] = useState(LOGIN_URL.toString());

  useEffect(() => {
    // not using `useSetNavigationOptions` here because `useLayoutEffect`
    // won't work in stack modal screens for some reason
    navigation.setOptions({
      header: () => (
        <StackHeader className="border-b-accent border-b-4 px-2 pt-2">
          <StackHeader.Content>
            <StackHeader.LeftGroup>
              <StackHeader.BackButton pop={true} />
            </StackHeader.LeftGroup>
            <StackHeader.Title centered={true} className="text-base">
              {title}
            </StackHeader.Title>
          </StackHeader.Content>
        </StackHeader>
      ),
    });
  }, [navigation, title]);

  const handleNavigationStateChange = async (event: WebViewNavigation) => {
    if (["formsubmit", "formresubmit"].includes(event.navigationType)) {
      if (event.url === BASE_URL.toString()) {
        login().then(() => navigation.goBack());
        return $webview.current?.stopLoading();
      }
    }
    if (event.url !== LOGIN_URL.toString()) {
      $webview.current?.stopLoading();
      return Alert.alert(
        "Not Allowed",
        "This window only supports login. For other actions, please use the web browser.",
      );
    }
    setTitle(event.url);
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
      onHttpError={() => Alert.alert("HTTP Error", "An error occurred while loading the page.")}
    />
  );
}
