import { urlFor } from '../sanity/sanityClient';

// Some CMS text was pasted with a broken encoding (UTF-8 read as Windows-1252),
// e.g. "can’t" stored as "canâ€™t". Repair the common sequences for display.
const MOJIBAKE = [
    ['â€™', '’'],
    ['â€˜', '‘'],
    ['â€œ', '“'],
    ['â€\u009d', '”'],
    ['â€”', '—'],
    ['â€“', '–'],
    ['â€¦', '…'],
    ['Â ', ' '],
];

/** Repair encoding slips and collapse stray whitespace in CMS text. */
export const cleanText = (value) => {
    if (typeof value !== 'string') return '';
    let text = value;
    for (const [bad, good] of MOJIBAKE) text = text.split(bad).join(good);
    return text.replace(/\s+/g, ' ').trim();
};

/** Parse a CMS price ("1350", "$1,350", 1350) into a number, or null. */
export const toAmount = (value) => {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(String(value).replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) && String(value).match(/\d/) ? n : null;
};

/** "$1,350" style money string; falls back to the raw text when it isn't a number. */
export const formatMoney = (value) => {
    const n = toAmount(value);
    if (n === null) return cleanText(String(value ?? ''));
    return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};

/** Sized, format-negotiated Sanity image URL (null when no asset). */
export const imageUrl = (source, width) => {
    if (!source?.asset) return null;
    return urlFor(source).width(width).auto('format').url();
};

export const isExternal = (href) => /^(https?:|mailto:|tel:)/i.test(href || '');

const EMAIL = /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;

/** Split text into strings and email addresses so emails can render as mailto links. */
export const splitEmails = (text) =>
    cleanText(text)
        .split(EMAIL)
        .filter(Boolean)
        .map((part) => ({ text: part, email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part) }));

/** Split CMS copy (a string with line breaks, or an array of strings) into clean paragraphs. */
export const toParagraphs = (value) => {
    const parts = Array.isArray(value) ? value : String(value ?? '').split(/\n+/);
    return parts.map(cleanText).filter(Boolean);
};
