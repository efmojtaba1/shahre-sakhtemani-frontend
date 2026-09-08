---
description: شهر ساختمانی frontend — stack, conventions, phase status
---

# شهر ساختمانی — پروژه فرانت

## Stack
- Next.js 15.5 (App Router, Turbopack) + TypeScript + Tailwind v4 (@theme tokens in globals.css)
- TanStack Query (server state) · Zustand (cart/auth) · react-hook-form + zod
- Fonts: Vazirmatn + Morabba (lib/fonts.ts, files in lib/fonts/)
- Design tokens: palette from Figma — brand #5A57D6/#22247C, header gradient #34328F→#1F1E62, field #EBEDF9

## Structure
- app/(store)/(auth)/(account)/(admin)/(supplier)/ route groups
- components/auth/AuthKit.tsx — AuthSheet, Field, PrimaryButton, GhostButton, OtpInput, Countdown
- components/panel/PanelKit.tsx — PanelShell, StatCard, PanelTable, StatusBadge, PanelCard
- components/layout/ — SiteHeader (full-bleed mobile), Footer, CartDrawer, SideMenu
- features/ — home (HeroSlider autoplay 5s, CategoryRail scroll, PriceTicker, LoyaltySection),
  products (ProductCard/Home), cart (MobileCart), account (AccountShell, TrackingMap),
  ai (AiAssistant floating), tools (MaterialCalculator)
- lib/api/ — client (axios+token), auth (real Laravel routes), products, orders, ai
- lib/i18n — fa/en/ar + IP-detect → en for non-Iran; LangSwitcher in header

## Conventions
- Auth pages = bottom-sheet on mobile, centered modal on desktop, NO page scroll (max-h-94dvh)
- Mobile-first full-bleed header/banner; desktop container 1280/1440
- همه فرم‌های استعلام/صادرات: first field = عمده/خورده
- Numbers: .num class (Roboto, latin digits, dir ltr)
- Build check: `npm run build` must be 0 warnings 0 errors before finishing

## API
- Real Laravel backend: F:\Programing\projects\ShahreSakhtemani (routes/api.php is source of truth)
- Passkey backend lives in F:\Programing\projects\Laravel_13 (PasskeyAuthController) — port pending
- docs/api-endpoints-needed.md lists everything frontend calls (✅/🔶/❌ markers)

## Phase status (all built, verified by build)
1 Storefront (home/products/single/cart/checkout/blog) · 2 Account panel · 3 Footer ·
4 Admin+Supplier panels · 5 competitive gap (price ticker, inquiry, compare, credit, export, pay-link) ·
6 AI assistant + material calculator · 7 projects/loyalty/guides · 8 i18n+map+delivery-slot

## Known pending (backend work)
- /orders POST, /coupons/check, /orders/{id}/pay routes (controllers exist, routes unregistered)
- inquiries, /ai/chat, market-prices, pay-links, exports endpoints — new
- Passkey routes migration from Laravel_13
