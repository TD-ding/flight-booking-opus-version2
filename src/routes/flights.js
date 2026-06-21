const express = require('express');
const { getDb, save, genId } = require('../store');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function publicFlight(f) {
  return { ...f };
}

// GET /api/flights - list/search flights (public)
// Query params: from, to, date (YYYY-MM-DD)
router.get('/', (req, res) => {
  const { from, to, date } = req.query;
  const db = getDb();
  let results = db.flights;

  if (from) {
    results = results.filter((f) =>
      f.from.toLowerCase().includes(String(from).toLowerCase())
    );
  }
  if (to) {
    results = results.filter((f) =>
      f.to.toLowerCase().includes(String(to).toLowerCase())
    );
  }
  if (date) {
    results = results.filter((f) => f.departureTime.slice(0, 10) === date);
  }

  res.json({ flights: results.map(publicFlight) });
});

// GET /api/flights/:id - flight detail (public)
router.get('/:id', (req, res) => {
  const db = getDb();
  const flight = db.flights.find((f) => f.id === req.params.id);
  if (!flight) {
    return res.status(404).json({ error: 'Flight not found' });
  }
  res.json({ flight: publicFlight(flight) });
});

// ---- Admin CRUD below ----

function validateFlightInput(body) {
  const required = [
    'flightNo',
    'airline',
    'from',
    'to',
    'departureTime',
    'arrivalTime',
    'price',
    'seatsTotal',
  ];
  for (const key of required) {
    if (body[key] === undefined || body[key] === null || body[key] === '') {
      return `Field "${key}" is required`;
    }
  }
  if (Number(body.price) < 0 || Number(body.seatsTotal) < 0) {
    return 'price and seatsTotal must be non-negative';
  }
  return null;
}

// POST /api/flights - create flight (admin)
router.post('/', authenticate, requireAdmin, (req, res) => {
  const body = req.body || {};
  const err = validateFlightInput(body);
  if (err) return res.status(400).json({ error: err });

  const db = getDb();
  const seatsTotal = Number(body.seatsTotal);
  const flight = {
    id: genId('f'),
    flightNo: body.flightNo,
    airline: body.airline,
    from: body.from,
    to: body.to,
    departureTime: body.departureTime,
    arrivalTime: body.arrivalTime,
    price: Number(body.price),
    seatsTotal,
    seatsAvailable:
      body.seatsAvailable !== undefined
        ? Number(body.seatsAvailable)
        : seatsTotal,
  };
  db.flights.push(flight);
  save();
  res.status(201).json({ flight });
});

// PUT /api/flights/:id - update flight (admin)
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const flight = db.flights.find((f) => f.id === req.params.id);
  if (!flight) {
    return res.status(404).json({ error: 'Flight not found' });
  }
  const body = req.body || {};
  const fields = [
    'flightNo',
    'airline',
    'from',
    'to',
    'departureTime',
    'arrivalTime',
  ];
  for (const key of fields) {
    if (body[key] !== undefined) flight[key] = body[key];
  }
  if (body.price !== undefined) flight.price = Number(body.price);
  if (body.seatsTotal !== undefined) flight.seatsTotal = Number(body.seatsTotal);
  if (body.seatsAvailable !== undefined) {
    flight.seatsAvailable = Number(body.seatsAvailable);
  }
  // Keep available seats within bounds.
  if (flight.seatsAvailable > flight.seatsTotal) {
    flight.seatsAvailable = flight.seatsTotal;
  }
  save();
  res.json({ flight });
});

// DELETE /api/flights/:id - delete flight (admin)
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.flights.findIndex((f) => f.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Flight not found' });
  }
  const [removed] = db.flights.splice(idx, 1);
  save();
  res.json({ flight: removed });
});

module.exports = router;
