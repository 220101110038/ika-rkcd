"use client";

import DOMPurify from "dompurify";
import { useMemo, useSyncExternalStore } from "react";

const ALLOWED_TAGS = ["p", "br", "strong", "b", "em", "i", "u", "s", "a", "h2", "h3", "ul", "ol", "li", "blockquote", "img", "span"];
const ALLOWED_ATTR = ["href", "target", "rel", "src", "alt", "data-list"];

/**
 * HTML kiriman pengunjung tidak pernah dipercaya: hanya tag format dasar yang lolos,
 * tautan dibuka di tab baru, gambar hanya dari https / data:image.
 */
export function sanitizeHtml(html: string): string {
  if (typeof window === "undefined" || !html) return "";
  const purifier = DOMPurify(window);
  purifier.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (!/^(https?:|mailto:|tel:)/i.test(href)) node.removeAttribute("href");
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer nofollow");
    }
    if (node.tagName === "IMG") {
      const src = node.getAttribute("src") ?? "";
      if (!/^(https:|data:image\/(png|jpe?g|webp|gif);)/i.test(src)) node.remove();
      else node.setAttribute("loading", "lazy");
    }
  });
  return purifier.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: [...ALLOWED_ATTR, "loading"] });
}

export type TocItem = { id: string; text: string; level: 2 | 3 };

/** Beri id pada subjudul hasil sanitasi (id buatan sistem, bukan dari kiriman) untuk daftar isi. */
function withHeadingIds(safe: string): { html: string; toc: TocItem[] } {
  const t = document.createElement("template");
  t.innerHTML = safe;
  const toc: TocItem[] = [];
  t.content.querySelectorAll("h2, h3").forEach((h, i) => {
    const text = (h.textContent ?? "").trim();
    if (!text) return;
    const id = `bagian-${i + 1}`;
    h.id = id;
    toc.push({ id, text, level: h.tagName === "H2" ? 2 : 3 });
  });
  return { html: t.innerHTML, toc };
}

const noop = () => () => {};

/** HTML aman + daftar subjudul. DOMPurify butuh DOM: saat render server hasilnya kosong. */
export function useArticle(html: string): { html: string; toc: TocItem[] } {
  const client = useSyncExternalStore(noop, () => true, () => false);
  return useMemo(() => (client && html ? withHeadingIds(sanitizeHtml(html)) : { html: "", toc: [] }), [html, client]);
}

export default function ArticleBody({ html, className = "" }: { html: string; className?: string }) {
  const a = useArticle(html);
  return <div className={`prose-berita ${className}`} dangerouslySetInnerHTML={{ __html: a.html }} />;
}
