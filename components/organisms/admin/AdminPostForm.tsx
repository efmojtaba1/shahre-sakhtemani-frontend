"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/atoms/Button";
import { ImageUploader } from "@/components/organisms/ImageUploader";
import {
  useAdminPostProductSearch,
  type AdminPost,
  type AdminPostFormValues,
  type AdminPostProduct,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_USER_PANEL_CLASS } from "@/lib/admin-user-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { ImageUploadSuccess } from "@/types/upload";

const STATUS_OPTIONS = [
  { value: 0, label: "پیش‌نویس" },
  { value: 1, label: "منتشر شده" },
  { value: 2, label: "در انتظار تأیید" },
  { value: 3, label: "بایگانی شده" },
];

const MAX_GALLERY = 20;
const MAX_PRODUCTS = 50;
const WORDS_PER_MINUTE = 200;

const CARD = "flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-white/10 dark:bg-zinc-800";
const LABEL = "text-sm font-medium text-zinc-600 dark:text-gray-300";
const HINT = "text-xs text-zinc-400 dark:text-zinc-500";
const INPUT = "h-11 w-full rounded-xl bg-field px-4 text-sm text-zinc-700 outline-none dark:text-white";
const SMALL_BUTTON = "rounded-lg border border-gray-200 px-2 py-1 text-xs text-zinc-600 hover:bg-gray-50 disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";

interface GalleryDraft {
  key: string;
  path: string;
  url: string;
  alt: string;
}

function pathFromUrl(url: string): string | null {
  const marker = "/uploads/";
  const index = url.indexOf(marker);
  return index === -1 ? null : url.slice(index + marker.length);
}

function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function moveItem<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

interface AdminPostFormProps {
  initial?: AdminPost | null;
  submitLabel: string;
  pending: boolean;
  serverError: string | null;
  onSubmit: (values: AdminPostFormValues) => void;
  onCancel: () => void;
}

/**
 * فرم مشترک ایجاد و ویرایش مقاله — تصویر شاخص، گالری، محصولات مرتبط، فهرست مطالب
 */
