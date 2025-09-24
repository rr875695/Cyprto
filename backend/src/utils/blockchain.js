const fs = require('fs');
const path = require('path');
const { sha256Hex } = require('./hashing');

class SimpleBlockchain {
  constructor(filepath) {
    this.filepath = filepath;
    this.chain = [];
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filepath)) {
        const raw = fs.readFileSync(this.filepath, 'utf8');
        this.chain = JSON.parse(raw);
      } else {
        // genesis block
        const genesis = this._createBlock(0, { hybridHash: 'GENESIS', certId: null, instituteId: null }, '0');
        this.chain = [genesis];
        this._save();
      }
    } catch (err) {
      console.error('Unable to load blockchain file', err);
      this.chain = [];
    }
  }

  _save() {
    fs.writeFileSync(this.filepath, JSON.stringify(this.chain, null, 2));
  }

  _createBlock(index, data, prevHash) {
    const timestamp = new Date().toISOString();
    const raw = `${index}${timestamp}${JSON.stringify(data)}${prevHash}`;
    const hash = sha256Hex(raw);
    return { index, timestamp, data, prevHash, hash };
  }

  addBlock(data) {
    const prev = this.chain[this.chain.length - 1];
    const block = this._createBlock(prev.index + 1, data, prev.hash);
    this.chain.push(block);
    this._save();
    return block;
  }

  findBlockByHybrid(hybridHash) {
    return this.chain.find(b => b.data && b.data.hybridHash === hybridHash);
  }

  getChain() {
    return this.chain;
  }
}

module.exports = SimpleBlockchain;
