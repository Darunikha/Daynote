import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PAGE_H, PAGE_W } from './constants';
import { PageSheet } from './PageView';
import { fileNameFrom, imagesToPdf } from './pdf';

/**
 * Turns finished pages into files. Each page is drawn by the same component as
 * on screen, placed in an SVG together with the styles, fonts and photos it
 * needs, and painted onto a canvas. It is always the light version, whatever
 * theme the app is in.
 */

const SCALE = 2;
const FONT_ERROR = 'The fonts could not be loaded, so nothing was downloaded. Please check your connection and try again.';
const PHOTO_ERROR = 'One of the photos on this page could not be loaded, so nothing was downloaded. Please try again.';

const toDataUrl = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

/** The app's own stylesheets. Other sites' can't be read, and only hold the fonts. */
const appStyles = () =>
  [...document.styleSheets]
    .map((sheet) => {
      try {
        return [...sheet.cssRules].map((rule) => rule.cssText).join('\n');
      } catch {
        return '';
      }
    })
    .join('\n');

/**
 * A picture made from an SVG doesn't wait for the fonts inside it: they turn up
 * a second or more later, with nothing to say so. Loading the same embedded
 * file here first, and holding on to it, means they are ready straight away.
 */
const fontFiles = new Map();
const loadFont = async (url) => {
  const data = await toDataUrl(url);
  const face = await new FontFace('daynote-download', `url(${data})`).load();
  return { data, face };
};
const fontFile = async (url) => {
  if (!fontFiles.has(url)) {
    const file = loadFont(url);
    file.catch(() => fontFiles.delete(url));
    fontFiles.set(url, file);
  }
  return (await fontFiles.get(url)).data;
};

const covers = (range, codes) =>
  range.split(',').some((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, '').split('-').map((n) => parseInt(n, 16));
    return codes.some((c) => c >= from && c <= to);
  });

/** The web fonts, embedded, leaving out alphabets that `text` doesn't use. */
const embeddedFonts = async (text) => {
  // `sheet` is empty when the fonts never loaded, in which case the page on screen doesn't have them either.
  const link = [...document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis.com"]')].find((l) => l.sheet);
  if (!link) return '';
  const res = await fetch(link.href);
  if (!res.ok) throw new Error(`${res.status} for the fonts`);
  const css = await res.text();
  const codes = [...new Set(text)].map((c) => c.codePointAt(0));
  const faces = (css.match(/@font-face\s*{[^}]*}/g) || []).filter((face) => {
    const range = face.match(/unicode-range:\s*([^;}]+)/)?.[1];
    return !range || covers(range, codes);
  });
  const embedded = await Promise.all(
    faces.map(async (face) => {
      const url = face.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
      return url ? face.replace(url, await fontFile(url)) : '';
    })
  );
  return embedded.join('\n');
};

const paint = async (page) => {
  const holder = document.createElement('div');
  holder.style.cssText = "position:relative;overflow:hidden;font-family:'Inter',ui-sans-serif,system-ui,sans-serif;line-height:1.5;color:rgb(var(--text));-webkit-font-smoothing:antialiased";
  holder.style.width = `${PAGE_W}px`;
  holder.style.height = `${PAGE_H}px`;
  const root = createRoot(holder);

  try {
    flushSync(() => root.render(createElement(PageSheet, { page })));

    await Promise.all(
      [...holder.querySelectorAll('img')].map(async (img) => {
        img.removeAttribute('loading');
        try {
          img.setAttribute('src', await toDataUrl(img.src));
        } catch {
          throw new Error(PHOTO_ERROR);
        }
      })
    );

    const fonts = await embeddedFonts(`${holder.textContent} `).catch(() => {
      throw new Error(FONT_ERROR);
    });
    const style = document.createElement('style');
    style.textContent = `${fonts}\n${appStyles()}`;
    holder.prepend(style);

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W * SCALE}" height="${PAGE_H * SCALE}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">` +
      `<foreignObject width="${PAGE_W}" height="${PAGE_H}">${new XMLSerializer().serializeToString(holder)}</foreignObject></svg>`;

    const picture = new Image();
    picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await picture.decode();

    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W * SCALE;
    canvas.height = PAGE_H * SCALE;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(picture, 0, 0);
    // Safari can report the picture ready before the photos inside it are.
    if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      ctx.drawImage(picture, 0, 0);
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.94));
    if (!blob) throw new Error('This page could not be turned into a picture');
    return blob;
  } finally {
    root.unmount();
  }
};

const saveFile = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export const downloadImage = async (scrapbook, index, title) => {
  const suffix = scrapbook.pages.length > 1 ? ` - page ${index + 1}` : '';
  saveFile(await paint(scrapbook.pages[index]), `${fileNameFrom(title)}${suffix}.jpg`);
};

export const downloadPdf = async (scrapbook, title, onProgress) => {
  const images = [];
  // One at a time: a full-size page takes a fair amount of memory while it is drawn.
  for (const [i, page] of scrapbook.pages.entries()) {
    onProgress?.(i + 1);
    const blob = await paint(page);
    images.push({ bytes: new Uint8Array(await blob.arrayBuffer()), width: PAGE_W * SCALE, height: PAGE_H * SCALE });
  }
  saveFile(new Blob([imagesToPdf(images)], { type: 'application/pdf' }), `${fileNameFrom(title)}.pdf`);
};
