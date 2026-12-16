import { Router } from 'express';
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
} from '../security.js';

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

export function createAuthRouter({ query, requireDb }) {
  const router = Router();

  router.post('/auth/register', requireDb, async (req, res, next) => {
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

  router.post('/auth/login', requireDb, async (req, res, next) => {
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

  router.post('/auth/password-reset/request', requireDb, async (req, res, next) => {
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

  router.post('/auth/password-reset/confirm', requireDb, async (req, res, next) => {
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

  router.get('/users', requireDb, async (_req, res, next) => {
    try {
      const result = await query(
        'SELECT id, name, email, role, avatar, created_label, created_at FROM users ORDER BY created_at ASC',
      );
      res.json({ ok: true, data: result.rows.map(mapUserRow) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/users', requireDb, async (req, res, next) => {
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

  router.patch('/users/:id', requireDb, async (req, res, next) => {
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

  router.delete('/users/:id', requireDb, async (req, res, next) => {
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

  return router;
}
