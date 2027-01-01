/**
 * Contract tests for the favicon, application icons, and social sharing images.
 *
 * Icons are checked against the canonical Summit Cut path, and every declared
 * social image is compared with the file it points to, so replacing an asset
 * without updating its metadata fails the suite.
 */
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { buildPrerenderedDetailPages } from "../../scripts/build-dist.mjs";
import { SEO_ORIGIN } from "../../scripts/seo-config.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ICONS = "assets/fav-icons";
const FOREST_INK = "#192D25";
const SAND = "#F4F1EA";
// The W3C maskable safe zone is a centered circle with a radius of 40% of the icon.
const SAFE_ZONE_RADIUS = 0.4;
const COLOR_TOLERANCE = 2;

const resolveRoot = (relativePath) => path.join(ROOT, relativePath);
const readText = (relativePath) => fs.readFile(resolveRoot(relativePath), "utf8");
const readJson = async (relativePath) => JSON.parse(await readText(relativePath));
const readPathData = (svg) => Array.from(svg.matchAll(/\sd="([^"]+)"/g), ([, d]) => d);
const toRgb = (hex) => hex.match(/[0-9a-f]{2}/gi).map((value) => parseInt(value, 16));
const isColor = (pixel, hex) =>
  toRgb(hex).every((value, index) => Math.abs(pixel[index] - value) <= COLOR_TOLERANCE);

