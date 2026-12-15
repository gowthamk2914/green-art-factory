"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";

const FALLBACK_IMAGE = "/images/product-detail-common-img.png";

// "moss-creations" -> "Moss Creations" (used only if no name is passed in)
function slugToTitle(slug = "") {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Splits a flat array into pairs, keeping each item's overall index:
 *  [[{item,index}, {item,index}], [...], [{item,index}]] */
function toPairs(items) {
  const pairs = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push(
      items.slice(i, i + 2).map((item, offset) => ({ item, index: i + offset }))
    );
  }
  return pairs;
}


// Fisher–Yates shuffle — unbiased, doesn't mutate the input array.
function shuffleArray(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}


function GalleryCell({ item, index, priority, onOpen }) {
  return (
    <button
      type="button"
      className="galleryListCell"
      onClick={(e) => onOpen(index, e.currentTarget)}
      aria-label={`Open image ${index + 1}${item.alt ? `: ${item.alt}` : ""}`}
    >
      <Image
        src={item.image || FALLBACK_IMAGE}
        alt={item.alt || ""}
        fill
        sizes="(max-width: 768px) 100vw, 50vw"
        className="galleryListImage"
        priority={priority}
      />
    </button>
  );
}

export default function GalleryList({
  images = [],
  title = "Gallery",
  productName,
  productSlug,
}) {
  const params = useParams();
    // Shuffled ONCE each time the page loads or is navigated to (and again
  // only if the list of images itself changes). `imagesKey` stands in for
  // the list so a re-render with the same images never reshuffles.
  const imagesKey = images.map((img) => img.slug ?? img.image).join("|");
  const [orderedImages, setOrderedImages] = useState(images);

  useEffect(() => {
    setOrderedImages(shuffleArray(images));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey]);

  const pairs = useMemo(() => toPairs(orderedImages), [orderedImages]);

  // Prefer what the page passes in; fall back to the URL
  const slug = productSlug || params?.productSlug;
  const parentName = productName || slugToTitle(slug);

  // ------------------------------------------------------------------
  // Lightbox: null = closed, otherwise the index of the open image
  // ------------------------------------------------------------------
  const [activeIndex, setActiveIndex] = useState(null);
  const closeBtnRef = useRef(null);
  const triggerRef = useRef(null); // the cell that opened the viewer
  const touchStartX = useRef(null);

  const total = orderedImages.length;
  const isOpen = activeIndex !== null && activeIndex < total;

  const openAt = (index, el) => {
    triggerRef.current = el;
    setActiveIndex(index);
  };

  const close = useCallback(() => {
    setActiveIndex(null);
    // give focus back to the cell the person clicked
    triggerRef.current?.focus?.();
  }, []);

  const showNext = useCallback(() => {
    setActiveIndex((i) => (i === null || total === 0 ? i : (i + 1) % total));
  }, [total]);

  const showPrev = useCallback(() => {
    setActiveIndex((i) => (i === null || total === 0 ? i : (i - 1 + total) % total));
  }, [total]);

  // Keyboard controls + lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") showNext();
      else if (e.key === "ArrowLeft") showPrev();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    closeBtnRef.current?.focus();

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, close, showNext, showPrev]);

  // Swipe left / right on touch screens
  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) < 50) return;
    if (deltaX < 0) showNext();
    else showPrev();
  };

  const activeItem = isOpen ? orderedImages[activeIndex] : null;

  return (
    <section className="galleryListSection" aria-label="Gallery">
      {/* Breadcrumb: Home > Product > Variant */}
      <nav className="galleryListBreadcrumb" aria-label="Breadcrumb">
        <div className="breadcrumb">
          <Link href="/" className="breadcrumb-item">
            Home
          </Link>

          {slug && (
            <>
              <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
              <Link href={`/products/${slug}`} className="breadcrumb-item">
                {parentName}
              </Link>
            </>
          )}

          {title && (
            <>
              <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
              <span className="breadcrumb-item active" aria-current="page">
                {title}
              </span>
            </>
          )}
        </div>
      </nav>

      <h2 className="galleryListTitle">GALLERY</h2>

      <div className="galleryListInner">
        {images.length === 0 && (
          <p className="galleryListEmpty">No images available yet for this gallery.</p>
        )}
        {pairs.map((pair, pairIndex) => {
          // Even pairs (0, 2, 4…) render wide-first/narrow-second; odd
          // pairs render narrow-first/wide-second — this alternation
          // keeps cycling correctly no matter how many images a variant
          // has.
          const wideFirst = pairIndex % 2 === 0;
          const rowClass =
            pair.length === 1
              ? "galleryListRowSingle"
              : wideFirst
              ? "galleryListRowWideFirst"
              : "galleryListRowWideSecond";

          return (
            <div key={pairIndex} className={`galleryListRow ${rowClass}`}>
              {pair.map(({ item, index }, i) => (
                <GalleryCell
                  key={item.slug ?? index}
                  item={item}
                  index={index}
                  priority={pairIndex === 0 && i === 0}
                  onOpen={openAt}
                />
              ))}
            </div>
          );
        })}
      </div>

      {/* ---------- Lightbox ---------- */}
      {isOpen && activeItem && (
        <div
          className="galleryListLightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Gallery image viewer"
          onClick={close}
        >
          <button
            type="button"
            ref={closeBtnRef}
            className="galleryListLightboxClose"
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
            aria-label="Close"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M5 5L19 19M19 5L5 19" />
            </svg>
          </button>

          <p className="galleryListLightboxCounter">
            {activeIndex + 1} / {total}
          </p>

          {total > 1 && (
            <button
              type="button"
              className="galleryListLightboxNav isPrev"
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              aria-label="Previous image"
            >
              <svg
                width="24"
                height="24"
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
          )}

          <div
            className="galleryListLightboxStage"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <Image
              key={activeIndex}
              src={activeItem.image || FALLBACK_IMAGE}
              alt={activeItem.alt || `Gallery image ${activeIndex + 1}`}
              fill
              sizes="100vw"
              priority
              className="galleryListLightboxImage"
            />
          </div>

          {total > 1 && (
            <button
              type="button"
              className="galleryListLightboxNav isNext"
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              aria-label="Next image"
            >
              <svg
                width="24"
                height="24"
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
          )}
        </div>
      )}
    </section>
  );
}