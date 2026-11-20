"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { Input } from "@/components/atoms/Input";
import { SearchableMultiSelect } from "@/components/molecules/SearchableMultiSelect";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { Textarea } from "@/components/atoms/Textarea";
import { TextareaScrollbarRail } from "@/components/atoms/TextareaScrollbarRail";
import { Icon } from "@/components/atoms/Icon";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { AdminLocaleTimeField } from "@/components/molecules/admin/AdminLocaleTimeField";
import {
  FORM_FIELD_LABEL_CLASS,
  FORM_PANEL_CLASS,
  LABEL_TO_FIELD_CLASS,
  PRODUCT_TAB_ACTIVE_CLASS,
  PRODUCT_TAB_IDLE_CLASS,
  SPECS_TAB_CLASS,
  TAB_CONTENT_CLASS,
} from "@/components/organisms/admin/AdminProductForm";
import {
  useAdminPostProductSearch,
  type AdminPost,
  type AdminPostAuthor,
  type AdminPostFormValues,
  type AdminPostProduct,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { combineDiscountCodeDateTime, splitDiscountCodeDateTime } from "@/lib/discount-code-datetime";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { appToast } from "@/lib/toast";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import { prepareImageForUpload } from "@/lib/upload/prepare-image-client";
import { uploadImage } from "@/lib/upload/client";

const STATUS_OPTIONS = [
  { value: 0, label: "پیش‌نویس" },
  { value: 1, label: "منتشر شده" },
  { value: 2, label: "در انتظار تأیید" },
  { value: 3, label: "بایگانی شده" },
];

const TABS = [
  { id: 1, label: "مشخصات", mobile: "مشخصات" },
  { id: 2, label: "متن مقاله", mobile: "متن" },
  { id: 3, label: "تصاویر", mobile: "تصاویر" },
  { id: 4, label: "محصولات مرتبط", mobile: "محصولات" },
  { id: 5, label: "بررسی و انتشار", mobile: "انتشار" },
] as const;

const MAX_PRODUCTS = 50;
const WORDS_PER_MINUTE = 200;

const INPUT_CLASS =
  "h-10 w-full rounded-xl bg-field px-4 text-sm font-dana text-ink outline-none dark:text-white";
const ARTICLE_TEXTAREA_CLASS =
  "no-scrollbar min-h-[14rem] w-full flex-1 py-2 pe-1 text-sm leading-7 lg:min-h-0";
const ARTICLE_CONTENT_SELECTOR = "textarea[data-article-content]";
const SMALL_ACTION_CLASS =
  "cursor-pointer rounded-lg border border-gray-200 px-2 py-1 text-xs font-dana text-zinc-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";
const IMAGE_HALF_CLASS =
  "relative flex min-h-0 min-w-0 flex-1 cursor-pointer flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";
const IMAGE_CAPTION_INPUT_CLASS =
  "w-full cursor-text bg-transparent text-center text-[11px] font-dana text-white outline-none placeholder:text-white/60 disabled:opacity-40";
const IMAGE_CAPTION_BAR_CLASS =
  "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 pb-1.5 pt-7";
const ADD_CIRCLE_CLASS =
  "flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-zinc-500 transition-all hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-200 cursor-pointer";
const THUMB_CLASS =
  "group relative aspect-square min-h-0 w-full cursor-pointer overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10";
const THUMB_ARROW_CLASS =
  "absolute top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity hover:bg-black/65 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 disabled:pointer-events-none disabled:opacity-0";

interface ArticleImage {
  key: string;
  url: string;
  previewUrl?: string;
  preferBlob?: boolean;
  path: string | null;
  alt: string;
  uploading: boolean;
}

interface AdminPostFormProps {
  title: string;
  onBack: () => void;
  initial?: AdminPost | null;
  submitLabel: string;
  pending: boolean;
  serverError: string | null;
  onSubmit: (values: AdminPostFormValues) => void;
  onCancel: () => void;
}

function pathFromUrl(url: string): string | null {
  const marker = "/uploads/";
  const index = url.indexOf(marker);
  return index === -1 ? null : url.slice(index + marker.length);
}

function articleImageSrc(img: ArticleImage) {
  if (img.preferBlob && img.previewUrl) return img.previewUrl;
  return resolvePublicImageDisplayUrl(uploadedDisplayUrl(img.url));
}

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

const POST_DRAFT_KEY = "admin-post-create-draft";

type PostDraft = {
  title: string;
  slug: string;
  content: string;
  status: number;
  publishedDate: string;
  publishedTime: string;
  cover: ArticleImage | null;
  gallery: ArticleImage[];
  products: AdminPostProduct[];
  activeTab: number;
};

function readPostDraft(): PostDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(POST_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as PostDraft) : null;
  } catch {
    return null;
  }
}

