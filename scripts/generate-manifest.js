#!/usr/bin/env node
/**
 * Scans ./Logos and ./Theme and generates ./manifest.js + ./manifest.json.
 *
 * Usage:
 *   node scripts/generate-manifest.js
 *
 * Re-run this whenever you add/remove logos, wallpapers, or theme folders.
 * Theme thumbnails are optional; run scripts/generate-thumbnails.ps1 to make
 * lightweight previews in ./Theme/_thumbs/ before generating the manifest.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const LOGOS_DIR = path.join(ROOT, 'Logos');
const THEMES_DIR = path.join(ROOT, 'Theme');
const THUMBS_DIR = path.join(THEMES_DIR, '_thumbs');

const IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.avif',
  '.gif',
]);

const EXTENSION_PRIORITY = {
  '.svg': 60,
  '.png': 50,
  '.webp': 40,
  '.avif': 30,
  '.jpg': 20,
  '.jpeg': 15,
  '.gif': 10,
};

const LOGO_TARGETS = [
  { key: 'youtube', aliases: ['youtube'] },
  { key: 'netflix', aliases: ['netflix'] },
  { key: 'jiohotstar', aliases: ['jiohotstar', 'jio hotstar', 'hotstar', 'jio'] },
  { key: 'primevideo', aliases: ['primevideo', 'prime video', 'amazon prime', 'amazon'] },
  { key: 'hianime', aliases: ['hianime', 'hi anime'] },
];

// Curated accents keep each theme visually distinct even before a wallpaper's
// dominant palette is sampled by the browser at runtime.
const THEME_ACCENTS = {
  'avnish special': { accent: '#ff5ccf', accent2: '#8b5cff' },
  bleach: { accent: '#6fe7ff', accent2: '#5a7bff' },
  cod: { accent: '#b8f171', accent2: '#56a94a' },
  dbxz: { accent: '#ffc247', accent2: '#ff6b35' },
  'fight club': { accent: '#ff5d7a', accent2: '#6d1b3b' },
  'game of thrones': { accent: '#e0b05a', accent2: '#7f2f2f' },
  'god of war': { accent: '#ff5a5f', accent2: '#7c93b8' },
  'gta v': { accent: '#f7d774', accent2: '#52b788' },
  'gta vi': { accent: '#ff7ac8', accent2: '#7a5cff' },
  'harry potter': { accent: '#e6c27a', accent2: '#7a5230' },
  ironman: { accent: '#ff4d3d', accent2: '#ffb703' },
  'john wick': { accent: '#8fb3ff', accent2: '#4f6bdb' },
  marvel: { accent: '#ff4757', accent2: '#ffb703' },
  minecraft: { accent: '#86d95c', accent2: '#3d8b37' },
  naruto: { accent: '#ff9e3d', accent2: '#ff5a1f' },
  'one piece': { accent: '#ffd166', accent2: '#ff6b6b' },
  'custom theme': { accent: '#8be0c2', accent2: '#5aa9e6' },
  default: { accent: '#7aa2ff', accent2: '#b388ff' },
};

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function hslToHex(hue, saturation, lightness) {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.min(1, Math.max(0, saturation));
  const l = Math.min(1, Math.max(0, lightness));
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [chroma, x, 0];
  else if (h < 120) [r, g, b] = [x, chroma, 0];
  else if (h < 180) [r, g, b] = [0, chroma, x];
  else if (h < 240) [r, g, b] = [0, x, chroma];
  else if (h < 300) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  return `#${[r, g, b]
    .map((channel) =>
      Math.round((channel + m) * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

function fallbackAccent(name) {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  const hue = hash % 360;
  return {
    accent: hslToHex(hue, 0.72, 0.64),
    accent2: hslToHex((hue + 46) % 360, 0.74, 0.6),
  };
}

function normalizeToken(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function slugify(value) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'theme';
}

function toUrlPath(absolutePath) {
  const relative = path.relative(ROOT, absolutePath).split(path.sep).join('/');
  return `./${relative
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;
}

function isImageFile(fileName) {
  return IMAGE_EXTENSIONS.has(path.extname(fileName).toLowerCase());
}

function listImages(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isImageFile(entry.name))
    .map((entry) => entry.name)
    .sort((left, right) => collator.compare(left, right))
    .map((fileName) => toUrlPath(path.join(directory, fileName)));
}

function classifyLogo(fileName) {
  const token = normalizeToken(fileName);
  for (const target of LOGO_TARGETS) {
    if (target.aliases.some((alias) => token.includes(normalizeToken(alias)))) {
      return target.key;
    }
  }
  return null;
}

function scoreLogo(fileName, key) {
  const token = normalizeToken(fileName);
  const keyToken = normalizeToken(key);
  const extension = path.extname(fileName).toLowerCase();
  let score = EXTENSION_PRIORITY[extension] || 0;

  if (token === keyToken) score += 2000;
  else if (token.startsWith(keyToken)) score += 1000;

  return score - fileName.length / 1000;
}

function mapLogos() {
  const logoMap = {};
  const unmatched = [];

  if (!fs.existsSync(LOGOS_DIR)) {
    return { logoMap, unmatched };
  }

  const logoFiles = fs
    .readdirSync(LOGOS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isImageFile(entry.name))
    .map((entry) => entry.name)
    .sort((left, right) => collator.compare(left, right));

  for (const fileName of logoFiles) {
    const key = classifyLogo(fileName);
    if (!key) {
      unmatched.push(fileName);
      continue;
    }

    const current = logoMap[key];
    if (!current || scoreLogo(fileName, key) > scoreLogo(current.fileName, key)) {
      logoMap[key] = { fileName, url: toUrlPath(path.join(LOGOS_DIR, fileName)) };
    }
  }

  const resolved = {};
  for (const target of LOGO_TARGETS) {
    if (logoMap[target.key]) {
      resolved[target.key] = logoMap[target.key].url;
    }
  }

  return { logoMap, resolved, unmatched };
}

function findThumb(themeId) {
  if (!fs.existsSync(THUMBS_DIR)) return null;

  for (const extension of ['.jpg', '.jpeg', '.webp', '.png', '.avif']) {
    const candidate = path.join(THUMBS_DIR, `${themeId}${extension}`);
    if (fs.existsSync(candidate)) return toUrlPath(candidate);
  }

  return null;
}

function scanThemes() {
  if (!fs.existsSync(THEMES_DIR)) return [];

  const folders = fs
    .readdirSync(THEMES_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && !entry.name.startsWith('.') && !entry.name.startsWith('_')
    )
    .map((entry) => entry.name)
    .sort((left, right) => collator.compare(left, right));

  const usedIds = new Set();
  const themes = [];

  for (const folderName of folders) {
    const directory = path.join(THEMES_DIR, folderName);
    const images = listImages(directory);

    let id = slugify(folderName);
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${slugify(folderName)}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    const curated = THEME_ACCENTS[folderName.trim().toLowerCase()];
    const accents = curated || fallbackAccent(folderName);

    themes.push({
      id,
      name: folderName,
      secret: /avnish/i.test(folderName),
      images,
      thumb: findThumb(id),
      accent: accents.accent,
      accent2: accents.accent2,
    });
  }

  return themes;
}

function main() {
  const { resolved: logos, logoMap, unmatched } = mapLogos();
  const themes = scanThemes();

  const manifest = {
    generatedAt: new Date().toISOString(),
    logos,
    themes,
  };

  const manifestJson = JSON.stringify(manifest, null, 2);
  const manifestJs = [
    '/* AUTO-GENERATED FILE — do not edit by hand.',
    ' * Source: ./Logos and ./Theme',
    ' * Regenerate with: node scripts/generate-manifest.js',
    ' */',
    `window.TV_MANIFEST = ${manifestJson};`,
    '',
  ].join('\n');

  fs.writeFileSync(path.join(ROOT, 'manifest.js'), manifestJs, 'utf8');
  fs.writeFileSync(path.join(ROOT, 'manifest.json'), `${manifestJson}\n`, 'utf8');

  const resolvedLogos = Object.entries(logoMap)
    .map(([key, entry]) => `${key} -> ${entry.fileName}`)
    .join(', ');

  const populatedThemes = themes.filter((theme) => theme.images.length > 0);
  const totalWallpapers = themes.reduce((total, theme) => total + theme.images.length, 0);
  const secretTheme = themes.find((theme) => theme.secret);

  console.log('Generated ./manifest.js and ./manifest.json');
  console.log(`Logos mapped: ${Object.keys(logos).length}/${LOGO_TARGETS.length}`);
  console.log(`  ${resolvedLogos || 'No logo matches found.'}`);
  if (unmatched.length) {
    console.log(`  Ignored non-matching logo files: ${unmatched.join(', ')}`);
  }
  console.log(`Themes scanned: ${themes.length} (${populatedThemes.length} with wallpapers)`);
  console.log(`Wallpapers indexed: ${totalWallpapers}`);
  if (secretTheme) {
    console.log(
      `Secret theme indexed: "${secretTheme.name}" (${secretTheme.images.length} wallpapers, volatile unlock only)`
    );
  }
  console.log(`Generated at ${manifest.generatedAt}`);
}

main();
