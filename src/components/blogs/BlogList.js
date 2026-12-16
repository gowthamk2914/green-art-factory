"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { FiSearch, FiArrowUpRight } from "react-icons/fi";
import {
  IoGridOutline,
  IoLeafOutline,
  IoBagHandleOutline,
  IoFlowerOutline,
  IoBookOutline,
} from "react-icons/io5";

import { getBlogPreviewRequest } from "../../redux/BlogPreview/actions";

const AUTO_ADVANCE_MS = 10000; // move one card every 10 seconds
const SLIDE_MS = 700;          // duration of one slide (keep in sync with the CSS)
const MAX_DOTS = 12;           // above this, a counter replaces the dots

// The API only sends { id, name, slug } per category — no icon. This maps
// known slugs to a pill icon, falling back to a generic leaf for anything
// new the API adds later so a pill never renders without an icon.
const CATEGORY_ICONS = {
  "indoor-plants": IoLeafOutline,
  "plant-care": IoBagHandleOutline,
  succulents: IoFlowerOutline,
  guides: IoBookOutline,
};

function iconForCategory(slug) {
  return CATEGORY_ICONS[slug] || IoLeafOutline;
}

// "Indoor-plants" / "PLANT CARE" / "plant_care" -> "Indoor Plants" / "Plant Care"
// (used for the section heading)
function toTitleCase(value = "") {
  return String(value)
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

// "Indoor-plants" / "Plant Care" -> "INDOOR PLANTS" / "PLANT CARE"
// (used for chips and card badges)
function toUpperLabel(value = "") {
  return String(value).replace(/[-_]+/g, " ").trim().toUpperCase();
}

// Used only for matching, so "Indoor-plants" and "Indoor Plants" are equal
function normalize(value = "") {
  return String(value).replace(/[-_]+/g, " ").trim().toLowerCase();
}

/* ==========================================================================
   One blog card
   ========================================================================== */
function BlogCard({ card, hidden }) {
  return (
    <Link
      href={card.href}
      className="browse-card"
      tabIndex={hidden ? -1 : undefined}
    >
      <div className="browse-card-image-wrap">
        <Image
          src={card.image}
          alt={card.title}
          fill
          sizes="(max-width: 640px) 220px, 260px"
          className="browse-card-image"
        />
        <div className="browse-card-scrim" aria-hidden="true" />
        <span className="browse-card-badge">{card.badge}</span>
      </div>

      <div className="browse-card-body">
        <h3 className="browse-card-title">{card.title}</h3>
        <p className="browse-card-desc">{card.description}</p>
        <span className="browse-card-readmore">
          READ MORE
          <FiArrowUpRight />
        </span>
      </div>
    </Link>
  );
}

/* ==========================================================================
   Looping slider: arrows on both sides, dots, pause / play, swipe.
   Rendered with a `key` from the parent, so changing the filter or search
   starts it again from the first card.
   ========================================================================== */
function BlogSlider({ cards }) {
  const count = cards.length;

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const indexRef = useRef(0);
  const lockedRef = useRef(false);
  const touchStartX = useRef(null);
  const stepTimerRef = useRef(null);

  // repeat = how many times the card list is repeated inside ONE group so a
  // group is always at least as wide as the screen. Two identical groups are
  // rendered, so jumping from index G back to 0 is invisible.
  const [repeat, setRepeat] = useState(1);
  const [step, setStep] = useState(0); // card width + gap, in px
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  const groupSize = count * repeat;

  const setIdx = (value) => {
    indexRef.current = value;
    setIndex(value);
  };

  // Measure the card step and how many repeats are needed to fill the screen
  useEffect(() => {
    function measure() {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      const firstCard = track?.querySelector(".browse-card");
      if (!viewport || !firstCard || count === 0) return;

      const group = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(group).columnGap) || 0;
      const cardStep = firstCard.offsetWidth + gap;
      const needed = Math.max(
        1,
        Math.ceil(viewport.clientWidth / (cardStep * count))
      );

      setStep(cardStep);
      setRepeat(needed);
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [count, repeat]);

  // Hold clicks briefly so fast double-clicks can't break the loop
  const lock = () => {
    lockedRef.current = true;
    setTimeout(() => {
      lockedRef.current = false;
    }, SLIDE_MS + 100);
  };

  const next = useCallback(() => {
    if (lockedRef.current || groupSize === 0) return;
    lock();
    setAnimate(true);
    setIdx(indexRef.current + 1);
  }, [groupSize]);

  const prev = useCallback(() => {
    if (lockedRef.current || groupSize === 0) return;
    lock();

    if (indexRef.current === 0) {
      // jump (without animation) to the identical spot in the second group,
      // then slide back one card
      setAnimate(false);
      setIdx(groupSize);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setAnimate(true);
          setIdx(groupSize - 1);
        })
      );
    } else {
      setAnimate(true);
      setIdx(indexRef.current - 1);
    }
  }, [groupSize]);

  // Jump to the card behind a dot
    const stopSteps = useCallback(() => {
    clearInterval(stepTimerRef.current);
    stepTimerRef.current = null;
  }, []);

  useEffect(() => stopSteps, [stopSteps]);

  // Clicking a dot slides there ONE card at a time, by the shorter way round
  const goTo = useCallback(
    (cardIndex) => {
      stopSteps();

      const current = indexRef.current % count;
      if (cardIndex === current) return;

      const forward = (cardIndex - current + count) % count;
      const backward = count - forward;
      const dir = forward <= backward ? 1 : -1;
      let remaining = dir === 1 ? forward : backward;

      const stepOnce = () => {
        if (dir === 1) next();
        else prev();
        remaining -= 1;
        if (remaining <= 0) stopSteps();
      };

      stepOnce();
      if (remaining > 0) {
        stepTimerRef.current = setInterval(stepOnce, SLIDE_MS + 150);
      }
    },
    [count, next, prev, stopSteps]
  );

  const handlePrev = () => { stopSteps(); prev(); };
  const handleNext = () => { stopSteps(); next(); };

  // After sliding into the second group, silently reset to the first group
  const handleTransitionEnd = (e) => {
    if (e.target !== trackRef.current) return;
    if (indexRef.current >= groupSize) {
      setAnimate(false);
      setIdx(indexRef.current - groupSize);
    }
  };

  // One card every 10 seconds (stops when paused or hovered)
  useEffect(() => {
    if (!isPlaying || isHovered || count < 1) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    const timer = setInterval(next, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [isPlaying, isHovered, count, next]);

  // Swipe left / right on touch screens
  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) < 50) return;
    if (deltaX < 0) next();
    else prev();
  };

  const activeDot = index % count;

  const renderGroup = (groupKey, hidden) => (
    <div
      className="browse-group"
      aria-hidden={hidden ? "true" : undefined}
    >
      {Array.from({ length: repeat }).flatMap((_, copy) =>
        cards.map((card) => (
          <BlogCard
            key={`${groupKey}-${copy}-${card.id}`}
            card={card}
            hidden={hidden}
          />
        ))
      )}
    </div>
  );

  return (
    <>
      {/* Cards with an arrow on each side */}
      <div
        className="browse-stage"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
      >
        <button
          type="button"
          className="browse-arrow isPrev"
          onClick={handlePrev}
          aria-label="Previous articles"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        <div
          className="browse-viewport"
          ref={viewportRef}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div
            className="browse-track"
            ref={trackRef}
            onTransitionEnd={handleTransitionEnd}
            style={{
              transform: `translate3d(${-index * step}px, 0, 0)`,
              transition: animate
                ? `transform ${SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : "none",
            }}
          >
            {renderGroup("a", false)}
            {renderGroup("b", true)}
          </div>
        </div>

        <button
          type="button"
          className="browse-arrow isNext"
          onClick={handleNext}
          aria-label="Next articles"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Dots (or a counter when there are many) + pause / play */}
      <div className="browse-controls">
        {count <= MAX_DOTS ? (
          <div className="browse-dots" role="group" aria-label="Choose an article">
            {cards.map((card, i) => (
              <button
                key={card.id}
                type="button"
                className={`browse-dot${i === activeDot ? " browse-dot-active" : ""}`}
                onClick={() => goTo(i)}
                aria-label={`Go to ${card.title}`}
                aria-current={i === activeDot ? "true" : undefined}
              />
            ))}
          </div>
        ) : (
          <span className="browse-counter" aria-live="polite">
            {activeDot + 1} / {count}
          </span>
        )}

        <button
          type="button"
          className="browse-play"
          onClick={() => setIsPlaying((p) => !p)}
          aria-label={isPlaying ? "Pause automatic sliding" : "Play automatic sliding"}
        >
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="5" y="4" width="5" height="16" rx="1" />
              <rect x="14" y="4" width="5" height="16" rx="1" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
            </svg>
          )}
        </button>
      </div>
    </>
  );
}

export default function BlogList() {
  const dispatch = useDispatch();

  const blogPreviewState = useSelector((state) => state.BlogPreview);
  const {
    loading = false,
    data = { categories: [], posts: [] },
    error = null,
  } = blogPreviewState || {};

  const categories = data?.categories || [];
  const posts = data?.posts || [];

  useEffect(() => {
    dispatch(getBlogPreviewRequest());
  }, [dispatch]);

  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");

  // Scroll-triggered reveal for the filter bar + heading row.
  const filterbarRef = useRef(null);
  const [isHeaderVisible, setIsHeaderVisible] = useState(false);

  useEffect(() => {
    const el = filterbarRef.current;
    if (!el) return;

    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsHeaderVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsHeaderVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // "All Blogs" is a local pseudo-category, not part of the API response.
  // `label` = title case (heading), `chipLabel` = uppercase (chips),
  // `raw` = API name used for matching.
  const pillCategories = useMemo(
    () => [
      {
        id: "all",
        label: "All Blogs",
        chipLabel: "ALL BLOGS",
        raw: "all",
        icon: IoGridOutline,
        count: null,
      },
      ...categories.map((cat) => ({
        id: cat.slug,
        label: toTitleCase(cat.name),
        chipLabel: toUpperLabel(cat.name),
        raw: cat.name,
        icon: iconForCategory(cat.slug),
        count: null,
      })),
    ],
    [categories]
  );

  // Map API posts into the card shape this component renders.
  const cards = useMemo(
    () =>
      posts.map((post) => ({
        id: post.id,
        badge: toUpperLabel(post.category),
        categoryRaw: post.category || "",
        title: post.title,
        description: post.excerpt,
        image: post.image,
        href: `/blog/${post.slug}`,
      })),
    [posts]
  );

  const activePill =
    pillCategories.find((cat) => cat.id === activeCategory) ?? pillCategories[0];
  const activeLabel = activePill.label;

  const filteredCards = cards.filter((card) => {
    const matchesCategory =
      activeCategory === "all" ||
      normalize(card.categoryRaw) === normalize(activePill.raw);

    if (!matchesCategory) return false;

    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      card.title?.toLowerCase().includes(q) ||
      card.description?.toLowerCase().includes(q) ||
      card.badge?.toLowerCase().includes(q)
    );
  });

  // Left-side heading: "All Blogs" by default, and only swaps to the
  // selected category's label when the filter actually changes.
  const [headingLead, ...headingRest] = activeLabel.split(" ");
  const headingAccent = headingRest.join(" ");





  return (
    <section className="browse-section">
      <div className="container">

        {/* search + category filter pills */}
        <div
          ref={filterbarRef}
          className={`browse-filterbar ${
            isHeaderVisible ? "browse-filterbar--visible" : ""
          }`}
        >
          <div className="browse-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="browse-pills">
            {pillCategories.map((cat, i) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  style={{ transitionDelay: `${0.2 + i * 0.05}s` }}
                  className={`browse-pill ${isActive ? "browse-pill-active" : ""}`}
                >
                  <Icon />
                  <span>{cat.chipLabel}</span>
                  {cat.count !== null && (
                    <span className="browse-pill-count">{cat.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* section heading + total */}
        <div
          className={`browse-heading-row ${
            isHeaderVisible ? "browse-heading-row--visible" : ""
          }`}
        >
          {/* key forces a remount on category change, replaying the
              fade/rise entrance each time the label swaps */}
          <h2 className="browse-heading" key={activeCategory}>
            {headingLead}{" "}
            {headingAccent && (
              <span className="browse-heading-accent">{headingAccent}</span>
            )}
          </h2>

          <span className="browse-total" key={filteredCards.length}>
            Total ({filteredCards.length})
          </span>
        </div>

        {/* looping slider */}
        {loading ? (
          <BrowseSkeletonTrack />
        ) : error ? (
          <p className="browse-empty">Couldn&apos;t load articles right now.</p>
        ) : filteredCards.length === 0 ? (
          <p className="browse-empty">No results found.</p>
        ) : (
          <BlogSlider
            key={`${activeCategory}|${query.trim().toLowerCase()}`}
            cards={filteredCards}
          />
        )}

      </div>
    </section>
  );
}

/* Static shimmer placeholder shown while the Redux request is in
   flight — same card shape as the real slider, but not moving. */
function BrowseSkeletonTrack() {
  return (
    <div className="browse-skeleton-row">
      {Array.from({ length: 4 }).map((_, i) => (
        <div className="browse-card browse-skeleton-card" key={i}>
          <div className="browse-card-image-wrap browse-skeleton-block" />
          <div className="browse-card-body">
            <div className="browse-skeleton-line browse-skeleton-line--title browse-skeleton-block" />
            <div className="browse-skeleton-line browse-skeleton-block" />
            <div className="browse-skeleton-line browse-skeleton-line--short browse-skeleton-block" />
          </div>
        </div>
      ))}
    </div>
  );
}