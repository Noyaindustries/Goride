"use client";

const URL_PATTERN = /https?:\/\/[^\s<]+[^\s<.,;:!?)}\]'"]/g;

type ChatMessageContentProps = {
  content: string;
  className?: string;
};

function splitTextAndUrls(text: string): { kind: "text" | "url"; value: string }[] {
  const segments: { kind: "text" | "url"; value: string }[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ kind: "text", value: text.slice(lastIndex, index) });
    }
    segments.push({ kind: "url", value: match[0] });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ kind: "text", value: text.slice(lastIndex) });
  }
  return segments.length ? segments : [{ kind: "text", value: text }];
}

export function ChatMessageContent({ content, className }: ChatMessageContentProps) {
  const segments = splitTextAndUrls(content);
  if (segments.length === 1 && segments[0]?.kind === "text") {
    return <span className={className}>{content}</span>;
  }

  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.kind === "url" ? (
          <a
            key={`${i}-${seg.value.slice(0, 12)}`}
            href={seg.value}
            target="_blank"
            rel="noopener noreferrer"
            className="support-chat-link"
          >
            {seg.value}
          </a>
        ) : (
          <span key={i}>{seg.value}</span>
        ),
      )}
    </span>
  );
}
