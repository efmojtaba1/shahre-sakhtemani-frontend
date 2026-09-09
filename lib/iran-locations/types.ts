export interface IranProvince {
  id: number;
  name: string;
  en_name?: string;
  ar_name?: string;
  phone_code?: number;
  lat?: string | number | null;
  lon?: string | number | null;
}

export interface IranCity {
  id: number;
  province_id: number;
  name: string;
  en_name?: string;
  ar_name?: string;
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
