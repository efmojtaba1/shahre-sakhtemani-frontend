/** برچسب دکمه‌های فعال/غیرفعال.
 *  هر دو متن در یک خانهٔ گرید رزرو می‌شوند تا با تغییر وضعیت، عرض دکمه
 *  تغییر نکند و چیدمان ردیف جابه‌جا نشود. */
export function AdminToggleLabel({
  active,
  activeLabel,
  inactiveLabel,
}: {
  active: boolean;
  activeLabel: string;
  inactiveLabel: string;
}) {
  return (
    <span className="grid">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {activeLabel}
      </span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {inactiveLabel}
      </span>
      <span className="col-start-1 row-start-1 whitespace-nowrap">
        {active ? activeLabel : inactiveLabel}
      </span>
    </span>
  );
}
