import Link from "next/link";

import Image from "next/image";

export interface TeaserPost {
  id: number;
  title: string;
  slug?: string;
  image?: string | null;
  excerpt?: string | null;
}

/** Homepage magazine teaser — «مجله شهر ساختمانی» (server component). */
export async function MagazineTeaser() {
  let posts: TeaserPost[] = [];
  try {
    const base = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8010/api";
    const res = await fetch(`${base}/shop/posts?per_page=3`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: TeaserPost[] } & TeaserPost[];
      posts = Array.isArray(json.data) ? json.data : (Array.isArray(json) ? json : []);
    }
  } catch {
    // backend down — render nothing rather than a broken block
  }

  if (posts.length === 0) return null;

  return (
    <section className="mx-auto mt-12 w-full max-w-7xl px-4">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-2xl text-primary md:text-3xl">مجله شهر ساختمانی</h2>
        <Link href="/blog" className="text-sm font-bold text-brand hover:underline">
          همه مقالات ←
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {posts.map((p) => (
          <Link
            key={p.id}
            href={`/blog/${p.id}`}
            className="group overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-overlay)]"
          >
            <div className="relative aspect-video w-full overflow-hidden">
              <Image
                src={p.image ?? "/images/articles/placeholder.jpg"}
                alt={p.title}
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover transition-transform group-hover:scale-[1.02]"
              />
            </div>
            <div className="p-4">
              <h3 className="mb-2 line-clamp-2 font-bold leading-7 text-ink">{p.title}</h3>
              {p.excerpt && (
                <p className="line-clamp-2 text-sm leading-6 text-ink-secondary">{p.excerpt}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