function writePostDraft(draft: PostDraft) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(POST_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    return;
  }
}

export function clearPostDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(POST_DRAFT_KEY);
  } catch {
    return;
  }
}

function toDraftImage(img: ArticleImage): ArticleImage {
  return { key: img.key, url: img.url, path: img.path, alt: img.alt, uploading: false };
}

function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

async function uploadArticleFile(file: File, previewUrl: string) {
  const prepared = await prepareImageForUpload(file, previewUrl);
  return uploadImage({
    file: prepared.file,
    category: "blogs",
    originalWidth: prepared.originalWidth,
  });
}

function ScrollableGallery({ count, children }: { count: number; children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);
  const [overflowing, setOverflowing] = useState(false);

  function syncSpacer() {
    const grid = scrollRef.current;
    const content = contentRef.current;
    const spacer = spacerRef.current;
    if (!grid) return;
    const contentHeight = Math.max(grid.scrollHeight, content?.scrollHeight ?? 0);
    setOverflowing(contentHeight > grid.clientHeight + 1);
    if (spacer) spacer.style.height = `${contentHeight}px`;
  }

  function mirrorScroll(from: HTMLDivElement | null, to: HTMLDivElement | null) {
    if (syncingRef.current || !from || !to) return;
    syncingRef.current = true;
    to.scrollTop = from.scrollTop;
    syncingRef.current = false;
  }

  useLayoutEffect(() => {
    syncSpacer();
  }, [count, overflowing]);

  useEffect(() => {
    const grid = scrollRef.current;
    if (!grid) return;
    const observer = new ResizeObserver(syncSpacer);
    observer.observe(grid);
    if (contentRef.current) observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [count]);

  return (
    <div className="flex min-h-0 flex-1 items-stretch gap-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-2 dark:border-white/10">
        <div
          ref={scrollRef}
          onScroll={() => mirrorScroll(scrollRef.current, railRef.current)}
          className="admin-list-scroller-hidden min-h-0 min-w-0 flex-1 overflow-y-auto rounded-xl"
        >
          <div ref={contentRef} className="grid min-h-max w-full grid-cols-3 content-start gap-2">
            {children}
          </div>
        </div>
      </div>
      {/* ریل بیرون از قاب گالری؛ عرضش ثابت می‌ماند تا محتوای گرید نلرزد. */}
      <div
        className={`admin-list-scrollbar-rail-outer group hidden w-[15px] shrink-0 flex-col items-center self-stretch overflow-hidden rounded-2xl border border-gray-100 transition-opacity dark:border-white/10 lg:flex ${
          overflowing ? "opacity-100" : "invisible opacity-0"
        }`}
        aria-hidden
      >
        <div
          ref={railRef}
          onScroll={() => mirrorScroll(railRef.current, scrollRef.current)}
          className="admin-list-scrollbar-rail min-h-0 w-[9px] flex-1 overflow-y-auto overflow-x-hidden lg:overscroll-contain"
        >
          <div ref={spacerRef} className="w-px shrink-0" aria-hidden />
        </div>
      </div>
    </div>
  );
}

function ProductSelectionTable({
  products,
  onMove,
  onRemove,
}: {
  products: AdminPostProduct[];
  onMove: (index: number, delta: number) => void;
  onRemove: (id: number) => void;
}) {
  const rowRefs = useRef(new Map<number, HTMLTableRowElement>());
  const tops = useRef(new Map<number, number>());

  useLayoutEffect(() => {
    const next = new Map<number, number>();
    rowRefs.current.forEach((row, id) => {
      const top = row.getBoundingClientRect().top;
      next.set(id, top);
      const prev = tops.current.get(id);
      if (prev !== undefined && Math.abs(prev - top) > 0.5) {
        row.animate(
          [{ transform: `translateY(${prev - top}px)` }, { transform: "translateY(0)" }],
          { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
        );
      }
    });
    tops.current = next;
  }, [products]);

  const headerClass =
    "admin-table-sticky-th sticky top-0 z-20 bg-gray-50 px-3 py-2.5 align-middle font-dana-medium whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-gray-300";
  const cellClass = "px-3 py-2 align-middle text-zinc-700 dark:text-white";
  const iconButtonClass =
    "flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-gray-200 text-zinc-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <table className="w-full table-fixed border-collapse text-sm font-dana">
          <colgroup>
            <col className="w-14" />
            <col className="w-16" />
            <col />
            <col className="w-28" />
          </colgroup>
          <thead className="text-xs">
            <tr>
              <th className={`${headerClass} text-center`}>ردیف</th>
              <th className={`${headerClass} text-center`}>تصویر</th>
              <th className={`${headerClass} text-start`}>نام محصول</th>
              <th className={`${headerClass} text-center`}>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product, index) => (
              <tr
                key={product.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(product.id, el);
                  else rowRefs.current.delete(product.id);
                }}
                className="border-t border-gray-100 hover:bg-gray-50/50 dark:border-white/10 dark:hover:bg-zinc-800/50"
              >
                <td className={`${cellClass} text-center`}>{(index + 1).toLocaleString("fa-IR")}</td>
                <td className={`${cellClass} text-center`}>
                  <span className="relative inline-block h-10 w-10 overflow-hidden rounded-lg bg-gray-100 align-middle dark:bg-white/10">
                    {product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={uploadedDisplayUrl(product.image_url)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    ) : null}
                  </span>
                </td>
                <td className={`${cellClass} truncate text-start`}>{product.name}</td>
                <td className={cellClass}>
                  <div className="flex items-center justify-center gap-1.5">
                    <button type="button" aria-label="جابه‌جایی به بالا" title="بالا" disabled={index === 0} onClick={() => onMove(index, -1)} className={iconButtonClass}>
                      <Icon name="chevron-down-mini" className="h-4 w-4 rotate-180" />
                    </button>
                    <button type="button" aria-label="جابه‌جایی به پایین" title="پایین" disabled={index === products.length - 1} onClick={() => onMove(index, 1)} className={iconButtonClass}>
                      <Icon name="chevron-down-mini" className="h-4 w-4" />
                    </button>
                    <button type="button" aria-label="حذف محصول" title="حذف" onClick={() => onRemove(product.id)} className={`${iconButtonClass} text-red-500`}>
                      <Icon name="x-mark" className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * فرم مشترک ایجاد و ویرایش مقاله — تب‌بندی و استایل فرم محصول
 */
export function AdminPostForm({
  title: pageTitle,
  onBack,
  initial,
  submitLabel,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: AdminPostFormProps) {
  const { user: currentUser } = useAuth();
  const author: AdminPostAuthor | null = initial
    ? (initial.author ?? null)
    : currentUser
      ? {
          id: Number(currentUser.id ?? 0),
          name: [currentUser.first_name, currentUser.last_name]
            .filter((part): part is string => typeof part === "string" && part.trim() !== "")
            .join(" ") || "—",
          avatar: typeof currentUser.avatar === "string" ? currentUser.avatar : null,
        }
      : null;
  const formRef = useRef<HTMLFormElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [restored] = useState<PostDraft | null>(() => (initial ? null : readPostDraft()));
  const [activeTab, setActiveTab] = useState(restored?.activeTab ?? 1);
  const [title, setTitle] = useState(restored?.title ?? initial?.translations?.fa?.title ?? initial?.title ?? "");
  const [slug, setSlug] = useState(restored?.slug ?? initial?.translations?.fa?.slug ?? initial?.slug ?? "");
  const [content, setContent] = useState(restored?.content ?? initial?.translations?.fa?.content ?? initial?.content ?? "");
  const [status, setStatus] = useState(
    restored?.status ?? (typeof initial?.status === "number" ? initial.status : (initial?.status?.value ?? 0))
  );
  const [publishedDate, setPublishedDate] = useState(
    () => restored?.publishedDate ?? splitDiscountCodeDateTime(initial?.published_at ?? "").date
  );
  const [publishedTime, setPublishedTime] = useState(
    () => restored?.publishedTime ?? splitDiscountCodeDateTime(initial?.published_at ?? "").time
  );
  const [cover, setCover] = useState<ArticleImage | null>(() => {
    if (restored) return restored.cover;
    return initial?.image_url
      ? {
          key: "cover",
          url: initial.image_url,
          path: pathFromUrl(initial.image_url),
          alt: initial.image_alt ?? "",
          uploading: false,
        }
      : null;
  });
  const [gallery, setGallery] = useState<ArticleImage[]>(() =>
    restored
      ? restored.gallery
      : (initial?.gallery ?? []).map((img) => ({
          key: `saved-${img.id}`,
          url: img.url,
          path: pathFromUrl(img.url),
          alt: img.alt ?? "",
          uploading: false,
        }))
  );
  const [products, setProducts] = useState<AdminPostProduct[]>(restored?.products ?? initial?.products ?? []);
  const [productQuery, setProductQuery] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const productSearch = useAdminPostProductSearch(productQuery);
  const productOptions = useMemo(() => {
    const pool = new Map<number, AdminPostProduct>();
    [...(productSearch.data ?? []), ...products].forEach((p) => pool.set(p.id, p));
    return Array.from(pool.values()).map((p) => ({ id: p.id, name: p.name }));
  }, [products, productSearch.data]);
  const tagIds = (initial?.tags ?? []).map((tag) => tag.id);

  useEffect(() => {
    if (initial) return;
    writePostDraft({
      title,
      slug,
      content,
      status,
      publishedDate,
      publishedTime,
      cover: cover?.path && !cover.uploading ? toDraftImage(cover) : null,
      gallery: gallery.filter((img) => img.path && !img.uploading).map(toDraftImage),
      products,
      activeTab,
    });
  }, [initial, title, slug, content, status, publishedDate, publishedTime, cover, gallery, products, activeTab]);

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
  const headings = useMemo(
    () =>
      content
        .split("\n")
        .filter((line) => line.startsWith("## "))
        .map((line) => line.slice(3).trim())
        .filter(Boolean),
    [content]
  );
  const anyUploading = !!cover?.uploading || gallery.some((img) => img.uploading);

  function insertAtLineStart(prefix: string) {
    const el = formRef.current?.querySelector<HTMLTextAreaElement>(ARTICLE_CONTENT_SELECTOR) ?? null;
    const start = el?.selectionStart ?? content.length;
    const lineStart = start === 0 ? 0 : content.lastIndexOf("\n", start - 1) + 1;
    setContent(content.slice(0, lineStart) + prefix + content.slice(lineStart));
    requestAnimationFrame(() => {
      el?.focus();
      const caret = start + prefix.length;
      el?.setSelectionRange(caret, caret);
    });
  }

  async function pickCover(file: File) {
    const key = newKey();
    const previewUrl = URL.createObjectURL(file);
    setCover({ key, url: previewUrl, previewUrl, path: null, alt: "", uploading: true });
    const result = await uploadArticleFile(file, previewUrl);
    if (!result.success) {
      appToast.error(result.error);
      setCover(null);
      return;
    }
    setCover((prev) =>
      prev && prev.key === key ? { ...prev, url: result.url, path: result.path, uploading: false } : prev
    );
  }

  async function pickGallery(files: File[]) {
    const picked = files;
    if (!picked.length) return;
    const placeholders = picked.map((file) => ({
      key: newKey(),
      file,
      url: URL.createObjectURL(file),
    }));
    setGallery((prev) => [
      ...prev,
      ...placeholders.map((p) => ({ key: p.key, url: p.url, previewUrl: p.url, path: null, alt: "", uploading: true })),
    ]);
    await Promise.all(
      placeholders.map(async (p) => {
        const result = await uploadArticleFile(p.file, p.url);
        if (!result.success) {
          appToast.error(result.error);
          setGallery((prev) => prev.filter((img) => img.key !== p.key));
          return;
        }
        setGallery((prev) =>
          prev.map((img) =>
            img.key === p.key ? { ...img, url: result.url, path: result.path, uploading: false } : img
          )
        );
      })
    );
  }

  function markCoverPreviewFallback() {
    setCover((prev) => (prev?.previewUrl && !prev.preferBlob ? { ...prev, preferBlob: true } : prev));
  }

  function markGalleryPreviewFallback(key: string) {
    setGallery((prev) =>
      prev.map((img) => (img.key === key && img.previewUrl && !img.preferBlob ? { ...img, preferBlob: true } : img))
    );
  }

  function removeGalleryImage(key: string) {
    setGallery((prev) => prev.filter((img) => img.key !== key));
  }

  function updateSelectedProducts(ids: number[]) {
    const pool = new Map<number, AdminPostProduct>();
    [...products, ...(productSearch.data ?? [])].forEach((p) => pool.set(p.id, p));
    setProducts(
      ids
        .map((id) => pool.get(id))
        .filter((p): p is AdminPostProduct => Boolean(p))
        .slice(0, MAX_PRODUCTS)
    );
  }

  function validate(): { ok: true } | { ok: false; tab: number; message: string } {
    if (!title.trim()) return { ok: false, tab: 1, message: "عنوان مقاله الزامی است." };
    if (!content.trim()) return { ok: false, tab: 2, message: "متن مقاله الزامی است." };
    if (anyUploading) return { ok: false, tab: 3, message: "لطفاً تا پایان آپلود تصاویر صبر کنید." };
    if (!cover?.path) return { ok: false, tab: 3, message: "تصویر شاخص الزامی است." };
    return { ok: true };
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    setLocalError(null);
    const check = validate();
    if (!check.ok) {
      setLocalError(check.message);
      setActiveTab(check.tab);
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      slug: slug.trim() || undefined,
      status,
      publishedAt: publishedDate.trim() ? combineDiscountCodeDateTime(publishedDate, publishedTime) : null,
      tags: tagIds,
      coverPath: cover?.path ?? null,
      coverAlt: cover?.alt.trim() ?? "",
      gallery: gallery
        .filter((img) => img.path)
        .map((img) => ({ path: img.path as string, alt: img.alt.trim() })),
      productIds: products.map((p) => p.id),
    });
  }

  const error = localError ?? serverError;
  const isLast = activeTab === TABS.length;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3 w-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">{pageTitle}</h2>
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 2 && (
            <>
              <button type="button" className={SMALL_ACTION_CLASS} onClick={() => insertAtLineStart("## ")}>تیتر بخش (H2)</button>
              <button type="button" className={SMALL_ACTION_CLASS} onClick={() => insertAtLineStart("### ")}>زیرتیتر (H3)</button>
              <button type="button" className={SMALL_ACTION_CLASS} onClick={() => insertAtLineStart("- ")}>فهرست گلوله‌ای</button>
            </>
          )}
          <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </button>
        </div>
      </div>
      <div className={`${FORM_PANEL_CLASS} relative`}>
        <nav className="flex w-full shrink-0 items-stretch gap-1.5 px-4 pb-1 pt-1" aria-label="مراحل ثبت مقاله">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "step" : undefined}
              className={`min-w-0 flex-[1_1_auto] cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all lg:text-sm ${
                activeTab === tab.id ? PRODUCT_TAB_ACTIVE_CLASS : PRODUCT_TAB_IDLE_CLASS
              }`}
            >
              <span className="lg:hidden">{tab.mobile}</span>
              <span className="hidden lg:inline">
                {tab.id}. {tab.label}
              </span>
            </button>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === 1 && (
            <div className={SPECS_TAB_CLASS}>
              <div className="flex shrink-0 items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-dana text-zinc-600 dark:bg-white/10 dark:text-gray-200">
                  {author?.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={uploadedDisplayUrl(author.avatar)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    author?.name?.charAt(0) ?? "?"
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-dana text-gray-500">نویسنده</p>
                  <p className="truncate text-sm font-dana-medium text-zinc-700 dark:text-white">{author?.name ?? "—"}</p>
                </div>
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label="عنوان مقاله *"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="عنوان مقاله را وارد کنید"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className={LABEL_TO_FIELD_CLASS}>
                  <Input
                    label="نامک (slug)"
                    dir="ltr"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="my-article"
                  />
                </div>
                <div className={LABEL_TO_FIELD_CLASS}>
                  <span className={FORM_FIELD_LABEL_CLASS}>وضعیت</span>
                  <select value={status} onChange={(e) => setStatus(Number(e.target.value))} className={INPUT_CLASS}>
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <AdminLocaleDateField
                  label="تاریخ انتشار"
                  centerAboveOnMobile
                  trailingIcon="calendar"
                  compactValue
                  contentCenter
                  value={publishedDate}
                  onChange={setPublishedDate}
                />
                <AdminLocaleTimeField
                  label="ساعت انتشار"
                  contentCenter
                  compactValue
                  value={publishedTime}
                  onChange={setPublishedTime}
                />
              </div>
              <p className="text-xs font-dana text-gray-500">اختیاری. برای زمان‌بندی انتشار، تاریخ و ساعت آینده را انتخاب کنید.</p>
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className={SPECS_TAB_CLASS}>
              <TextareaScrollbarRail contentKey={content} className="min-h-0 flex-1">
                {(textareaRef) => (
                  <Textarea
                    inputRef={textareaRef}
                    data-article-content=""
                    label="متن مقاله *"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    enterAdvancesFocus={false}
                    fillHeight
                    placeholder={"مقدمه را اینجا بنویسید.\n\n## عنوان بخش اول\nمتن بخش اول…"}
                    className={ARTICLE_TEXTAREA_CLASS}
                  />
                )}
              </TextareaScrollbarRail>
              <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs font-dana text-gray-500">
                <span>{words.toLocaleString("fa-IR")} کلمه</span>
                <span>زمان مطالعه: {readingMinutes.toLocaleString("fa-IR")} دقیقه</span>
                <span>{headings.length.toLocaleString("fa-IR")} بخش</span>
              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void pickCover(file);
                }}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (files.length) void pickGallery(files);
                }}
              />

              <div className={IMAGE_HALF_CLASS}>
                {cover ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={articleImageSrc(cover)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={markCoverPreviewFallback}
                    />
                    {cover.uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-dana text-white">
                        در حال آپلود…
                      </div>
                    )}
                    <div className={IMAGE_CAPTION_BAR_CLASS}>
                      <input
                        type="text"
                        aria-label="متن جایگزین تصویر شاخص"
                        value={cover.alt}
                        disabled={cover.uploading}
                        onChange={(e) => setCover((prev) => (prev ? { ...prev, alt: e.target.value } : prev))}
                        placeholder="متن جایگزین تصویر شاخص…"
                        className={IMAGE_CAPTION_INPUT_CLASS}
                      />
                    </div>
                    <div className="absolute left-2 top-2 flex gap-1.5">
                      <button type="button" className={`${SMALL_ACTION_CLASS} bg-white/90 dark:bg-zinc-900/90`} onClick={() => coverInputRef.current?.click()} disabled={cover.uploading}>
                        تعویض
                      </button>
                      <button type="button" className={`${SMALL_ACTION_CLASS} bg-white/90 text-red-500 dark:bg-zinc-900/90`} onClick={() => setCover(null)} disabled={cover.uploading}>
                        حذف
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label="انتخاب تصویر شاخص"
                    onClick={() => coverInputRef.current?.click()}
                    className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 p-4 text-center hover:bg-gray-50 dark:hover:bg-white/5"
                  >
                    <span className={ADD_CIRCLE_CLASS}>
                      <Icon name="plus" className="h-5 w-5 shrink-0" />
                    </span>
                    <span className="text-sm font-dana text-zinc-700 dark:text-white">تصویر شاخص مقاله</span>
                    <span className="text-xs font-dana text-gray-500">الزامی — تصویر اصلی مقاله</span>
                  </button>
                )}
              </div>

              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden rounded-2xl border border-gray-100 p-2 dark:border-white/10">
                {gallery.length === 0 ? (
                  <button
                    type="button"
                    aria-label="افزودن تصویر به گالری"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-white/5"
                  >
                    <span className={ADD_CIRCLE_CLASS}>
                      <Icon name="plus" className="h-5 w-5 shrink-0" />
                    </span>
                    <span className="text-sm font-dana text-zinc-700 dark:text-white">گالری تصاویر مقاله</span>
                    <span className="text-xs font-dana text-gray-500">اختیاری — تصاویری برای نمایش در صفحه مقاله</span>
                  </button>
                ) : (
                  <ScrollableGallery count={gallery.length}>
                    {gallery.map((img, index) => (
                      <div key={img.key} className={THUMB_CLASS}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={articleImageSrc(img)}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover"
                          onError={() => markGalleryPreviewFallback(img.key)}
                        />
                        {img.uploading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-[10px] font-dana text-white">
                            در حال آپلود…
                          </div>
                        )}
                        <div className={IMAGE_CAPTION_BAR_CLASS}>
                          <input
                            type="text"
                            aria-label="متن جایگزین تصویر"
                            value={img.alt}
                            disabled={img.uploading}
                            onChange={(e) =>
                              setGallery((prev) => prev.map((p) => (p.key === img.key ? { ...p, alt: e.target.value } : p)))
                            }
                            placeholder="متن جایگزین تصویر…"
                            className={IMAGE_CAPTION_INPUT_CLASS}
                          />
                        </div>
                        <button
                          type="button"
                          aria-label="جابه‌جایی به قبل"
                          title="جابه‌جایی به قبل"
                          disabled={index === 0 || img.uploading}
                          onClick={() => setGallery((prev) => moveItem(prev, index, -1))}
                          className={`${THUMB_ARROW_CLASS} right-1`}
                        >
                          <Icon name="chevron-right-mini" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="جابه‌جایی به بعد"
                          title="جابه‌جایی به بعد"
                          disabled={index === gallery.length - 1 || img.uploading}
                          onClick={() => setGallery((prev) => moveItem(prev, index, 1))}
                          className={`${THUMB_ARROW_CLASS} left-1`}
                        >
                          <Icon name="chevron-left-mini" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="حذف تصویر"
                          disabled={img.uploading}
                          onClick={() => removeGalleryImage(img.key)}
                          className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-500/90 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 max-lg:opacity-100 disabled:pointer-events-none disabled:cursor-default disabled:opacity-40"
                        >
                          <Icon name="x-mark" className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      aria-label="افزودن تصویر به گالری"
                      onClick={() => galleryInputRef.current?.click()}
                      className="flex aspect-square w-full cursor-pointer items-center justify-center rounded-xl border border-dashed border-gray-300 text-zinc-500 hover:border-orange-300/60 hover:text-orange-300 dark:border-white/15 dark:text-gray-400"
                    >
                      <Icon name="plus" className="h-5 w-5 shrink-0" />
                    </button>
                  </ScrollableGallery>
                )}
              </div>
            </div>
          )}

          {activeTab === 4 && (
            <div className={`${SPECS_TAB_CLASS} gap-3`} data-field-menu-boundary>
              <SearchableMultiSelect
                menuVariant="combobox"
                keyboardNav
                searchIcon
                showChips={false}
                placeholder="نام محصول را وارد کنید"
                searchPlaceholder="نام محصول را وارد کنید"
                options={productOptions}
                selectedIds={products.map((p) => p.id)}
                onChange={updateSelectedProducts}
                onQueryChange={setProductQuery}
                menuMaxHeight={Number.POSITIVE_INFINITY}
                menuBottomGap={0}
                menuRail={false}
              />
              {products.length === 0 ? (
                <p className="text-xs font-dana text-gray-500">هنوز محصولی به این مقاله متصل نشده است.</p>
              ) : (
                <ProductSelectionTable
                  products={products}
                  onMove={(index, delta) => setProducts((prev) => moveItem(prev, index, delta))}
                  onRemove={(id) => setProducts((prev) => prev.filter((p) => p.id !== id))}
                />
              )}
            </div>
          )}

          {activeTab === 5 && (
            <div className={SPECS_TAB_CLASS}>
              <dl className="grid grid-cols-1 gap-2 text-sm font-dana sm:grid-cols-2">
                <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  <dt className="text-xs text-gray-500">عنوان</dt>
                  <dd className="text-zinc-700 dark:text-white">{title.trim() || "—"}</dd>
                </div>
                <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  <dt className="text-xs text-gray-500">وضعیت</dt>
                  <dd className="text-zinc-700 dark:text-white">{STATUS_OPTIONS.find((o) => o.value === status)?.label}</dd>
                </div>
                <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  <dt className="text-xs text-gray-500">تصویر شاخص</dt>
                  <dd className="text-zinc-700 dark:text-white">{cover ? "انتخاب شده" : "ثبت نشده"}</dd>
                </div>
                <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  <dt className="text-xs text-gray-500">گالری / محصولات</dt>
                  <dd className="text-zinc-700 dark:text-white">
                    {gallery.length.toLocaleString("fa-IR")} تصویر / {products.length.toLocaleString("fa-IR")} محصول
                  </dd>
                </div>
                <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:col-span-2">
                  <dt className="text-xs text-gray-500">فهرست مطالب ({headings.length.toLocaleString("fa-IR")} بخش) — زمان مطالعه {readingMinutes.toLocaleString("fa-IR")} دقیقه</dt>
                  <dd className="mt-1 min-h-0 overflow-y-auto">
                    {headings.length === 0 ? (
                      <span className="text-xs text-gray-500">با افزودن تیتر بخش (H2) در متن، فهرست ساخته می‌شود.</span>
                    ) : (
                      <ol className="list-decimal space-y-0.5 pr-5 text-zinc-700 dark:text-gray-200">
                        {headings.map((h, i) => (
                          <li key={`${h}-${i}`}>{h}</li>
                        ))}
                      </ol>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="shrink-0 px-4 pb-3 pt-2">
          {error && <p className="mb-2 text-sm font-dana text-red-500">{error}</p>}
          <div className={`grid gap-2 ${activeTab > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {activeTab > 1 && (
              <button type="button" onClick={() => setActiveTab(activeTab - 1)} className={`${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`}>
                قبلی
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab + 1)}
                className={`${activeTab > 1 ? ADMIN_SECONDARY_ACTION_CLASS : ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center`}
              >
                ادامه
              </button>
            ) : (
              <div className="flex gap-2">
                <button type="button" onClick={onCancel} className={`${ADMIN_SECONDARY_ACTION_CLASS} justify-center`}>
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={pending || anyUploading}
                  className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center disabled:opacity-60`}
                >
                  {pending ? "در حال ثبت…" : anyUploading ? "در حال آپلود تصاویر…" : submitLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
