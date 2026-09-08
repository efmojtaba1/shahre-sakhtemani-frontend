import localFont from "next/font/local";
type LocalFont = ReturnType<typeof localFont> & { variable: string };

/**
 * Fonts per Figma: Vazirmatn (body), Morabba (display), Roboto (latin digits/prices)
 * Download Vazirmatn & Morabba woff2 into public/fonts (see fonts/README.md)
 */
export const vazirmatn: LocalFont = localFont({
  src: [
    { path: "./fonts/Vazirmatn-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Vazirmatn-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Vazirmatn-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Vazirmatn-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const morabba: LocalFont = localFont({
  src: [
    { path: "./fonts/Morabba-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-morabba",
  display: "swap",
});

export const robotoNum: LocalFont = localFont({
  src: [
    { path: "./fonts/Roboto-Medium.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-roboto-num",
  display: "swap",
});
