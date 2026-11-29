"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import TransitionLink from "@/components/TransitionLink";

export interface NewsItem {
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
}

interface Props {
  lang: string;
  initialAnnouncement?: NewsItem | null;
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

export default function AnnouncementPopup({ lang, initialAnnouncement }: Props) {
  const [announcement, setAnnouncement] = useState<NewsItem | null>(initialAnnouncement ?? null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // If announcement was provided as prop
    if (initialAnnouncement) {
      const dismissed = sessionStorage.getItem(`dismissed_announcement_${initialAnnouncement.id}`);
      if (!dismissed) {
        setAnnouncement(initialAnnouncement);
        setIsOpen(true);
      }
      return;
    }

    // Otherwise fetch the latest active announcement on client
    const fetchLatestAnnouncement = async () => {
      try {
        const baseUrl =
          process.env.NEXT_PUBLIC_BACKEND_API_URL ??
          process.env.NEXT_PUBLIC_BASE_URL ??
          "http://localhost:8000";
        const res = await fetch(`${baseUrl}/api/news?active=true`);
        if (!res.ok) return;
        const items: NewsItem[] = await res.json();
        const announcements = items.filter(
          (item) => item.active && item.tags?.some((t) => t.toLowerCase() === "announcement")
        );
        if (!announcements.length) return;

        // Sort: pinned first, then newest createdAt
        announcements.sort(
          (a, b) =>
            (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        const latest = announcements[0];
        const dismissed = sessionStorage.getItem(`dismissed_announcement_${latest.id}`);
        if (!dismissed) {
          setAnnouncement(latest);
          setIsOpen(true);
        }
      } catch {
        // Silently catch network errors
      }
    };

    fetchLatestAnnouncement();
  }, [initialAnnouncement]);

  function handleDismiss() {
    if (announcement) {
      sessionStorage.setItem(`dismissed_announcement_${announcement.id}`, "true");
    }
    setIsOpen(false);
  }

  function handleRead() {
    if (announcement) {
      sessionStorage.setItem(`dismissed_announcement_${announcement.id}`, "true");
    }
    setIsOpen(false);
  }

  if (!announcement) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={handleDismiss}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", duration: 0.35, bounce: 0.15 }}
            className="relative w-full max-w-lg bg-[#2b2b2b] text-white rounded-3xl overflow-hidden border border-white/15 shadow-2xl z-10 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close 'X' Button */}
            <button
              type="button"
              onClick={handleDismiss}
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white/80 hover:text-white flex items-center justify-center transition-colors shadow-md backdrop-blur-md"
              aria-label="Close announcement"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Cover Image or Badge Header */}
            {announcement.imageUrl ? (
              <div className="relative w-full h-52 sm:h-60 overflow-hidden bg-black/40">
                <Image
                  src={announcement.imageUrl}
                  alt={announcement.title}
                  fill
                  priority
                  sizes="(max-width: 640px) 100vw, 480px"
                  quality={80}
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2b2b2b] via-transparent to-black/30" />
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/90 text-white shadow-lg backdrop-blur-md">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    Announcement
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-6 pb-0 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-emerald-500/90 text-white shadow-lg">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  Announcement
                </span>
              </div>
            )}

            {/* Content Body */}
            <div className="p-6 sm:p-7 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="text-xs text-white/50 font-medium">
                  {formatDate(announcement.createdAt)}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
                  {announcement.title}
                </h3>
                <p className="text-sm text-white/70 line-clamp-3 leading-relaxed">
                  {announcement.body}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-6 mt-4 border-t border-white/10">
                <TransitionLink
                  href={`/${lang}/news/${announcement.slug || announcement.id}`}
                  onClick={handleRead}
                  className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#b31b20] hover:bg-[#b31b20]/90 text-white font-semibold text-sm transition-transform active:scale-95 shadow-md"
                >
                  <span>Read Article</span>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </TransitionLink>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-4 py-3 rounded-full text-white/60 hover:text-white hover:bg-white/10 text-sm font-medium transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
