"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import Image from "next/image";
import Link from "next/link";

const AUTO_ADVANCE_MS = 10000; // move one card every 10 seconds
const SLIDE_MS = 700;          // duration of one slide (keep in sync with the CSS)

function ProjectCard({ project }) {
  return (
    <Link href={project.href} className="projectDetailRelatedCard">
      <Image
        src={project.image}
        alt={project.title}
        fill
        sizes="(max-width: 640px) 70vw, 280px"
        className="projectDetailRelatedCardImage"
      />
      <div className="projectDetailRelatedCardOverlay" />
      <div className="projectDetailRelatedCardCaption">
        {project.label && (
          <span className="projectDetailRelatedCardLabel">{project.label}</span>
        )}
        <h3 className="projectDetailRelatedCardTitle">{project.title}</h3>
      </div>
    </Link>
  );
}

export default function ProjectDetailRelatedProjects() {
  // `ProjectDetail` must match the key used in your rootReducer.
  // The [slug] page dispatches the fetch — this component only reads.
  const project = useSelector((state) => state.ProjectDetail?.data);

  // Map the API's related-project shape onto what ProjectCard expects.
  const relatedProjects = (project?.related ?? []).map((item) => ({
    slug: item.slug,
    label: item.category?.name,
    title: item.title,
    image: item.cover_image || item.gallery?.[0]?.url || null,
    href: item.cta_url,
  }));

  const count = relatedProjects.length;

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const indexRef = useRef(0);
  const lockedRef = useRef(false);

  // repeat = how many times the card list is repeated inside ONE group so a
  // group is always at least as wide as the screen. Two identical groups are
  // rendered, so jumping from index G back to 0 is invisible.
  const [repeat, setRepeat] = useState(1);
  const [step, setStep] = useState(0);        // card width + gap, in px
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const groupSize = count * repeat;           // cards in one group

  const setIdx = (value) => {
    indexRef.current = value;
    setIndex(value);
  };

  // Measure the card step and how many repeats are needed to fill the screen
  useEffect(() => {
    function measure() {
      const viewport = viewportRef.current;
      const track = trackRef.current;
      const firstCard = track?.querySelector(".projectDetailRelatedCard");
      if (!viewport || !firstCard || count === 0) return;

      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const cardStep = firstCard.offsetWidth + gap;
      const needed = Math.max(1, Math.ceil(viewport.clientWidth / (cardStep * count)));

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

  // After sliding into the second group, silently reset to the first group
  const handleTransitionEnd = (e) => {
    if (e.target !== trackRef.current) return;
    if (indexRef.current >= groupSize) {
      setAnimate(false);
      setIdx(indexRef.current - groupSize);
    }
  };

  // One card every 10 seconds, always forward (paused on hover / focus)
  useEffect(() => {
    if (isPaused || count < 1) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) return;

    const timer = setInterval(next, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [isPaused, count, next]);

  if (count === 0) return null;

  const renderGroup = (groupKey, hidden) => (
    <div
      className="projectDetailRelatedGroup"
      aria-hidden={hidden ? "true" : undefined}
    >
      {Array.from({ length: repeat }).flatMap((_, copy) =>
        relatedProjects.map((item) => (
          <ProjectCard
            key={`${groupKey}-${copy}-${item.slug}`}
            project={item}
          />
        ))
      )}
    </div>
  );

  return (
    <section className="projectDetailRelatedSection" aria-label="Related projects">
      <div className="projectDetailRelatedHeader">
        <h2 className="projectDetailRelatedTitle">
          Related <span className="projectDetailRelatedTitleAccent">Projects</span>
        </h2>
      </div>

      {/* Arrows sit on the left and right of the cards */}
      <div
        className="projectDetailRelatedStage"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        <button
          type="button"
          className="projectDetailRelatedArrow isPrev"
          onClick={prev}
          aria-label="Previous project"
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

        <div className="projectDetailRelatedViewport" ref={viewportRef}>
          <div
            className="projectDetailRelatedTrack"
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
          className="projectDetailRelatedArrow isNext"
          onClick={next}
          aria-label="Next project"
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
    </section>
  );
}