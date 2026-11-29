import { notFound } from "next/navigation";
import Image from "next/image";
import TransitionLink from "@/components/TransitionLink";
import ViewTracker from "@/components/ViewTracker";

interface NewsItem {
  id: string;
  slug: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  likes: number;
  tags: string[];
  active: boolean;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

const TAG_COLORS: Record<string, string> = {
  event: "bg-indigo-600/10 text-indigo-950 border-indigo-600/25",
  announcement: "bg-emerald-700/10 text-emerald-950 border-emerald-700/25",
  update: "bg-sky-600/10 text-sky-950 border-sky-600/25",
  urgent: "bg-rose-600/10 text-rose-950 border-rose-600/25",
  music: "bg-purple-600/10 text-purple-950 border-purple-600/25",
};

function tagColor(tag: string) {
  return TAG_COLORS[tag.toLowerCase()] ?? "bg-charcoal/5 text-charcoal/75 border-charcoal/15";
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

async function getArticle(slug: string): Promise<NewsItem | null> {
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_BACKEND_API_URL ??
      process.env.NEXT_PUBLIC_BASE_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://api.shurerdhara.com"
        : "http://localhost:8000");
    let res = await fetch(`${baseUrl}/api/news/slug/${slug}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      res = await fetch(`${baseUrl}/api/news/${slug}`, {
        next: { revalidate: 60 },
      });
    }
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function getRelatedArticles(currentId: string, currentTags: string[]): Promise<NewsItem[]> {
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_BACKEND_API_URL ??
      process.env.NEXT_PUBLIC_BASE_URL ??
      (process.env.NODE_ENV === "production"
        ? "https://api.shurerdhara.com"
        : "http://localhost:8000");
    const res = await fetch(`${baseUrl}/api/news?active=true`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const all: NewsItem[] = await res.json();

    const others = all.filter((a) => a.id !== currentId && a.active);
    if (!others.length) return [];

    const lowerCurrentTags = (currentTags || []).map((t) => t.toLowerCase());

    // Score by number of matching tags
    const scored = others.map((item) => {
      const itemTags = (item.tags || []).map((t) => t.toLowerCase());
      const overlap = itemTags.filter((t) => lowerCurrentTags.includes(t)).length;
      return { item, score: overlap };
    });

    // Sort by overlap score descending, then by publication date descending
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime()
    );

    return scored.slice(0, 3).map((s) => s.item);
  } catch {
    return [];
  }
}

export default async function NewsArticlePage({
  params,
}: PageProps<"/[lang]/news/[slug]">) {
  const { lang, slug } = await params;
  const article = await getArticle(slug);

  if (!article || !article.active) notFound();

  const relatedArticles = await getRelatedArticles(article.id, article.tags);

  return (
    <div className="min-h-screen bg-parchment text-charcoal pt-28 sm:pt-36 pb-24 selection:bg-crimson/15 selection:text-crimson">
      <ViewTracker articleId={article.id} />

      <div className="max-w-3xl mx-auto px-6 sm:px-8">
        {/* Back navigation */}
        <div className="mb-8">
          <TransitionLink
            href={`/${lang}`}
            className="inline-flex items-center gap-2 text-charcoal/60 hover:text-charcoal text-sm font-medium transition-colors group"
          >
            <svg
              className="w-4 h-4 transition-transform group-hover:-translate-x-1"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M13 8H3M7 4L3 8l4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to home
          </TransitionLink>
        </div>

        {/* Editorial Blog Article Header */}
        <header className="mb-8">
          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className={`text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full border ${tagColor(
                    tag
                  )}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Title */}
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold leading-[1.18] text-charcoal tracking-tight mb-4">
            {article.title}
          </h1>

          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-2 text-charcoal/50 text-xs sm:text-sm pb-6 border-b border-charcoal/10">
            <span className="font-medium text-charcoal/80">Shurer Dhara</span>
            <span>•</span>
            <time dateTime={article.createdAt}>Published {formatDate(article.createdAt)}</time>
            {article.updatedAt && article.updatedAt !== article.createdAt && (
              <>
                <span>•</span>
                <span>Updated {formatDate(article.updatedAt)}</span>
              </>
            )}
          </div>
        </header>

        {/* Featured Article Image */}
        {article.imageUrl && (
          <div className="relative mb-10 rounded-2xl overflow-hidden bg-charcoal/5 border border-charcoal/10 shadow-sm aspect-16/10 sm:aspect-21/10 max-h-[540px]">
            <Image
              src={article.imageUrl}
              alt={article.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              quality={85}
              className="object-cover"
            />
          </div>
        )}

        {/* Article Body - Clean Blog Typography */}
        <article className="text-charcoal/85 text-[17px] sm:text-[19px] leading-[1.8] font-sans whitespace-pre-wrap">
          {article.body}
        </article>
      </div>

      {/* Suggested Related Articles - Wide as footer (max-w-5xl) */}
      {relatedArticles.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 sm:px-8 mt-20 pt-12 border-t border-charcoal/10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-charcoal">
                Suggested Related Articles
              </h2>
              <p className="text-charcoal/50 text-xs sm:text-sm mt-1">
                Discover more announcements, news, and stories from Shurer Dhara
              </p>
            </div>
            <TransitionLink
              href={`/${lang}#notices-preview`}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-crimson hover:text-crimson/80 transition-colors"
            >
              View all articles →
            </TransitionLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedArticles.map((rel) => (
              <TransitionLink
                key={rel.id}
                href={`/${lang}/news/${rel.slug || rel.id}`}
                className="group flex flex-col bg-white/50 hover:bg-white/80 border border-charcoal/10 hover:border-charcoal/20 rounded-2xl overflow-hidden transition-all duration-300 shadow-xs hover:shadow-md"
              >
                {/* Card Thumbnail */}
                <div className="relative aspect-[16/10] overflow-hidden bg-charcoal/5">
                  {rel.imageUrl ? (
                    <Image
                      src={rel.imageUrl}
                      alt={rel.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      quality={75}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full bg-charcoal/5 flex items-center justify-center text-charcoal/30">
                      <svg
                        className="w-8 h-8"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                      >
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <path d="M21 15l-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}
                  {rel.tags?.[0] && (
                    <div className="absolute top-3 left-3">
                      <span
                        className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border shadow-xs ${tagColor(
                          rel.tags[0]
                        )}`}
                      >
                        {rel.tags[0]}
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Info */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] text-charcoal/40 mb-1.5 font-medium">
                      {formatDate(rel.createdAt)}
                    </p>
                    <h3 className="font-semibold text-sm sm:text-base text-charcoal group-hover:text-crimson transition-colors line-clamp-2 leading-snug mb-2 font-display">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-charcoal/60 line-clamp-2 leading-relaxed">
                      {rel.body}
                    </p>
                  </div>

                  <div className="pt-4 mt-3 border-t border-charcoal/5 flex items-center text-xs text-crimson font-medium">
                    <span>Read article</span>
                    <svg
                      className="w-3.5 h-3.5 ml-1 transition-transform group-hover:translate-x-1"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path d="M6 3l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </TransitionLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
