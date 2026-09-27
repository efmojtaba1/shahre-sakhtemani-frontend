"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminPost,
  useUpdatePost,
  type AdminPostFormValues,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_USER_PANEL_CLASS } from "@/lib/admin-user-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

const STATUS_OPTIONS = [
  { value: 0, label: "پیش‌نویس" },
  { value: 1, label: "منتشر شده" },
  { value: 2, label: "در انتظار تأیید" },
  { value: 3, label: "بایگانی شده" },
];

const inputCls = "h-11 rounded-xl bg-field px-4 text-sm outline-none";

/**
 * فرم ویرایش مقاله موجود
 */
export function AdminPostEditPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: post, isLoading } = useAdminPost(id);
  const update = useUpdatePost(id);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState(0);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (post && !ready) {
      const tr = post.translations?.fa ?? {};
      setTitle(tr.title ?? post.title ?? "");
      setSlug(tr.slug ?? post.slug ?? "");
      setContent(tr.content ?? post.content ?? "");
      const st =
        typeof post.status === "number"
          ? post.status
          : post.status?.value ?? 0;
      setStatus(st ?? 0);
      setImagePreview(post.image_url ?? "");
      setReady(true);
    }
  }, [post, ready]);

  const submit = () => {
    setErr(null);
    if (!title.trim() || !content.trim()) {
      setErr("عنوان و متن مقاله الزامی هستند.");
      return;
    }
    const values: AdminPostFormValues = {
      title: title.trim(),
      content: content.trim(),
      slug: slug.trim() || undefined,
      status,
      tags: (post?.tags ?? []).map((tg) => tg.id),
      image,
      imageChanged: !!image,
    };
    update.mutate(values, {
      onSuccess: () => {
        router.push("/admin/posts");
      },
      onError: (e) => setErr(e.message),
    });
  };

  if (isLoading || !ready) {
    return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  }

  return (
    <div className={ADMIN_USER_PANEL_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          ویرایش مقاله
        </h2>
        <button
          type="button"
          onClick={() => router.back()}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="chevron-left" className="h-4 w-4 shrink-0" />
          <span>بازگشت</span>
        </button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            عنوان مقاله <span className="text-red-500">*</span>
          </label>
          <Input
            label=""
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            نامک (slug) — انگلیسی
          </label>
          <Input
            label=""
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            dir="ltr"
            className="w-full"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            تصویر شاخص
          </label>
          {imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagePreview}
              alt="تصویر شاخص فعلی"
              className="mb-3 max-h-32 rounded-xl border border-gray-200 object-cover dark:border-white/10"
            />
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setImage(f);
              if (f) {
                setImagePreview(URL.createObjectURL(f));
              }
            }}
            className="block w-full text-sm text-zinc-600 file:ml-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand hover:file:bg-brand/20 dark:text-gray-300"
          />
          <p className="mt-1 text-xs text-zinc-400">
            در صورت انتخاب فایل جدید، تصویر جایگزین می‌شود.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            وضعیت
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(Number(e.target.value))}
            className={`${inputCls} w-full text-zinc-700 dark:text-white`}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            متن مقاله <span className="text-red-500">*</span>
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={12}
            className="w-full rounded-xl bg-field px-4 py-3 text-sm leading-7 outline-none"
          />
        </div>

        {err && <p className="text-sm text-danger">{err}</p>}

        <div className="flex items-center gap-3">
          <Button onClick={submit} disabled={update.isPending}>
            {update.isPending ? "در حال ذخیره…" : "ذخیره تغییرات"}
          </Button>
          <button
            type="button"
            onClick={() => router.push("/admin/posts")}
            className="text-sm font-medium text-zinc-500 hover:text-zinc-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
