import React from "react";

interface MessageContentProps {
  text: string;
  invert?: boolean;
}

/**
 * Renders lightweight inline bold (**text**) and code (`code`) safely as React nodes.
 */
function renderInline(line: string, invert?: boolean): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={idx}
          className={invert ? "font-semibold text-white" : "font-semibold text-slate-900"}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className={`font-mono text-[12px] px-1 py-0.5 rounded ${
            invert
              ? "bg-white/15 text-white"
              : "bg-slate-100 text-slate-800 border border-slate-200"
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MessageContent({ text, invert = false }: MessageContentProps) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: { marker: string; content: string }[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems.length || !listType) return;
    if (listType === "ul") {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="my-1.5 space-y-1 pl-4 list-disc">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item.content, invert)}
            </li>
          ))}
        </ul>
      );
    } else {
      blocks.push(
        <ol key={`${keyPrefix}-ol`} className="my-1.5 space-y-1 pl-5 list-decimal">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item.content, invert)}
            </li>
          ))}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(`empty-${index}`);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);

    if (bulletMatch) {
      if (listType && listType !== "ul") flushList(`switch-${index}`);
      listType = "ul";
      listItems.push({ marker: "•", content: bulletMatch[1] });
      return;
    }

    if (orderedMatch) {
      if (listType && listType !== "ol") flushList(`switch-${index}`);
      listType = "ol";
      listItems.push({ marker: orderedMatch[1], content: orderedMatch[2] });
      return;
    }

    flushList(`para-${index}`);
    blocks.push(
      <p key={`p-${index}`} className="leading-relaxed my-1 first:mt-0 last:mb-0">
        {renderInline(trimmed, invert)}
      </p>
    );
  });

  flushList("final");

  return <div className="space-y-1 text-[14px] break-words">{blocks}</div>;
}
