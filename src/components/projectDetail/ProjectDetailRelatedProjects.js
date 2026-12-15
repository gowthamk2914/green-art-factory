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
        sizes="(max-width: 640px) 70vw, 300px"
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
  const project = useSelector((state) => state.ProjectDetail?.data);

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

  const [repeat, setRepeat] = useState(1);
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true); // the pause / play button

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

  if (count === 0) return null;

  const activeDot = index % count;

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

      {/* Cards with an arrow on each side */}
      <div
        className="projectDetailRelatedStage"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
      >
        <button
          type="button"
          className="projectDetailRelatedArrow isPrev"
          onClick={prev}
          aria-label="Previous project"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Dots + pause / play */}
      <div className="projectDetailRelatedControls">
        <div className="projectDetailRelatedDots" role="tablist" aria-label="Choose project">
          {relatedProjects.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              role="tab"
              aria-selected={i === activeDot}
              aria-label={`Show ${item.title}`}
              className={`projectDetailRelatedDot${i === activeDot ? " isActive" : ""}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <button
          type="button"
          className="projectDetailRelatedPlay"
          onClick={() => setIsPlaying((p) => !p)}
          aria-label={isPlaying ? "Pause auto-play" : "Start auto-play"}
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
    </section>
  );
}