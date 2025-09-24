require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const { connect } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// static serve uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// routes
const instituteRoutes = require('./routes/institute');
const verifyRoutes = require('./routes/verify');

app.use('/api/institute', instituteRoutes);
app.use('/api/verify', verifyRoutes);

async function start() {
  try {
    await connect(process.env.MONGO_URI || 'mongodb://localhost:27017/certdb');
    app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
  } catch (err) {
    console.error('DB connection error', err);
  }
}

start();
