/** کد تأیید تحویل ۶ رقمی برای مشتری */
export function generateDeliveryConfirmationCode(): string {
  return String(Math.floor(100_000 + Math.random() * 900_000));
}
