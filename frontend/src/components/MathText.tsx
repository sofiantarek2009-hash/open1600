import { useEffect, useRef } from "react";
import katex from "katex";
import { escapeHtml, safeSetHTML } from "../lib/sanitize";

interface MathTextProps {
  text: string;
  className?: string;
  highlights?: string[];
}

interface MathToken {
  tex: string;
  displayMode: boolean;
}

function renderInlineMarkdownAndExtractMath(raw: string, mathTokens: MathToken[]): string {
  const placeholder = (tex: string, displayMode: boolean) => {
    const id = mathTokens.length;
    mathTokens.push({ tex: tex.trim(), displayMode });
    return `@@MATH_${id}@@`;
  };

  let s = raw;
  // Display math $$...$$
  s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => placeholder(tex, true));
  // Inline math $...$ (avoid currency like \$120 or $25 ... $40)
  s = s.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, tex) => placeholder(tex, false));

  s = s.replace(/\\\$/g, "$");
  s = escapeHtml(s);

  // Code spans `...`
  s = s.replace(/`([^`\n]+)`/g, (_, code) => `<code>${code}</code>`);
  // Bold **...**
  s = s.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
  // Italics *...*
  s = s.replace(/\*([^*\n]+?)\*/g, "<em>$1</em>");

  for (let i = 0; i < mathTokens.length; i++) {
    s = s.replace(`@@MATH_${i}@@`, `<span class="katex-mount katex-slot-${i}"></span>`);
  }
  return s;
}

function markdownToHtml(text: string): { html: string; mathTokens: MathToken[] } {
  const mathTokens: MathToken[] = [];
  if (!text) return { html: "", mathTokens };

  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let i = 0;

  const isTableStart = (idx: number): boolean =>
    idx + 1 < lines.length &&
    lines[idx].trim().startsWith("|") &&
    /^\|[\s:]*-{2,}/.test(lines[idx + 1].trim());

  while (i < lines.length) {
    const line = lines[i];

    // Markdown table block
    if (isTableStart(i)) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseCells = (row: string) =>
        row
          .slice(1, row.endsWith("|") ? -1 : undefined)
          .split("|")
          .map((c) => renderInlineMarkdownAndExtractMath(c.trim(), mathTokens));

      const headerCells = parseCells(tableLines[0]);
      const bodyRows = tableLines.slice(2).map(parseCells);
      blocks.push(
        `<table><thead><tr>${headerCells.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${bodyRows
          .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      );
      continue;
    }

    // Bullet list
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        items.push(`<li>${renderInlineMarkdownAndExtractMath(lines[i].replace(/^\s*-\s+/, ""), mathTokens)}</li>`);
        i++;
      }
      blocks.push(`<ul style="margin:6px 0;padding-left:18px;">${items.join("")}</ul>`);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length && lines[i].trim() && !isTableStart(i) && !/^\s*-\s+/.test(lines[i])) {
      paraLines.push(renderInlineMarkdownAndExtractMath(lines[i], mathTokens));
      i++;
    }
    if (paraLines.length === 0) {
      paraLines.push(renderInlineMarkdownAndExtractMath(lines[i], mathTokens));
      i++;
    }
    blocks.push(`<p style="margin:0 0 8px 0;">${paraLines.join("<br />")}</p>`);
  }

  return { html: blocks.join(""), mathTokens };
}

function applyHighlights(root: HTMLElement, phrases: string[]): void {
  const cleanPhrases = [...phrases]
    .map((p) => p.trim())
    .filter((p) => p.length >= 2)
    .sort((a, b) => b.length - a.length);
  if (cleanPhrases.length === 0) return;

  for (const phrase of cleanPhrases) {
    // Walk block-level elements (p, li, td, th) or fall back to root
    const blocks = Array.from(root.querySelectorAll<HTMLElement>("p, li, td, th"));
    const targets = blocks.length > 0 ? blocks : [root];

    for (const block of targets) {
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (parent.closest(".katex, mark.passage-highlight")) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const runs: Array<{ node: Text; start: number; end: number }> = [];
      let fullText = "";
      let cur = walker.nextNode() as Text | null;
      while (cur) {
        const len = cur.data.length;
        runs.push({ node: cur, start: fullText.length, end: fullText.length + len });
        fullText += cur.data;
        cur = walker.nextNode() as Text | null;
      }
      const matchStart = fullText.indexOf(phrase);
      if (matchStart === -1) continue;
      const matchEnd = matchStart + phrase.length;

      // Wrap intersecting slices across text runs in reverse order so splits don't shift earlier nodes
      for (let i = runs.length - 1; i >= 0; i--) {
        const run = runs[i];
        if (run.end <= matchStart || run.start >= matchEnd) continue;
        const localStart = Math.max(0, matchStart - run.start);
        const localEnd = Math.min(run.node.data.length, matchEnd - run.start);
        if (localEnd <= localStart) continue;
        const targetNode = localStart > 0 ? run.node.splitText(localStart) : run.node;
        const sliceLen = localEnd - localStart;
        if (sliceLen < targetNode.data.length) {
          targetNode.splitText(sliceLen);
        }
        const mark = document.createElement("mark");
        mark.className = "passage-highlight";
        targetNode.parentNode?.replaceChild(mark, targetNode);
        mark.appendChild(targetNode);
      }
    }
  }
}

export function MathText({ text, className, highlights }: MathTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const highlightsKey = (highlights || []).join("\u0000");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const { html, mathTokens } = markdownToHtml(text);

    void (async () => {
      await safeSetHTML(el, html);
      if (cancelled) return;
      for (let i = 0; i < mathTokens.length; i++) {
        const slot = el.querySelector<HTMLElement>(`.katex-slot-${i}`);
        if (!slot) continue;
        const { tex, displayMode } = mathTokens[i];
        try {
          katex.render(tex, slot, { displayMode, throwOnError: false, trust: false });
        } catch {
          slot.textContent = tex;
        }
      }
      if (!cancelled && highlights && highlights.length > 0) {
        applyHighlights(el, highlights);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [text, highlightsKey]);

  return <div ref={ref} className={`math-text ${className || ""}`.trim()} />;
}
