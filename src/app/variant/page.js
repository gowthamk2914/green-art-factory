"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiChevronDown } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";

const WHATSAPP_NUMBER = "971569588315";

const whatsappLink = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/* ==========================================================================
   Static content (from the PDF) – these become API data later
   ========================================================================== */

const VARIANT = {
  name: "Preserved flat moss",
  parentName: "Moss Creations",
  parentSlug: "moss-creations",
  intro:
    "Real moss, preserved to stay soft and colorful, with no watering, no sunlight and no upkeep. A dense, even mat made for wall art, floral design, displays and décor.",
  heroImage: "/images/variant-flat-moss-hero.jpg",
  materialTitle: "What is preserved flat moss?",
  materialParagraphs: [
    "Flat moss is a low, creeping moss that grows in dense, even mats. That makes it the natural choice whenever you want a smooth, carpet-like finish. You may also see it sold as sheet moss or carpet moss.",
    "Preserved moss is real moss that has been treated, commonly with a glycerin-based solution, so it keeps its soft texture and color without being alive. It no longer grows, so there is nothing to water, light or trim. Hang it, glue it, layer it, and it stays as you left it.",
  ],
};

const FORMS = [
  {
    id: "sheets",
    title: "Flat moss sheets",
    text: "Natural-edged sheets of dense flat moss. The most versatile form: cut it, tear it and layer it to fit any project.",
    bestFor: ["Wall art", "Frames", "Pot toppers", "Terrariums"],
    image: "/images/variant-flat-moss-sheets.jpg",
  },
  {
    id: "panels",
    title: "Wall panels & frames",
    text: "Ready-to-hang moss art. Flat moss set into frames and panels, finished and ready for the wall.",
    bestFor: ["Offices", "Cafés", "Homes", "Gifts"],
    image: "/images/variant-flat-moss-panels.jpg",
  },
  {
    id: "bulk",
    title: "Bulk packs",
    text: "Boxed quantities for florists, designers, retailers and workshops that use moss regularly.",
    bestFor: ["Florists", "Designers", "Retailers", "Workshops"],
    image: "/images/variant-flat-moss-bulk.jpg",
  },
];

const COLOR_GROUPS = [
  {
    group: "Greens",
    colors: [
      { name: "Natural Green", hex: "#6a8f2a" },
      { name: "Forest Green", hex: "#1c5a2e" },
      { name: "Olive Green", hex: "#6b6b22" },
      { name: "Apple Green", hex: "#6fae2c" },
      { name: "Spring Green", hex: "#92bf52" },
      { name: "Sage", hex: "#8ea77f" },
    ],
  },
  {
    group: "Neutrals",
    colors: [
      { name: "White", hex: "#f1f1ee" },
      { name: "Ivory", hex: "#d9d2bd" },
      { name: "Grey", hex: "#a3a4a1" },
      { name: "Charcoal", hex: "#2b2c2a" },
    ],
  },
  {
    group: "Bright & Fashion",
    colors: [
      { name: "Yellow", hex: "#c9aa14" },
      { name: "Orange", hex: "#d2691e" },
      { name: "Red", hex: "#b72b27" },
      { name: "Pink", hex: "#cf7aa6" },
      { name: "Purple", hex: "#6f3f9a" },
      { name: "Blue", hex: "#2f73b0" },
    ],
  },
];

const USES = [
  {
    title: "Wall art & frames",
    text: "Moss paintings, logo walls and framed pieces with a soft, textured finish.",
  },
  {
    title: "Planters & pot toppers",
    text: "Cover bare soil and give potted plants a clean, finished look.",
  },
  {
    title: "Floral design & gift boxes",
    text: "A natural base for bouquets, arrangements, hampers and gift packaging.",
  },
  {
    title: "Weddings & events",
    text: "Table runners, centerpieces, backdrops and styling that needs no upkeep on the day.",
  },
  {
    title: "Shops & window displays",
    text: "Seasonal and branded displays in any color, installed once and left alone.",
  },
  {
    title: "Crafts & model-making",
    text: "Miniature landscapes, terrarium bases, fairy gardens and architectural models.",
  },
];

const CARE = [
  { title: "Keep it dry", text: "Do not water it. Preserved moss is not alive and does not need moisture." },
  { title: "Avoid direct sunlight", text: "Strong light fades color over time, especially the brighter shades." },
  { title: "Indoors only", text: "Keep it away from rain, steam and very humid rooms." },
  { title: "Fix it simply", text: "Hot glue or a suitable craft adhesive holds it securely to most surfaces." },
  { title: "Dust gently", text: "Shake it lightly or brush with a soft brush to keep it fresh." },
  { title: "Decorative use only", text: "It is not food. Keep it out of reach of small children and pets." },
];

