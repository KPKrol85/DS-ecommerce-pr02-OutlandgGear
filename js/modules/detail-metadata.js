import { qs } from "./dom.js";
import { isPrerenderedRoot } from "./routes.js";

export const SITE_NAME = "Outland Gear";
const SITE_URL = "https://e-commerce-pr02-outlandgear.netlify.app/";
const FALLBACK_SOCIAL_IMAGE = {
  path: "assets/og-img/og.png",
  alt: "Grafika Outland Gear: znak górskiego szczytu i hasło „Przygoda, wolność, odkrywanie” obok zielonego plecaka na skałach nad górskim jeziorem. Projekt demonstracyjny KP_Code Digital Studio.",
  type: "image/png",
  width: "1200",
  height: "630",
};

const setMetaContent = (attribute, name, content) => {
  let tag = qs(`meta[${attribute}="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attribute, name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

export const setJsonLd = (schema, payload) => {
  let script = qs(`script[data-schema="${schema}"]`);
  if (!script) {
    script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-schema", schema);
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
};

// The build writes the image of the exact product or kit into a prerendered page, so
// only the query-string templates receive the brand graphic here.
const resolveSocialImageUrl = () => {
  const servedImageUrl = qs('meta[property="og:image"]')?.getAttribute("content");
  if (servedImageUrl && isPrerenderedRoot(qs("main"))) return servedImageUrl;

  const imageUrl = new URL(FALLBACK_SOCIAL_IMAGE.path, window.location.origin).href;
  setMetaContent("property", "og:image", imageUrl);
  setMetaContent("property", "og:image:alt", FALLBACK_SOCIAL_IMAGE.alt);
  setMetaContent("property", "og:image:type", FALLBACK_SOCIAL_IMAGE.type);
  setMetaContent("property", "og:image:width", FALLBACK_SOCIAL_IMAGE.width);
  setMetaContent("property", "og:image:height", FALLBACK_SOCIAL_IMAGE.height);
  setMetaContent("name", "twitter:image", imageUrl);
  return imageUrl;
};

export const setDetailMetadata = ({ pageTitle, description, canonicalHref }) => {
  const imageUrl = resolveSocialImageUrl();

  document.title = pageTitle;
  setMetaContent("name", "description", description);
  qs('link[rel="canonical"]')?.setAttribute("href", canonicalHref);

  setMetaContent("property", "og:title", pageTitle);
  setMetaContent("property", "og:description", description);
  setMetaContent("property", "og:url", canonicalHref);

  setMetaContent("name", "twitter:title", pageTitle);
  setMetaContent("name", "twitter:description", description);

  setJsonLd("webpage", {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: pageTitle,
    description,
    url: canonicalHref,
    inLanguage: "pl-PL",
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
  });

  // The Product schema uses the same image URL as the social tags.
  return imageUrl;
};
