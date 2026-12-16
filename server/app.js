import express from 'express';
import cors from 'cors';
import { dbQuery, isDatabaseConfigured } from './db.js';
import {
  generateResetCode,
  hashPassword,
  hashResetCode,
  isStrongPassword,
  isValidEmail,
  isValidName,
  normalizeEmail,
  verifyPassword,
  verifyResetCode,
} from './security.js';

const ROOT_ADMIN_ID = 'usr-admin-root';
const RESET_TTL_MINUTES = 10;

function mapUserRow(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    ...(row.avatar ? { avatar: row.avatar } : {}),
    createdAt:
      row.created_label ||
      new Date(row.created_at).toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
  };
}

function mapDishRow(row) {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    category: row.category,
    priceCop: Number(row.price_cop),
    prepMinutes: Number(row.prep_minutes),
    calories: Number(row.calories),
    image: row.image,
    aspect: row.aspect || 'square',
    tags: Array.isArray(row.tags) ? row.tags : [],
    ingredients: Array.isArray(row.ingredients) ? row.ingredients : [],
    pairing: row.pairing,
    featured: Boolean(row.featured),
  };
}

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
    createdAt: row.created_label || new Date(row.created_at).toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    status: row.status,
    adminDecision: row.admin_decision,
    ...(row.admin_note ? { adminNote: row.admin_note } : {}),
  };
}

function mapBannerRow(row) {
  return {
    id: row.id,
    eyebrow: row.eyebrow,
    title: row.title,
    description: row.description,
    ...(row.promo_code ? { promoCode: row.promo_code } : {}),
    ctaLabel: row.cta_label,
    actionType: row.action_type,
    ...(row.target_category ? { targetCategory: row.target_category } : {}),
    placement: row.placement,
    theme: row.theme,
    image: row.image,
    active: Boolean(row.active),
  };
}

