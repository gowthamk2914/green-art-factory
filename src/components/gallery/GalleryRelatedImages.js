"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const FALLBACK_IMAGE = "/images/product-detail-common-img.png";
const AUTO_ADVANCE_MS = 10000; // move one card every 10 seconds
const SLIDE_MS = 700;          // duration of one slide (keep in sync with the CSS)

function RelatedImageCard({ item }) {
  return (
    <Link href={item.href} className="relatedImagesCard">
      <Image
        src={item.image || FALLBACK_IMAGE}
        alt={item.name}
        fill
        sizes="(max-width: 640px) 70vw, 300px"
        className="relatedImagesImage"
      />
      <div className="relatedImagesOverlay" />
      <div className="relatedImagesCaption">
        <span className="relatedImagesLabel">{item.collection}</span>
        <h3 className="relatedImagesName">{item.name}</h3>
      </div>
    </Link>
  );
}

export default function GalleryRelatedImages({
  product,
  currentVariantSlug,
  title = "Related Images",
}) {
  // ============================================================
  // Build the cards from the loaded product's variants.
  // Every other variant of the same product is shown; the one the
  // user is currently viewing is left out. Starts right after the
  // current variant and wraps around.
  // ============================================================
  const items = useMemo(() => {
    const variants = product?.variants;
    if (!Array.isArray(variants) || variants.length === 0) return [];

    const currentIndex = variants.findIndex(
      (v) => v.slug === currentVariantSlug
    );

    const ordered =
      currentIndex === -1
        ? variants
        : [
            ...variants.slice(currentIndex + 1),
            ...variants.slice(0, currentIndex),
          ];

    return ordered.map((v) => ({
      slug: v.slug,
      collection: product.name,
      name: v.name,
      image: v.image || v.images?.[0] || null,
      href: v.gallery_url || `/gallery/${product.slug}/${v.slug}`,
    }));
  }, [product, currentVariantSlug]);

  const count = items.length;

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const indexRef = useRef(0);
  const lockedRef = useRef(false);
  const touchStartX = useRef(null);

  // repeat = how many times the card list is repeated inside ONE group so a
  // group is always at least as wide as the screen. Two identical groups are
  // rendered, so jumping from index G back to 0 is invisible.
  const [repeat, setRepeat] = useState(1);
  const [step, setStep] = useState(0); // card width + gap, in px
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true); // the pause / play button

  const groupSize = count * repeat;

  const setIdx = (value) => {
    indexRef.current = value;
    setIndex(value);
  };

  // Back to the first card when the user moves to another variant
  useEffect(() => {
    setAnimate(false);
    setIdx(0);
  }, [currentVariantSlug]);

  // Measure the card step and how many repeats are needed to fill the screen
  useEffect(() => {
    function measure() {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      const firstCard = track?.querySelector(".relatedImagesCard");
      if (!viewport || !firstCard || count === 0) return;

      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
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
  const goTo = useCallback(
    (cardIndex) => {
      if (lockedRef.current || groupSize === 0) return;
      const current = indexRef.current;
      const target = current - (current % count) + cardIndex;
      if (target === current) return;
      lock();
      setAnimate(true);
      setIdx(target);
    },
    [count, groupSize]
  );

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

  // Nothing to show (e.g. product has only one variant)
  if (count === 0) return null;

  const activeDot = index % count;

  // "Related Images" -> "Related" dark, last word green
  const words = title.trim().split(/\s+/);
  const titleLead = words.length > 1 ? words.slice(0, -1).join(" ") : "";
  const titleAccent = words[words.length - 1];

  const renderGroup = (groupKey, hidden) => (
    <div
      className="relatedImagesGroup"
      aria-hidden={hidden ? "true" : undefined}
    >
      {Array.from({ length: repeat }).flatMap((_, copy) =>
        items.map((item) => (
          <RelatedImageCard
            key={`${groupKey}-${copy}-${item.slug}`}
            item={item}
          />
        ))
      )}
    </div>
  );

  return (
    <section className="relatedImagesSection" aria-label={title}>
      <div className="relatedImagesInner">
        <h2 className="relatedImagesTitle">
          {titleLead && <>{titleLead} </>}
          <span className="relatedImagesTitleAccent">{titleAccent}</span>
        </h2>

        {/* Cards with an arrow on each side */}
        <div
          className="relatedImagesStage"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocus={() => setIsHovered(true)}
          onBlur={() => setIsHovered(false)}
        >
          <button
            type="button"
            className="relatedImagesArrow isPrev"
            onClick={prev}
            aria-label="Previous images"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>

          <div
            className="relatedImagesViewport"
            ref={viewportRef}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div
              className="relatedImagesTrack"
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
            className="relatedImagesArrow isNext"
            onClick={next}
            aria-label="Next images"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Dots + pause / play */}
        <div className="relatedImagesControls">
          <div
            className="relatedImagesDots"
            role="group"
            aria-label="Choose an image set"
          >
            {items.map((item, i) => (
              <button
                key={item.slug}
                type="button"
                className={`relatedImagesDot${
                  i === activeDot ? " relatedImagesDotActive" : ""
                }`}
                onClick={() => goTo(i)}
                aria-label={`Go to ${item.name}`}
                aria-current={i === activeDot ? "true" : undefined}
              />
            ))}
          </div>

          <button
            type="button"
            className="relatedImagesPause"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={
              isPlaying ? "Pause automatic sliding" : "Play automatic sliding"
            }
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
      </div>
    </section>
  );
}