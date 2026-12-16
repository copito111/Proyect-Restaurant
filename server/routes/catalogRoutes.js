import { Router } from 'express';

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

export function createCatalogRouter({ query, requireDb }) {
  const router = Router();

  // --- DISHES CRUD ---
  router.get('/dishes', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM dishes ORDER BY created_at DESC');
      res.json({ ok: true, data: result.rows.map(mapDishRow) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/dishes', requireDb, async (req, res, next) => {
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

  router.put('/dishes/:id', requireDb, async (req, res, next) => {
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

  router.delete('/dishes/:id', requireDb, async (req, res, next) => {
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

  // --- BRAND SETTINGS ---
  router.get('/brand', requireDb, async (_req, res, next) => {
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

  router.put('/brand', requireDb, async (req, res, next) => {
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
  router.get('/banners', requireDb, async (_req, res, next) => {
    try {
      const result = await query('SELECT * FROM promo_banners ORDER BY created_at DESC');
      res.json({ ok: true, data: result.rows.map(mapBannerRow) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/banners', requireDb, async (req, res, next) => {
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

  router.patch('/banners/:id', requireDb, async (req, res, next) => {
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

  router.delete('/banners/:id', requireDb, async (req, res, next) => {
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

  return router;
}
