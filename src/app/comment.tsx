import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Keyboard, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { useAtom } from "jotai";
import { RESET } from "jotai/utils";
import { ChevronDownIcon, XIcon } from "lucide-react-native";

import { useCommentMutation } from "~/client/hooks";
import type { CommentSubmission } from "~/client/models";
import { IconActionButton, Spinner, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { $comment } from "~/store";
import { useColorVariables, useIsKeyboardVisible, useOpenLink } from "~/utils";

const HN_FORMATDOC_URL = new URL("https://news.ycombinator.com/formatdoc");

export default function CommentScreen({ route, navigation }: RootStackScreenProps<"Comment">) {
  const { story, reply: _reply } = route.params;

  const openLink = useOpenLink();

  const [comment, setComment] = useAtom($comment(story.id));
  const $text = useRef(comment.text); // make a snapshot to use for the `useFocusEffect` below

  const { mutate: submit, isPending: submitting } = useCommentMutation();

  const submission = useMemo(
    () =>
      ({
        id: comment.reply?.id ?? story.id,
        text: comment.text.trim(),
      }) satisfies CommentSubmission,
    [story, comment],
  );
  const submittable = !!submission.text && !submitting;

  const handleSubmit = () => {
    submit(submission, {
      onSuccess: () => {
        setTimeout(() => {
          navigation.pop();
          setComment(RESET);
          $text.current = "";
        }, 250);
        Alert.alert("Submit Success", "Your comment has been submitted successfully.");
      },
      onError: (error) => Alert.alert("Submit Failed", String(error)),
    });
  };

  // sync comment text with snapshot
  useEffect(() => {
    $text.current = comment.text;
  }, [comment.text]);

  // remember reply target if that in route params changes
  useEffect(() => {
    if (_reply) setComment((prev) => ({ ...prev, reply: _reply }));
  }, [_reply, setComment]);

  // clear reply target when dismissing if not already edited
  useFocusEffect(
    useCallback(
      () => () => {
        if (!$text.current.trim()) {
          setComment((prev) => ({ ...prev, reply: undefined }));
        }
      },
      [setComment],
    ),
  );

  usePreventRemove(submitting, () => {});

  const colors = useColorVariables();
  const insets = useSafeAreaInsets();
  const isKeyboardVisible = useIsKeyboardVisible();
  const [footerHeight, setFooterHeight] = useState(0);

  return (
    <View
      className="relative flex-1 gap-2.5 px-4 pt-6"
      style={{ paddingBottom: isKeyboardVisible ? -insets.bottom + footerHeight : footerHeight }}>
      <View className="flex-row items-center gap-1">
        {comment.reply && (
          <IconActionButton
            Icon={XIcon}
            size={18}
            color={colors.ghostOnSurface}
            onPress={() => setComment((prev) => ({ ...prev, reply: undefined }))}
          />
        )}
        <Text className="text-on-surface-secondary text-sm font-medium" numberOfLines={1}>
          {comment.reply ? `Replying to ` : `Commenting on `}
          <Text className="text-accent">{comment.reply ? comment.reply.author : story.title}</Text>
        </Text>
      </View>
      <View className="grow gap-2.5 pb-2">
        <TextInput
          autoFocus={true}
          autoComplete="off"
          autoCapitalize="sentences"
          autoCorrect={true}
          readOnly={submitting}
          editable={!submitting}
          multiline={true}
          inputMode="text"
          keyboardType="default"
          clearButtonMode="never"
          placeholder="Write something..."
          selectionColor={colors.accent}
          placeholderTextColor={colors.ghostOnSurface}
          className={cn(
            "text-on-surface-primary bg-surface-secondary grow rounded-xl p-2.5 text-base/0",
            "max-h-64 min-h-24",
          )}
          value={comment.text}
          onChangeText={(text) => setComment((prev) => ({ ...prev, text }))}
        />
      </View>
      <View
        className="border-t-outline border-t-hairline absolute inset-x-0"
        style={{ bottom: isKeyboardVisible ? -insets.bottom : 0 }}
        onLayout={({ nativeEvent: { layout } }) => setFooterHeight(layout.height)}>
        <View className="grow flex-row items-center justify-between gap-4 px-6 py-2">
          <Text className="text-on-surface-ghost shrink text-xs font-medium">
            {"Support simple "}
            <Text onPress={() => openLink(HN_FORMATDOC_URL)} className="text-blue-500">
              Formatting Options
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
