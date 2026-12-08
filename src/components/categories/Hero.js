"use client";

import Image from "next/image";
import { useSelector } from "react-redux";

export default function Hero() {
  const {
    data: pageData,
  } = useSelector((state) => state.NatureShowcase);

  const section = pageData?.section || {};

  return (
    <section className="gaf-categories-section">
      <Image
        src="/images/gaf-our-products-banner.png"
        alt="Category Background"
        fill
        priority
        sizes="100vw"
        className="gaf-categories-bg"
      />

      <div className="container gaf-categories-container">
        <div className="gaf-categories-card">
          <h2 className="gaf-categories-heading">
            {section.title || "Products"}
          </h2>

          <p className="gaf-categories-subtext">
            {section.description ||
              "Explore our curated collection of botanical creations designed to transform modern spaces through natural textures, timeless greenery, and elevated design experiences."}
          </p>
        </div>
      </div>
    </section>
  );
}