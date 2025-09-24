const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { extractTextFromImage } = require('../utils/ocr');
const { makeHybridHash } = require('../utils/hashing');
const Institute = require('../models/Institute');
const Certificate = require('../models/Certificate');
const SimpleBlockchain = require('../utils/blockchain');

const blockchain = new SimpleBlockchain(process.env.BLOCKCHAIN_FILE || './src/blockchain.json');

const uploadDir = process.env.UPLOAD_DIR || './src/uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const fname = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
    cb(null, fname);
  }
});
const upload = multer({ storage });

/* Register institute */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).send({ error: 'Missing fields' });

    const existing = await Institute.findOne({ email });
    if (existing) return res.status(400).send({ error: 'Email exists' });

    const inst = new Institute({ name, email });
    await inst.setPassword(password);
    await inst.save();
    res.send({ ok: true, instituteId: inst._id });
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: 'Server error' });
  }
});

/* Login (simple, returns instituteId; production: use JWT) */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const inst = await Institute.findOne({ email });
  if (!inst) return res.status(400).send({ error: 'Invalid credentials' });
  const ok = await inst.validatePassword(password);
  if (!ok) return res.status(400).send({ error: 'Invalid credentials' });
  res.send({ ok: true, instituteId: inst._id, name: inst.name });
});

/* Upload certificate (by institute) */
router.post('/upload', upload.single('certificate'), async (req, res) => {
  try {
    const instituteId = req.body.instituteId;
    if (!instituteId) return res.status(400).send({ error: 'instituteId required' });
    const inst = await Institute.findById(instituteId);
    if (!inst) return res.status(404).send({ error: 'Institute not found' });

    const filePath = req.file.path;
    const originalFileName = req.file.originalname;

    // OCR
    const extractedText = await extractTextFromImage(filePath);
    // Make hybrid hash
    const { textHash, imgHash, hybrid, normalizedText } = await makeHybridHash(extractedText, filePath);

    // Save certificate doc
    const cert = new Certificate({
      instituteId: inst._id,
      filePath,
      originalFileName,
      extractedText,
      normalizedText,
      textHash,
      imageHash: imgHash,
      hybridHash: hybrid
    });

    // Append to blockchain
    const block = blockchain.addBlock({
      hybridHash: hybrid,
      certId: cert._id.toString(),
      instituteId: inst._id.toString()
    });
    cert.blockchainBlockIndex = block.index;
    await cert.save();

    res.send({
      ok: true,
      message: 'Certificate stored and hashed on blockchain',
      certId: cert._id,
      block
    });
  } catch (err) {
    console.error('upload error', err);
    res.status(500).send({ error: 'Server error' });
  }
});

/* Get blockchain (for audit) */
router.get('/blockchain', (req, res) => {
  res.send({ chain: blockchain.getChain() });
});

module.exports = router;
