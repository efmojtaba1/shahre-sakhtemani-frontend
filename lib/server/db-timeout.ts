/**
 * محدودیت زمان برای کوئری‌های Prisma تا UI در انتظار DB گیر نکند
 */
export async function withDbTimeout<T>(
  promise: Promise<T>,
  ms = 4000
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("DB_TIMEOUT")), ms);
    }),
  ]);
}
