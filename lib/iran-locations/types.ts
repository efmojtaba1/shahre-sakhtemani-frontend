export interface IranProvince {
  id: number;
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  phone_code?: string | number | null;
  lat?: string | number | null;
  lon?: string | number | null;
}

export interface IranCity {
  id: number;
  province_id: number;
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  is_county?: boolean;
  lat?: string | number | null;
  lon?: string | number | null;
}

export interface ProvinceCityValue {
  provinceId: number | null;
  provinceName: string;
  cityName: string;
  cityId: number | null;
}
