import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Text, useColorScheme, View } from "react-native";
import Animated, {
  SlideInDown,
  SlideInRight,
  SlideOutDown,
  SlideOutRight,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { FlashList, type FlashListRef, type ListRenderItemInfo } from "@shopify/flash-list";
import { ChevronDownIcon, CornerLeftUpIcon } from "lucide-react-native";

import { useCommentsQuery } from "~/client/hooks";
import type { Comment, Story } from "~/client/models";
import { QueryState, Touchable } from "~/components";
import { SettingsKey, useSetting } from "~/store/settings";
import { useColorVariables } from "~/utils";

import Header, { type HeaderHandle } from "../Header";
import ThreadListItem from "./Item";

const TRUNCATE_THRESHOLD = 10;

type ViewMode = "comment thread" | "parent context";

export type ThreadListRef = FlashListRef<Comment>;

export default function ThreadList({
  ref,
  $header,
  story,
  comment,
  commentable,
  Header: ListHeader,
}: {
  ref: React.RefObject<ThreadListRef | null>;
  $header: React.RefObject<HeaderHandle | null>;
  story: Exclude<Story, { type: "job" }>;
  comment?: Comment;
  commentable: boolean;
  Header: React.ComponentType<{ story: Exclude<Story, { type: "job" }>; commentable: boolean }>;
}) {
  const client = useQueryClient();
  const insets = useSafeAreaInsets();

  const [enabledShowJumper] = useSetting(SettingsKey.CommentShowJumper);
  const [enabledShowBanner] = useSetting(SettingsKey.StoryShowBanner);
  const [enabledUseCollapseJump] = useSetting(SettingsKey.CommentUseCollapseJump);

  const [cardHeight, setCardHeight] = useState(0);
  const [jumping, setJumping] = useState(false);
  const [shouldShowJumper, setShouldShowJumper] = useState(true);

  const [root, setRoot] = useState(comment);
  const [viewmode, setViewMode] = useState<undefined | ViewMode>(
    // defaults to "comment thread" if a root comment is provided
    // e.g., when navigating to a comment item form search results
    root ? "comment thread" : undefined,
  );
  const [collapsed, setCollapsed] = useState(new Set<number>());

  const query = useCommentsQuery(story);
  const { data: comments = [] } = query;

  const filteredComments = useMemo(() => {
    if (!root) return comments;
    let results = [...comments];
    if (viewmode === "parent context") {
      const target = results.findIndex((c) => c.id === root.id);
      if (target >= 0) {
        const ancestors: Comment[] = [];
        let depth = results[target].depth;
        for (let i = target - 1; i >= 0 && depth > 0; i--) {
          if (results[i].depth === depth - 1) {
            ancestors.unshift(results[i]);
            depth = results[i].depth;
          }
        }
        results = [...ancestors, root];
      }
    } else if (viewmode === "comment thread") {
      const start = results.findIndex((c) => c.id === root.id);
      if (start < 0) return [];
      const depth = results[start].depth;
      results = results.slice(start);
      const end = results.findIndex((c, i) => i > 0 && c.depth <= depth);
      if (end >= 0) results = results.slice(0, end);
      results = results.map((c) => ({ ...c, depth: c.depth - depth }));
    }
    return results;
  }, [root, viewmode, comments]);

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

  const $anchor = useRef(-1);
  const $returner = useRef(-1);

  useEffect(() => {
    // TODO: rely on navigation params instead of local states to restore position?
    // handle the case when navigating to a comment item form search results:
    // wait until comments are loaded to find the index of the root comment to
    // return to when the root is reset
    if (root && $returner.current < 0 && comments.length > 0) {
      $returner.current = comments.findIndex((c) => c.id === root.id);
    }
  }, [root, comments]);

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
    // scroll to root when start viewing a comment thread / parent context
    if (root) {
      if (viewmode === "comment thread") {
        setTimeout(() => ref.current?.scrollToTop({ animated: false }), 100);
      } else if (viewmode === "parent context") {
        setTimeout(() => ref.current?.scrollToEnd({ animated: false }), 100);
      }
    }
    // scroll back to context when root is reset
    else if ($returner.current >= 0) {
      scrollToIndex($returner.current, false);
      $returner.current = -1;
    }
  }, [ref, root, viewmode, scrollToIndex]);

  const jumpComment = useCallback(
    (index: number) => {
      if (index > -1) {
        setJumping(true);
        $anchor.current = index;
        scrollToIndex(index, true)?.finally(() => setJumping(false));
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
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

  const handleToggleCollapse = useCallback(
    ({ id: cid }: Comment) => {
      if (!collapsed.has(cid)) {
        setCollapsed((old) => new Set(old).add(cid));
        if (enabledUseCollapseJump) {
          jumpComment(visibleComments.findIndex((c) => c.id === cid));
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
        }
      } else {
        setCollapsed((old) => {
          const current = new Set(old);
          current.delete(cid);
          return current;
        });
      }
    },
    [collapsed, visibleComments, enabledUseCollapseJump, jumpComment],
  );

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Comment>) => (
      <>
        <ThreadListItem
          story={story}
          comment={item}
          root={root}
          collapsed={collapsed.has(item.id)}
          truncated={item.depth >= TRUNCATE_THRESHOLD}
          commentable={commentable}
          onPress={() => handleToggleCollapse(item)}
          onLongPress={() => {}}
          onViewThread={() => {
            setRoot(item);
            setViewMode("comment thread");
            if (!root) $returner.current = index;
          }}
          onViewContext={() => {
            setRoot(item);
            setViewMode("parent context");
            if (!root) $returner.current = index;
          }}
        />
        {(!visibleComments[index + 1] || visibleComments[index + 1].depth === 0) && (
          <View className="bg-outline h-px" />
        )}
      </>
    ),
    [story, commentable, root, collapsed, visibleComments, handleToggleCollapse],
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
          refreshing={query.isRefetching}
          onRefresh={() => client.invalidateQueries({ queryKey: ["item", story.id] })}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          automaticallyAdjustsScrollIndicatorInsets={false}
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
          ListHeaderComponent={
            <View onLayout={({ nativeEvent }) => setCardHeight(nativeEvent.layout.height)}>
              <ListHeader story={story} commentable={commentable} />
              <View className="bg-outline h-1" />
            </View>
          }
          ListFooterComponent={
            visibleComments.length > 0 ? (
              <View className="h-18 items-center justify-center">
                <Text className="text-on-surface-ghost text-center text-sm font-medium">
                  – END –
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={<QueryState query={query} emptyText="No Comments" />}
          contentContainerClassName="pb-safe-offset-2"
        />
      </View>
      {!root && visibleComments.length > 0 && shouldShowJumper && enabledShowJumper && (
        <Animated.View
          entering={SlideInRight.duration(500)}
          exiting={SlideOutRight.duration(500)}
          className={cn(
            "absolute right-4 z-10",
            commentable ? "bottom-safe-offset-16" : "bottom-safe-offset-2",
          )}>
          <CommentJumper
            onPress={() => !jumping && jumpTopLevelComment("down")}
            onLongPress={() => jumpTopLevelComment("up")}
          />
        </Animated.View>
      )}
      {root && viewmode && (
        <Animated.View
          entering={SlideInDown.duration(500)}
          exiting={SlideOutDown.duration(500)}
          className="bottom-safe-offset-2 absolute inset-x-0 z-10 mx-4">
          <ContextReturner
            viewmode={viewmode}
            onPress={() => {
              setRoot(undefined);
              setViewMode(undefined);
            }}
          />
        </Animated.View>
      )}
    </>
  );
}

const ContextReturner = ({ viewmode, onPress }: { viewmode?: ViewMode; onPress: () => void }) => {
  const scheme = useColorScheme();
  return (
    <Touchable
      activeScale={0.95}
      onPress={onPress}
      className="light:bg-black/90 h-14 flex-row items-center gap-2 rounded-full px-4 dark:bg-white/90">
      <CornerLeftUpIcon size={24} color={scheme === "dark" ? "black" : "white"} />
      <View className="flex-1 gap-0.5">
        <Text className="light:text-white text-xs font-medium dark:text-black">
          You are viewing a {viewmode}.
        </Text>
        <Text className="light:text-white text-sm font-medium dark:text-black">
          Return to All Comments
        </Text>
      </View>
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
