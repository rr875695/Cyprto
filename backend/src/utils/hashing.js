const crypto = require('crypto');
const fs = require('fs');

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

async function imageHashFromFile(filePath) {
  // simple deterministic image hash: hash of binary + size
  const buf = fs.readFileSync(filePath);
  return sha256Hex(buf);
}

function normalizeText(text) {
  if (!text) return '';
  // normalize: lowercase, collapse spaces, remove special chars except alnum
  return text
    .toLowerCase()
    .replace(/\r?\n|\r/g, ' ')
    .replace(/[^0-9a-z\u0900-\u097F\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function makeHybridHash(text, imagePath) {
  const normalized = normalizeText(text);
  const textHash = sha256Hex(normalized);
  const imgHash = await imageHashFromFile(imagePath);
  const hybrid = sha256Hex(textHash + imgHash);
  return { textHash, imgHash, hybrid, normalizedText: normalized };
}

module.exports = { sha256Hex, imageHashFromFile, normalizeText, makeHybridHash };