export function createApiApp(deps = {}) {
  const query = deps.query || dbQuery;
  const hasDb = deps.isConfigured || isDatabaseConfigured;

  const app = express();
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '4mb' }));

  const requireDb = (_req, res, next) => {
    if (!hasDb()) {
      res.status(503).json({
        ok: false,
        error:
          'PostgreSQL no está configurado (DATABASE_URL faltante). Configura .env para usar persistencia en BD.',
      });
      return;
    }
    next();
  };

  // --- HEALTH ---
  app.get('/api/health', async (_req, res) => {
    if (!hasDb()) {
      res.json({
        ok: true,
        data: { status: 'ok', database: 'not_configured', timestamp: new Date().toISOString() },
      });
      return;
    }
    try {
      await query('SELECT 1 AS alive');
      res.json({
        ok: true,
        data: { status: 'ok', database: 'connected', timestamp: new Date().toISOString() },
      });
    } catch {
      res.status(503).json({
        ok: false,
        error: 'No se pudo conectar con PostgreSQL.',
      });
    }
  });

  // --- AUTH ---
  app.post('/api/auth/register', requireDb, async (req, res, next) => {
    try {
      const { name, email, password, avatar } = req.body || {};
      if (!isValidName(name)) {
        res.status(400).json({ ok: false, error: 'Ingresa un nombre válido (3-60 letras).' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ ok: false, error: 'Ingresa un correo electrónico válido.' });
        return;
      }
      if (!isStrongPassword(password)) {
        res.status(400).json({
          ok: false,
          error: 'La contraseña debe tener mín. 8 caracteres, mayúscula, minúscula, número y símbolo.',
        });
        return;
      }

      const cleanEmail = normalizeEmail(email);
      const existing = await query('SELECT id FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (existing.rows.length > 0) {
        res.status(409).json({ ok: false, error: 'Ya existe una cuenta registrada con este correo.' });
        return;
      }

      const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const createdLabel = new Date().toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const inserted = await query(
        `INSERT INTO users (id, name, email, password_hash, role, avatar, created_label)
         VALUES ($1, $2, $3, $4, 'cliente', $5, $6)
         RETURNING id, name, email, role, avatar, created_label, created_at`,
        [id, String(name).trim(), cleanEmail, hashPassword(password), avatar || null, createdLabel],
      );

      res.status(201).json({ ok: true, data: { user: mapUserRow(inserted.rows[0]) } });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/login', requireDb, async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const cleanEmail = normalizeEmail(email);
      if (!cleanEmail || !password) {
        res.status(400).json({ ok: false, error: 'Ingresa correo y contraseña.' });
        return;
      }

      const found = await query(
        `SELECT id, name, email, password_hash, role, avatar, created_label, created_at
         FROM users WHERE LOWER(email) = $1 LIMIT 1`,
        [cleanEmail],
      );
      const userRow = found.rows[0];
      if (!userRow || !verifyPassword(password, userRow.password_hash)) {
        res.status(401).json({ ok: false, error: 'Correo o contraseña incorrectos.' });
        return;
      }

      res.json({ ok: true, data: { user: mapUserRow(userRow) } });
    } catch (err) {
      next(err);
    }
  });

  // --- REAL PASSWORD RECOVERY (POSTGRESQL OTP TOKENS) ---
  app.post('/api/auth/password-reset/request', requireDb, async (req, res, next) => {
    try {
      const { email } = req.body || {};
      if (!isValidEmail(email)) {
        res.status(400).json({ ok: false, error: 'Ingresa un correo electrónico válido.' });
        return;
      }
      const cleanEmail = normalizeEmail(email);
      const found = await query(
        'SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1',
        [cleanEmail],
      );
      const userRow = found.rows[0];
      if (!userRow) {
        res.status(404).json({
          ok: false,
          error: 'No encontramos ninguna cuenta registrada con ese correo.',
        });
        return;
      }
      if (userRow.id === ROOT_ADMIN_ID) {
        res.status(403).json({
          ok: false,
          error: 'La cuenta de administrador principal está protegida y no admite restablecimiento público.',
        });
        return;
      }

      const code = generateResetCode();
      const codeHash = hashResetCode(code);
      const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60_000);

      // Invalidate any previous unused tokens for this email
      await query(
        'UPDATE password_reset_tokens SET used_at = NOW() WHERE LOWER(email) = $1 AND used_at IS NULL',
        [cleanEmail],
      );
      await query(
        `INSERT INTO password_reset_tokens (user_id, email, code_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [userRow.id, cleanEmail, codeHash, expiresAt.toISOString()],
      );

      const allowDemoCode = process.env.ALLOW_DEMO_RESET_CODE !== 'false';
      res.json({
        ok: true,
        data: {
          email: cleanEmail,
          expiresInMinutes: RESET_TTL_MINUTES,
          ...(allowDemoCode ? { code } : {}),
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/password-reset/confirm', requireDb, async (req, res, next) => {
    try {
      const { email, code, newPassword } = req.body || {};
      const cleanEmail = normalizeEmail(email);
      if (!cleanEmail || !code || String(code).trim().length !== 6) {
        res.status(400).json({ ok: false, error: 'Ingresa tu correo y el código de 6 dígitos.' });
        return;
      }
      if (!isStrongPassword(newPassword)) {
        res.status(400).json({
          ok: false,
          error: 'La nueva contraseña debe tener mín. 8 caracteres, mayúscula, minúscula, número y símbolo.',
        });
        return;
      }

      const tokenRes = await query(
        `SELECT id, user_id, code_hash, expires_at
         FROM password_reset_tokens
         WHERE LOWER(email) = $1 AND used_at IS NULL
         ORDER BY created_at DESC LIMIT 1`,
        [cleanEmail],
      );
      const tokenRow = tokenRes.rows[0];
      if (!tokenRow) {
        res.status(400).json({
          ok: false,
          error: 'Solicita primero un código de verificación para este correo.',
        });
        return;
      }
      if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
        res.status(400).json({
          ok: false,
          error: 'El código expiró. Solicita un nuevo código de recuperación.',
        });
        return;
      }
      if (!verifyResetCode(code, tokenRow.code_hash)) {
        res.status(400).json({
          ok: false,
          error: 'El código de 6 dígitos no coincide. Verifícalo e intenta de nuevo.',
        });
        return;
      }

      const userRes = await query('SELECT password_hash FROM users WHERE id = $1', [tokenRow.user_id]);
      if (userRes.rows[0] && verifyPassword(newPassword, userRes.rows[0].password_hash)) {
        res.status(400).json({
          ok: false,
          error: 'La nueva contraseña debe ser diferente a tu contraseña actual.',
        });
        return;
      }

      await query('UPDATE users SET password_hash = $1 WHERE id = $2', [
        hashPassword(newPassword),
        tokenRow.user_id,
      ]);
      await query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [
        tokenRow.id,
      ]);

      res.json({ ok: true, data: { updated: true } });
    } catch (err) {
      next(err);
    }
  });

  // --- USERS CRUD ---
  app.get('/api/users', requireDb, async (_req, res, next) => {
    try {
      const result = await query(
        'SELECT id, name, email, role, avatar, created_label, created_at FROM users ORDER BY created_at ASC',
      );
      res.json({ ok: true, data: result.rows.map(mapUserRow) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/users', requireDb, async (req, res, next) => {
    try {
      const { name, email, password, role = 'cliente', avatar } = req.body || {};
      if (!isValidName(name) || !isValidEmail(email) || !isStrongPassword(password)) {
        res.status(400).json({ ok: false, error: 'Datos de usuario inválidos.' });
        return;
      }
      const cleanEmail = normalizeEmail(email);
      const safeRole = role === 'admin' ? 'admin' : 'cliente';
      const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const createdLabel = new Date().toLocaleDateString('es-CO', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const inserted = await query(
        `INSERT INTO users (id, name, email, password_hash, role, avatar, created_label)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, name, email, role, avatar, created_label, created_at`,
        [id, String(name).trim(), cleanEmail, hashPassword(password), safeRole, avatar || null, createdLabel],
      );
      res.status(201).json({ ok: true, data: mapUserRow(inserted.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/users/:id', requireDb, async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, role, avatar } = req.body || {};
      if (id === ROOT_ADMIN_ID && role && role !== 'admin') {
        res.status(403).json({
          ok: false,
          error: 'No se puede cambiar el rol de la cuenta de administrador principal.',
        });
        return;
      }
      const updated = await query(
        `UPDATE users
         SET name = COALESCE($2, name),
             role = COALESCE($3, role),
             avatar = CASE WHEN $4::boolean THEN $5 ELSE avatar END
         WHERE id = $1
         RETURNING id, name, email, role, avatar, created_label, created_at`,
        [
          id,
          name !== undefined ? String(name).trim() : null,
          role === 'admin' || role === 'cliente' ? role : null,
          avatar !== undefined,
          avatar ? String(avatar).trim() : null,
        ],
      );
      if (updated.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Usuario no encontrado.' });
        return;
      }
      res.json({ ok: true, data: mapUserRow(updated.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/users/:id', requireDb, async (req, res, next) => {
    try {
      const { id } = req.params;
      if (id === ROOT_ADMIN_ID) {
        res.status(403).json({
          ok: false,
          error: 'No se puede eliminar la cuenta de administrador principal.',
        });
        return;
      }
      const deleted = await query(
        "DELETE FROM users WHERE id = $1 AND role <> 'admin' RETURNING id",
        [id],
      );
      if (deleted.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Cuenta no encontrada o protegida.' });
        return;
      }
      res.json({ ok: true, data: { id } });
    } catch (err) {
      next(err);
    }
  });

  // --- DISHES CRUD ---
  app.get('/api/dishes', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM dishes ORDER BY created_at DESC');
      res.json({ ok: true, data: result.rows.map(mapDishRow) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/dishes', requireDb, async (req, res, next) => {
    try {
      const d = req.body || {};
      if (!d.name || !d.category) {
        res.status(400).json({ ok: false, error: 'Nombre y categoría del plato son obligatorios.' });
        return;
      }
      const id = d.id || `dish-${Date.now().toString(36)}`;
      const inserted = await query(
        `INSERT INTO dishes (id, name, subtitle, description, category, price_cop, prep_minutes, calories, image, aspect, tags, ingredients, pairing, featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14)
         RETURNING *`,
        [
          id,
          String(d.name).trim(),
          String(d.subtitle || '').trim(),
          String(d.description || '').trim(),
          d.category,
          Math.max(1000, Math.round(Number(d.priceCop) || 40000)),
          Math.max(1, Math.round(Number(d.prepMinutes) || 15)),
          Math.max(10, Math.round(Number(d.calories) || 450)),
          d.image || '/dishes/picanha-brasa.jpg',
          d.aspect || 'square',
          JSON.stringify(Array.isArray(d.tags) ? d.tags : []),
          JSON.stringify(Array.isArray(d.ingredients) ? d.ingredients : []),
          String(d.pairing || '').trim(),
          Boolean(d.featured),
        ],
      );
      res.status(201).json({ ok: true, data: mapDishRow(inserted.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/dishes/:id', requireDb, async (req, res, next) => {
    try {
      const { id } = req.params;
      const d = req.body || {};
      const updated = await query(
        `UPDATE dishes
         SET name=$2, subtitle=$3, description=$4, category=$5, price_cop=$6,
             prep_minutes=$7, calories=$8, image=$9, tags=$10::jsonb,
             ingredients=$11::jsonb, pairing=$12, featured=$13
         WHERE id=$1 RETURNING *`,
        [
          id,
          String(d.name || '').trim(),
          String(d.subtitle || '').trim(),
          String(d.description || '').trim(),
          d.category || 'Brasas',
          Math.max(1000, Math.round(Number(d.priceCop) || 40000)),
          Math.max(1, Math.round(Number(d.prepMinutes) || 15)),
          Math.max(10, Math.round(Number(d.calories) || 450)),
          d.image || '/dishes/picanha-brasa.jpg',
          JSON.stringify(Array.isArray(d.tags) ? d.tags : []),
          JSON.stringify(Array.isArray(d.ingredients) ? d.ingredients : []),
          String(d.pairing || '').trim(),
          Boolean(d.featured),
        ],
      );
      if (updated.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Plato no encontrado.' });
        return;
      }
      res.json({ ok: true, data: mapDishRow(updated.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/dishes/:id', requireDb, async (req, res, next) => {
    try {
      const deleted = await query('DELETE FROM dishes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Plato no encontrado.' });
        return;
      }
      res.json({ ok: true, data: { id: req.params.id } });
    } catch (err) {
      next(err);
    }
  });

  // --- ORDERS CRUD ---
  app.get('/api/orders', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50');
      res.json({ ok: true, data: result.rows.map(mapOrderRow) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/orders', requireDb, async (req, res, next) => {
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

  app.patch('/api/orders/:code', requireDb, async (req, res, next) => {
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

  app.delete('/api/orders/:code', requireDb, async (req, res, next) => {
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

  // --- RESERVATIONS ---
  app.get('/api/reservations', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM reservations ORDER BY created_at DESC LIMIT 50');
      res.json({ ok: true, data: result.rows });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/reservations', requireDb, async (req, res, next) => {
    try {
      const r = req.body || {};
      if (!r.code || !r.guestName || !r.date || !r.time) {
        res.status(400).json({ ok: false, error: 'Faltan datos obligatorios de la reserva.' });
        return;
      }
      const inserted = await query(
        `INSERT INTO reservations (code, guest_name, reservation_date, reservation_time, guests, zone, occasion)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [
          r.code,
          String(r.guestName).trim(),
          r.date,
          r.time,
          Math.max(1, Math.min(20, Number(r.guests) || 2)),
          r.zone || 'Salón principal',
          String(r.occasion || '').trim(),
        ],
      );
      res.status(201).json({ ok: true, data: inserted.rows[0] });
    } catch (err) {
      next(err);
    }
  });

  // --- BRAND SETTINGS ---
  app.get('/api/brand', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM brand_settings WHERE id = 1');
      if (result.rows.length === 0) {
        res.json({ ok: true, data: null });
        return;
      }
      const row = result.rows[0];
      res.json({
        ok: true,
        data: {
          name: row.name,
          tagline: row.tagline,
          logoUrl: row.logo_url,
          logoShape: row.logo_shape,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/brand', requireDb, async (req, res, next) => {
    try {
      const { name, tagline, logoUrl, logoShape = 'circle' } = req.body || {};
      const saved = await query(
        `INSERT INTO brand_settings (id, name, tagline, logo_url, logo_shape)
         VALUES (1, $1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE
         SET name = EXCLUDED.name, tagline = EXCLUDED.tagline,
             logo_url = EXCLUDED.logo_url, logo_shape = EXCLUDED.logo_shape
         RETURNING *`,
        [
          String(name || 'Brasa & Olivo').trim(),
          String(tagline || '').trim(),
          String(logoUrl || '/brand/brasa-olivo-logo.jpg').trim(),
          logoShape === 'rounded' ? 'rounded' : 'circle',
        ],
      );
      const row = saved.rows[0];
      res.json({
        ok: true,
        data: {
          name: row.name,
          tagline: row.tagline,
          logoUrl: row.logo_url,
          logoShape: row.logo_shape,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // --- PROMO BANNERS CRUD ---
  app.get('/api/banners', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM promo_banners ORDER BY created_at DESC');
      res.json({ ok: true, data: result.rows.map(mapBannerRow) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/banners', requireDb, async (req, res, next) => {
    try {
      const b = req.body || {};
      if (!b.title) {
        res.status(400).json({ ok: false, error: 'El titular del anuncio es obligatorio.' });
        return;
      }
      const id = b.id || `banner-${Date.now().toString(36)}`;
      const inserted = await query(
        `INSERT INTO promo_banners (id, eyebrow, title, description, promo_code, cta_label, action_type, target_category, placement, theme, image, active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
        [
          id,
          String(b.eyebrow || 'Anuncio destacado').trim(),
          String(b.title).trim(),
          String(b.description || '').trim(),
          b.promoCode ? String(b.promoCode).trim().toUpperCase() : null,
          String(b.ctaLabel || 'Ver promoción').trim(),
          b.actionType || 'scroll-menu',
          b.targetCategory || null,
          b.placement || 'hero-below',
          b.theme || 'ember',
          b.image || '/dishes/picanha-brasa.jpg',
          b.active !== false,
        ],
      );
      res.status(201).json({ ok: true, data: mapBannerRow(inserted.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/banners/:id', requireDb, async (req, res, next) => {
    try {
      const { id } = req.params;
      const b = req.body || {};
      const updated = await query(
        `UPDATE promo_banners
         SET eyebrow = COALESCE($2, eyebrow),
             title = COALESCE($3, title),
             description = COALESCE($4, description),
             promo_code = COALESCE($5, promo_code),
             cta_label = COALESCE($6, cta_label),
             action_type = COALESCE($7, action_type),
             target_category = COALESCE($8, target_category),
             placement = COALESCE($9, placement),
             theme = COALESCE($10, theme),
             image = COALESCE($11, image),
             active = COALESCE($12, active)
         WHERE id = $1 RETURNING *`,
        [
          id,
          b.eyebrow ?? null,
          b.title ?? null,
          b.description ?? null,
          b.promoCode ?? null,
          b.ctaLabel ?? null,
          b.actionType ?? null,
          b.targetCategory ?? null,
          b.placement ?? null,
          b.theme ?? null,
          b.image ?? null,
          typeof b.active === 'boolean' ? b.active : null,
        ],
      );
      if (updated.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Anuncio no encontrado.' });
        return;
      }
      res.json({ ok: true, data: mapBannerRow(updated.rows[0]) });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/banners/:id', requireDb, async (req, res, next) => {
    try {
      const deleted = await query('DELETE FROM promo_banners WHERE id = $1 RETURNING id', [
        req.params.id,
      ]);
      if (deleted.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Anuncio no encontrado.' });
        return;
      }
      res.json({ ok: true, data: { id: req.params.id } });
    } catch (err) {
      next(err);
    }
  });

  // Centralized error handler (never leaks raw DB internals)
  app.use((err, _req, res, _next) => {
    console.error('[Brasa API Error]', err?.message || err);
    res.status(500).json({
      ok: false,
      error: 'Error interno al procesar la solicitud en la base de datos.',
    });
  });

  return app;
}
