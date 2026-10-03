/** مقاله وبلاگ */
export interface MockPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image: string;
  author: string;
  published_at: string;
}

export const MOCK_POSTS: MockPost[] = [
  {
    id: 1,
    slug: "grinder-guide",
    title: "راهنمای انتخاب آسیاب قهوه",
    excerpt: "انواع آسیاب، تنظیم درجه و نگهداری تیغه‌ها.",
    content:
      "انتخاب آسیاب مناسب یکی از مهم‌ترین سرمایه‌گذاری‌های علاقه‌مندان قهوه است. برای اسپرسو درجه ریز و یکنواخت ضروری است؛ برای روش‌های دمی می‌توانید از آسیاب‌های تیغه‌ای یا دیسکی با تنظیم درجه استفاده کنید.",
    cover_image: "/images/blogs/blog-1.png",
    author: "تیم گلدن کافی",
    published_at: "2025-08-20",
  },
  {
    id: 2,
    slug: "roast-levels",
    title: "تفاوت رست لایت و مدیوم",
    excerpt: "چگونه سطح رست بر طعم و عصاره‌گیری اثر می‌گذارد.",
    content:
      "رست لایت اسیدیته و عطر میوه‌ای بیشتری حفظ می‌کند؛ رست مدیوم تعادل شیرینی و تلخی را برای اسپرسو و فیلتر فراهم می‌کند.",
    cover_image: "/images/blogs/blog-2.png",
    author: "تیم گلدن کافی",
    published_at: "2025-09-01",
  },
  {
    id: 3,
    slug: "brew-ratio",
    title: "نسبت آب به قهوه در روش‌های دمی",
    excerpt: "چرا ۱:۱۵ با ۱:۱۷ فرق می‌کند و چطور تنظیمش کنیم.",
    content:
      "برای فیلتر معمولاً نسبت ۱ به ۱۵ تا ۱۷ پیشنهاد می‌شود؛ برای اسپرسو نسبت‌ها کوچک‌تر و زمان عصاره‌گیری مهم‌تر است.",
    cover_image: "/images/blogs/blog-3.png",
    author: "تیم گلدن کافی",
    published_at: "2025-10-05",
  },
  {
    id: 4,
    slug: "storage-tips",
    title: "نگهداری صحیح دانه قهوه",
    excerpt: "ظرف، دما و نور؛ سه عامل مهم تازگی.",
    content:
      "دانه را در ظرف دربسته و دور از نور و رطوبت نگه دارید. آسیاب را تا لحظه دم‌کردن به تعویق بیندازید.",
    cover_image: "/images/blogs/blog-4.png",
    author: "تیم گلدن کافی",
    published_at: "2025-11-18",
  },
];

export function getMockPostBySlug(slug: string): MockPost | undefined {
  return MOCK_POSTS.find((p) => p.slug === slug);
}
