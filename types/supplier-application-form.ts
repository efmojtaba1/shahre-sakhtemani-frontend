/** مرحله ۱ — اطلاعات هویتی */
export interface SupplierIdentityStep {
  full_name: string;
  national_id: string;
  mobile: string;
  email: string;
}

/** مرحله ۲ — اطلاعات شغلی */
export interface SupplierBusinessStep {
  shop_name: string;
  business_type: string;
  province: string;
  city: string;
  address: string;
  description: string;
}

/** مرحله ۳ — مسیر مدارک آپلود شده */
export interface SupplierDocumentsStep {
  national_card_image: string;
  business_license_image: string;
  shop_photo_image: string;
}

/** فرم کامل درخواست همکاری */
export interface SupplierApplicationFormData
  extends SupplierIdentityStep,
    SupplierBusinessStep,
    SupplierDocumentsStep {}
