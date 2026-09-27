/**
 * پیشنهادهای سریع — ردیف اول.
 * هر قالب یک برچسب فارسی و یک نام سیستمی انگلیسی دارد که در کارت نقش
 * زیر برچسب نمایش داده می‌شود.
 */
export const ADMIN_ROLE_TEMPLATE_KEYS = [
  "admin.roleTemplateAdmin",
  "admin.roleTemplateCourier",
  "admin.roleTemplateBarista",
  "admin.roleTemplateSeller",
  "admin.roleTemplateMarketer",
  "admin.roleTemplateWriter",
  "admin.roleTemplateAccountant",
  "admin.roleTemplateSupport",
] as const;

/** با کلیک روی «…» در انتهای ردیف */
export const ADMIN_ROLE_TEMPLATE_MORE_KEYS = [
  "admin.roleTemplateWarehouse",
  "admin.roleTemplatePurchasing",
] as const;

/** نام سیستمی (انگلیسی) متناظر هر کلید قالب */
export const ROLE_TEMPLATE_SLUGS: Record<string, string> = {
  "admin.roleTemplateAdmin": "admin",
  "admin.roleTemplateCourier": "courier",
  "admin.roleTemplateBarista": "barista",
  "admin.roleTemplateSeller": "seller",
  "admin.roleTemplateMarketer": "marketer",
  "admin.roleTemplateWriter": "writer",
  "admin.roleTemplateAccountant": "accountant",
  "admin.roleTemplateSupport": "support",
  "admin.roleTemplateWarehouse": "warehouse",
  "admin.roleTemplatePurchasing": "purchasing",
};
