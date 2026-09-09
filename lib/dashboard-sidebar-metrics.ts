import {
  ADMIN_BOTTOM_NAV,
  ADMIN_NAV_GROUPS,
  ADMIN_STANDALONE_NAV,
} from "@/config/dashboard-nav";

/** وقتی همهٔ گروه‌های منو بسته‌اند — فشرده تا همهٔ آیتم‌ها در ارتفاع پنل جا شوند */
const COLLAPSED_ALL_GROUPS_METRICS = {
  panelVerticalPadding: 32,
  logoBlock: 48,
  navLinkHeight: 36,
  groupHeaderHeight: 36,
  groupWrapperTopPadding: 0,
  navItemGap: 2,
  logoutBlock: 52,
  renderBuffer: 6,
} as const;

/** وقتی حداقل یک گروه باز است */
const EXPANDED_NAV_METRICS = {
  panelVerticalPadding: 32,
  logoBlock: 56,
  navLinkHeight: 42,
  groupHeaderHeight: 42,
  groupWrapperTopPadding: 4,
  navItemGap: 4,
  logoutBlock: 64,
  renderBuffer: 0,
} as const;

type SidebarLayoutMetrics = {
  panelVerticalPadding: number;
  logoBlock: number;
  navLinkHeight: number;
  groupHeaderHeight: number;
  groupWrapperTopPadding: number;
  navItemGap: number;
  logoutBlock: number;
  renderBuffer: number;
};

function sidebarHeightFromMetrics(m: SidebarLayoutMetrics): number {
  const standaloneTop = ADMIN_STANDALONE_NAV.length;
  const standaloneBottom = ADMIN_BOTTOM_NAV.length;
  const groupCount = ADMIN_NAV_GROUPS.length;
  const topLevelCount = standaloneTop + groupCount + standaloneBottom;
  const navGaps = Math.max(0, topLevelCount - 1) * m.navItemGap;

  return (
    m.panelVerticalPadding +
    m.logoBlock +
    standaloneTop * m.navLinkHeight +
    standaloneBottom * m.navLinkHeight +
    groupCount * (m.groupWrapperTopPadding + m.groupHeaderHeight) +
    navGaps +
    m.logoutBlock +
    m.renderBuffer
  );
}

/** ارتفاع پنل سایدبار وقتی همهٔ گروه‌های منو بسته‌اند (px) */
export function getDashboardSidebarCollapsedHeightPx(): number {
  return sidebarHeightFromMetrics(COLLAPSED_ALL_GROUPS_METRICS);
}

export const DASHBOARD_SIDEBAR_COLLAPSED_HEIGHT_PX =
  getDashboardSidebarCollapsedHeightPx();

/** هم‌تراز با `md:py-10` در DashboardLayout — بالا + پایین */
export const DASHBOARD_LAYOUT_VERTICAL_PADDING_CSS = "5rem";

/** ارتفاع سایدبار دسکتاپ: تا سقف محاسبه‌شده، بدون اسکرول صفحه */
export function getDashboardSidebarCollapsedHeightCss(): string {
  return `min(${DASHBOARD_SIDEBAR_COLLAPSED_HEIGHT_PX}px, calc(100vh - ${DASHBOARD_LAYOUT_VERTICAL_PADDING_CSS}))`;
}

/** ارتفاع حداقلی وقتی یک گروه باز است (برای مرجع) */
export const DASHBOARD_SIDEBAR_EXPANDED_NAV_BASE_PX = sidebarHeightFromMetrics(
  EXPANDED_NAV_METRICS
);
