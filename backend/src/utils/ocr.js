// backend/src/utils/ocr.js
const Tesseract = require("tesseract.js");

async function extractTextFromImage(imagePath) {
  try {
    const { data: { text } } = await Tesseract.recognize(
      imagePath,
      "eng", // language
      {
        logger: info => console.log(info), // optional, progress log
      }
    );
    return text;
  } catch (err) {
    console.error("OCR Error:", err);
    throw err;
  }
}

module.exports = { extractTextFromImage };
