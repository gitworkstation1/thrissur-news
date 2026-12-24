import DOMPurify from "isomorphic-dompurify";

// Editors embed YouTube videos in articles. DOMPurify strips every <iframe> by default,
// so we allow iframes but only keep the ones that point at YouTube's embed player.
const ALLOWED_IFRAME_SRC = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\//;

const OPTIONS = {
  ADD_TAGS: ["iframe"],
  ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "target"],
};

let hookAdded = false;
function ensureHook() {
  if (hookAdded) return;
  hookAdded = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node: Element) => {
    if (node.tagName === "IFRAME") {
      const src = node.getAttribute("src") || "";
      if (!ALLOWED_IFRAME_SRC.test(src)) {
        node.parentNode?.removeChild(node);
        return;
      }
    }
    if (node.tagName === "A" && node.getAttribute("target") === "_blank") {
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
}

export function sanitizeHtml(html?: string | null): string {
  ensureHook();
  return DOMPurify.sanitize(html || "", OPTIONS) as unknown as string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sanitizes the body and splits it into top-level blocks (so ads can sit between paragraphs). Works on the server. */
export function sanitizeIntoBlocks(html?: string | null): { html: string; isParagraph: boolean }[] {
  ensureHook();
  const fragment = DOMPurify.sanitize(html || "", { ...OPTIONS, RETURN_DOM_FRAGMENT: true }) as unknown as DocumentFragment;
  const blocks: { html: string; isParagraph: boolean }[] = [];
  fragment.childNodes.forEach((node) => {
    if (node.nodeType === 1) {
      const el = node as Element;
      blocks.push({ html: el.outerHTML, isParagraph: el.tagName === "P" && !!el.textContent?.trim() });
    } else if (node.nodeType === 3 && node.textContent?.trim()) {
      blocks.push({ html: `<p>${escapeHtml(node.textContent.trim())}</p>`, isParagraph: true });
    }
  });
  return blocks;
}