export function AdminPostForm({
  initial,
  submitLabel,
  pending,
  serverError,
  onSubmit,
  onCancel,
}: AdminPostFormProps) {
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const [title, setTitle] = useState(initial?.translations?.fa?.title ?? initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.translations?.fa?.slug ?? initial?.slug ?? "");
  const [content, setContent] = useState(initial?.translations?.fa?.content ?? initial?.content ?? "");
  const [status, setStatus] = useState(
    typeof initial?.status === "number" ? initial.status : (initial?.status?.value ?? 0)
  );
  const [publishedAt, setPublishedAt] = useState(toLocalInput(initial?.published_at));
  const [coverUrl, setCoverUrl] = useState<string | null>(initial?.image_url ?? null);
  const [coverPath, setCoverPath] = useState<string | null>(null);
  const [coverKey, setCoverKey] = useState(0);
  const [gallery, setGallery] = useState<GalleryDraft[]>(
    (initial?.gallery ?? []).flatMap((img) => {
      const path = pathFromUrl(img.url);
      return path ? [{ key: `${img.id}`, path, url: img.url, alt: img.alt ?? "" }] : [];
    })
  );
  const [galleryKey, setGalleryKey] = useState(0);
  const [products, setProducts] = useState<AdminPostProduct[]>(initial?.products ?? []);
  const [productQuery, setProductQuery] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const productSearch = useAdminPostProductSearch(productQuery);
  const tagIds = (initial?.tags ?? []).map((tag) => tag.id);

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
  const headings = content
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => line.slice(3).trim())
    .filter(Boolean);

  function insertAtLineStart(prefix: string) {
    const el = contentRef.current;
    const start = el?.selectionStart ?? content.length;
    const lineStart = start === 0 ? 0 : content.lastIndexOf("\n", start - 1) + 1;
    const next = content.slice(0, lineStart) + prefix + content.slice(lineStart);
    setContent(next);
    requestAnimationFrame(() => {
      el?.focus();
      const caret = start + prefix.length;
      el?.setSelectionRange(caret, caret);
    });
  }

  function handleSubmit() {
    setLocalError(null);
    if (!title.trim() || !content.trim()) {
      setLocalError("عنوان و متن مقاله الزامی هستند.");
      return;
    }
    if (!coverPath && !coverUrl) {
      setLocalError("تصویر شاخص الزامی است.");
      return;
    }
    onSubmit({
      title: title.trim(),
      content: content.trim(),
      slug: slug.trim() || undefined,
      status,
      publishedAt: publishedAt || null,
      tags: tagIds,
      coverPath,
      gallery: gallery.map((item) => ({ path: item.path, alt: item.alt.trim() })),
      productIds: products.map((p) => p.id),
    });
  }

  function handleCoverUploaded(result: ImageUploadSuccess) {
    setCoverPath(result.path);
    setCoverUrl(result.url);
    setCoverKey((k) => k + 1);
  }

  function handleGalleryUploaded(result: ImageUploadSuccess) {
    setGallery((prev) =>
      prev.length >= MAX_GALLERY
        ? prev
        : [...prev, { key: result.path, path: result.path, url: result.url, alt: "" }]
    );
    setGalleryKey((k) => k + 1);
  }

  function addProduct(product: AdminPostProduct) {
    setProducts((prev) =>
      prev.some((p) => p.id === product.id) || prev.length >= MAX_PRODUCTS ? prev : [...prev, product]
    );
    setProductQuery("");
  }

  const error = localError ?? serverError;

  return (
    <div className={ADMIN_USER_PANEL_CLASS}>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <div className={CARD}>
            <label className={LABEL}>
              عنوان مقاله <span className="text-red-500">*</span>
            </label>
            <input className={INPUT} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان مقاله را وارد کنید" />
            <label className={LABEL}>نامک (slug)</label>
            <input dir="ltr" className={INPUT} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="my-article" />
            <p className={HINT}>برای آدرس انگلیسی مقاله. خالی بماند اشکالی ندارد.</p>
          </div>

          <div className={CARD}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className={LABEL}>
                متن مقاله <span className="text-red-500">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={SMALL_BUTTON} onClick={() => insertAtLineStart("## ")}>تیتر بخش (H2)</button>
                <button type="button" className={SMALL_BUTTON} onClick={() => insertAtLineStart("### ")}>زیرتیتر (H3)</button>
                <button type="button" className={SMALL_BUTTON} onClick={() => insertAtLineStart("- ")}>فهرست گلوله‌ای</button>
              </div>
            </div>
            <textarea
              ref={contentRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              placeholder={"مقدمه را اینجا بنویسید.\n\n## عنوان بخش اول\nمتن بخش اول…"}
              className="w-full rounded-xl bg-field px-4 py-3 text-sm leading-7 text-zinc-700 outline-none dark:text-white"
            />
            <p className={HINT}>
              هر خط جدید با «## » تیتر بخش است و در فهرست مطالب نمایش داده می‌شود. فاصله‌ی خالی بین پاراگراف‌ها می‌گذارد.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <span>{words.toLocaleString("fa-IR")} کلمه</span>
              <span>زمان مطالعه: {readingMinutes.toLocaleString("fa-IR")} دقیقه</span>
              <span>{headings.length.toLocaleString("fa-IR")} بخش</span>
            </div>
          </div>

          <div className={CARD}>
            <h3 className={LABEL}>فهرست مطالب</h3>
            {headings.length === 0 ? (
              <p className={HINT}>با افزودن تیتر بخش (H2) به متن، فهرست مطالب ساخته می‌شود.</p>
            ) : (
              <ol className="list-decimal space-y-1 pr-5 text-sm text-zinc-700 dark:text-gray-200">
                {headings.map((h, i) => (
                  <li key={`${h}-${i}`}>{h}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className={CARD}>
            <label className={LABEL}>وضعیت</label>
            <select value={status} onChange={(e) => setStatus(Number(e.target.value))} className={INPUT}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <label className={LABEL}>زمان انتشار</label>
            <input type="datetime-local" dir="ltr" className={INPUT} value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} />
            <p className={HINT}>اختیاری. برای زمان‌بندی انتشار، تاریخ آینده را انتخاب کنید.</p>
          </div>

          <div className={CARD}>
            <label className={LABEL}>
              تصویر شاخص <span className="text-red-500">*</span>
            </label>
            {coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} alt="تصویر شاخص" className="max-h-40 w-full rounded-xl border border-gray-200 object-cover dark:border-white/10" />
            )}
            <ImageUploader
              key={`cover-${coverKey}`}
              category="blogs"
              label={coverUrl ? "جایگزینی تصویر شاخص" : "آپلود تصویر شاخص"}
              showAdvancedOptions={false}
              onUploaded={handleCoverUploaded}
              className="max-w-none p-4 shadow-none"
            />
          </div>

          <div className={CARD}>
            <label className={LABEL}>گالری تصاویر ({gallery.length.toLocaleString("fa-IR")} از {MAX_GALLERY.toLocaleString("fa-IR")})</label>
            {gallery.map((item, index) => (
              <div key={item.key} className="flex items-start gap-2 rounded-xl border border-gray-100 p-2 dark:border-white/10">
                <Image src={item.url} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-lg object-cover" unoptimized />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <input
                    className="h-9 w-full rounded-lg bg-field px-3 text-xs text-zinc-700 outline-none dark:text-white"
                    value={item.alt}
                    onChange={(e) => setGallery((prev) => prev.map((g, i) => (i === index ? { ...g, alt: e.target.value } : g)))}
                    placeholder="توضیح تصویر (alt)"
                  />
                  <div className="flex gap-1.5">
                    <button type="button" className={SMALL_BUTTON} disabled={index === 0} onClick={() => setGallery((prev) => moveItem(prev, index, -1))}>بالا</button>
                    <button type="button" className={SMALL_BUTTON} disabled={index === gallery.length - 1} onClick={() => setGallery((prev) => moveItem(prev, index, 1))}>پایین</button>
                    <button type="button" className={SMALL_BUTTON} onClick={() => setGallery((prev) => prev.filter((_, i) => i !== index))}>حذف</button>
                  </div>
                </div>
              </div>
            ))}
            {gallery.length < MAX_GALLERY && (
              <ImageUploader
                key={`gallery-${galleryKey}`}
                category="blogs"
                label="افزودن تصویر به گالری"
                showAdvancedOptions={false}
                onUploaded={handleGalleryUploaded}
                className="max-w-none p-4 shadow-none"
              />
            )}
          </div>

          <div className={CARD}>
            <label className={LABEL}>محصولات مرتبط ({products.length.toLocaleString("fa-IR")})</label>
            <input
              className={INPUT}
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="جستجوی نام محصول…"
            />
            {productQuery.trim() && (
              <ul className="max-h-48 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-100 dark:divide-white/10 dark:border-white/10">
                {(productSearch.data ?? []).length === 0 ? (
                  <li className="p-3 text-xs text-zinc-500">{productSearch.isFetching ? "در حال جستجو…" : "محصولی یافت نشد"}</li>
                ) : (
                  (productSearch.data ?? []).map((product) => (
                    <li key={product.id}>
                      <button type="button" onClick={() => addProduct(product)} className="w-full p-2 text-right text-xs text-zinc-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-white/5">
                        {product.name}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
            {products.map((product, index) => (
              <div key={product.id} className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 p-2 dark:border-white/10">
                <span className="min-w-0 truncate text-xs text-zinc-700 dark:text-gray-200">{product.name}</span>
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" className={SMALL_BUTTON} disabled={index === 0} onClick={() => setProducts((prev) => moveItem(prev, index, -1))}>بالا</button>
                  <button type="button" className={SMALL_BUTTON} disabled={index === products.length - 1} onClick={() => setProducts((prev) => moveItem(prev, index, 1))}>پایین</button>
                  <button type="button" className={SMALL_BUTTON} onClick={() => setProducts((prev) => prev.filter((p) => p.id !== product.id))}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex items-center gap-3">
        <Button onClick={handleSubmit} disabled={pending}>
          {pending ? "در حال ذخیره…" : submitLabel}
        </Button>
        <button type="button" onClick={onCancel} className={ADMIN_SECONDARY_ACTION_CLASS}>
          انصراف
        </button>
      </div>
    </div>
  );
}
