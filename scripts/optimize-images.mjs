#!/usr/bin/env node

import {
  readdir,
  mkdir,
  copyFile,
  rm,
  stat,
  lstat,
  realpath,
  mkdtemp,
  rename,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SOURCE_DIR = path.join(ROOT_DIR, "assets", "img-src");
const DEFAULT_OUTPUT_DIR = path.join(ROOT_DIR, "assets", "img");

const RASTER_INPUTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const PASSTHROUGH_INPUTS = new Set([".svg"]);

const jpegOptions = {
  quality: 78,
  progressive: true,
  mozjpeg: true,
};

const pngOptions = {
  compressionLevel: 9,
  palette: true,
  quality: 82,
  effort: 8,
};

const webpOptions = {
  quality: 78,
  effort: 6,
};

const avifOptions = {
  quality: 50,
  effort: 6,
};

const log = {
  info(message) {
    console.info(`[optimize-images] ${message}`);
  },
  error(message) {
    console.error(`[optimize-images] ${message}`);
  },
};

async function pathExists(targetPath) {
  try {
    await stat(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function listFilesRecursively(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await listFilesRecursively(fullPath)));
      continue;
    }

    if (entry.isFile()) {
      results.push(fullPath);
    }
  }

  return results;
}

async function ensureDirForFile(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true });
}

async function optimizeSameFamily(image, targetPath, ext) {
  if (ext === ".jpg" || ext === ".jpeg") {
    await image.jpeg(jpegOptions).toFile(targetPath);
    return;
  }

  if (ext === ".png") {
    await image.png(pngOptions).toFile(targetPath);
    return;
  }

  if (ext === ".webp") {
    await image.webp(webpOptions).toFile(targetPath);
    return;
  }

  if (ext === ".avif") {
    await image.avif(avifOptions).toFile(targetPath);
  }
}

function rasterOutputPaths(relativePath, outputDir) {
  const outputOriginal = path.join(outputDir, relativePath);
  const baseOutput = outputOriginal.slice(0, -path.extname(relativePath).length);
  return [outputOriginal, `${baseOutput}.webp`, `${baseOutput}.avif`];
}

async function optimizeRaster(sourcePath, relativePath, outputDir) {
  const ext = path.extname(sourcePath).toLowerCase();
  const [outputOriginal, webpPath, avifPath] = rasterOutputPaths(relativePath, outputDir);

  await ensureDirForFile(outputOriginal);

  const image = sharp(sourcePath, { failOn: "warning" });

  await optimizeSameFamily(image.clone(), outputOriginal, ext);

  if (ext !== ".webp") {
    await image.clone().webp(webpOptions).toFile(webpPath);
  }

  if (ext !== ".avif") {
    await image.clone().avif(avifOptions).toFile(avifPath);
  }
}

export async function buildImages({
  outputDir = DEFAULT_OUTPUT_DIR,
  clean = false,
  logger = log,
} = {}) {
  if (!(await pathExists(SOURCE_DIR))) {
    logger.error(`Source folder not found: ${SOURCE_DIR}`);
    throw new Error(`Source folder not found: ${SOURCE_DIR}`);
  }

  if (clean) {
    await rm(outputDir, { recursive: true, force: true });
  }

  await mkdir(outputDir, { recursive: true });

  const files = await listFilesRecursively(SOURCE_DIR);

  if (!files.length) {
    logger.info("No source files found in assets/img-src/.");
    return {
      optimizedCount: 0,
      passthroughCount: 0,
      skippedCount: 0,
    };
  }

  let optimizedCount = 0;
  let passthroughCount = 0;
  let skippedCount = 0;

  for (const sourcePath of files) {
    const relativePath = path.relative(SOURCE_DIR, sourcePath);
    const ext = path.extname(sourcePath).toLowerCase();

    if (RASTER_INPUTS.has(ext)) {
      await optimizeRaster(sourcePath, relativePath, outputDir);
      optimizedCount += 1;
      continue;
    }

    if (PASSTHROUGH_INPUTS.has(ext)) {
      const outputPath = path.join(outputDir, relativePath);
      await ensureDirForFile(outputPath);
      await copyFile(sourcePath, outputPath);
      passthroughCount += 1;
      continue;
    }

    skippedCount += 1;
  }

  logger.info(`Raster images optimized: ${optimizedCount}`);
  logger.info(`Pass-through image files copied: ${passthroughCount}`);
  logger.info(`Unsupported files skipped: ${skippedCount}`);
  logger.info(`Output directory: ${path.relative(ROOT_DIR, outputDir)}`);

  return {
    optimizedCount,
    passthroughCount,
    skippedCount,
  };
}

