const mongoose = require('mongoose');

const CertificateSchema = new mongoose.Schema({
  instituteId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institute' },
  filePath: String,
  originalFileName: String,
  extractedText: String,
  normalizedText: String,
  textHash: String,
  imageHash: String,
  hybridHash: String,
  blockchainBlockIndex: Number,
  createdAt: { type: Date, default: Date.now }
});

CertificateSchema.index({ normalizedText: 'text' });

module.exports = mongoose.model('Certificate', CertificateSchema);
