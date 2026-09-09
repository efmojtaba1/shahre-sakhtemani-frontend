import { Icon } from "@/components/atoms/Icon";

function StoreAvatar() {
  return (
    <div
      className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white ring-2 ring-white dark:ring-zinc-800 shadow-sm shadow-emerald-500/20"
      aria-hidden
    >
      <Icon name="shopping-bag" className="w-4 h-4" />
    </div>
  );
}

interface ShopReplyHeaderProps {
  author: string;
}

export function ShopReplyHeader({ author }: ShopReplyHeaderProps) {
  return (
    <div className="flex items-center gap-2.5 mb-2 w-full min-w-0">
      <StoreAvatar />
      <span className="font-dana-medium text-xs text-zinc-600 dark:text-zinc-300 truncate">
        {author}
      </span>
    </div>
  );
}
