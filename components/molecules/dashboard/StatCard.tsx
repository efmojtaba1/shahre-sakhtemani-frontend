import { Icon } from "@/components/atoms/Icon";

interface StatCardProps {
  label: string;
  value: string;
  icon?: string;
  trend?: string;
  /** حالت عادی: border و متن نارنجی (مثل hover بقیه آیتم‌ها) */
  active?: boolean;
}

/**
 * کارت آمار داشبورد
 */
export function StatCard({
  label,
  value,
  icon,
  trend,
  active,
}: StatCardProps) {
  return (
    <div
      className={`group rounded-2xl px-4 py-3.5 cursor-pointer transition-all duration-150 ${
        active
          ? "bg-white dark:bg-zinc-800 border border-[rgb(253_186_116/0.5)] dark:border-orange-300/25 shadow shadow-orange-200/40 dark:shadow-orange-900/20 hover:bg-orange-100/25 dark:hover:bg-orange-900/10 hover:border-orange-300/70 dark:hover:border-orange-300/40 hover:shadow-md hover:shadow-orange-200/50 dark:hover:shadow-orange-900/25"
          : "bg-white dark:bg-zinc-800 border border-gray-100/80 dark:border-white/5 shadow-sm shadow-gray-200/50 dark:shadow-black/10 hover:border-[rgb(253_186_116/0.5)] dark:hover:border-orange-300/25"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <p className={`text-sm font-dana truncate transition-colors ${
            active
              ? "text-[rgb(234_88_12)] dark:text-[rgb(253_186_116)] group-hover:text-[rgb(200_70_10)] dark:group-hover:text-[rgb(253_186_116)]"
              : "text-gray-400 dark:text-gray-500 group-hover:text-[rgb(234_88_12)] dark:group-hover:text-[rgb(253_186_116)]"
          }`}>
            {label}
          </p>
          <span className={`text-xl font-dana-demibold whitespace-nowrap transition-colors ${
            active
              ? "text-[rgb(234_88_12)] dark:text-[rgb(253_186_116)] group-hover:text-[rgb(200_70_10)] dark:group-hover:text-[rgb(253_186_116)]"
              : "text-zinc-800 dark:text-white group-hover:text-[rgb(234_88_12)] dark:group-hover:text-[rgb(253_186_116)]"
          }`}>
            {value}
          </span>
          {trend && (
            <span className="text-[11px] font-dana text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {trend}
            </span>
          )}
        </div>
        {icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
            active
              ? "bg-[rgb(253_186_116/0.2)] dark:bg-[rgb(253_186_116/0.1)] text-[rgb(234_88_12)] dark:text-[rgb(253_186_116)] group-hover:text-[rgb(200_70_10)] dark:group-hover:text-[rgb(253_186_116)]"
              : "bg-gray-100 dark:bg-zinc-700 text-gray-400 dark:text-gray-500 group-hover:text-[rgb(234_88_12)] dark:group-hover:text-[rgb(253_186_116)]"
          }`}>
            <Icon name={icon} className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );
}
