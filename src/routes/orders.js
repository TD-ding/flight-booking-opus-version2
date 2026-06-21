const express = require('express');
const { getDb, save, genId } = require('../store');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function enrichOrder(order, db) {
  const flight = db.flights.find((f) => f.id === order.flightId) || null;
  return { ...order, flight };
}

// POST /api/orders - place an order (authenticated user)
router.post('/', authenticate, (req, res) => {
  const { flightId, quantity, passengerName } = req.body || {};
  const qty = Number(quantity) || 1;
  if (!flightId) {
    return res.status(400).json({ error: 'flightId is required' });
  }
  if (qty < 1) {
    return res.status(400).json({ error: 'quantity must be >= 1' });
  }

  const db = getDb();
  const flight = db.flights.find((f) => f.id === flightId);
  if (!flight) {
    return res.status(404).json({ error: 'Flight not found' });
  }
  if (flight.seatsAvailable < qty) {
    return res.status(409).json({ error: 'Not enough seats available' });
  }

  flight.seatsAvailable -= qty;

  const order = {
    id: genId('o'),
    userId: req.user.id,
    flightId,
    quantity: qty,
    passengerName: passengerName || req.user.username,
    unitPrice: flight.price,
    totalPrice: flight.price * qty,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };
  db.orders.push(order);
  save();

  res.status(201).json({ order: enrichOrder(order, db) });
});

// GET /api/orders - current user's orders (or all for admin)
router.get('/', authenticate, (req, res) => {
  const db = getDb();
  let orders = db.orders;
  if (req.user.role !== 'admin') {
    orders = orders.filter((o) => o.userId === req.user.id);
  }
  // Newest first.
  const sorted = [...orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  res.json({ orders: sorted.map((o) => enrichOrder(o, db)) });
});

// GET /api/orders/all - all orders (admin only)
router.get('/all', authenticate, requireAdmin, (req, res) => {
  const db = getDb();
  const sorted = [...db.orders].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const withUser = sorted.map((o) => {
    const user = db.users.find((u) => u.id === o.userId);
    return {
      ...enrichOrder(o, db),
      username: user ? user.username : '(deleted)',
    };
  });
  res.json({ orders: withUser });
});

// GET /api/orders/:id - single order (owner or admin)
router.get('/:id', authenticate, (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (req.user.role !== 'admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }
  res.json({ order: enrichOrder(order, db) });
});

// POST /api/orders/:id/cancel - cancel an order (owner or admin)
router.post('/:id/cancel', authenticate, (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }
  if (req.user.role !== 'admin' && order.userId !== req.user.id) {
    return res.status(403).json({ error: 'Not allowed' });
  }
  if (order.status === 'cancelled') {
    return res.status(400).json({ error: 'Order already cancelled' });
  }

  order.status = 'cancelled';
  // Return the seats to inventory.
  const flight = db.flights.find((f) => f.id === order.flightId);
  if (flight) {
    flight.seatsAvailable = Math.min(
      flight.seatsTotal,
      flight.seatsAvailable + order.quantity
    );
  }
  save();
  res.json({ order: enrichOrder(order, db) });
});

module.exports = router;
