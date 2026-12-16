"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { SearchableMultiSelect } from "@/components/molecules/SearchableMultiSelect";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { Icon } from "@/components/atoms/Icon";
import { AdminImagePreviewModal } from "@/components/molecules/admin/AdminImagePreviewModal";
import { AdminArticleEditor } from "@/components/molecules/admin/AdminArticleEditor";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { AdminLocaleTimeField } from "@/components/molecules/admin/AdminLocaleTimeField";
import {
  ADMIN_ADD_CIRCLE_CLASS,
  ADMIN_IMAGE_CAPTION_BAR_CLASS,
  ADMIN_IMAGE_CAPTION_INPUT_CLASS,
  ADMIN_IMAGE_GALLERY_BOX_CLASS,
  ADMIN_IMAGE_DELETE_BADGE_CLASS,
  ADMIN_IMAGE_HALF_CLASS,
  ADMIN_IMAGE_PAIR_ROW_CLASS,
  ADMIN_THUMB_ARROW_CLASS,
  ADMIN_THUMB_CLASS,
  AdminScrollableGallery,
  useFlipGrid,
} from "@/components/molecules/admin/AdminImagePair";
import { FORM_FIELD_LABEL_CLASS, FORM_PANEL_CLASS, LABEL_TO_FIELD_CLASS, PRODUCT_TAB_ACTIVE_CLASS, PRODUCT_TAB_IDLE_CLASS, SPECS_TAB_CLASS, SUBMIT_PRODUCT_BUTTON_CLASS, TAB_CONTENT_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import {
  useAdminPostProductSearch,
  type AdminPost,
  type AdminPostFormValues,
  type AdminPostProduct,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { shapeDigitsByContext } from "@/lib/i18n/format";
import {
  articleContentH2s,
  articleContentIsEmpty,
  articleContentWordCount,
  articleMarkdownToHtml,
  isArticleHtml,
} from "@/lib/article-content";
import { openArticlePreview } from "@/lib/article-preview";
import { combineDiscountCodeDateTime, parseDiscountCodeInstant, splitDiscountCodeDateTime } from "@/lib/discount-code-datetime";
import { gregorianTodayIso } from "@/lib/i18n/locale-date-picker";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { appToast } from "@/lib/toast";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import { SaveIcon } from "@/components/atoms/icons/SaveIcon";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import { prepareImageForUpload } from "@/lib/upload/prepare-image-client";
import { uploadImage } from "@/lib/upload/client";
import { SelectMenu } from "@/components/molecules/SelectMenu";

const STATUS_OPTIONS = [
  { value: 0, label: "پیش‌نویس" },
  { value: 1, label: "منتشر شده" },
  { value: 2, label: "در انتظار تأیید" },
  { value: 3, label: "بایگانی شده" },
];

const TABS = [
  { id: 1, label: "مشخصات", mobile: "مشخصات" },
  { id: 2, label: "تصاویر", mobile: "تصاویر" },
  { id: 3, label: "متن مقاله", mobile: "متن" },
  { id: 4, label: "محصولات مرتبط", mobile: "محصولات" },
  { id: 5, label: "بررسی و انتشار", mobile: "انتشار" },
] as const;

const MAX_PRODUCTS = 50;
const WORDS_PER_MINUTE = 200;

/** هم‌ارتفاع با پیکرهای تاریخ/ساعت همان تب (۴۲px) — پدینگ از SPECS_TAB_CLASS می‌آید */
const FIELD_HEIGHT_CLASS = "min-h-[2.625rem]";
const INPUT_CLASS = `w-full ${FIELD_HEIGHT_CLASS} rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none dark:border-white/20 dark:bg-zinc-800 dark:text-white`;
/** ابعاد تریگر تاریخ/ساعت — دقیقاً هم‌ارتفاع فیلدهای متنی همان تب؛ فونت یک پله بزرگ‌تر چون عدد فارسی ریزتر دیده می‌شود */
const DATE_TIME_TRIGGER_SIZE_CLASS =
  "min-h-[2.625rem] rounded-xl px-4 text-base pe-10";
/** دکمه‌های پیمایش تب — هاور پس‌زمینه، هم‌سان با دکمهٔ «ادامه» تب اول */
/** دکمه های پایین فرم — هم اندازه و هم استایل فرم ویژگی ها */
const BOTTOM_SECONDARY_CLASS = `${ADMIN_SECONDARY_ACTION_CLASS} justify-center hover:bg-orange-300/20`;
const BOTTOM_PRIMARY_CLASS = SUBMIT_PRODUCT_BUTTON_CLASS;
const SMALL_ACTION_CLASS =
  "cursor-pointer rounded-lg border border-gray-200 px-2 py-1 text-xs font-dana text-zinc-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";
/** چیدمان جفت‌تصویر از ماژول مشترک می‌آید تا با فرم محصول یکی بماند */
const IMAGE_HALF_CLASS = ADMIN_IMAGE_HALF_CLASS;
const IMAGE_CAPTION_INPUT_CLASS = ADMIN_IMAGE_CAPTION_INPUT_CLASS;
const IMAGE_CAPTION_BAR_CLASS = ADMIN_IMAGE_CAPTION_BAR_CLASS;
const ADD_CIRCLE_CLASS = ADMIN_ADD_CIRCLE_CLASS;
const THUMB_CLASS = ADMIN_THUMB_CLASS;
const THUMB_ARROW_CLASS = ADMIN_THUMB_ARROW_CLASS;
const IMAGE_GALLERY_BOX_CLASS = ADMIN_IMAGE_GALLERY_BOX_CLASS;
const IMAGE_PAIR_ROW_CLASS = ADMIN_IMAGE_PAIR_ROW_CLASS;

interface ArticleImage {
  key: string;
  url: string;
  previewUrl?: string;
  preferBlob?: boolean;
  path: string | null;
  alt: string;
  uploading: boolean;
}

type PostFieldKey = "title" | "content" | "upload" | "cover";
type PostFieldErrors = Partial<Record<PostFieldKey, string>>;
/** تب مربوط به هر خطا برای پرش خودکار */
const FIELD_TAB: Record<PostFieldKey, number> = { title: 1, cover: 2, upload: 2, content: 3 };

interface AdminPostFormProps {
  title: string;
  onBack: () => void;
  initial?: AdminPost | null;
  submitLabel: string;
  pending: boolean;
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
 * فهرست محصولات قابل انتخاب — وقتی هنوز محصولی به مقاله متصل نشده،
 * نتایج جستجو (و با جستجوی خالی، اولین محصولات فعال) با دکمهٔ افزودن دیده
 * می‌شوند تا لیست بدون انتخاب هم نمایش داده شود.
 */
function AvailableProductsTable({
  products,
  onAdd,
}: {
  products: AdminPostProduct[];
  onAdd: (id: number) => void;
}) {
  const headerClass =
    "admin-table-sticky-th sticky top-0 z-20 bg-gray-50 px-3 py-2.5 align-middle font-dana-medium whitespace-nowrap text-zinc-600 dark:bg-zinc-800 dark:text-gray-300";
  const cellClass = "px-3 py-2 align-middle text-zinc-700 dark:text-white";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <table className="w-full table-fixed border-collapse text-sm font-dana">
          <colgroup>
            <col className="w-16" />
            <col />
            <col className="w-24" />
          </colgroup>
          <thead className="text-xs">
            <tr>
              <th className={`${headerClass} text-center`}>تصویر</th>
              <th className={`${headerClass} text-start`}>نام محصول</th>
              <th className={`${headerClass} text-center`}>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-t border-gray-100 hover:bg-gray-50/50 dark:border-white/10 dark:hover:bg-zinc-800/50"
              >
                <td className={`${cellClass} text-center`}>
                  <span className="relative inline-block h-10 w-10 overflow-hidden rounded-lg bg-gray-100 align-middle dark:bg-white/10">
                    {product.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={uploadedDisplayUrl(product.image_url)}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                  </span>
                </td>
                <td className={`${cellClass} truncate text-start`}>{product.name}</td>
                <td className={`${cellClass} text-center`}>
                  <button
                    type="button"
                    onClick={() => onAdd(product.id)}
                    className={SMALL_ACTION_CLASS}
                  >
                    افزودن
                  </button>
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
  onSubmit,
  onCancel,
}: AdminPostFormProps) {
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
  /** امروز، ساعت و زمان فعلی — مرجع غیرفعال‌سازی تاریخ/ساعت گذشته (بعد از mount تا هیدریشن نشکند) */
  const [nowRef, setNowRef] = useState<{ date: string; time: string; epoch: number } | null>(null);
  useEffect(() => {
    function tick() {
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      setNowRef({
        date: gregorianTodayIso(),
        time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
        epoch: d.getTime(),
      });
    }
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  /** تاریخ ثبت‌شدهٔ مقاله — کف تقویم در حالت ویرایش (تا مقدار قدیمی از دست نرود) */
  const savedPublishDate = splitDiscountCodeDateTime(initial?.published_at ?? "").date;
  const minPublishDate = nowRef
    ? savedPublishDate && savedPublishDate < nowRef.date
      ? savedPublishDate
      : nowRef.date
    : undefined;
  /** ساعت گذشته فقط وقتی مسدود می‌شود که روز انتخاب‌شده امروز باشد و مقاله از قبل منتشر نشده باشد */
  const minPublishTime = (() => {
    if (!nowRef || publishedDate.trim() !== nowRef.date) return null;
    if (initial?.published_at) {
      const saved = parseDiscountCodeInstant(initial.published_at, "start").getTime();
      if (!Number.isNaN(saved) && saved < nowRef.epoch) return null;
    }
    return nowRef.time;
  })();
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
  /** ref آیتم‌های گالری برای انیمیشن نرم جابه‌جایی (FLIP) */
  const galleryItemRefs = useRef(new Map<string, HTMLDivElement>());
  useFlipGrid(galleryItemRefs, gallery);
  /** بزرگنمایی تصویر انتخاب‌شده — مثل فرم محصول */
  const [previewImageSrc, setPreviewImageSrc] = useState<string | null>(null);
  const [products, setProducts] = useState<AdminPostProduct[]>(restored?.products ?? initial?.products ?? []);
  const [productQuery, setProductQuery] = useState("");
  const [fieldErrors, setFieldErrors] = useState<PostFieldErrors>({});
  const productSearch = useAdminPostProductSearch(productQuery);
  const productOptions = useMemo(() => {
    const pool = new Map<number, AdminPostProduct>();
    [...(productSearch.data ?? []), ...products].forEach((p) => pool.set(p.id, p));
    return Array.from(pool.values()).map((p) => ({ id: p.id, name: p.name }));
  }, [products, productSearch.data]);
  /** محصولاتی که هنوز انتخاب نشده‌اند (برای فهرست خالیِ تب محصولات مرتبط) */
  const availableProducts = (productSearch.data ?? []).filter(
    (p) => !products.some((selected) => selected.id === p.id)
  );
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

  // شمارش‌ها از هر دو شکل محتوا (HTML ادیتور یا مارک‌داون قدیمی) پشتیبانی می‌کنند
  const words = articleContentWordCount(content);
  const readingMinutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
  const headings = useMemo(() => articleContentH2s(content), [content]);

  /** پیش‌نمایش مقالهٔ در حال نوشتن در تب جدید */
  const openPreview = () => {
    openArticlePreview({
      title,
      html: isArticleHtml(content) ? content : articleMarkdownToHtml(content),
      coverUrl: cover?.url ?? null,
    });
  };
  const anyUploading = !!cover?.uploading || gallery.some((img) => img.uploading);

  function clearFieldError(key: PostFieldKey) {
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  async function pickCover(file: File) {
    clearFieldError("cover");
    clearFieldError("upload");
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

  /** آپلود تصویر درون‌متن ادیتور — همان مسیر آپلود تصاویر مقاله */
  async function uploadInlineImage(file: File): Promise<string | null> {
    const previewUrl = URL.createObjectURL(file);
    const result = await uploadArticleFile(file, previewUrl);
    URL.revokeObjectURL(previewUrl);
    if (!result.success) {
      appToast.error(result.error);
      return null;
    }
    return resolvePublicImageDisplayUrl(uploadedDisplayUrl(result.url));
  }

  async function pickGallery(files: File[]) {
    clearFieldError("upload");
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

  function validate(): PostFieldErrors {
    const errors: PostFieldErrors = {};
    if (!title.trim()) errors.title = "عنوان مقاله الزامی است.";
    if (articleContentIsEmpty(content)) errors.content = "متن مقاله الزامی است.";
    if (anyUploading) errors.upload = "لطفاً تا پایان آپلود تصاویر صبر کنید.";
    if (!cover?.path) errors.cover = "تصویر شاخص الزامی است.";
    return errors;
  }

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (errors.upload) appToast.error(errors.upload);
    const tabs = (Object.keys(errors) as PostFieldKey[]).map((key) => FIELD_TAB[key]);
    if (tabs.length) {
      setActiveTab(Math.min(...tabs));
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

  const isLast = activeTab === TABS.length;

  /** آمار مقاله: در دسکتاپ کنار عنوان فرم، در موبایل زیر باکس ادیتور */
  const articleStats = (
    <>
      <span>زمان مطالعه: {readingMinutes.toLocaleString("fa-IR")} دقیقه</span>
      <span>{headings.length.toLocaleString("fa-IR")} بخش</span>
      <span>{words.toLocaleString("fa-IR")} کلمه</span>
    </>
  );

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3 w-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">{pageTitle}</h2>
          <div className="hidden items-center gap-3 text-xs font-dana text-gray-500 lg:flex">{articleStats}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={openPreview} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="2.8" />
              </svg>
            </span>
            <span>پیش‌نمایش</span>
          </button>
          <button
            type="submit"
            disabled={pending || anyUploading}
            className={`${ADMIN_USER_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center hover:bg-orange-300/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
          >
            {pending ? (
              <AdminLoadingState variant="dots" className="min-h-6" />
            ) : anyUploading ? (
              "در حال آپلود تصاویر…"
            ) : (
              <>
                <SaveIcon />
                <span>{submitLabel}</span>
              </>
            )}
          </button>
          <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </button>
        </div>
      </div>
      <div className={`${FORM_PANEL_CLASS} relative`}>
        <nav className="flex w-full shrink-0 items-stretch gap-1.5 px-4 pt-3 pb-1" aria-label="مراحل ثبت مقاله">
          {TABS.map((tab, idx) => (
            <Fragment key={tab.id}>
              {idx > 0 && (
                <span className="h-4 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10" aria-hidden />
              )}
              <button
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
            </Fragment>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === 1 && (
            /**
             * overflow-y-auto (به‌جای overflow-hidden) تا در پنجره‌های کوتاه
             * ردیف تاریخ/ساعت انتشار پایین تب بریده و ناپیدا نشود.
             */
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto [&_input]:py-1.5 [&_textarea]:py-1.5">
              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label="عنوان مقاله *"
                  value={title}
                  onChange={(e) => {
                    setTitle(shapeDigitsByContext(e.target.value, "rtl"));
                    clearFieldError("title");
                  }}
                  placeholder="عنوان مقاله را وارد کنید"
                  inputClassName={FIELD_HEIGHT_CLASS}
                  error={fieldErrors.title}
                  inlineError
                  onErrorDismiss={() => clearFieldError("title")}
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
                    inputClassName={FIELD_HEIGHT_CLASS}
                  />
                </div>
                <div className={LABEL_TO_FIELD_CLASS}>
                  <span className={FORM_FIELD_LABEL_CLASS}>وضعیت</span>
                  <SelectMenu
                    value={String(status)}
                    onChange={(next) => setStatus(Number(next))}
                    className={INPUT_CLASS}
                    options={STATUS_OPTIONS.map((o) => ({
                      value: String(o.value),
                      label: o.label,
                    }))}
                  />
                </div>
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <AdminLocaleDateField
                  label="تاریخ انتشار"
                  centerAboveOnMobile
                  compactValue
                  trailingIcon="calendar"
                  sizeClassName={DATE_TIME_TRIGGER_SIZE_CLASS}
                  contentCenter
                  minDate={minPublishDate}
                  value={publishedDate}
                  onChange={setPublishedDate}
                />
                <AdminLocaleTimeField
                  label="ساعت انتشار"
                  contentCenter
                  compactValue
                  sizeClassName={DATE_TIME_TRIGGER_SIZE_CLASS}
                  minTime={minPublishTime}
                  value={publishedTime}
                  onChange={setPublishedTime}
                />
              </div>
              <p className="text-xs font-dana text-gray-500">اختیاری. برای زمان‌بندی انتشار، تاریخ و ساعت آینده را انتخاب کنید.</p>
              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div className={SPECS_TAB_CLASS}>
              <AdminArticleEditor
                value={content}
                onChange={(html) => {
                  setContent(html);
                  clearFieldError("content");
                }}
                onImageUpload={uploadInlineImage}
                error={fieldErrors.content}
                placeholder="مقدمه را اینجا بنویسید. با «تیتر بخش» بخش‌بندی کنید…"
              />
              <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs font-dana text-gray-500 lg:hidden">
                {articleStats}
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className={IMAGE_PAIR_ROW_CLASS}>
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
                      className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                      onClick={() => setPreviewImageSrc(articleImageSrc(cover))}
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
                    <button
                      type="button"
                      className={`${SMALL_ACTION_CLASS} absolute left-2 top-2 bg-white/90 dark:bg-zinc-900/90`}
                      onClick={() => coverInputRef.current?.click()}
                      disabled={cover.uploading}
                    >
                      تعویض
                    </button>
                    {/* حذف تصویر شاخص — همان دکمهٔ گرد حذف تامبنیل‌های گالری، با هاور ظاهر می‌شود */}
                    <button
                      type="button"
                      aria-label="حذف تصویر شاخص"
                      title="حذف تصویر شاخص"
                      onClick={() => setCover(null)}
                      disabled={cover.uploading}
                      className={`${ADMIN_IMAGE_DELETE_BADGE_CLASS} right-1 top-1`}
                    >
                      <Icon name="x-mark" className="h-3 w-3" />
                    </button>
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
                    {fieldErrors.cover ? (
                      <span className="text-xs font-dana text-red-500">{fieldErrors.cover}</span>
                    ) : (
                      <span className="text-xs font-dana text-gray-500">الزامی — تصویر اصلی مقاله</span>
                    )}
                  </button>
                )}
              </div>

              <div className={IMAGE_GALLERY_BOX_CLASS}>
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
                  <AdminScrollableGallery>
                    {gallery.map((img, index) => (
                      <div
                        key={img.key}
                        ref={(el) => {
                          if (el) galleryItemRefs.current.set(img.key, el);
                          else galleryItemRefs.current.delete(img.key);
                        }}
                        className={THUMB_CLASS}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={articleImageSrc(img)}
                          alt=""
                          className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                          onClick={() => setPreviewImageSrc(articleImageSrc(img))}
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
                  </AdminScrollableGallery>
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
                availableProducts.length > 0 ? (
                  <AvailableProductsTable
                    products={availableProducts}
                    onAdd={(id) => updateSelectedProducts([...products.map((p) => p.id), id])}
                  />
                ) : (
                  <p className="text-xs font-dana text-gray-500">محصولی برای انتخاب موجود نیست.</p>
                )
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
          <div className={`grid gap-2 ${isLast ? "grid-cols-12" : activeTab > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {activeTab > 1 && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab - 1)}
                className={`${BOTTOM_SECONDARY_CLASS} ${isLast ? "col-span-4" : ""}`}
              >
                قبلی
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab + 1)}
                className={BOTTOM_PRIMARY_CLASS}
              >
                ادامه
              </button>
            ) : (
              <>
                <button type="button" onClick={onCancel} className={`${BOTTOM_SECONDARY_CLASS} col-span-4`}>
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={pending || anyUploading}
                  className={`${BOTTOM_PRIMARY_CLASS} col-span-4`}
                >
                  {pending ? <AdminLoadingState variant="dots" className="min-h-6" /> : anyUploading ? "در حال آپلود تصاویر…" : submitLabel}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* بزرگنمایی تصویر انتخاب‌شده — مثل فرم محصول */}
      <AdminImagePreviewModal
        open={previewImageSrc !== null}
        src={previewImageSrc}
        onClose={() => setPreviewImageSrc(null)}
      />
    </form>
  );
}
