const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const { extractTextFromImage } = require('../utils/ocr');
const { makeHybridHash, normalizeText } = require('../utils/hashing');
const Certificate = require('../models/Certificate');
const SimpleBlockchain = require('../utils/blockchain');

const blockchain = new SimpleBlockchain(process.env.BLOCKCHAIN_FILE || './src/blockchain.json');

const upload = multer({ dest: process.env.UPLOAD_DIR || './src/uploads' });

/* Verify endpoint - user uploads a certificate */
router.post('/', upload.single('certificate'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send({ error: 'File required' });
    const filePath = req.file.path;

    // Extract text
    const extractedText = await extractTextFromImage(filePath);
    const normalized = normalizeText(extractedText);

    // First: search in DB for matching normalized text (simple search)
    // We do substring match on normalizedText field.
    const found = await Certificate.findOne({ normalizedText: { $regex: normalized.slice(0, Math.min(200, normalized.length)), $options: 'i' } });

    if (!found) {
      // No matching text => likely fake
      return res.send({
        ok: false,
        status: 'NOT_FOUND_IN_DB',
        message: 'No certificate with matching text found in database. Likely fake or not registered.'
      });
    }

    // If found, compute hybrid hash for uploaded file and compare with blockchain
    const { textHash, imgHash, hybrid } = await makeHybridHash(extractedText, filePath);

    // Look up blockchain for a block that was recorded for this certificate in DB (found)
    const recordedHybrid = found.hybridHash;
    const blockEntry = blockchain.findBlockByHybrid(recordedHybrid);

    const isMatching = (hybrid === recordedHybrid);

    res.send({
      ok: true,
      foundCertificateId: found._id,
      instituteId: found.instituteId,
      recordedHybrid,
      computedHybrid: hybrid,
      match: isMatching,
      block: blockEntry || null,
      message: isMatching ? 'Certificate is AUTHENTIC (hash matches blockchain).' : 'Certificate TEXT matches DB but HYBRID HASH does not match blockchain => Possible tampering.'
    });

  } catch (err) {
    console.error('verify error', err);
    res.status(500).send({ error: 'Server error' });
  }
});

module.exports = router;
