"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiSearch, FiX, FiShoppingBag } from "react-icons/fi";
import { FaInstagram, FaWhatsapp, FaFacebookF } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { IoChevronDownOutline } from "react-icons/io5";
import { RxHamburgerMenu } from "react-icons/rx";
import FilterPanel from "./FilterPanel";
import { switchToLanguage, getCurrentLanguage } from "./GoogleTranslate";
import { getShopNowRequest } from "../../redux/ShopNow/actions"; // adjust path

// Used only if the API request fails, so the button is never missing
const FALLBACK_SHOP = {
  button_text: "Shop Now",
  button_url: "https://greener.ae",
  is_active: true,
};

// Single source of truth for the nav links — used by both the desktop
// row and the mobile slide-in menu, so adding a link only means editing
// this array once.
// `match` (optional) lists extra path prefixes that should also count as
// "this section", e.g. a blog post at /blog/some-slug highlights "Blogs".
const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/products-list", label: "Products", match: ["/products"] },
  { href: "/services", label: "Services" },
  { href: "/blogs", label: "Blogs", match: ["/blog"] },
  { href: "/contact", label: "Contact us" },
];

// True when the current URL belongs to this nav item.
// "/" must match exactly, otherwise it would be active on every page.
function isLinkActive(pathname, link) {
  if (!pathname) return false;
  if (link.href === "/") return pathname === "/";

  const prefixes = [link.href, ...(link.match || [])];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  );
}

const isExternalUrl = (url) => /^https?:\/\//i.test(url || "");