const readMeta = (html, name) =>
  html.match(
    new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`),
  )?.[1];

const readSocialImage = (html) => ({
  url: readMeta(html, "og:image"),
  alt: readMeta(html, "og:image:alt"),
  type: readMeta(html, "og:image:type"),
  width: readMeta(html, "og:image:width"),
  height: readMeta(html, "og:image:height"),
  twitterUrl: readMeta(html, "twitter:image"),
});

const assertSocialImageMatchesFile = async (html, label) => {
  const { url, alt, type, width, height, twitterUrl } = readSocialImage(html);
  const { origin, pathname } = new URL(url);
  const file = await sharp(resolveRoot(pathname)).metadata();

  assert.equal(origin, SEO_ORIGIN, `${label}: social image origin`);
  assert.equal(twitterUrl, url, `${label}: Twitter and Open Graph images differ`);
  assert.deepEqual(
    { type, width, height },
    { type: file.mediaType, width: String(file.width), height: String(file.height) },
    `${label}: declared metadata of ${pathname}`,
  );
  assert.ok(alt?.trim(), `${label}: missing alternative text`);
};

// Requires a full-bleed Forest Ink surface that carries a visible Sand mark, and
// returns how far the mark reaches from the center as a fraction of the icon size.
const assertIconSurface = ({ size, readPixel }, label) => {
  let hasSand = false;
  let reach = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const pixel = readPixel(x, y);
      const isBackground = isColor(pixel, FOREST_INK);
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1) {
        assert.ok(isBackground, `${label}: edge pixel ${x},${y} is ${pixel}`);
      }
      if (isBackground) continue;
      hasSand ||= isColor(pixel, SAND);
      reach = Math.max(reach, Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / size);
    }
  }
  assert.ok(hasSand, `${label}: no Sand pixels`);
  return reach;
};

const readPngIcon = async (relativePath) => {
  const { data, info } = await sharp(resolveRoot(relativePath))
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    info,
    size: info.width,
    readPixel: (x, y) => {
      const offset = (y * info.width + x) * info.channels;
      return [data[offset], data[offset + 1], data[offset + 2]];
    },
  };
};

// Reads the 32-bit bitmaps of an ICO container, which store BGRA rows bottom-up.
const readIcoImages = (ico) => {
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2)], [0, 1], "ICO header");
  return Array.from({ length: ico.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + index * 16;
    const size = ico[entry];
    const length = ico.readUInt32LE(entry + 8);
    const start = ico.readUInt32LE(entry + 12);
    const pixels = start + ico.readUInt32LE(start);
    const readBgra = (x, y) => {
      const offset = pixels + ((size - 1 - y) * size + x) * 4;
      return ico.subarray(offset, offset + 4);
    };

    assert.ok(start + length <= ico.length, `ICO ${size}px is truncated`);
    assert.equal(ico[entry + 1], size, `ICO ${size}px is not square`);
    assert.deepEqual(
      [
        ico.readInt32LE(start + 4),
        ico.readInt32LE(start + 8),
        ico.readUInt16LE(start + 14),
      ],
      [size, size * 2, 32],
      `ICO ${size}px bitmap header`,
    );
    return {
      size,
      readAlpha: (x, y) => readBgra(x, y)[3],
      readPixel: (x, y) => Array.from(readBgra(x, y).subarray(0, 3)).reverse(),
    };
  });
};

describe("favicon and application icons", () => {
  it("draws the SVG favicon from the canonical Summit Cut path", async () => {
    const [favicon, logo] = await Promise.all([
      readText(`${ICONS}/favicon.svg`),
      readText("assets/logo/logo.svg"),
    ]);

    assert.deepEqual(readPathData(favicon), readPathData(logo));
    assert.doesNotMatch(favicon, /<image\b|data:|<text\b|\bscale\(|matrix\(/);
    assert.match(favicon, new RegExp(`<rect[^>]+fill="${FOREST_INK}"`));
    assert.match(favicon, new RegExp(`<path[^>]+fill="${SAND}"`));
  });

  it("ships opaque 16, 32, and 48 px images in the ICO favicon", async () => {
    const images = readIcoImages(await fs.readFile(resolveRoot(`${ICONS}/favicon.ico`)));

    assert.deepEqual(
      images.map(({ size }) => size),
      [16, 32, 48],
    );
    for (const image of images) {
      const label = `favicon.ico ${image.size}px`;
      assertIconSurface(image, label);
      for (let index = 0; index < image.size ** 2; index += 1) {
        const x = index % image.size;
        const y = Math.floor(index / image.size);
        assert.equal(image.readAlpha(x, y), 255, `${label}: pixel ${x},${y}`);
      }
    }
  });

  for (const [file, size] of [
    ["apple-touch-icon.png", 180],
    ["web-app-manifest-192x192.png", 192],
    ["web-app-manifest-512x512.png", 512],
  ]) {
    it(`keeps the mark of ${file} inside the maskable safe zone`, async () => {
      const icon = await readPngIcon(`${ICONS}/${file}`);

      assert.deepEqual(
        [icon.info.width, icon.info.height, icon.info.channels],
        [size, size, 3],
        `${file}: expected an opaque ${size}px square`,
      );
      const reach = assertIconSurface(icon, file);
      assert.ok(reach <= SAFE_ZONE_RADIUS, `${file}: mark reaches ${reach}`);
    });
  }

  it("declares manifest icons that match their files", async () => {
    const { icons } = await readJson(`${ICONS}/site.webmanifest`);

    assert.equal(icons.length, 2);
    for (const { src, sizes, type, purpose } of icons) {
      const file = await sharp(resolveRoot(src)).metadata();
      assert.equal(sizes, `${file.width}x${file.height}`, src);
      assert.equal(type, file.mediaType, src);
      assert.equal(purpose, "any maskable", src);
    }
  });
});

describe("social sharing images", () => {
  let fallbackImage;

  before(async () => {
    fallbackImage = readSocialImage(await readText("index.html"));
  });

  for (const [file, width, height] of [
    ["og.png", 1200, 630],
    ["og-square.png", 1200, 1200],
  ]) {
    it(`ships ${file} as a ${width}x${height} PNG`, async () => {
      const metadata = await sharp(resolveRoot(`assets/og-img/${file}`)).metadata();
      assert.deepEqual(
        [metadata.format, metadata.width, metadata.height],
        ["png", width, height],
      );
    });
  }

  it("describes the brand graphic accurately on every source page", async () => {
    const pages = (await fs.readdir(ROOT)).filter((name) => name.endsWith(".html"));

    assert.ok(pages.length > 0);
    assert.equal(fallbackImage.url, `${SEO_ORIGIN}/assets/og-img/og.png`);
    for (const page of pages) {
      const html = await readText(page);
      assert.deepEqual(readSocialImage(html), fallbackImage, page);
      await assertSocialImageMatchesFile(html, page);
    }
  });

  it("describes the selected image on every prerendered detail page", async () => {
    const [products, travelKits] = await Promise.all([
      readJson("data/products.json"),
      readJson("data/travel-kits.json"),
    ]);
    const pages = new Map();
    await buildPrerenderedDetailPages(products, travelKits, (relativePath, html) => {
      pages.set(relativePath, html);
    });

    const details = [
      ...products.map(({ slug, name, images }) => ({
        file: path.join("produkt", slug, "index.html"),
        image: images?.[0],
        subject: name,
      })),
      ...travelKits.map(({ slug, heroImage, heroAlt }) => ({
        file: path.join("komplety", slug, "index.html"),
        image: heroImage,
        subject: heroAlt,
      })),
    ];
    const photographed = details.filter(
      ({ image }) => image && !image.includes("placeholder"),
    );

    assert.equal(pages.size, details.length);
    assert.ok(photographed.length > 0, "No detail page has its own photograph");
    for (const detail of details) {
      const html = pages.get(detail.file);
      await assertSocialImageMatchesFile(html, detail.file);
      if (!photographed.includes(detail)) {
        assert.deepEqual(readSocialImage(html), fallbackImage, detail.file);
        continue;
      }
      const { url, alt } = readSocialImage(html);
      assert.equal(url, new URL(detail.image, `${SEO_ORIGIN}/`).href, detail.file);
      assert.ok(alt.includes(detail.subject), `${detail.file}: ${alt}`);
    }
  });

  // No checked-in kit has its own photograph yet, so this covers that path.
  it("uses the photograph and alternative text of a travel kit", async () => {
    const [[travelKit], products] = await Promise.all([
      readJson("data/travel-kits.json"),
      readJson("data/products.json"),
    ]);
    const heroImage = "assets/img/company/about.webp";
    let kitHtml;
    await buildPrerenderedDetailPages(
      products,
      [{ ...travelKit, heroImage, heroAlt: "Opis zdjęcia kompletu" }],
      (relativePath, html) => {
        if (relativePath.startsWith("komplety")) kitHtml = html;
      },
    );

    await assertSocialImageMatchesFile(kitHtml, heroImage);
    const { url, alt, type } = readSocialImage(kitHtml);
    assert.equal(url, `${SEO_ORIGIN}/${heroImage}`);
    assert.equal(alt, "Opis zdjęcia kompletu");
    assert.equal(type, "image/webp");
  });

  it("fails the build when a detail image is missing", async () => {
    const [product] = await readJson("data/products.json");
    await assert.rejects(
      buildPrerenderedDetailPages(
        [{ ...product, images: ["assets/img/products/missing.jpg"] }],
        [],
        () => {},
      ),
      /missing\.jpg/,
    );
  });
});
