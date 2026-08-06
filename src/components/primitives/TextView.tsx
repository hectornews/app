import { ScrollView, Text, View } from "react-native";
import type { ChildNode, Element as ElementNode, Text as TextNode } from "domhandler";
import { parseDocument } from "htmlparser2";

import { BASE_URL } from "~/client/utils";
import { SettingsKey, useSettings } from "~/store/settings";
import { isInternalLink, useOpenLink, usePushItem } from "~/utils";

const PARAGRAPH_SPLIT_REGEXP = /\<p\>|\<\/pre\>/;
const QUOTE_REGEXP = /(^|\>)&gt;(?:&gt;)? ?(?<x>.+?)($|\<)/gm;

const BULLET = "•";
const BULLET_REGEXP = /(^|\s)\* (?<x>.+?)($|\s)/gm;

const BASE_REM = 16;

export default function TextView({
  id,
  linking = true,
  enhanced,
  numberOfParagraphs = 0,
  children: html,
}: {
  id?: number;
  linking?: boolean;
  enhanced?: boolean;
  numberOfParagraphs?: number;
  children: string;
}) {
  const pushItem = usePushItem();
  const openLink = useOpenLink();
  const [settings] = useSettings();

  const _enhanced = enhanced ?? settings[SettingsKey.CommentUseEnhancedRendering];

  const handleLinkPress = (href: URL) => {
    if (isInternalLink(href)) {
      const id = href.searchParams.get("id");
      if (id) return pushItem({ id: Number(id) });
    }
    openLink(href);
  };

  const renderTextNode = (node: TextNode, tag: string) => {
    let text = node.data;
    if (tag === "code") text = text.replace(/(^\x20{4})/gm, ""); // trim leading 4 spaces on each line
    if (_enhanced && tag !== "code") text = text.replace(BULLET_REGEXP, `${BULLET} $<x> `);
    return text;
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
          node.name === "code" && "font-mono",
          href && (href.hostname === BASE_URL.hostname ? "text-accent" : "text-blue-500"),
        )}
        onPress={href && linking ? () => handleLinkPress(href) : undefined}>
        {node.children.map((c, j) => renderChildNode(c, j, node.name))}
      </Text>
    );
  };

  const renderChildNode = (node: ChildNode, i: number, tag: string = "p") => {
    if (node.type === "text") return renderTextNode(node, tag);
    if (node.type === "tag") return renderElementNode(node, i);
  };

  // split paragraphs by <p> and </pre> tags
  // make <pre> act like <p>, also without closing tag
  const parapgraphs = html.split(PARAGRAPH_SPLIT_REGEXP).filter(Boolean);
  let numberOfParagraphsShown = 0;

  return (
    <View style={{ gap: settings[SettingsKey.CommentParagraphSpacing] }}>
      {parapgraphs.map((p, i) => {
        if (numberOfParagraphs > 0 && numberOfParagraphsShown >= numberOfParagraphs) {
          return null; // skip rendering if we reached the limit
        }

        const _quoted = p.match(QUOTE_REGEXP);
        if (!_quoted) numberOfParagraphsShown++;
        const quoted = _enhanced && _quoted;
        if (quoted) p = p.replace(QUOTE_REGEXP, "$1$<x>$3");

        const document = parseDocument(p.trim());
        if (document.children.length === 0) return null;

        const InnerTextComponent = (
          <Text
            key={id ? `${id}-${i}` : i}
            className={cn(
              "text-on-surface-primary text-base",
              quoted &&
                "light:border-on-surface-ghost/25 dark:border-on-surface-ghost/75 text-on-surface-secondary border-l-4 pl-2.5",
            )}
            style={{ lineHeight: settings[SettingsKey.CommentLineSpacing] * BASE_REM }}>
            {document.children.map((c, i) => renderChildNode(c, i))}
            {numberOfParagraphs > 0 &&
              numberOfParagraphsShown === numberOfParagraphs &&
              parapgraphs.length > i + 1 && (
                <Text className="text-on-surface-ghost pl-5 text-sm">
                  {`    [+${parapgraphs.length - (i + 1)} para${parapgraphs.length - (i + 1) === 1 ? "" : "s"}.]`}
                </Text>
              )}
          </Text>
        );

        // look ahead for the first child in case we need to wrap <pre> code block in ScrollView
        const firstChild = document.children[0];
        const coded = firstChild.type === "tag" && firstChild.name === "pre";

        return _enhanced && coded && p.match(/\n/g)?.length !== 1 ? (
          <ScrollView
            horizontal
            key={id ? `${id}-${i}` : i}
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="pr-4"
            className="-mr-4 grow-0">
            {InnerTextComponent}
          </ScrollView>
        ) : (
          InnerTextComponent
        );
      })}
    </View>
  );
}
