/** پیام خطای ثبت پاسخ نظر — کلید API → کلید i18n */
export function adminReviewReplyErrorKey(
  message: string | undefined
): string {
  switch (message) {
    case "reply_required":
      return "admin.reviewsPanel.replyRequired";
    case "reply_not_allowed":
      return "admin.reviewsPanel.replyNotAllowed";
    case "reply_prisma_outdated":
      return "admin.reviewsPanel.replyPrismaOutdated";
    case "reply_db_schema":
      return "admin.reviewsPanel.replyDbSchema";
    default:
      return "common.error";
  }
}
