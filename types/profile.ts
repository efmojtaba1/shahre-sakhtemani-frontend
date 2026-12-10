/** داده پروفایل کاربر برای ریدایرکت پس از لاگین */
export interface ProfileDto {
  name: string;
  last_name: string;
  national_id: string;
  email: string;
  mobile: string;
  province: string;
  city: string;
  street_address: string;
  postal_code: string;
}
