import { useMemo, useRef, useState } from "react";
import { Alert, Keyboard, Platform, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePreventRemove } from "@react-navigation/native";
import { ChevronDownIcon, LinkIcon } from "lucide-react-native";
import * as z from "zod";

import { DuplicateSubmissionError, type StorySubmission } from "~/client/models";
import { IconActionButton, Spinner, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { useSubmitMutation } from "~/query/client";
import {
  isIOS26Above,
  useColorVariables,
  useIsKeyboardVisible,
  useOpenItem,
  useOpenLink,
} from "~/utils";

const HN_GUIDELINES_URL = new URL("https://news.ycombinator.com/newsguidelines.html");

// HN rejects submissions with titles longer than this
const TITLE_MAX_LENGTH = 80;

const zlink = z.url({ protocol: /^https?$/ });

export default function SubmitSheet({ navigation }: RootStackScreenProps<"Submit">) {
  const openLink = useOpenLink();
  const openItem = useOpenItem();

  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [text, setText] = useState("");
  // `isPending` only updates after a re-render, so guard against rapid repeated taps
  const $inflight = useRef(false);

  const { mutate: submit, isPending: submitting } = useSubmitMutation();

  const submission = useMemo(
    () =>
      ({
        title: title.trim(),
        url: link.trim(),
        text: text.trim(),
      }) satisfies StorySubmission,
    [title, link, text],
  );
  const submittable = !!submission.title && !submitting;
  const edited = !!(submission.title || submission.text || submission.url);

  const clearDraft = () => {
    setTitle("");
    setLink("");
    setText("");
  };

  const handleSubmit = () => {
    if ($inflight.current) return;
    if (submission.url && !zlink.safeParse(submission.url).success) {
      return Alert.alert(
        "Invalid Link",
        "Please enter a valid URL starting with http:// or https:// for the link.",
      );
    }
    $inflight.current = true;
    submit(submission, {
      onSuccess: () => {
        setTimeout(() => navigation.pop(), 250);
        clearDraft();
        Alert.alert("Submit Success", "Your post has been submitted successfully.");
      },
      onError: (error) => {
        if (error instanceof DuplicateSubmissionError) {
          // the draft must be cleared first otherwise the sheet refuses to be dismissed
          setTimeout(() => openItem({ id: error.id }), 250);
          return clearDraft();
        }
        Alert.alert("Submit Failed", error.message);
      },
      onSettled: () => ($inflight.current = false),
    });
  };

  usePreventRemove(edited || submitting, ({ data }) => {
    if (!submitting) {
      Alert.alert("Discard Post?", "Your drafted post will be lost if you dismiss this screen.", [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => navigation.dispatch(data.action),
        },
      ]);
    }
  });

  const colors = useColorVariables();
  const insets = useSafeAreaInsets();
  const isKeyboardVisible = useIsKeyboardVisible();
  const [footerHeight, setFooterHeight] = useState(0);

  return (
    <View
      className={cn("relative flex-1", isIOS26Above() ? "px-6 pt-8" : "ios:pt-6 android:pt-4 px-4")}
      style={{
        paddingBottom:
          Platform.OS === "ios" && isKeyboardVisible ? -insets.bottom + footerHeight : footerHeight,
      }}>
      <View className={cn("grow gap-2.5", isIOS26Above() ? "pb-4" : "pb-2")}>
        <TextInput
          autoFocus={true}
          autoComplete="off"
          autoCapitalize="words"
          autoCorrect={true}
          readOnly={submitting}
          editable={!submitting}
          inputMode="text"
          keyboardType="default"
          clearButtonMode="never"
          maxLength={TITLE_MAX_LENGTH}
          placeholder="Title Goes Here"
          selectTextOnFocus={true}
          selectionColor={colors.accent}
          placeholderTextColor={colors.ghostOnSurface}
          lineBreakModeIOS="char"
          lineBreakStrategyIOS="none"
          className="text-on-surface-primary font-display ios:text-2xl/0 android:text-2xl w-full"
          value={title}
          onChangeText={setTitle}
        />
        <View className="relative flex-row items-center">
          <View className="absolute left-2 z-10">
            <LinkIcon size={18} color={colors.ghostOnSurface} />
          </View>
          <TextInput
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect={false}
            readOnly={submitting}
            editable={!submitting}
            inputMode="url"
            keyboardType="url"
            clearButtonMode="always"
            placeholder="Link — leave blank for AskHN"
            selectTextOnFocus={true}
            selectionColor={colors.accent}
            placeholderTextColor={colors.ghostOnSurface}
            className="text-on-surface-primary bg-surface-secondary ios:text-base/0 android:text-sm ios:rounded-lg android:rounded-md w-full py-1.5 pl-8"
            value={link}
            onChangeText={setLink}
          />
        </View>
        <TextInput
          autoComplete="off"
          autoCapitalize="sentences"
          autoCorrect={true}
          readOnly={submitting}
          editable={!submitting}
          multiline={true}
          inputMode="text"
          keyboardType="default"
          clearButtonMode="never"
          textAlignVertical="top" // android only
          placeholder="Text — optional for AskHN & ShowHN"
          selectionColor={colors.accent}
          placeholderTextColor={colors.ghostOnSurface}
          className={cn(
            "text-on-surface-primary bg-surface-secondary ios:text-base/0 android:text-base ios:rounded-xl android:rounded-lg p-2.5",
            "max-h-64 min-h-24",
          )}
          value={text}
          onChangeText={setText}
        />
      </View>
      <View
        className={cn(
          "border-t-outline border-t-hairline absolute inset-x-0",
          Platform.OS === "android" && "pb-safe",
        )}
        style={{ bottom: Platform.OS === "ios" && isKeyboardVisible ? -insets.bottom : 0 }}
        onLayout={({ nativeEvent: { layout } }) => setFooterHeight(layout.height)}>
        <View
          className={cn(
            "grow flex-row items-center justify-between gap-4 py-2",
            isIOS26Above() ? "px-6" : "px-4",
          )}>
          <Text className="text-on-surface-ghost shrink text-xs font-medium">
            {"By submitting, you agree to the "}
            <Text onPress={() => openLink(HN_GUIDELINES_URL)} className="text-blue-500">
              Hacker News Guidelines
            </Text>
            {"."}
          </Text>
          <View className="h-10 w-22 items-end justify-center">
            {isKeyboardVisible ? (
              <IconActionButton
                Icon={ChevronDownIcon}
                size={24}
                onPress={() => Keyboard.dismiss()}
              />
            ) : (
              <Touchable
                activeOpacity={0.75}
                defaultOpacity={1}
                disabled={!submittable}
                className={cn(
                  "bg-accent size-full items-center justify-center rounded-full",
                  !submittable && "bg-surface-secondary",
                )}
                onPress={handleSubmit}>
                {submitting ? (
                  <Spinner />
                ) : (
                  <Text
                    className={cn(
                      "text-sm font-medium",
                      submittable ? "text-white" : "text-on-surface-ghost",
                    )}>
                    Submit
                  </Text>
                )}
              </Touchable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}
