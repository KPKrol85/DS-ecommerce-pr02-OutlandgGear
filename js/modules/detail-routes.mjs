export const PRODUCT_ROUTE_SEGMENT = "produkt";
export const TRAVEL_KIT_ROUTE_SEGMENT = "komplety";

export const normalizeSlug = (value) => (typeof value === "string" ? value.trim() : "");

const buildDetailPath = (segment, slug) => `/${segment}/${encodeURIComponent(slug)}/`;

export const buildProductPath = (slug) => buildDetailPath(PRODUCT_ROUTE_SEGMENT, slug);

export const buildTravelKitPath = (slug) =>
  buildDetailPath(TRAVEL_KIT_ROUTE_SEGMENT, slug);

// Encoded like the header's category links (catalog.html?category=Plecaki%20i%20torby).
// The path stays relative so prerendered detail pages resolve it through <base href="/">.
export const buildCatalogCategoryPath = (category) =>
  `catalog.html?category=${encodeURIComponent(category)}`;