const FAQS = [
  {
    q: "Is preserved moss still alive?",
    a: "No. It is real moss that has been treated to stay soft and colorful, but it no longer grows. That is why it needs no water, light or trimming.",
  },
  {
    q: "How long does it last?",
    a: "Kept indoors, away from direct sunlight and excess humidity, preserved moss keeps its look for years. Over time it will gradually dry and fade, and many people refresh their displays every few years.",
  },
  {
    q: "Can I use it outdoors or in a bathroom?",
    a: "We recommend indoor use only. Rain, steam and constant humidity shorten its life and can affect the color.",
  },
  {
    q: "Will the colors match what I see on screen?",
    a: "Screens differ, and natural material and dye lots vary a little from batch to batch. For color-critical projects, ask for a physical sample first.",
  },
  {
    q: "Can I order large quantities or a specific size?",
    a: "Get in touch with the format, colors and quantity you have in mind, and we will come back to you with what is available and pricing.",
  },
];

/* ==========================================================================
   Small pieces
   ========================================================================== */

function SectionHead({ eyebrow, title, text }) {
  return (
    <header className="variant-section-head">
      {eyebrow && <span className="variant-eyebrow">{eyebrow}</span>}
      <h2 className="variant-section-title">{title}</h2>
      {text && <p className="variant-section-text">{text}</p>}
    </header>
  );
}

