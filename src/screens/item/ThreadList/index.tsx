import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Platform, RefreshControl, Text, useWindowDimensions, View } from "react-native";
import Animated, { SlideInRight, SlideOutRight } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { FlashList, type FlashListRef, type ListRenderItemInfo } from "@shopify/flash-list";
import { ChevronDownIcon } from "lucide-react-native";

import type { Comment, Story } from "~/client/models";
import { QueryState, Touchable } from "~/components";
import type { RootStackScreenProps } from "~/navigation";
import { queryKeys } from "~/query";
import { useCommentsQuery } from "~/query/client";
import { SettingsKey, useSetting } from "~/store/settings";
import { useColorVariables } from "~/utils";

import Header, { type HeaderHandle } from "../Header";
import { type Scope } from "../utils";
import ThreadListItem from "./Item";

const TRUNCATE_THRESHOLD = 10;

export type ThreadListRef = FlashListRef<Comment>;

export default function ThreadList({
  ref,
  $header,
  story,
  scope,
  referer,
  commentable,
  Header: ListHeader,
}: {
  ref: React.RefObject<ThreadListRef | null>;
  $header: React.RefObject<HeaderHandle | null>;
  story: Exclude<Story, { type: "job" }>;
  scope?: Scope;
  referer?: number;
  commentable: boolean;
  Header: React.ComponentType<{ story: Exclude<Story, { type: "job" }>; commentable: boolean }>;
}) {
  const client = useQueryClient();
  const insets = useSafeAreaInsets();
  const dimensions = useWindowDimensions();
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();
  const colors = useColorVariables();

  const $anchor = useRef(-1);
  const [enabledShowJumper] = useSetting(SettingsKey.CommentShowJumper);
  const [enabledShowBanner] = useSetting(SettingsKey.StoryShowBanner);

  const [cardHeight, setCardHeight] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [shouldShowJumper, setShouldShowJumper] = useState(true);

  const [collapsed, setCollapsed] = useState(new Set<number>());

  const query = useCommentsQuery(story);
  const { data: comments = [] } = query;

  const filteredComments = useMemo(() => {
    if (!scope) return comments;
    let results = [...comments];
    if (scope.viewmode === "parent context") {
      const target = results.findIndex((c) => c.id === scope.root.id);
      if (target >= 0) {
        const ancestors: Comment[] = [];
        let depth = results[target].depth;
        for (let i = target - 1; i >= 0 && depth > 0; i--) {
          if (results[i].depth === depth - 1) {
            ancestors.unshift(results[i]);
            depth = results[i].depth;
          }
        }
        results = [...ancestors, scope.root];
      }
    } else if (scope.viewmode === "comment thread") {
      const start = results.findIndex((c) => c.id === scope.root.id);
      if (start < 0) return [];
      const depth = results[start].depth;
      results = results.slice(start);
      const end = results.findIndex((c, i) => i > 0 && c.depth <= depth);
      if (end >= 0) results = results.slice(0, end);
      results = results.map((c) => ({ ...c, depth: c.depth - depth }));
    }
    return results;
  }, [scope, comments]);

  const visibleComments = useMemo(() => {
    const results = [];
    let skipDepth: number | null = null;
    for (const c of filteredComments) {
      if (c.depth > TRUNCATE_THRESHOLD) continue;
      if (skipDepth === null || c.depth <= skipDepth) {
        results.push(c);
        skipDepth = collapsed.has(c.id) ? c.depth : null;
      }
    }
    return results;
  }, [collapsed, filteredComments]);

  // scroll to index with header banner aware offset
  const scrollToIndex = useCallback(
    (index: number, animated?: boolean) => {
      const viewOffset = enabledShowBanner && index > 0 ? -(Header.Banner.HEIGHT + 5) : -5;
      return ref.current?.scrollToIndex({
        index,
        animated,
        viewOffset,
      });
    },
    [ref, enabledShowBanner],
  );

  useEffect(() => {
    if (referer) {
      const target = visibleComments.findIndex((c) => c.id === referer);
      if (target > -1) setTimeout(() => scrollToIndex(target, true), 100);
      navigation.setParams({ referer: undefined }); // clear referer param after jump
    }
  }, [navigation, referer, visibleComments, scrollToIndex]);

  useEffect(() => {
    if (scope?.viewmode === "comment thread") {
      setTimeout(() => scrollToIndex(0, true), 100);
    }
    if (scope?.viewmode === "parent context") {
      setTimeout(() => scrollToIndex(visibleComments.length - 1, true), 100);
    }
  }, [ref, scope, visibleComments.length, scrollToIndex]);

  const jumpComment = useCallback(
    (index: number) => {
      if (index > -1) {
        setJumping(true);
        $anchor.current = index;
        scrollToIndex(index, true)?.finally(() => setJumping(false));
        if (Platform.OS === "ios") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      }
    },
    [scrollToIndex],
  );

  const jumpTopLevelComment = (dir: "up" | "down") => {
    if (dir === "down") {
      for (let i = $anchor.current + 1; i < visibleComments.length; i++) {
        const c = visibleComments[i];
        if (c.depth === 0 && !collapsed.has(c.id)) {
          return jumpComment(i);
        }
      }
      return ref.current?.scrollToEnd({ animated: true });
    } else if (dir === "up") {
      for (let i = $anchor.current - 1; i >= 0; i--) {
        const c = visibleComments[i];
        if (c.depth === 0 && !collapsed.has(c.id)) {
          return jumpComment(i);
        }
      }
      return ref.current?.scrollToTop({ animated: true });
    }
  };

  // keep the latest state in a ref so that `handleToggleCollapse` can stay stable,
  // otherwise every mounted comment re-renders whenever a single comment is collapsed
  const $comments = useRef({ collapsed, visible: visibleComments });

  useLayoutEffect(() => {
    $comments.current = { collapsed, visible: visibleComments };
  }, [collapsed, visibleComments]);

  const handleToggleCollapse = useCallback(
    ({ id: cid }: Comment, jump: boolean) => {
      const { collapsed, visible } = $comments.current;
      if (!collapsed.has(cid)) {
        setCollapsed((old) => new Set(old).add(cid));
        if (jump) jumpComment(visible.findIndex((c) => c.id === cid));
        else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      } else {
        setCollapsed((old) => {
          const current = new Set(old);
          current.delete(cid);
          return current;
        });
      }
    },
    [jumpComment],
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Comment>) => (
      <>
        <ThreadListItem
          story={story}
          comment={item}
          root={scope?.root}
          collapsed={collapsed.has(item.id)}
          truncated={item.depth >= TRUNCATE_THRESHOLD}
          commentable={commentable}
          onToggleCollapse={handleToggleCollapse}
        />
        {(!visibleComments[index + 1] || visibleComments[index + 1].depth === 0) && (
          <View className="bg-outline h-px" />
        )}
      </>
    ),
    [story, scope, commentable, collapsed, visibleComments, handleToggleCollapse],
  );

  return (
    <>
      {/* fix: wrapped in a View to resolve https://github.com/Shopify/flash-list/issues/1938 */}
      <View className="grow">
        <FlashList
          ref={ref}
          data={visibleComments}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: insets.bottom + dimensions.height * 0.1 }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          automaticallyAdjustsScrollIndicatorInsets={false}
          scrollEnabled={!query.isPending}
          removeClippedSubviews={true}
          onScroll={({ nativeEvent }) => {
            const offset = nativeEvent.contentOffset.y;
            const past = offset > (cardHeight ?? Infinity);
            $header.current?.setShowBanner(past);
          }}
          viewabilityConfig={{ viewAreaCoveragePercentThreshold: 100 }}
          onViewableItemsChanged={({ viewableItems }) => {
            const index = viewableItems[0]?.index;
            if (typeof index === "number") $anchor.current = index;
            setShouldShowJumper(viewableItems.length < visibleComments.length);
          }}
          refreshControl={
            <RefreshControl
              {...Platform.select({
                android: {
                  colors: [colors.accent],
                  progressBackgroundColor: colors.primarySurface,
                },
              })}
              enabled={query.isSuccess}
              refreshing={query.isRefetching}
              onRefresh={() => client.invalidateQueries({ queryKey: queryKeys.item(story.id) })}
            />
          }
          ListHeaderComponent={
            <View onLayout={({ nativeEvent }) => setCardHeight(nativeEvent.layout.height)}>
              <ListHeader story={story} commentable={commentable} />
              <View className="bg-outline h-1" />
              {scope?.viewmode === "comment thread" && (
                <>
                  <ScopeHint story={story} scope={scope} />
                  <View className="bg-outline h-1" />
                </>
              )}
            </View>
          }
          ListFooterComponent={
            visibleComments.length > 0 ? (
              !scope ? (
                <View className="items-center justify-center py-6">
                  <Text className="text-on-surface-ghost text-center text-sm font-medium">
                    – END –
                  </Text>
                </View>
              ) : scope.viewmode === "parent context" ? (
                <ScopeHint story={story} scope={scope} />
              ) : null
            ) : null
          }
          ListEmptyComponent={<QueryState query={query} emptyText="No Comments" />}
          contentContainerClassName="grow pb-safe"
        />
      </View>
      {!scope && visibleComments.length > 0 && shouldShowJumper && enabledShowJumper && (
        <Animated.View
          {...Platform.select({
            ios: {
              entering: SlideInRight.duration(500),
              exiting: SlideOutRight.duration(500),
            },
            // android: these animations cause weird offset positioning issues
          })}
          className={cn(
            "absolute right-4 z-10",
            commentable ? "bottom-safe-offset-16" : "bottom-safe-offset-4",
          )}>
          <CommentJumper
            onPress={() => !jumping && jumpTopLevelComment("down")}
            onLongPress={() => jumpTopLevelComment("up")}
          />
        </Animated.View>
      )}
    </>
  );
}

const ScopeHint = ({ story, scope }: { story: Story; scope: Scope }) => {
  const navigation = useNavigation<RootStackScreenProps<"Item">["navigation"]>();
  return (
    <Touchable
      activeOpacity={0.75}
      defaultOpacity={1}
      className="bg-surface-primary p-4"
      onPress={() => navigation.replaceParams({ id: story.id, referer: scope.root.id })}>
      <Text className="text-on-surface-secondary text-center text-sm font-medium">
        You are viewing a {scope.viewmode}.{"\n"}
        <Text className="text-accent">click to see full discussion</Text>
      </Text>
    </Touchable>
  );
};

const CommentJumper = ({
  onPress,
  onLongPress,
}: {
  onPress: () => void;
  onLongPress: () => void;
}) => {
  const colors = useColorVariables();
  return (
    <Touchable
      activeScale={0.9}
      activeOpacity={1}
      defaultOpacity={0.9}
      onPress={onPress}
      onLongPress={onLongPress}
      className="bg-surface-secondary size-10 items-center justify-center rounded-full">
      <ChevronDownIcon size={24} color={colors.ghostOnSurface} />
    </Touchable>
  );
};
