const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../data/items.json');

// Utility to read data (intentionally sync to highlight blocking issue)
function readData() {
  const raw = fs.readFileSync(DATA_PATH);
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) {
    throw new Error('Catalog data must be an array');
  }
  data.forEach(validateItem);
  return data;
}

function validateItem(item) {
  if (!item || !Number.isSafeInteger(Number(item.id)) || Number(item.id) < 0 ||
      typeof item.name !== 'string' || !item.name.trim() ||
      typeof item.category !== 'string' || !item.category.trim() ||
      typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) {
    throw new Error('Catalog contains an invalid item');
  }
  return item;
}

function parseItemId(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

function nextItemId(data) {
  return data.reduce((highest, item) => Math.max(highest, Number(item.id) || 0), 0) + 1;
}

function sortByPrice(items, direction) {
  const multiplier = direction === 'price_asc' ? 1 : -1;
  return [...items].sort((a, b) =>
    multiplier * (a.price - b.price) || Number(a.id) - Number(b.id)
  );
}

function normalizeItemInput(item) {
  if (!item || typeof item.name !== 'string' || !item.name.trim() ||
      typeof item.category !== 'string' || !item.category.trim() ||
      typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0) {
    return null;
  }
  return {
    name: item.name.trim(),
    category: item.category.trim(),
    price: item.price,
  };
}

// GET /api/items
router.get('/', (req, res, next) => {
  try {
    const data = readData();
    const { limit, offset, q, category, sort } = req.query;
    let results = data;

    if (typeof q === 'string' && q.trim()) {
      const query = q.trim().toLowerCase();
      results = results.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    }
    if (typeof category === 'string' && category.trim()) {
      const requestedCategory = category.trim().toLowerCase();
      results = results.filter(
        (item) => item.category.toLowerCase() === requestedCategory
      );
    }
    if (sort !== undefined) {
      if (!['price_asc', 'price_desc'].includes(sort)) {
        return res.status(400).json({ error: 'sort must be price_asc or price_desc' });
      }
      results = sortByPrice(results, sort);
    }

    if (offset !== undefined) {
      const parsedOffset = Number(offset);
      if (!Number.isInteger(parsedOffset) || parsedOffset < 0) {
        return res.status(400).json({ error: 'offset must be a non-negative integer' });
      }
      results = results.slice(parsedOffset);
    }
    if (limit !== undefined) {
      const parsedLimit = Number(limit);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 0) {
        return res.status(400).json({ error: 'limit must be a non-negative integer' });
      }
      results = results.slice(0, parsedLimit);
    }

    res.json(results);
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id
router.get('/:id', (req, res, next) => {
  try {
    const id = parseItemId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: 'id must be a non-negative integer' });
    }
    const data = readData();
    const item = data.find(i => i.id === id);
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
router.post('/', (req, res, next) => {
  try {
    const normalized = normalizeItemInput(req.body);
    if (!normalized) {
      return res.status(400).json({
        error: 'name, category, and a non-negative numeric price are required',
      });
    }
    const data = readData();
    const item = { ...normalized, id: nextItemId(data) };
    data.push(item);
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.nextItemId = nextItemId;
module.exports.parseItemId = parseItemId;
module.exports.readData = readData;
module.exports.validateItem = validateItem;
module.exports.sortByPrice = sortByPrice;
module.exports.normalizeItemInput = normalizeItemInput;
