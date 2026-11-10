import { useMemo } from "react";
import { Text, View } from "react-native";
import type { ChildNode, Element as ElementNode, Text as TextNode } from "domhandler";
import { parseDocument } from "htmlparser2";

import { SettingsKey, useSettings } from "~/store/settings";
import { BASE_URL, isInternalLink, useOpenItem, useOpenLink } from "~/utils";

const BULLET = "•";
const BULLET_REGEXP = /(^|\n)([ \t]*)\* (?=\S)/g;
const QUOTE_REGEXP = /(^|\>)&gt;(?:&gt;)? ?(?<x>.+?)($|\<)/gm;
const PARAGRAPH_SPLIT_REGEXP = /\<p\>|\<\/pre\>/;

const BASE_REM = 16;

// only treat `* ` as a bullet at the start of a line, so that e.g. `2 * 3` is left untouched
// the start of a text node only counts as a line start if it is the start of the paragraph
const formatTextWithBullets = (text: string, start: boolean) =>
  text.replace(BULLET_REGEXP, (match, br, indent, offset) =>
    !br && offset === 0 && !start ? match : `${br}${indent}${BULLET} `,
  );

const parseParagraphs = (html: string, quotes: boolean) =>
  // split paragraphs by <p> and </pre> tags
  // make <pre> act like <p>, also without closing tag
  html
    .split(PARAGRAPH_SPLIT_REGEXP)
    .filter(Boolean)
    .map((p) => {
      const quoted = quotes && !!p.match(QUOTE_REGEXP);
      if (quoted) p = p.replace(QUOTE_REGEXP, "$1$<x>$3");
      return { quoted, document: parseDocument(p.trim()) };
    })
    .filter(({ document }) => document.children.length > 0);

export default function TextView({
  id,
  enhanced: _enhanced,
  numberOfLines,
  children: html,
}: {
  id?: number;
  enhanced?: boolean;
  numberOfLines?: number;
  children: string;
}) {
  const openItem = useOpenItem();
  const openLink = useOpenLink();
  const [settings] = useSettings();

  const enhanced = _enhanced ?? settings[SettingsKey.CommentUseEnhancedRendering];

  const handleLinkPress = (href: URL) => {
    if (isInternalLink(href)) {
      const id = href.searchParams.get("id");
      if (id) return openItem({ id: Number(id) });
    }
    openLink(href);
  };

  const renderTextNode = (node: TextNode, tag: string) => {
    if (!enhanced || tag === "code") return node.data;
    return formatTextWithBullets(node.data, !node.prev && node.parent?.type === "root");
  };

  const renderElementNode = (node: ElementNode, i: number) => {
    let href: URL | undefined;
    if (node.name === "a") {
      try {
        href = new URL(node.attribs["href"]);
      } catch {}
    }
    return (
      <Text
        key={i}
        className={cn(
          node.name === "i" && "italic",
          node.name === "a" && "underline",
          node.name === "code" && "font-mono text-sm",
          href && (href.hostname === BASE_URL.hostname ? "text-accent" : "text-blue-500"),
        )}
        onPress={href ? () => handleLinkPress(href) : undefined}>
        {node.children.map((c, j) => renderChildNode(c, j, node.name))}
      </Text>
    );
  };

  const renderChildNode = (node: ChildNode, i: number, tag: string = "p") => {
    if (node.type === "text") return renderTextNode(node, tag);
    if (node.type === "tag") return renderElementNode(node, i);
  };

  // parsing is expensive, so only redo it when the html itself changes
  const quotes = enhanced && !numberOfLines;
  const paragraphs = useMemo(() => parseParagraphs(html, quotes), [html, quotes]);

  if (numberOfLines) {
    return (
      <Text
        className="text-on-surface-primary text-base"
        numberOfLines={numberOfLines}
        style={{ lineHeight: settings[SettingsKey.CommentLineSpacing] * BASE_REM }}>
        {paragraphs.map(({ document }, i) => (
          <Text key={id ? `${id}-${i}` : i}>
            {i > 0 && "\n"}
            {document.children.map((c, j) => renderChildNode(c, j))}
          </Text>
        ))}
      </Text>
    );
  }

  return (
    <View style={{ gap: settings[SettingsKey.CommentParagraphSpacing] }}>
      {paragraphs.map(({ quoted, document }, i) => {
        return (
          <Text
            key={id ? `${id}-${i}` : i}
            className={cn(
              "text-on-surface-primary text-base",
              quoted &&
                "light:border-on-surface-ghost/25 dark:border-on-surface-ghost/75 text-on-surface-secondary border-l-4 pl-2.5",
            )}
            style={{ lineHeight: settings[SettingsKey.CommentLineSpacing] * BASE_REM }}>
            {document.children.map((c, i) => renderChildNode(c, i))}
          </Text>
        );
      })}
    </View>
  );
}
