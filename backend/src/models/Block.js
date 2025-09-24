const mongoose = require('mongoose');

const BlockSchema = new mongoose.Schema({
  index: Number,
  timestamp: Date,
  data: {
    hybridHash: String,
    certId: String,
    instituteId: String
  },
  prevHash: String,
  hash: String
});

module.exports = mongoose.model('Block', BlockSchema);
