/**
 * Sanitization helper using native Element.setHTML() when available, falling back
 * to lazily code-split DOMPurify configured to match native Sanitizer rules.
 */
let domPurifyPromise: Promise<(typeof import("dompurify"))["default"]> | null = null;

function loadDOMPurify() {
  domPurifyPromise ??= import("dompurify").then((mod) => mod.default);
  return domPurifyPromise;
}

const ALLOWED_ELEMENTS = [
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "mark",
  "code",
  "pre",
  "span",
  "div",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "ul",
  "ol",
  "li",
  "math",
  "semantics",
  "mrow",
  "mi",
  "mo",
  "mn",
  "msup",
  "msub",
  "mfrac",
  "msqrt",
  "mroot",
  "mtable",
  "mtr",
  "mtd",
  "mtext",
  "annotation",
];

const ALLOWED_ATTRIBUTES = ["class", "style", "aria-hidden"];

export async function safeSetHTML(el: Element, html: string): Promise<void> {
  if ("setHTML" in Element.prototype) {
    (el as unknown as { setHTML: (h: string, opts: unknown) => void }).setHTML(html, {
      sanitizer: {
        elements: ALLOWED_ELEMENTS,
        attributes: ALLOWED_ATTRIBUTES,
      },
    });
    return;
  }

  const DOMPurify = await loadDOMPurify();
  el.innerHTML = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...ALLOWED_ELEMENTS, "#text"],
    ALLOWED_ATTR: ALLOWED_ATTRIBUTES,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
