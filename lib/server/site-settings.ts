import {
  isPaymentProviderOption,
  isSmsProviderOption,
  type PaymentProviderOption,
  type SmsProviderOption,
} from "@/lib/config/integrations";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";

export interface SiteSettingsDto {
  shop_name: string;
  support_email: string;
  default_locale: string;
  default_currency: string;
  min_order_amount: number;
  contact_phone: string;
  instagram_id: string;
  telegram_id: string;
  whatsapp_id: string;
  store_address: string;
  working_hours: string;
  active_payment_provider: PaymentProviderOption;
  active_sms_provider: SmsProviderOption;
}

const DEFAULTS: SiteSettingsDto = {
  shop_name: "گلدن کافی",
  support_email: "support@goldencoffee.ir",
  default_locale: "fa",
  default_currency: "IRR",
  min_order_amount: 100_000,
  contact_phone: "",
  instagram_id: "",
  telegram_id: "",
  whatsapp_id: "",
  store_address: "",
  working_hours: "",
  active_payment_provider: "mock",
  active_sms_provider: "mock",
};

let memorySettings: SiteSettingsDto = { ...DEFAULTS };

function rowToDto(row: {
  shopName: string;
  supportEmail: string;
  defaultLocale: string;
  defaultCurrency: string;
  minOrderAmount: number;
  contactPhone: string;
  instagramId: string;
  telegramId: string;
  whatsappId: string;
  storeAddress: string;
  workingHours: string;
  activePaymentProvider: string;
  activeSmsProvider: string;
}): SiteSettingsDto {
  return {
    shop_name: row.shopName,
    support_email: row.supportEmail,
    default_locale: row.defaultLocale,
    default_currency: row.defaultCurrency,
    min_order_amount: row.minOrderAmount,
    contact_phone: row.contactPhone,
    instagram_id: row.instagramId,
    telegram_id: row.telegramId,
    whatsapp_id: row.whatsappId,
    store_address: row.storeAddress,
    working_hours: row.workingHours,
    active_payment_provider: isPaymentProviderOption(row.activePaymentProvider)
      ? row.activePaymentProvider
      : DEFAULTS.active_payment_provider,
    active_sms_provider: isSmsProviderOption(row.activeSmsProvider)
      ? row.activeSmsProvider
      : DEFAULTS.active_sms_provider,
  };
}

export async function getSiteSettings(): Promise<SiteSettingsDto> {
  if (!isDatabaseEnabled()) return memorySettings;

  try {
    const row = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    if (!row) return DEFAULTS;
    return rowToDto(row);
  } catch {
    return DEFAULTS;
  }
}

function mergeSettings(input: Partial<SiteSettingsDto>): SiteSettingsDto {
  const next = { ...memorySettings, ...input };
  if (
    input.active_payment_provider !== undefined &&
    !isPaymentProviderOption(input.active_payment_provider)
  ) {
    next.active_payment_provider = memorySettings.active_payment_provider;
  }
  if (
    input.active_sms_provider !== undefined &&
    !isSmsProviderOption(input.active_sms_provider)
  ) {
    next.active_sms_provider = memorySettings.active_sms_provider;
  }
  return next;
}

function prismaPayload(input: Partial<SiteSettingsDto>) {
  return {
    ...(input.shop_name !== undefined ? { shopName: input.shop_name } : {}),
    ...(input.support_email !== undefined
      ? { supportEmail: input.support_email }
      : {}),
    ...(input.default_locale !== undefined
      ? { defaultLocale: input.default_locale }
      : {}),
    ...(input.default_currency !== undefined
      ? { defaultCurrency: input.default_currency }
      : {}),
    ...(input.min_order_amount !== undefined
      ? { minOrderAmount: input.min_order_amount }
      : {}),
    ...(input.contact_phone !== undefined
      ? { contactPhone: input.contact_phone }
      : {}),
    ...(input.instagram_id !== undefined
      ? { instagramId: input.instagram_id }
      : {}),
    ...(input.telegram_id !== undefined
      ? { telegramId: input.telegram_id }
      : {}),
    ...(input.whatsapp_id !== undefined
      ? { whatsappId: input.whatsapp_id }
      : {}),
    ...(input.store_address !== undefined
      ? { storeAddress: input.store_address }
      : {}),
    ...(input.working_hours !== undefined
      ? { workingHours: input.working_hours }
      : {}),
    ...(input.active_payment_provider !== undefined &&
    isPaymentProviderOption(input.active_payment_provider)
      ? { activePaymentProvider: input.active_payment_provider }
      : {}),
    ...(input.active_sms_provider !== undefined &&
    isSmsProviderOption(input.active_sms_provider)
      ? { activeSmsProvider: input.active_sms_provider }
      : {}),
  };
}

export async function updateSiteSettings(
  input: Partial<SiteSettingsDto>
): Promise<SiteSettingsDto> {
  if (!isDatabaseEnabled()) {
    memorySettings = mergeSettings(input);
    return memorySettings;
  }

  const createData = {
    id: 1,
    shopName: input.shop_name ?? DEFAULTS.shop_name,
    supportEmail: input.support_email ?? DEFAULTS.support_email,
    defaultLocale: input.default_locale ?? DEFAULTS.default_locale,
    defaultCurrency: input.default_currency ?? DEFAULTS.default_currency,
    minOrderAmount: input.min_order_amount ?? DEFAULTS.min_order_amount,
    contactPhone: input.contact_phone ?? DEFAULTS.contact_phone,
    instagramId: input.instagram_id ?? DEFAULTS.instagram_id,
    telegramId: input.telegram_id ?? DEFAULTS.telegram_id,
    whatsappId: input.whatsapp_id ?? DEFAULTS.whatsapp_id,
    storeAddress: input.store_address ?? DEFAULTS.store_address,
    workingHours: input.working_hours ?? DEFAULTS.working_hours,
    activePaymentProvider:
      input.active_payment_provider ?? DEFAULTS.active_payment_provider,
    activeSmsProvider: input.active_sms_provider ?? DEFAULTS.active_sms_provider,
  };

  const row = await prisma.siteSetting.upsert({
    where: { id: 1 },
    create: createData,
    update: prismaPayload(input),
  });

  return rowToDto(row);
}

/** حداقل مبلغ سفارش برای اعتبارسنجی checkout */
export async function getMinOrderAmount(): Promise<number> {
  const s = await getSiteSettings();
  return s.min_order_amount;
}