async function requireRegularFile(filePath, directory, label) {
  const relativePath = path.relative(ROOT_DIR, filePath);
  const stats = await lstat(filePath).catch((error) => {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") {
      throw new Error(`${label} is missing: ${relativePath}`);
    }
    throw error;
  });
  const resolvedPath = stats.isFile() ? await realpath(filePath) : null;

  if (
    !resolvedPath?.startsWith(`${directory}${path.sep}`) ||
    path.relative(filePath, resolvedPath)
  ) {
    throw new Error(`${label} must be a regular file with no symlinks: ${relativePath}`);
  }
  return resolvedPath;
}

async function regenerateImage(file) {
  if (!file.trim() || path.win32.parse(file).root || file.includes("\0")) {
    throw new Error("--file requires one repository-relative source path.");
  }

  const requestedPath = path.resolve(ROOT_DIR, file);
  const relativeRequest = path.relative(SOURCE_DIR, requestedPath);
  if (
    !relativeRequest ||
    relativeRequest === ".." ||
    relativeRequest.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativeRequest)
  ) {
    throw new Error("--file must point to a source image in assets/img-src/.");
  }

  const ext = path.extname(relativeRequest).toLowerCase();
  if (ext !== ".jpg" && ext !== ".png") {
    throw new Error("--file supports .jpg and .png source images.");
  }

  const sourcePath = await requireRegularFile(requestedPath, SOURCE_DIR, "Source image");
  const relativePath = path.relative(SOURCE_DIR, sourcePath);
  const { dir, base, name } = path.parse(sourcePath);
  const siblings = await readdir(dir, { withFileTypes: true });
  const sharesVariants = siblings.some((entry) => {
    const sibling = path.parse(entry.name);
    return (
      entry.isFile() &&
      entry.name !== base &&
      RASTER_INPUTS.has(sibling.ext.toLowerCase()) &&
      !path.relative(path.join(dir, name), path.join(dir, sibling.name))
    );
  });
  if (sharesVariants) {
    throw new Error(`Multiple raster sources share variant paths for ${relativePath}.`);
  }

  const outputPaths = [];
  for (const variant of rasterOutputPaths(relativePath, DEFAULT_OUTPUT_DIR)) {
    outputPaths.push(
      await requireRegularFile(variant, DEFAULT_OUTPUT_DIR, "Output variant"),
    );
  }

  const { format } = await sharp(sourcePath, { failOn: "warning" }).metadata();
  if (format !== (ext === ".jpg" ? "jpeg" : "png")) {
    throw new Error(`Source image format does not match ${ext}: ${relativePath}`);
  }

  // Encode the whole set before replacing any existing variants.
  const stagingDir = await mkdtemp(path.join(path.dirname(outputPaths[0]), ".optimize-"));
  try {
    await optimizeRaster(sourcePath, base, stagingDir);
    const stagedPaths = rasterOutputPaths(base, stagingDir);
    for (const [index, outputPath] of outputPaths.entries()) {
      await rename(stagedPaths[index], outputPath);
    }
  } finally {
    await rm(stagingDir, { recursive: true, force: true });
  }

  log.info(`Regenerated three variants for ${relativePath}`);
}

async function runCli() {
  const { values, tokens } = parseArgs({
    options: {
      clean: { type: "boolean" },
      file: { type: "string" },
    },
    tokens: true,
  });

  if (values.clean && values.file !== undefined) {
    throw new Error("--file cannot be combined with --clean.");
  }
  if (tokens.length > 1 || tokens[0]?.kind === "option-terminator") {
    throw new Error(
      "Use either --clean or --file <repository-relative source path> once.",
    );
  }
  if (values.file !== undefined) {
    await regenerateImage(values.file);
    return;
  }
  await buildImages({ clean: values.clean });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  runCli().catch((error) => {
    log.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
