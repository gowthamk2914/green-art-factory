"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useSelector } from "react-redux";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";

import { API_URL } from "../../../../utils/constants"; // adjust if your folders differ

// Every image of the project, in a balanced order (one from each
// collection in turn), then any gallery images not already included.
function collectProjectImages(project) {
  const result = [];
  const seen = new Set();

  const add = (src) => {
    if (typeof src !== "string" || !src.trim() || seen.has(src)) return;
    seen.add(src);
    result.push({ id: `img-${result.length}`, src });
  };

  const queues = (project?.collections ?? [])
    .filter((collection) => (collection.images ?? []).length > 0)
    .map((collection) => [...collection.images]);

  let madeProgress = true;
  while (madeProgress) {
    madeProgress = false;
    for (const queue of queues) {
      if (queue.length === 0) continue;
      madeProgress = true;
      add(queue.shift());
    }
  }

  (project?.gallery ?? []).forEach((item) => add(item?.url));

  return result;
}

// The store may hold { data: project } or the project itself
function unwrap(payload) {
  return payload?.data?.slug ? payload.data : payload;
}

export default function ProjectFullGalleryPage() {
  const params = useParams();
  const slug = params?.slug ?? params?.projectSlug ?? Object.values(params || {})[0];

  // Reuse the project if the detail page already loaded it...
  const stored = unwrap(useSelector((state) => state.ProjectDetail?.data));
  const storedProject = stored?.slug === slug ? stored : null;

  // ...otherwise fetch it (direct link, refresh, etc.)
  const [fetched, setFetched] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (!slug || storedProject) return;

    let cancelled = false;
    setStatus("loading");

    axios
      .get(`${API_URL}/v1/projects/${slug}`)
      .then((response) => {
        if (cancelled) return;
        const data = response.data?.data ?? null;
        setFetched(data);
        setStatus(data ? "ready" : "error");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [slug, storedProject]);

  const project = storedProject ?? (fetched?.slug === slug ? fetched : null);

  const images = useMemo(() => collectProjectImages(project), [project]);

  // ------------------------------------------------------------------
  // Lightbox: null = closed, otherwise the index of the open photo
  // ------------------------------------------------------------------
  const [activeIndex, setActiveIndex] = useState(null);
  const closeBtnRef = useRef(null);
  const triggerRef = useRef(null); // the thumbnail that opened the viewer
  const touchStartX = useRef(null);

  const total = images.length;
  const isOpen = activeIndex !== null && activeIndex < total;

  const openAt = (index, el) => {
    triggerRef.current = el;
    setActiveIndex(index);
  };

  const close = useCallback(() => {
    setActiveIndex(null);
    // give focus back to the thumbnail the person clicked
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

  // Home > Interior Projects > Project > Gallery
  const crumbs = useMemo(() => {
    if (!project) return [];

    const base =
      Array.isArray(project.breadcrumb) && project.breadcrumb.length > 0
        ? project.breadcrumb
        : [
            { label: "Home", url: "/" },
            { label: "Portfolio", url: "/portfolio" },
            { label: project.title, url: null },
          ];

    // The API leaves the project's own link empty; point it to the project page
    const withLinks = base.map((crumb, i) =>
      i === base.length - 1 && !crumb.url
        ? { ...crumb, url: `/portfolio/${project.slug}` }
        : crumb
    );

    return [...withLinks, { label: "Gallery", url: null }];
  }, [project]);

  if (!project) {
    return (
      <p className="portfolioPageStatus">
        {status === "error" ? "This gallery could not be found." : "Loading gallery…"}
      </p>
    );
  }

  const activeImage = isOpen ? images[activeIndex] : null;

  return (
    <>
      <nav aria-label="Breadcrumb">
        <div className="breadcrumb container projectFullGallerySectionBreadcrumb">
          {crumbs.map((crumb, i) => {
            const isLast = i === crumbs.length - 1;

            return (
              <Fragment key={`${crumb.label}-${i}`}>
                {i > 0 && (
                  <i
                    className="bi bi-chevron-right breadcrumb-arrow"
                    aria-hidden="true"
                  ></i>
                )}

                {isLast || !crumb.url ? (
                  <span className="breadcrumb-item active" aria-current="page">
                    {crumb.label}
                  </span>
                ) : (
                  <Link href={crumb.url} className="breadcrumb-item">
                    {crumb.label}
                  </Link>
                )}
              </Fragment>
            );
          })}
        </div>
      </nav>

      <section
        className="projectFullGallerySection"
        aria-label={`${project.title} gallery`}
      >
        <header className="projectFullGalleryHeader">
          <div>
            <span className="projectFullGalleryEyebrow">Project Gallery</span>
            <h1 className="projectFullGalleryTitle">{project.title}</h1>
            <p className="projectFullGalleryCount">
              {images.length} {images.length === 1 ? "photo" : "photos"}
            </p>
          </div>

          <Link href={`/portfolio/${project.slug}`} className="projectFullGalleryBack">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
            Back to project
          </Link>
        </header>

        {images.length === 0 ? (
          <p className="projectFullGalleryEmpty">
            No photos available yet for this project.
          </p>
        ) : (
          <ul className="projectFullGalleryGrid">
            {images.map((image, index) => (
              <li key={image.id} className="projectFullGalleryCell">
                <button
                  type="button"
                  className="projectFullGalleryOpen"
                  onClick={(e) => openAt(index, e.currentTarget)}
                  aria-label={`Open photo ${index + 1} of ${images.length}`}
                >
                  <Image
                    src={image.src}
                    alt={`${project.title} \u2014 photo ${index + 1}`}
                    fill
                    sizes="(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 25vw"
                    priority={index < 3}
                    className="projectFullGalleryImage"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------- Lightbox ---------- */}
      {isOpen && activeImage && (
        <div
          className="projectLightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} photo viewer`}
          onClick={close}
        >
          <button
            type="button"
            ref={closeBtnRef}
            className="projectLightboxClose"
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

          <p className="projectLightboxCounter">
            {activeIndex + 1} / {total}
          </p>

          {total > 1 && (
            <button
              type="button"
              className="projectLightboxNav isPrev"
              onClick={(e) => {
                e.stopPropagation();
                showPrev();
              }}
              aria-label="Previous photo"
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
            className="projectLightboxStage"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <Image
              key={activeImage.id}
              src={activeImage.src}
              alt={`${project.title} \u2014 photo ${activeIndex + 1}`}
              fill
              sizes="100vw"
              priority
              className="projectLightboxImage"
            />
          </div>

          {total > 1 && (
            <button
              type="button"
              className="projectLightboxNav isNext"
              onClick={(e) => {
                e.stopPropagation();
                showNext();
              }}
              aria-label="Next photo"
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
    </>
  );
}