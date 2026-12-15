"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSelector } from "react-redux";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
// Adjust this path to wherever GoogleTranslate.js lives relative to this file
import { retranslatePage } from "../common/GoogleTranslate";

const FALLBACK_IMAGE = "/images/product-detail-common-img.png";

const GRID_PATTERN = [
  { colSpan: 2, rowSpan: 2 },
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 1, rowSpan: 2 },
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 1, rowSpan: 1 },
  { colSpan: 1, rowSpan: 1 },
];

function getCardSpan(index) {
  return GRID_PATTERN[index % GRID_PATTERN.length];
}

// Some projects (e.g. "Abu Dhabi International Tower" in the sample data)
// have `cover_image: null` but still have images under their product
// variants — in that case, use the first image we find on any variant
// rather than falling all the way through to the generic placeholder.
function getThumbnailImage(project) {
  if (project.cover_image) return project.cover_image;

  for (const variant of project.product_variants ?? []) {
    const firstImage = variant.images?.[0];
    if (firstImage) return firstImage;
  }

  return null;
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

/* ==========================================================================
   Generic checkbox-dropdown shell — button trigger + popover panel that
   closes on outside click. Every filter (simple or product-tree) renders
   its options inside this.

   The panel is ALWAYS mounted and only hidden with the `hidden` attribute.
   Google Translate only translates text that is already in the DOM, so if
   the options were mounted on click (`{open && ...}`) they would stay in
   English. Hidden elements are still translated.
   ========================================================================== */

function FilterDropdown({ label, count, children, panelClassName = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="projectsListingFilter" ref={ref}>
      <button
        type="button"
        className={`projectsListingFilterButton${count ? " isActive" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span>{label}</span>
        {count > 0 && <span className="projectsListingFilterCount">{count}</span>}
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
          <path
            d="M1 1L5 5L9 1"
            stroke="#6B6B5F"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      <div
        className={`projectsListingFilterPanel ${panelClassName}`.trim()}
        hidden={!open}
      >
        {children}
      </div>
    </div>
  );
}

function CheckboxRow({ label, checked, indeterminate, onChange, indent }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = !!indeterminate;
  }, [indeterminate]);

  return (
    <label className={`projectsListingFilterOption${indent ? " isIndented" : ""}`}>
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="projectsListingFilterOptionInput"
      />
      <span>{label}</span>
    </label>
  );
}

function SimpleCheckFilter({ label, options, selected, onToggle }) {
  return (
    <FilterDropdown label={label} count={selected.length}>
      {options.length === 0 && (
        <p className="projectsListingFilterEmpty">No options available</p>
      )}
      {options.map((option) => (
        <CheckboxRow
          key={option.slug}
          label={option.name}
          checked={selected.includes(option.slug)}
          onChange={() => onToggle(option.slug)}
        />
      ))}
    </FilterDropdown>
  );
}

/* Product filter: only product names are listed. Hovering a product (or
   tapping its arrow on touch screens) opens its variants in a flyout on
   the right. Parent checkbox still toggles every variant underneath it;
   parent shows indeterminate state when only some are checked. */
function ProductsFilter({ products, selectedVariantSlugs, onToggleVariant, onToggleProduct }) {
  const [activeSlug, setActiveSlug] = useState(null);

  return (
    <FilterDropdown
      label="Product"
      count={selectedVariantSlugs.length}
      panelClassName="isProductPanel"
    >
      {products.length === 0 && (
        <p className="projectsListingFilterEmpty">No products available</p>
      )}
      {products.map((product) => {
        const variantSlugs = (product.variants ?? []).map((v) => v.slug);
        const selectedCount = variantSlugs.filter((s) =>
          selectedVariantSlugs.includes(s)
        ).length;
        const allChecked = variantSlugs.length > 0 && selectedCount === variantSlugs.length;
        const someChecked = selectedCount > 0 && !allChecked;
        const isOpen = activeSlug === product.slug;

        return (
          <div
            key={product.slug}
            className={`projectsListingProductGroup${isOpen ? " isOpen" : ""}`}
            onMouseEnter={() => setActiveSlug(product.slug)}
            onMouseLeave={() =>
              setActiveSlug((current) => (current === product.slug ? null : current))
            }
          >
            <div className="projectsListingProductRow">
              <CheckboxRow
                label={product.name}
                checked={allChecked}
                indeterminate={someChecked}
                onChange={() => onToggleProduct(product)}
              />
              {(product.variants ?? []).length > 0 && (
                <button
                  type="button"
                  className="projectsListingProductArrow"
                  aria-label={`Show ${product.name} options`}
                  aria-expanded={isOpen}
                  onClick={() => setActiveSlug(isOpen ? null : product.slug)}
                >
                  <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
                    <path
                      d="M1 1L5 5L9 1"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              )}
            </div>

            <div className="projectsListingVariantList">
              {(product.variants ?? []).map((variant) => (
                <CheckboxRow
                  key={variant.slug}
                  label={variant.name}
                  checked={selectedVariantSlugs.includes(variant.slug)}
                  onChange={() => onToggleVariant(variant.slug)}
                />
              ))}
            </div>
          </div>
        );
      })}
    </FilterDropdown>
  );
}

/* Every possible chip is always mounted and only hidden (inline
   display:none) until its filter is selected. Google Translate only
   translates text that exists in the DOM, so chips created on click would
   stay in English. "Clear all" is kept mounted for the same reason. */
function ActiveFilterChips({ allChips, hasSelected, onClearAll }) {
  return (
    <div
      className="projectsListingActiveFilters"
      style={hasSelected ? undefined : { display: "none" }}
    >
      {allChips.map((chip) => (
        <span
          key={chip.key}
          className="projectsListingChip"
          style={chip.selected ? undefined : { display: "none" }}
        >
          <span>{chip.label}</span>
          <button
            type="button"
            className="projectsListingChipRemove"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label} filter`}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
              <path
                d="M1 1L9 9M9 1L1 9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </span>
      ))}
      <button type="button" className="projectsListingChipClearAll" onClick={onClearAll}>
        <span>Clear all</span>
      </button>
    </div>
  );
}

