"use client";

import { useEffect, useRef } from "react";
import { enhanceCodeBlocks } from "@/lib/code-copy";

/** محتوای HTML مقاله + دکمهٔ کپی روی هر بلوک کد (مثل ادیتور) */
export function BlogArticleContent({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) enhanceCodeBlocks(containerRef.current);
  }, [html]);

  return (
    <div
      ref={containerRef}
      className="blog-article-html"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