// Shop Now button — text and link come from the API. External links open
// in a new tab; internal links stay in the app.
function ShopNowButton({ shop, size = 16, className = "", onClick }) {
  const content = (
    <>
      <FiShoppingBag size={size} aria-hidden="true" />
      <span>{shop.button_text}</span>
    </>
  );

  if (isExternalUrl(shop.button_url)) {
    return (
      <a
        href={shop.button_url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClick}
        className={`shopNowBtn ${className}`.trim()}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={shop.button_url}
      onClick={onClick}
      className={`shopNowBtn ${className}`.trim()}
    >
      {content}
    </Link>
  );
}

const Navbar = () => {
  const pathname = usePathname();
  const dispatch = useDispatch();

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeLang, setActiveLang] = useState("en");

  // Shop Now button from the API
  const { data: shopData, error: shopError } = useSelector(
    (state) => state.ShopNow ?? {}
  );

  useEffect(() => {
    dispatch(getShopNowRequest());
  }, [dispatch]);

  // Nothing is shown while the first request is running. If it fails, the
  // fallback is used. If the API says the button is inactive, it is hidden.
  const shop = shopData ?? (shopError ? FALLBACK_SHOP : null);
  const showShop = Boolean(shop && shop.is_active && shop.button_url);

  // Clicking a link to the page you are already on: Next.js does nothing,
  // so scroll to the top ourselves. Returns true when it handled the click.
  // (A URL with a query string navigates normally, so filters get cleared.)
  const handleSamePageClick = (e, href) => {
    if (pathname !== href) return false;
    if (typeof window !== "undefined" && window.location.search) return false;

    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return true;
  };

  // Mobile menu link: close the menu, then scroll once the page is unlocked
  const handleMobileLinkClick = (e, href) => {
    setIsMobileMenuOpen(false);

    if (pathname !== href) return;
    if (window.location.search) return;

    e.preventDefault();
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 120);
  };

  // Read the cookie after mount (avoids server/client mismatch, since
  // document.cookie isn't available during server rendering).
  useEffect(() => {
    setActiveLang(getCurrentLanguage());
  }, []);

  // Lock background scroll while the mobile menu is open, and let
  // Escape close it — standard behavior for a full-screen overlay menu.
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.classList.add("mobileMenuLockScroll");
    } else {
      document.body.classList.remove("mobileMenuLockScroll");
    }

    function handleKeyDown(e) {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.classList.remove("mobileMenuLockScroll");
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      <header className="header-wrapper sticky top-0 z-[999] shadow-md transition-all duration-300">
        <div className="container flex items-center justify-between">
          {/* Logo — on the home page this scrolls to the top */}

          <Link
            href="/"
            className="shrink-0"
            onClick={(e) => handleSamePageClick(e, "/")}
          >
            <Image
              src="/images/logo.png"
              alt="Green Art Factory"
              width={110}
              height={80}
              priority
              className="h-auto w-[90px] xl:w-[140px]"
            />
          </Link>

          {/* Phone */}

          {/* <div className="hidden items-center gap-1 lg:flex">
            <span className="text-[18px] font-medium text-[#1A1A1A]">
              +91 1234567890
            </span>

            <IoChevronDownOutline size={14} className="mt-[2px] text-[#7A8C2F]" />
          </div> */}

          {/* Menu — desktop only, hidden below lg */}

          <nav
            className="hidden items-center gap-10 header-menu-items-wrapper"
            aria-label="Main navigation"
          >
            {NAV_LINKS.map((link) => {
              const active = isLinkActive(pathname, link);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleSamePageClick(e, link.href)}
                  aria-current={active ? "page" : undefined}
                  className={`border-b-2 pb-1 text-[16px] transition-all ${
                    active
                      ? "border-[#5E671F] font-semibold text-[#5E671F]"
                      : "border-transparent font-medium text-[#111] hover:text-[#0AA15B]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="navbar-icon-wrapper flex items-center gap-4">
            {/* <button className="hidden text-black transition-all hover:text-[#0AA15B] lg:block">
              <FiSearch size={24} />
            </button> */}

            {/* <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              aria-label="Open filters"
              className="hidden text-black transition-all hover:text-[#0AA15B] lg:block"
            >
              <RxHamburgerMenu size={24} />
            </button> */}

            {/* Shop Now — text, link and visibility come from the API */}
            {showShop && <ShopNowButton shop={shop} />}

            {/* Language switcher — drives the Google Translate widget.
                "notranslate" keeps Google from translating EN/عربي themselves. */}
            <div className="notranslate flex items-center gap-1 rounded-full border border-[#7A8C2F]/30 p-1 text-[13px] font-medium">
              <button
                type="button"
                onClick={() => switchToLanguage("en")}
                disabled={activeLang === "en"}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  activeLang === "en"
                    ? "bg-[#5E671F] text-white"
                    : "text-[#111] hover:text-[#0AA15B]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => switchToLanguage("ar")}
                disabled={activeLang === "ar"}
                className={`rounded-full px-2.5 py-1 transition-all ${
                  activeLang === "ar"
                    ? "bg-[#5E671F] text-white"
                    : "text-[#111] hover:text-[#0AA15B]"
                }`}
              >
                عربي
              </button>
            </div>

            {/* Hamburger — mobile/tablet only, mirrors the desktop nav's
                `lg:flex` breakpoint with `lg:hidden` here */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
              className={`mobileMenuTrigger ${isMobileMenuOpen ? "mobileMenuTriggerOpen" : ""}`}
            >
              <span className="mobileMenuTriggerBar" />
              <span className="mobileMenuTriggerBar" />
              <span className="mobileMenuTriggerBar" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-in menu */}

      <div
        className={`mobileMenuBackdrop ${isMobileMenuOpen ? "mobileMenuBackdropOpen" : ""}`}
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden={!isMobileMenuOpen}
      />

      <div
        className={`mobileMenuPanel ${isMobileMenuOpen ? "mobileMenuPanelOpen" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
      >
        <div className="mobileMenuHeader">
          <Image
            src="/images/logo.png"
            alt="Green Art Factory"
            width={90}
            height={64}
            className="h-auto w-[80px]"
          />

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-label="Close menu"
            className="mobileMenuClose"
          >
            <FiX size={26} />
          </button>
        </div>

        <nav className="mobileMenuLinks" aria-label="Mobile navigation">
          {NAV_LINKS.map((link, i) => {
            const active = isLinkActive(pathname, link);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleMobileLinkClick(e, link.href)}
                aria-current={active ? "page" : undefined}
                className={`mobileMenuLink ${active ? "mobileMenuLinkActive" : ""}`}
                style={{ transitionDelay: isMobileMenuOpen ? `${i * 40}ms` : "0ms" }}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Shop Now — mobile (same API data) */}
          {showShop && (
            <ShopNowButton
              shop={shop}
              size={18}
              className="mobileMenuShop"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}
        </nav>

        <div className="mobileMenuFooter">
          <div className="notranslate mobileMenuLangSwitch">
            <button
              type="button"
              onClick={() => switchToLanguage("en")}
              disabled={activeLang === "en"}
              className={`mobileMenuLangBtn ${activeLang === "en" ? "mobileMenuLangBtnActive" : ""}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => switchToLanguage("ar")}
              disabled={activeLang === "ar"}
              className={`mobileMenuLangBtn ${activeLang === "ar" ? "mobileMenuLangBtnActive" : ""}`}
            >
              عربي
            </button>
          </div>

          <div className="mobileMenuSocials">
            <a href="#" aria-label="Instagram" className="mobileMenuSocialIcon" style={{ background: "#E1306C" }}>
              <FaInstagram size={16} />
            </a>
            <a href="#" aria-label="WhatsApp" className="mobileMenuSocialIcon" style={{ background: "#25D366" }}>
              <FaWhatsapp size={16} />
            </a>
            <a href="#" aria-label="Facebook" className="mobileMenuSocialIcon" style={{ background: "#1877F2" }}>
              <FaFacebookF size={16} />
            </a>
            <a href="#" aria-label="X (Twitter)" className="mobileMenuSocialIcon" style={{ background: "#2A2A2A" }}>
              <FaXTwitter size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* Portfolio filters overlay, toggled by the hamburger button above */}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        onApply={(filters) => {
          // Wire this up to your portfolio query / router push / API call
        }}
      />

      {/* Floating Social Sidebar */}
<div className="fixed right-0 top-[140px] z-50 overflow-hidden rounded-l-[35px] py-4 floating-social-bar">
      {/* <div className="fixed right-0 top-[140px] z-50 overflow-hidden rounded-l-[35px] bg-[#5E671F] py-4"> */}
        <div className="flex flex-col items-center gap-3 px-3 floating-social-bar-wrapper">
  <a
    href="https://www.instagram.com/greenartfactoryuae/"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Instagram (opens in a new tab)"
    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E1306C] text-white floating-icon-insta"
  >
    <FaInstagram size={18} aria-hidden="true" />
  </a>

  <a
    href="https://wa.me/971569588315"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="WhatsApp (opens in a new tab)"
    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white floating-icon-whatsapp"
  >
    <FaWhatsapp size={18} aria-hidden="true" />
  </a>

  <a
    href="https://www.facebook.com/people/Green-Art-Factory-UAE/61591535935180/"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Facebook (opens in a new tab)"
    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1877F2] text-white floating-icon-facebook"
  >
    <FaFacebookF size={18} aria-hidden="true" />
  </a>

  <a
    href="https://x.com/Greenmosswall"
    target="_blank"
    rel="noopener noreferrer"
    aria-label="X (opens in a new tab)"
    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2A2A2A] text-white floating-icon-twitter"
  >
    <FaXTwitter size={16} aria-hidden="true" />
  </a>
</div>
      </div>
    </>
  );
};

export default Navbar;