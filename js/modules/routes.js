import {
  PRODUCT_ROUTE_SEGMENT,
  TRAVEL_KIT_ROUTE_SEGMENT,
  buildProductPath,
  buildTravelKitPath,
  normalizeSlug,
} from "./detail-routes.mjs";

export { buildCatalogCategoryPath } from "./detail-routes.mjs";

const normalizePathname = (pathname = "/") =>
  pathname.replace(/\/+/g, "/").replace(/\/$/, "") || "/";

const readSlugFromPath = (segmentName) => {
  const pathname = normalizePathname(window.location.pathname);
  const segments = pathname.split("/").filter(Boolean);
  const segmentIndex = segments.indexOf(segmentName);

  if (segmentIndex === -1) return "";
  return decodeURIComponent(segments[segmentIndex + 1] || "");
};

export const buildProductUrl = (slug) => buildProductPath(normalizeSlug(slug));

export const buildTravelKitUrl = (slug) => buildTravelKitPath(normalizeSlug(slug));

export const resolveProductSlug = () =>
  normalizeSlug(
    new URLSearchParams(window.location.search).get("slug") ||
      readSlugFromPath(PRODUCT_ROUTE_SEGMENT),
  );

export const resolveTravelKitSlug = () =>
  normalizeSlug(
    new URLSearchParams(window.location.search).get("slug") ||
      readSlugFromPath(TRAVEL_KIT_ROUTE_SEGMENT),
  );

// Build-generated detail routes carry data-prerendered="true" on their page
// root (see scripts/build-dist.mjs). On those pages the served HTML is already
// complete, so client-side rendering must refresh it in place instead of
// hiding or replacing it.
export const isPrerenderedRoot = (root) =>
  root instanceof HTMLElement && root.dataset.prerendered === "true";
