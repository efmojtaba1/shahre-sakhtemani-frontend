/**
 * استان‌ها و شهرهای ایران — از فایل‌های public/Province_and_City (خود پروژه)
 * provinces.json: { "1": {id, name, ...} } — cities.json: { "0": {province_id, id, name, ...} }
 * یک‌بار لود و کش در ماژول.
 */

interface Province { id: number; name: string }
interface City { id: number; province_id: number; name: string }

let _provinces: Province[] | null = null;
let _cities: City[] | null = null;

async function load(): Promise<{ provinces: Province[]; cities: City[] }> {
  if (_provinces && _cities) return { provinces: _provinces, cities: _cities };

  const [pRes, cRes] = await Promise.all([
    fetch("/Province_and_City/provinces.json"),
    fetch("/Province_and_City/cities.json"),
  ]);
  const pRaw = await pRes.json();
  const cRaw = await cRes.json();

  _provinces = Object.values(pRaw) as Province[];
  _cities = Object.values(cRaw) as City[];

  // مرتب‌سازی الفبا
  _provinces.sort((a, b) => a.name.localeCompare(b.name, "fa"));

  return { provinces: _provinces, cities: _cities };
}

export async function getProvinces(): Promise<Province[]> {
  return (await load()).provinces;
}

export async function getCities(provinceId: number): Promise<City[]> {
  const { cities } = await load();
  const list = cities.filter((c) => c.province_id === provinceId);
  return list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
}

/** تبدیل نام استان/شهر به id (برای آدرس ذخیره‌شده) */
export async function findProvinceByName(name: string): Promise<Province | undefined> {
  const { provinces } = await load();
  return provinces.find((p) => p.name === name);
}

/** یافتن استان با id (برای آدرس‌های ذخیره‌شده که فقط id دارند) */
export async function findProvinceById(id: number): Promise<Province | undefined> {
  const { provinces } = await load();
  return provinces.find((p) => p.id === id);
}

/** یافتن شهر با id */
export async function findCityById(id: number): Promise<City | undefined> {
  const { cities } = await load();
  return cities.find((c) => c.id === id);
}
