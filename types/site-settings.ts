import type {
  PaymentProviderOption,
  SmsProviderOption,
} from "@/lib/config/integrations";

/** تنظیمات سایت که از API لاراول می‌آید */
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
