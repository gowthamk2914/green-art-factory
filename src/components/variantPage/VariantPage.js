"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { FiChevronDown } from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";

import { getVariantPageRequest } from "../../redux/VariantPage/actions"; // adjust path

const isExternal = (url) => /^https?:\/\//i.test(url || "");

// "variant-colors" -> "#variant-colors", "/products-list" stays, https://... stays
function resolveHref(url) {
  if (!url) return "#";
  if (isExternal(url) || url.startsWith("/") || url.startsWith("#")) return url;
  return `#${url}`;
}

// Link for internal paths, <a> for external links and in-page anchors
function SmartLink({ href, className, children, ...rest }) {
  const resolved = resolveHref(href);

  if (isExternal(resolved)) {
    return (
      <a
        href={resolved}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        {...rest}
      >
        {children}
      </a>
    );
  }

  if (resolved.startsWith("#")) {
    return (
      <a href={resolved} className={className} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link href={resolved} className={className} {...rest}>
      {children}
    </Link>
  );
}

function withWhatsappText(url, message) {
  if (!url) return "#";
  if (!url.includes("wa.me")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}text=${encodeURIComponent(message)}`;
}

/* ==========================================================================
   Small pieces
   ========================================================================== */

function SectionHead({ eyebrow, title, text }) {
  return (
    <header className="variant-section-head">
      {eyebrow && <span className="variant-eyebrow">{eyebrow}</span>}
      {title && <h2 className="variant-section-title">{title}</h2>}
      {text && <p className="variant-section-text">{text}</p>}
    </header>
  );
}

function FormCard({ form, reverse }) {
  return (
    <article className={`variant-form${reverse ? " is-reverse" : ""}`}>
      <div className="variant-form-media">
        {form.image && (
          <Image
            src={form.image}
            alt={form.title}
            fill
            sizes="(max-width: 860px) 100vw, 50vw"
            className="variant-img"
          />
        )}
      </div>

      <div className="variant-form-body">
        <h3 className="variant-form-title">{form.title}</h3>
        <p className="variant-form-text">{form.description}</p>

        {(form.best_for ?? []).length > 0 && (
          <>
            <p className="variant-form-label">{form.tags_label || "Best for"}</p>
            <ul className="variant-chips">
              {form.best_for.map((item) => (
                <li key={item} className="variant-chip">
                  {item}
                </li>
              ))}
            </ul>
          </>
        )}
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
        <span>{item.question}</span>
        <FiChevronDown className="variant-faq-icon" aria-hidden="true" />
      </button>
      <div className="variant-faq-answer">
        <p>{item.answer}</p>
      </div>
    </div>
  );
}

/* ==========================================================================
   Page
   ========================================================================== */

export default function VariantPage() {
  const dispatch = useDispatch();
  const params = useParams();
  const slug = params?.slug;
  const variantSlug = params?.variantSlug;

  const { data, loading, error } = useSelector(
    (state) => state.VariantPage ?? {}
  );

  const [activeColorName, setActiveColorName] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    if (slug) dispatch(getVariantPageRequest(slug));
  }, [dispatch, slug]);

  // Reset the picked colour when moving to another variety
  useEffect(() => {
    setActiveColorName(null);
    setOpenFaq(0);
  }, [variantSlug]);

  // Only use the data if it belongs to this product (avoids showing the
  // previous product while the new one loads)
  const product = data?.slug === slug ? data : null;

  const variety = (product?.varieties_section?.items ?? []).find(
    (item) => item.slug === variantSlug
  );

  /* ---------- loading / not found ---------- */

  if (!product) {
    return (
      <p className="portfolioPageStatus">
        {error && !loading ? "This page could not be found." : "Loading…"}
      </p>
    );
  }

  if (!variety || !variety.page_is_active || !variety.hero_section) {
    return (
      <div className="portfolioPageStatus">
        <p>This page is not available yet.</p>
        <Link href={`/products/${slug}`} className="variant-btn variant-btn--primary">
          Back to {product.name}
        </Link>
      </div>
    );
  }

  const hero = variety.hero_section;
  const material = variety.material_section;
  const formats = variety.formats_section;
  const colors = variety.colors_section;
  const uses = variety.uses_section;
  const care = variety.care_section;
  const faq = variety.faq_section;
  const cta = variety.cta_section;

  // colours
  const colorGroups = colors?.groups ?? [];
  const allColors = colorGroups.flatMap((g) => g.colors ?? []);
  const activeColor =
    allColors.find((c) => c.name === activeColorName) ?? allColors[0] ?? null;
  const activeGroup =
    colorGroups.find((g) => (g.colors ?? []).some((c) => c.name === activeColor?.name))
      ?.name ?? "";

  const swatchStyle = (color) => ({
    "--swatch": color.hex,
    ...(color.image
      ? {
          backgroundImage: `url(${color.image})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : {}),
  });

    const chipStyle = (color) => ({ "--swatch": color.hex });

  return (
    <main className="variant-page">
      {/* ---------- Breadcrumb ---------- */}
      <div className="container">
        <nav aria-label="Breadcrumb">
          <div className="breadcrumb">
            <Link href="/" className="breadcrumb-item">
              Home
            </Link>
            <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
            <Link href={`/products/${product.slug}`} className="breadcrumb-item">
              {product.name}
            </Link>
            <i className="bi bi-chevron-right breadcrumb-arrow" aria-hidden="true"></i>
            <span className="breadcrumb-item active" aria-current="page">
              {variety.name}
            </span>
          </div>
        </nav>
      </div>

      {/* ---------- Hero ---------- */}
      {hero.enabled !== false && (
        <section className="variant-hero">
          <div className="container variant-hero-grid">
            <div className="variant-hero-copy">
              {hero.eyebrow && <span className="variant-eyebrow">{hero.eyebrow}</span>}
              <h1 className="variant-hero-title">{hero.heading}</h1>
              {hero.description && (
                <p className="variant-hero-text">{hero.description}</p>
              )}

              <div className="variant-hero-actions">
                {hero.primary_button_text && (
                  <SmartLink
                    href={hero.primary_button_url}
                    className="variant-btn variant-btn--primary"
                  >
                    {isExternal(hero.primary_button_url) &&
                      hero.primary_button_url.includes("wa.me") && (
                        <FaWhatsapp aria-hidden="true" />
                      )}
                    {hero.primary_button_text}
                  </SmartLink>
                )}
                {hero.secondary_button_text && (
                  <SmartLink
                    href={hero.secondary_button_url}
                    className="variant-btn variant-btn--ghost"
                  >
                    {hero.secondary_button_text}
                  </SmartLink>
                )}
              </div>
            </div>

            <div className="variant-hero-media">
              <Image
                src={hero.image || variety.image}
                alt={hero.heading || variety.name}
                fill
                priority
                sizes="(max-width: 860px) 100vw, 50vw"
                className="variant-img"
              />
            </div>
          </div>
        </section>
      )}

      {/* ---------- The material ---------- */}
      {material?.enabled && (
        <section className="variant-section variant-material">
          <div className="container variant-material-inner">
            <SectionHead eyebrow={material.eyebrow} title={material.heading} />
            {/* HTML comes from the dashboard editor */}
            <div
              className="variant-material-copy"
              dangerouslySetInnerHTML={{ __html: material.description || "" }}
            />
          </div>
        </section>
      )}

      {/* ---------- Formats ---------- */}
      {formats?.enabled && (formats.items ?? []).length > 0 && (
        <section className="variant-section">
          <div className="container">
            <SectionHead eyebrow={formats.eyebrow} title={formats.heading} />
            <div className="variant-forms">
              {formats.items.map((form, i) => (
                <FormCard key={`${form.title}-${i}`} form={form} reverse={i % 2 === 1} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Colors ---------- */}
      {colors?.enabled && activeColor && (
        <section className="variant-section variant-colors" id="variant-colors">
          <div className="container">
            <SectionHead
              eyebrow={colors.eyebrow}
              title={colors.heading}
              text={colors.description}
            />

            <div className="variant-colors-layout">
              {/* preview */}
              <aside className="variant-color-preview">
                <div
                  className="variant-color-preview-swatch"
                  style={swatchStyle(activeColor)}
                  aria-hidden="true"
                />
                <h3 className="variant-color-preview-name">{activeColor.name}</h3>
                <p className="variant-color-preview-group">{activeGroup}</p>
                {colors.enquiry_text && (
                  <a
                    href={withWhatsappText(
                      colors.enquiry_url,
                      `Hi, I'd like to ask about ${activeColor.name} ${hero.heading || variety.name}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="variant-color-preview-link"
                  >
                    {colors.enquiry_text}
                  </a>
                )}
                {colors.disclaimer && (
                  <p className="variant-color-preview-note">{colors.disclaimer}</p>
                )}
              </aside>

              {/* swatches */}
              <div className="variant-color-groups">
                {colorGroups.map((group) => (
                  <div key={group.name} className="variant-color-group">
                    <h4 className="variant-color-group-title">{group.name}</h4>
                    <ul className="variant-swatches">
                      {(group.colors ?? []).map((color) => {
                        const isActive = color.name === activeColor.name;
                        return (
                          <li key={color.name}>
                            <button
                              type="button"
                              className={`variant-swatch${isActive ? " is-active" : ""}`}
                              onClick={() => setActiveColorName(color.name)}
                              aria-pressed={isActive}
                            >
                              <span
                                className="variant-swatch-chip"
                                style={chipStyle(color)}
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
      )}

      {/* ---------- Uses ---------- */}
      {uses?.enabled && (uses.items ?? []).length > 0 && (
        <section className="variant-section">
          <div className="container">
            <SectionHead
              eyebrow={uses.eyebrow}
              title={uses.heading}
              text={uses.description}
            />
            <div className="variant-uses">
              {uses.items.map((use, i) => (
                <article key={`${use.title}-${i}`} className="variant-use">
                  <span className="variant-use-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="variant-use-title">{use.title}</h3>
                  <p className="variant-use-text">{use.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Care ---------- */}
      {care?.enabled && (care.items ?? []).length > 0 && (
        <section className="variant-section variant-care">
          <div className="container">
            <SectionHead
              eyebrow={care.eyebrow}
              title={care.heading}
              text={care.description}
            />
            <ul className="variant-care-grid">
              {care.items.map((item, i) => (
                <li key={`${item.title}-${i}`} className="variant-care-item">
                  <h3 className="variant-care-title">{item.title}</h3>
                  <p className="variant-care-text">{item.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ---------- FAQ ---------- */}
      {faq?.enabled && (faq.items ?? []).length > 0 && (
        <section className="variant-section">
          <div className="container variant-faq-wrap">
            <SectionHead eyebrow={faq.eyebrow} title={faq.heading} />
            <div className="variant-faq">
              {faq.items.map((item, i) => (
                <FaqItem
                  key={`${item.question}-${i}`}
                  item={item}
                  isOpen={openFaq === i}
                  onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- CTA ---------- */}
      {cta?.enabled && (
        <section className="variant-cta">
          <div className="container variant-cta-inner">
            {cta.eyebrow && (
              <span className="variant-eyebrow variant-eyebrow--light">
                {cta.eyebrow}
              </span>
            )}
            <h2 className="variant-cta-title">{cta.heading}</h2>
            {cta.description && <p className="variant-cta-text">{cta.description}</p>}
            <div className="variant-cta-actions">
              {cta.primary_button_text && (
                <SmartLink
                  href={cta.primary_button_url}
                  className="variant-btn variant-btn--light"
                >
                  {isExternal(cta.primary_button_url) &&
                    cta.primary_button_url.includes("wa.me") && (
                      <FaWhatsapp aria-hidden="true" />
                    )}
                  {cta.primary_button_text}
                </SmartLink>
              )}
              {cta.secondary_button_text && (
                <SmartLink
                  href={cta.secondary_button_url}
                  className="variant-btn variant-btn--outline-light"
                >
                  {cta.secondary_button_text}
                </SmartLink>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}