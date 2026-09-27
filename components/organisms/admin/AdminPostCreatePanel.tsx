"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useCreatePost,
  type AdminPostFormValues,
} from "@/hooks/queries/use-admin-posts";
import { ADMIN_USER_PANEL_CLASS } from "@/lib/admin-user-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { Icon } from "@/components/atoms/Icon";

const STATUS_OPTIONS = [
  { value: 0, label: "پیش‌نویس" },
  { value: 1, label: "منتشر شده" },
  { value: 2, label: "در انتظار تأیید" },
  { value: 3, label: "بایگانی شده" },
];

const inputCls = "h-11 rounded-xl bg-field px-4 text-sm outline-none";

/**
 * فرم ایجاد مقالهٔ جدید — وبلاگ
 */
export function AdminPostCreatePanel() {
  const { t } = useLocale();
  const router = useRouter();
  const create = useCreatePost();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState(0);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);

  const submit = () => {
    setErr(null);
    if (!title.trim() || !content.trim()) {
      setErr("عنوان و متن مقاله الزامی هستند.");
      return;
    }
    if (!image) {
      setErr("تصویر شاخص الزامی است.");
      return;
    }
    const values: AdminPostFormValues = {
      title: title.trim(),
      content: content.trim(),
      slug: slug.trim() || undefined,
      status,
      tags: [],
      image,
      imageChanged: true,
    };
    create.mutate(values, {
      onSuccess: () => {
        router.push("/admin/posts");
      },
      onError: (e) => setErr(e.message),
    });
  };

  return (
    <div className={ADMIN_USER_PANEL_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          ایجاد مقاله جدید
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
            placeholder="عنوان مقاله را وارد کنید"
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
            placeholder="my-article"
            dir="ltr"
            className="w-full"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-gray-300">
            تصویر شاخص <span className="text-red-500">*</span>
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setImage(f);
              if (f) {
                setImagePreview(URL.createObjectURL(f));
              } else {
                setImagePreview("");
              }
            }}
            className="block w-full text-sm text-zinc-600 file:ml-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand hover:file:bg-brand/20 dark:text-gray-300"
          />
          {imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagePreview}
              alt="پیش‌نمایش تصویر شاخص"
              className="mt-3 max-h-40 rounded-xl border border-gray-200 object-cover dark:border-white/10"
            />
          )}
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
            placeholder="متن مقاله را وارد کنید"
            rows={12}
            className="w-full rounded-xl bg-field px-4 py-3 text-sm leading-7 outline-none"
          />
        </div>

        {err && <p className="text-sm text-danger">{err}</p>}

        <div className="flex items-center gap-3">
          <Button onClick={submit} disabled={create.isPending}>
            {create.isPending ? "در حال ثبت…" : "انتشار مقاله"}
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
