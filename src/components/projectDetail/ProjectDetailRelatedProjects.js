"use client";

import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import Image from "next/image";
import Link from "next/link";

const SPEED_PX_PER_SECOND = 50; // marquee speed, higher = faster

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

  const containerRef = useRef(null);
  const groupRef = useRef(null);

  // How many times the card list is repeated inside ONE group, so that a
  // single group is always at least as wide as the screen. Two identical
  // groups are rendered, so translateX(-50%) loops with no gap or jump.
  const [repeat, setRepeat] = useState(1);
  const [duration, setDuration] = useState(30);

  useEffect(() => {
    function measure() {
      if (!containerRef.current || !groupRef.current) return;

      const viewportWidth = containerRef.current.clientWidth;
      const groupWidth = groupRef.current.scrollWidth;
      if (!groupWidth || !viewportWidth) return;

      // Width of the card list once, whatever the current repeat is
      const singleSetWidth = groupWidth / repeat;
      const needed = Math.max(1, Math.ceil(viewportWidth / singleSetWidth));

      if (needed !== repeat) {
        setRepeat(needed);
        return; // re-measures after the repeat count is applied
      }

      // Keep the same scroll speed on every screen size
      setDuration(Math.max(10, groupWidth / SPEED_PX_PER_SECOND));
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [relatedProjects.length, repeat]);

  if (relatedProjects.length === 0) return null;

  const renderGroup = (groupKey, ref, hidden) => (
    <div
      className="projectDetailRelatedGroup"
      ref={ref}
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
      <h2 className="projectDetailRelatedTitle">
        Related <span className="projectDetailRelatedTitleAccent">Projects</span>
      </h2>

      <div className="projectDetailRelatedViewport" ref={containerRef}>
        <div
          className="projectDetailRelatedTrack"
          style={{ animationDuration: `${duration}s` }}
        >
          {renderGroup("a", groupRef, false)}
          {renderGroup("b", null, true)}
        </div>
      </div>
    </section>
  );
}