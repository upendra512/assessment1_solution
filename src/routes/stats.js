const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../data/items.json');

function calculateStats(items) {
  if (!Array.isArray(items)) {
    throw new TypeError('Catalog data must be an array');
  }
  const prices = items.map((item) => Number(item.price)).filter(Number.isFinite);
  return {
    total: items.length,
    averagePrice: prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : 0,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
  };
}

// GET /api/stats
router.get('/', (req, res, next) => {
  fs.readFile(DATA_PATH, (err, raw) => {
    if (err) return next(err);

    const items = JSON.parse(raw);
    res.json(calculateStats(items));
  });
});

module.exports = router;
module.exports.calculateStats = calculateStats;
