/** تبدیل نام فارسی مکان به املای رایج عربی (ی→ي، ک→ك و …) */
export function persianPlaceNameToArabic(name: string): string {
  return name
    .trim()
    .replace(/\u200c/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ی/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/ۀ/g, "ة")
    .replace(/پ/g, "ب")
    .replace(/چ/g, "ج")
    .replace(/ژ/g, "ز");
}

/** نام استاندارد عربی استان‌ها */
export const PROVINCE_ARABIC_NAMES: Record<number, string> = {
  1: "أذربيجان الشرقية",
  2: "أذربيجان الغربية",
  3: "أردبيل",
  4: "أصفهان",
  5: "البرز",
  6: "إيلام",
  7: "بوشهر",
  8: "طهران",
  16: "چهارمحال وبختياري",
  17: "خراسان الجنوبية",
  18: "خراسان الرضوي",
  19: "خراسان الشمالية",
  20: "خوزستان",
  21: "زنجان",
  22: "سمنان",
  23: "سيستان وبلوشستان",
  24: "فارس",
  25: "قزوين",
  26: "قم",
  27: "كردستان",
  28: "كرمان",
  29: "كرمانشاه",
  30: "كهگيلويه وبويرأحمد",
  31: "كلستان",
  32: "جيلان",
  33: "لرستان",
  34: "مازندران",
  35: "مركزي",
  36: "هرمزگان",
  37: "همدان",
  38: "يزد",
};

export function provinceArabicName(
  id: number,
  persianName: string
): string {
  return PROVINCE_ARABIC_NAMES[id] ?? persianPlaceNameToArabic(persianName);
}