// Card is a motion.div grid item (handles the layout animation when
// filters add/remove cards) wrapping a plain Link that fills it. Grid
// spans live on the wrapper since that's the actual grid child.
function ProjectCard({ project, index }) {
  const { colSpan, rowSpan } = getCardSpan(index);

  return (
    <motion.div
      layout
      key={project.slug ?? project.id}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        layout: { duration: 0.6, ease: "easeInOut" },
        opacity: { duration: 0.35 },
        scale: { duration: 0.35 },
      }}
      style={{
        gridColumn: `span ${colSpan}`,
        gridRow: `span ${rowSpan}`,
      }}
      className="projectsListingCardWrapper"
    >
      <Link href={project.cta_url} className="projectsListingCard">
        <Image
          src={getThumbnailImage(project) || FALLBACK_IMAGE}
          alt={project.title}
          fill
          sizes="(max-width: 560px) 100vw, (max-width: 860px) 50vw, 33vw"
          className="projectsListingImage"
        />
        <div className="projectsListingOverlay" />
        <div className="projectsListingCaption">
          <h3 className="projectsListingTitle">{project.title}</h3>
          {project.meta_line && <p className="projectsListingMeta">{project.meta_line}</p>}
          {project.excerpt && (
            <p className="projectsListingDescription">{project.excerpt}</p>
          )}
          <span className="projectsListingViewBtn">
            <span>View Project</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path
                d="M3 11L11 3M11 3H4.5M11 3V9.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function ProjectsListing({ projects, filters, totalCount }) {
  const reduxData = useSelector((state) => state.Portfolio?.data);
  const reduxMeta = useSelector((state) => state.Portfolio?.meta);
  const searchParams = useSearchParams();

  const allProjects = projects ?? reduxData?.projects ?? [];
  const filterOptions = filters ?? reduxData?.filters ?? {
    categories: [],
    installation_types: [],
    locations: [],
    sectors: [],
    products: [],
  };

  const [search, setSearch] = useState("");
  const [categorySlugs, setCategorySlugs] = useState([]);
  const [installationTypeSlugs, setInstallationTypeSlugs] = useState([]);
  const [locationSlugs, setLocationSlugs] = useState([]);
  const [sectorSlugs, setSectorSlugs] = useState([]);
  const [selectedVariantSlugs, setSelectedVariantSlugs] = useState([]);

  // ------------------------------------------------------------------------
  // Shuffle: the full list is shuffled ONCE each time the page loads
  // (a refresh, or arriving here through navigation) and once more only if
  // the list of projects itself changes. There is no timer, and searching
  // or filtering never reshuffles — the cards keep this shuffled order and
  // the filters just choose which of them are shown.
  //
  // `projectsKey` stands in for the list so a re-render that hands us the
  // same projects never triggers another shuffle.
  // ------------------------------------------------------------------------
  const projectsKey = allProjects.map((p) => p.slug ?? p.id).join("|");
  const [orderedProjects, setOrderedProjects] = useState(allProjects);

  useEffect(() => {
    setOrderedProjects(shuffleArray(allProjects));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectsKey]);

  // Pre-check the Product filter from the URL, e.g. a "View Project"
  // button on a product page links to
  // /portfolio?product=moss-creations&product_variant=moss-walls.
  useEffect(() => {
    const variantSlugFromUrl = searchParams.get("product_variant");
    const productSlugFromUrl = searchParams.get("product");

    if (variantSlugFromUrl) {
      setSelectedVariantSlugs((prev) =>
        prev.includes(variantSlugFromUrl) ? prev : [...prev, variantSlugFromUrl]
      );
      return;
    }

    if (productSlugFromUrl && filterOptions.products?.length) {
      const matchedProduct = filterOptions.products.find(
        (p) => p.slug === productSlugFromUrl
      );
      if (matchedProduct) {
        const variantSlugs = (matchedProduct.variants ?? []).map((v) => v.slug);
        setSelectedVariantSlugs((prev) => {
          const merged = new Set(prev);
          variantSlugs.forEach((s) => merged.add(s));
          return Array.from(merged);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, filterOptions.products]);

  // Pre-check the Project Type filter from the URL, e.g. the breadcrumb
  // on a project detail page links to
  // /portfolio?category=interior-projects.
  useEffect(() => {
    const categorySlugFromUrl = searchParams.get("category");
    if (categorySlugFromUrl) {
      setCategorySlugs((prev) =>
        prev.includes(categorySlugFromUrl) ? prev : [...prev, categorySlugFromUrl]
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function makeToggler(setter) {
    return (value) => {
      setter((prev) =>
        prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
      );
    };
  }

  const toggleCategory = makeToggler(setCategorySlugs);
  const toggleInstallationType = makeToggler(setInstallationTypeSlugs);
  const toggleLocation = makeToggler(setLocationSlugs);
  const toggleSector = makeToggler(setSectorSlugs);

  function toggleVariant(variantSlug) {
    setSelectedVariantSlugs((prev) =>
      prev.includes(variantSlug)
        ? prev.filter((v) => v !== variantSlug)
        : [...prev, variantSlug]
    );
  }

  function toggleProduct(product) {
    const variantSlugs = (product.variants ?? []).map((v) => v.slug);
    setSelectedVariantSlugs((prev) => {
      const allSelected = variantSlugs.every((s) => prev.includes(s));
      if (allSelected) {
        return prev.filter((s) => !variantSlugs.includes(s));
      }
      const merged = new Set(prev);
      variantSlugs.forEach((s) => merged.add(s));
      return Array.from(merged);
    });
  }

  const categoryNameBySlug = useMemo(
    () => Object.fromEntries(filterOptions.categories.map((o) => [o.slug, o.name])),
    [filterOptions.categories]
  );
  const installationTypeNameBySlug = useMemo(
    () => Object.fromEntries(filterOptions.installation_types.map((o) => [o.slug, o.name])),
    [filterOptions.installation_types]
  );
  const locationNameBySlug = useMemo(
    () => Object.fromEntries(filterOptions.locations.map((o) => [o.slug, o.name])),
    [filterOptions.locations]
  );
  const sectorNameBySlug = useMemo(
    () => Object.fromEntries(filterOptions.sectors.map((o) => [o.slug, o.name])),
    [filterOptions.sectors]
  );
  const variantNameBySlug = useMemo(() => {
    const map = {};
    (filterOptions.products ?? []).forEach((product) => {
      (product.variants ?? []).forEach((variant) => {
        map[variant.slug] = variant.name;
      });
    });
    return map;
  }, [filterOptions.products]);

  // One entry per possible filter value (selected or not), so the chips
  // can stay mounted and get translated; `chips` is just the selected ones.
  const allChips = useMemo(() => {
    const list = [];
    const add = (prefix, entries, selectedSlugs, toggle) =>
      entries.forEach(([slug, name]) =>
        list.push({
          key: `${prefix}-${slug}`,
          label: name,
          selected: selectedSlugs.includes(slug),
          onRemove: () => toggle(slug),
        })
      );

    add("category", Object.entries(categoryNameBySlug), categorySlugs, toggleCategory);
    add("location", Object.entries(locationNameBySlug), locationSlugs, toggleLocation);
    add("sector", Object.entries(sectorNameBySlug), sectorSlugs, toggleSector);
    add("product", Object.entries(variantNameBySlug), selectedVariantSlugs, toggleVariant);
    return list;
  }, [
    categorySlugs,
    locationSlugs,
    sectorSlugs,
    selectedVariantSlugs,
    categoryNameBySlug,
    locationNameBySlug,
    sectorNameBySlug,
    variantNameBySlug,
  ]);

  const chips = useMemo(() => allChips.filter((c) => c.selected), [allChips]);

  const hasActiveFilters = Boolean(search) || chips.length > 0;

  // Filters run on the shuffled list, so the cards that remain keep their
  // shuffled order instead of being reshuffled on every filter change.
  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orderedProjects.filter((project) => {
      if (query && !project.title.toLowerCase().includes(query)) return false;

      if (categorySlugs.length && !categorySlugs.includes(project.category?.slug)) {
        return false;
      }

      if (
        installationTypeSlugs.length &&
        project.installation_type &&
        !installationTypeSlugs.includes(project.installation_type.slug)
      ) {
        return false;
      }

      if (locationSlugs.length && !locationSlugs.includes(project.location?.slug)) {
        return false;
      }

      if (
        sectorSlugs.length &&
        !(project.sectors ?? []).some((s) => sectorSlugs.includes(s.slug))
      ) {
        return false;
      }

      // Matches against `product_variants` — the field the API actually
      // returns on each project.
      if (
        selectedVariantSlugs.length &&
        project.product_variants &&
        !(project.product_variants ?? []).some((p) => selectedVariantSlugs.includes(p.slug))
      ) {
        return false;
      }

      return true;
    });
  }, [
    orderedProjects,
    search,
    categorySlugs,
    installationTypeSlugs,
    locationSlugs,
    sectorSlugs,
    selectedVariantSlugs,
  ]);

  // ------------------------------------------------------------------------
  // Arabic: Google Translate only translates text present when it scans the
  // page. The filter options arrive from the API after that scan, and chips
  // appear later still, so ask the widget to re-scan whenever they change.
  // (Does nothing while the site is in English.)
  // ------------------------------------------------------------------------
  const optionsCount =
    (filterOptions.products ?? []).reduce(
      (sum, p) => sum + 1 + (p.variants?.length ?? 0),
      0
    ) +
    (filterOptions.categories?.length ?? 0) +
    (filterOptions.locations?.length ?? 0) +
    (filterOptions.sectors?.length ?? 0);

  useEffect(() => {
    retranslatePage();
  }, [optionsCount, chips.length, filteredProjects.length]);

  function handleReset() {
    setSearch("");
    setCategorySlugs([]);
    setInstallationTypeSlugs([]);
    setLocationSlugs([]);
    setSectorSlugs([]);
    setSelectedVariantSlugs([]);
  }

  return (
    <section className="projectsListingSection" aria-label="Projects">

      <div className="breadcrumb">
        <Link href="/" className="breadcrumb-item">
          Home
        </Link>

        <i className="bi bi-chevron-right breadcrumb-arrow"></i>

        <Link href="/portfolio" className="breadcrumb-item active">
          Portfolio
        </Link>
      </div>

      <div className="projectsListingInner">
        <div className="projectsListingToolbar">
          <div className="projectsListingSearch">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="projectsListingSearchIcon"
            >
              <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M11 11L14.5 14.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <input
              type="text"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="projectsListingSearchInput"
            />
          </div>

          <ProductsFilter
            products={filterOptions.products ?? []}
            selectedVariantSlugs={selectedVariantSlugs}
            onToggleVariant={toggleVariant}
            onToggleProduct={toggleProduct}
          />

          <SimpleCheckFilter
            label="Project Type"
            options={filterOptions.categories}
            selected={categorySlugs}
            onToggle={toggleCategory}
          />
          {/* <SimpleCheckFilter
            label="Installation Type"
            options={filterOptions.installation_types}
            selected={installationTypeSlugs}
            onToggle={toggleInstallationType}
          /> */}
          <SimpleCheckFilter
            label="Location"
            options={filterOptions.locations}
            selected={locationSlugs}
            onToggle={toggleLocation}
          />
          <SimpleCheckFilter
            label="Sector"
            options={filterOptions.sectors}
            selected={sectorSlugs}
            onToggle={toggleSector}
          />

          <button
            type="button"
            className="projectsListingReset"
            onClick={handleReset}
            disabled={!hasActiveFilters}
          >
            <span>Reset</span>
          </button>
        </div>

        <ActiveFilterChips
          allChips={allChips}
          hasSelected={chips.length > 0}
          onClearAll={handleReset}
        />

        <p className="projectsListingCount">
          <span>Total projects ({filteredProjects.length})</span>
        </p>

        <div className="projectsListingMasonry">
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project, index) => (
              <ProjectCard
                key={project.slug ?? project.id}
                project={project}
                index={index}
              />
            ))}
          </AnimatePresence>
        </div>

        {filteredProjects.length === 0 && (
          <p className="projectsListingEmpty">No projects match those filters yet.</p>
        )}
      </div>
    </section>
  );
}