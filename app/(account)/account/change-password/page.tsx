"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { toApiError } from "@/lib/api/client";
import { userApi } from "@/lib/api/orders";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";

const schema = z
  .object({
    current: z.string().min(6, "رمز فعلی را وارد کنید"),
    next: z.string().min(6, "رمز جدید حداقل ۶ کاراکتر باشد"),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, {
    message: "تکرار رمز عبور مطابقت ندارد",
    path: ["confirm"],
  });

type Form = z.infer<typeof schema>;

/** Change password per Figma «change-password». */
export default function ChangePasswordPage() {
  const form = useForm<Form>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (d: Form) =>
      userApi.changePassword({
        current_password: d.current,
        new_password: d.next,
        new_password_confirmation: d.confirm,
      }),
    onSuccess: () => form.reset(),
  });

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">تغییر کلمه عبور</h1>

      <form
        onSubmit={form.handleSubmit((d) => mutation.mutate(d))}
        className="max-w-md space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800"
      >
        <Field
          label="رمز عبور فعلی"
          type="password"
          dir="ltr"
          error={form.formState.errors.current?.message}
          {...form.register("current")}
        />
        <Field
          label="رمز عبور جدید"
          type="password"
          dir="ltr"
          error={form.formState.errors.next?.message}
          {...form.register("next")}
        />
        <Field
          label="تکرار رمز عبور جدید"
          type="password"
          dir="ltr"
          error={form.formState.errors.confirm?.message}
          {...form.register("confirm")}
        />

        {mutation.isSuccess && (
          <p className="text-sm text-success">رمز عبور با موفقیت تغییر کرد ✓</p>
        )}
        {mutation.isError && (
          <p className="text-sm text-danger">{toApiError(mutation.error).message}</p>
        )}

        <PrimaryButton type="submit" loading={mutation.isPending} className="h-12 w-full">
          ذخیره تغییرات
        </PrimaryButton>
      </form>
    </AccountShell>
  );
}
