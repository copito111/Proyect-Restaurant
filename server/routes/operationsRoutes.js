import { Router } from 'express';
import { normalizeEmail } from '../security.js';

function mapOrderRow(row) {
  return {
    code: row.code,
    mode: row.mode,
    tableOrAddress: row.table_or_address,
    customerName: row.customer_name,
    ...(row.customer_email ? { customerEmail: row.customer_email } : {}),
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    tip: Number(row.tip),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    createdAt:
      row.created_label ||
      new Date(row.created_at).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    status: row.status,
    adminDecision: row.admin_decision,
    ...(row.admin_note ? { adminNote: row.admin_note } : {}),
  };
}

function mapReservationRow(row) {
  return {
    code: row.code,
    guestName: row.guest_name,
    ...(row.guest_email ? { guestEmail: row.guest_email } : {}),
    date:
      row.reservation_date instanceof Date
        ? row.reservation_date.toISOString().split('T')[0]
        : String(row.reservation_date),
    time: row.reservation_time,
    guests: Number(row.guests),
    zone: row.zone,
    occasion: row.occasion || '',
    status: row.status || 'pendiente',
  };
}

export function createOperationsRouter({ query, requireDb }) {
  const router = Router();

  // --- ORDERS CRUD ---
  router.get('/orders', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50');
      res.json({ ok: true, data: result.rows.map(mapOrderRow) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/orders', requireDb, async (req, res, next) => {
    try {
      const o = req.body || {};
      if (!o.code || !o.customerName) {
        res.status(400).json({ ok: false, error: 'Código y nombre del cliente son obligatorios.' });
        return;
      }
      const inserted = await query(
        `INSERT INTO orders (code, mode, table_or_address, customer_name, customer_email, items, subtotal, tip, delivery_fee, total, status, admin_decision, admin_note, created_label)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14)
         RETURNING *`,
        [
          o.code,
          o.mode === 'domicilio' ? 'domicilio' : 'mesa',
          String(o.tableOrAddress || 'Mesa 01').trim(),
          String(o.customerName).trim(),
          o.customerEmail ? normalizeEmail(o.customerEmail) : null,
          JSON.stringify(Array.isArray(o.items) ? o.items : []),
          Math.round(Number(o.subtotal) || 0),
          Math.round(Number(o.tip) || 0),
          Math.round(Number(o.deliveryFee) || 0),
          Math.round(Number(o.total) || 0),
          o.status || 'recibido',
          o.adminDecision || 'pendiente',
          o.adminNote || null,
          o.createdAt || '',
        ],
      );
      res.status(201).json({ ok: true, data: mapOrderRow(inserted.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/orders/:code', requireDb, async (req, res, next) => {
    try {
      const { code } = req.params;
      const p = req.body || {};
      const updated = await query(
        `UPDATE orders
         SET customer_name = COALESCE($2, customer_name),
             table_or_address = COALESCE($3, table_or_address),
             status = COALESCE($4, status),
             admin_decision = COALESCE($5, admin_decision),
             admin_note = COALESCE($6, admin_note)
         WHERE code = $1 RETURNING *`,
        [
          code,
          p.customerName ?? null,
          p.tableOrAddress ?? null,
          p.status ?? null,
          p.adminDecision ?? null,
          p.adminNote ?? null,
        ],
      );
      if (updated.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Pedido no encontrado.' });
        return;
      }
      res.json({ ok: true, data: mapOrderRow(updated.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/orders/:code', requireDb, async (req, res, next) => {
    try {
      const deleted = await query('DELETE FROM orders WHERE code = $1 RETURNING code', [
        req.params.code,
      ]);
      if (deleted.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Pedido no encontrado.' });
        return;
      }
      res.json({ ok: true, data: { code: req.params.code } });
    } catch (err) {
      next(err);
    }
  });

  // --- RESERVATIONS CRUD ---
  router.get('/reservations', requireDb, async (_req, res, next) => {
    try {
      const result = await query(
        'SELECT * FROM reservations ORDER BY created_at DESC LIMIT 50',
      );
      res.json({ ok: true, data: result.rows.map(mapReservationRow) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/reservations', requireDb, async (req, res, next) => {
    try {
      const r = req.body || {};
      if (!r.code || !r.guestName || !r.date || !r.time) {
        res.status(400).json({ ok: false, error: 'Faltan datos obligatorios de la reserva.' });
        return;
      }
      const inserted = await query(
        `INSERT INTO reservations (code, guest_name, guest_email, reservation_date, reservation_time, guests, zone, occasion, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          r.code,
          String(r.guestName).trim(),
          r.guestEmail ? normalizeEmail(r.guestEmail) : null,
          r.date,
          r.time,
          Math.max(1, Math.min(20, Number(r.guests) || 2)),
          r.zone || 'Salón principal',
          String(r.occasion || '').trim(),
          r.status || 'pendiente',
        ],
      );
      res.status(201).json({ ok: true, data: mapReservationRow(inserted.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/reservations/:code', requireDb, async (req, res, next) => {
    try {
      const { code } = req.params;
      const { status, occasion } = req.body || {};
      const updated = await query(
        `UPDATE reservations
         SET status = COALESCE($2, status),
             occasion = COALESCE($3, occasion)
         WHERE code = $1 RETURNING *`,
        [code, status ?? null, occasion ?? null],
      );
      if (updated.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Reserva no encontrada.' });
        return;
      }
      res.json({ ok: true, data: mapReservationRow(updated.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/reservations/:code', requireDb, async (req, res, next) => {
    try {
      const deleted = await query(
        'DELETE FROM reservations WHERE code = $1 RETURNING code',
        [req.params.code],
      );
      if (deleted.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Reserva no encontrada.' });
        return;
      }
      res.json({ ok: true, data: { code: req.params.code } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