function FormCard({ form, reverse }) {
  return (
    <article className={`variant-form${reverse ? " is-reverse" : ""}`}>
      <div className="variant-form-media">
        <Image
          src={form.image}
          alt={form.title}
          fill
          sizes="(max-width: 860px) 100vw, 50vw"
          className="variant-img"
        />
      </div>

      <div className="variant-form-body">
        <h3 className="variant-form-title">{form.title}</h3>
        <p className="variant-form-text">{form.text}</p>

        <p className="variant-form-label">Best for</p>
        <ul className="variant-chips">
          {form.bestFor.map((item) => (
            <li key={item} className="variant-chip">
              {item}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function FaqItem({ item, isOpen, onToggle }) {
  return (
    <div className={`variant-faq-item${isOpen ? " is-open" : ""}`}>
      <button
        type="button"
        className="variant-faq-question"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span>{item.q}</span>
        <FiChevronDown className="variant-faq-icon" aria-hidden="true" />
      </button>
      <div className="variant-faq-answer">
        <p>{item.a}</p>
      </div>
    </div>
  );
}

/* ==========================================================================
   Page
   ========================================================================== */

export default function VariantPage() {
  const [activeColor, setActiveColor] = useState(COLOR_GROUPS[0].colors[0]);
  const [openFaq, setOpenFaq] = useState(0);

  const activeGroup =
    COLOR_GROUPS.find((g) => g.colors.some((c) => c.name === activeColor.name))
      ?.group ?? "";

  return (
    <main className="variant-page">
      {/* ---------- Breadcrumb ---------- */}
      <div className="container">
        <nav aria-label="Breadcrumb">
          <div className="breadcrumb">
            <Link href="/" className="breadcrumb-item">Home</Link>
            <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
            <Link href={`/products/${VARIANT.parentSlug}`} className="breadcrumb-item">
              {VARIANT.parentName}
            </Link>
            <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
            <span className="breadcrumb-item active" aria-current="page">
              {VARIANT.name}
            </span>
          </div>
        </nav>
      </div>

      {/* ---------- Hero ---------- */}
      <section className="variant-hero">
        <div className="container variant-hero-grid">
          <div className="variant-hero-copy">
            <span className="variant-eyebrow">{VARIANT.parentName}</span>
            <h1 className="variant-hero-title">{VARIANT.name}</h1>
            <p className="variant-hero-text">{VARIANT.intro}</p>

            <div className="variant-hero-actions">
              <a
                href={whatsappLink(`Hi, I'm interested in ${VARIANT.name}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="variant-btn variant-btn--primary"
              >
                <FaWhatsapp aria-hidden="true" />
                Chat on WhatsApp
              </a>
              <a href="#variant-colors" className="variant-btn variant-btn--ghost">
                See colors
              </a>
            </div>
          </div>

          <div className="variant-hero-media">
            <Image
              src={VARIANT.heroImage}
              alt={VARIANT.name}
              fill
              priority
              sizes="(max-width: 860px) 100vw, 50vw"
              className="variant-img"
            />
          </div>
        </div>
      </section>

      {/* ---------- The material ---------- */}
      <section className="variant-section variant-material">
        <div className="container variant-material-inner">
          <SectionHead eyebrow="The material" title={VARIANT.materialTitle} />
          <div className="variant-material-copy">
            {VARIANT.materialParagraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Forms ---------- */}
      <section className="variant-section">
        <div className="container">
          <SectionHead eyebrow="Formats" title="Choose your format" />
          <div className="variant-forms">
            {FORMS.map((form, i) => (
              <FormCard key={form.id} form={form} reverse={i % 2 === 1} />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Colors ---------- */}
      <section className="variant-section variant-colors" id="variant-colors">
        <div className="container">
          <SectionHead
            eyebrow="Colors"
            title="Available colors"
            text="Pick a shade to preview it. Preserved moss takes color beautifully, so the range goes well beyond green."
          />

          <div className="variant-colors-layout">
            {/* preview */}
            <aside className="variant-color-preview">
              <div
                className="variant-color-preview-swatch"
                style={{ "--swatch": activeColor.hex }}
                aria-hidden="true"
              />
              <h3 className="variant-color-preview-name">{activeColor.name}</h3>
              <p className="variant-color-preview-group">{activeGroup}</p>
              <a
                href={whatsappLink(
                  `Hi, I'd like to ask about ${activeColor.name} ${VARIANT.name}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="variant-color-preview-link"
              >
                Ask about this color
              </a>
              <p className="variant-color-preview-note">
                Colors on screen are approximate. Natural material and dye lots vary
                slightly, so ask for physical samples before a large order. Looking
                for a shade that is not listed? Send us a reference photo and ask
                what is possible.
              </p>
            </aside>

            {/* swatches */}
            <div className="variant-color-groups">
              {COLOR_GROUPS.map((group) => (
                <div key={group.group} className="variant-color-group">
                  <h4 className="variant-color-group-title">{group.group}</h4>
                  <ul className="variant-swatches">
                    {group.colors.map((color) => {
                      const isActive = color.name === activeColor.name;
                      return (
                        <li key={color.name}>
                          <button
                            type="button"
                            className={`variant-swatch${isActive ? " is-active" : ""}`}
                            onClick={() => setActiveColor(color)}
                            aria-pressed={isActive}
                          >
                            <span
                              className="variant-swatch-chip"
                              style={{ "--swatch": color.hex }}
                            />
                            <span className="variant-swatch-name">{color.name}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Uses ---------- */}
      <section className="variant-section">
        <div className="container">
          <SectionHead
            eyebrow="Uses"
            title="Where it works"
            text="Its flat, even surface suits anything that needs a soft, natural finish."
          />
          <div className="variant-uses">
            {USES.map((use, i) => (
              <article key={use.title} className="variant-use">
                <span className="variant-use-number">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="variant-use-title">{use.title}</h3>
                <p className="variant-use-text">{use.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Care ---------- */}
      <section className="variant-section variant-care">
        <div className="container">
          <SectionHead
            eyebrow="Care"
            title="Looking after your moss"
            text="Almost nothing to do. A few habits keep the color and softness at their best."
          />
          <ul className="variant-care-grid">
            {CARE.map((item) => (
              <li key={item.title} className="variant-care-item">
                <h3 className="variant-care-title">{item.title}</h3>
                <p className="variant-care-text">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="variant-section">
        <div className="container variant-faq-wrap">
          <SectionHead eyebrow="Questions" title="Good to know" />
          <div className="variant-faq">
            {FAQS.map((item, i) => (
              <FaqItem
                key={item.q}
                item={item}
                isOpen={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="variant-cta">
        <div className="container variant-cta-inner">
          <span className="variant-eyebrow variant-eyebrow--light">Get started</span>
          <h2 className="variant-cta-title">Ready to choose your moss?</h2>
          <p className="variant-cta-text">
            Tell us the format, colors and quantity you have in mind, and we will
            come back to you with what is available and pricing.
          </p>
          <div className="variant-cta-actions">
            <a
              href={whatsappLink(`Hi, I'd like to order ${VARIANT.name}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="variant-btn variant-btn--light"
            >
              <FaWhatsapp aria-hidden="true" />
              Chat on WhatsApp
            </a>
            <Link href="/products-list" className="variant-btn variant-btn--outline-light">
              View all products
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}