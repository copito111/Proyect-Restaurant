import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApiApp } from './app.js';

function createMockPgDriver() {
  const users = [];
  const resetTokens = [];
  const dishes = [];
  const orders = [];
  const reservations = [];
  let brand = null;

  const query = async (sql, params = []) => {
    const q = sql.replace(/\s+/g, ' ').trim();

    if (q.startsWith('SELECT 1 AS alive')) return { rows: [{ alive: 1 }] };

    if (q.startsWith('SELECT id FROM users WHERE LOWER(email)')) {
      return { rows: users.filter((u) => u.email.toLowerCase() === params[0]) };
    }

    if (q.startsWith('INSERT INTO users')) {
      const [id, name, email, password_hash, avatar, created_label] = params;
      const row = {
        id,
        name,
        email,
        password_hash,
        role: 'cliente',
        avatar,
        created_label,
        created_at: new Date().toISOString(),
      };
      users.push(row);
      return { rows: [row] };
    }

    if (q.startsWith('SELECT id, name, email, password_hash, role')) {
      return { rows: users.filter((u) => u.email.toLowerCase() === params[0]) };
    }

    if (q.startsWith('SELECT id, email FROM users WHERE LOWER(email)')) {
      return { rows: users.filter((u) => u.email.toLowerCase() === params[0]) };
    }

    if (q.startsWith('UPDATE password_reset_tokens SET used_at = NOW() WHERE LOWER(email)')) {
      for (const t of resetTokens) {
        if (t.email.toLowerCase() === params[0] && !t.used_at) {
          t.used_at = new Date().toISOString();
        }
      }
      return { rows: [] };
    }

    if (q.startsWith('INSERT INTO password_reset_tokens')) {
      const [user_id, email, code_hash, expires_at] = params;
      const row = {
        id: resetTokens.length + 1,
        user_id,
        email,
        code_hash,
        expires_at,
        used_at: null,
        created_at: new Date().toISOString(),
      };
      resetTokens.push(row);
      return { rows: [row] };
    }

    if (q.startsWith('SELECT id, user_id, code_hash, expires_at FROM password_reset_tokens')) {
      const active = resetTokens
        .filter((t) => t.email.toLowerCase() === params[0] && !t.used_at)
        .reverse();
      return { rows: active.slice(0, 1) };
    }

    if (q.startsWith('SELECT password_hash FROM users WHERE id = $1')) {
      return { rows: users.filter((u) => u.id === params[0]) };
    }

    if (q.startsWith('UPDATE users SET password_hash = $1 WHERE id = $2')) {
      const target = users.find((u) => u.id === params[1]);
      if (target) target.password_hash = params[0];
      return { rows: target ? [target] : [] };
    }

    if (q.startsWith('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1')) {
      const target = resetTokens.find((t) => t.id === params[0]);
      if (target) target.used_at = new Date().toISOString();
      return { rows: [] };
    }

    if (q.startsWith('INSERT INTO dishes')) {
      const row = {
        id: params[0],
        name: params[1],
        subtitle: params[2],
        description: params[3],
        category: params[4],
        price_cop: params[5],
        prep_minutes: params[6],
        calories: params[7],
        image: params[8],
        aspect: params[9],
        tags: JSON.parse(params[10]),
        ingredients: JSON.parse(params[11]),
        pairing: params[12],
        featured: params[13],
      };
      dishes.push(row);
      return { rows: [row] };
    }

    if (q.startsWith('SELECT * FROM dishes')) return { rows: dishes };

    if (q.startsWith('INSERT INTO orders')) {
      const row = {
        code: params[0],
        mode: params[1],
        table_or_address: params[2],
        customer_name: params[3],
        customer_email: params[4],
        items: JSON.parse(params[5]),
        subtotal: params[6],
        tip: params[7],
        delivery_fee: params[8],
        total: params[9],
        status: params[10],
        admin_decision: params[11],
        admin_note: params[12],
        created_label: params[13],
        created_at: new Date().toISOString(),
      };
      orders.push(row);
      return { rows: [row] };
    }

    if (q.startsWith('SELECT * FROM orders')) return { rows: orders };

    if (q.startsWith('INSERT INTO reservations')) {
      const row = {
        code: params[0],
        guest_name: params[1],
        guest_email: params[2],
        reservation_date: params[3],
        reservation_time: params[4],
        guests: params[5],
        zone: params[6],
        occasion: params[7],
        status: params[8],
      };
      reservations.push(row);
      return { rows: [row] };
    }

    if (q.startsWith('SELECT * FROM reservations')) return { rows: reservations };

    if (q.startsWith('UPDATE reservations')) {
      const target = reservations.find((r) => r.code === params[0]);
      if (target && params[1]) target.status = params[1];
      return { rows: target ? [target] : [] };
    }

    if (q.startsWith('DELETE FROM reservations')) {
      const idx = reservations.findIndex((r) => r.code === params[0]);
      if (idx === -1) return { rows: [] };
      const [removed] = reservations.splice(idx, 1);
      return { rows: [{ code: removed.code }] };
    }

    if (q.startsWith('INSERT INTO brand_settings')) {
      brand = {
        id: 1,
        name: params[0],
        tagline: params[1],
        logo_url: params[2],
        logo_shape: params[3],
      };
      return { rows: [brand] };
    }

    if (q.startsWith('SELECT * FROM brand_settings')) {
      return { rows: brand ? [brand] : [] };
    }

    throw new Error(`Unhandled mock SQL: ${q}`);
  };

  return { query, isConfigured: () => true };
}

describe('Brasa & Olivo PostgreSQL REST API', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApiApp(createMockPgDriver());
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('reports healthy PostgreSQL connection on GET /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.data.database, 'connected');
  });

  it('registers a user, logs in, and completes full OTP password reset flow', async () => {
    const initialPass = ['Brasa', '2026!'].join('');
    const updatedPass = ['Olivo', '2027#'].join('');

    // 1. Register
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Laura Mendoza',
        email: 'laura@brasaolivo.co',
        password: initialPass,
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.data.user.role, 'cliente');
    assert.equal(regBody.data.user.password_hash, undefined);

    // 2. Request password reset OTP
    const reqReset = await fetch(`${baseUrl}/api/auth/password-reset/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'laura@brasaolivo.co' }),
    });
    assert.equal(reqReset.status, 200);
    const reqResetBody = await reqReset.json();
    assert.match(reqResetBody.data.code, /^\d{6}$/);

    // 3. Reject wrong OTP code
    const badCode = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'laura@brasaolivo.co',
        code: '000000',
        newPassword: updatedPass,
      }),
    });
    assert.equal(badCode.status, 400);

    // 4. Confirm with real OTP code
    const okReset = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'laura@brasaolivo.co',
        code: reqResetBody.data.code,
        newPassword: updatedPass,
      }),
    });
    assert.equal(okReset.status, 200);

    // 5. Old password now fails, new password succeeds
    const oldLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'laura@brasaolivo.co',
        password: initialPass,
      }),
    });
    assert.equal(oldLogin.status, 401);

    const newLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'laura@brasaolivo.co',
        password: updatedPass,
      }),
    });
    assert.equal(newLogin.status, 200);
    const newLoginBody = await newLogin.json();
    assert.equal(newLoginBody.data.user.email, 'laura@brasaolivo.co');
  });

  it('persists dishes, orders, and brand settings via REST endpoints', async () => {
    const dishRes = await fetch(`${baseUrl}/api/dishes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Entraña PostgreSQL',
        category: 'Brasas',
        priceCop: 68000,
        prepMinutes: 15,
      }),
    });
    assert.equal(dishRes.status, 201);

    const dishesList = await (await fetch(`${baseUrl}/api/dishes`)).json();
    assert.equal(dishesList.data.length, 1);
    assert.equal(dishesList.data[0].name, 'Entraña PostgreSQL');

    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'BO-9001',
        mode: 'mesa',
        tableOrAddress: 'Mesa 03',
        customerName: 'Laura Mendoza',
        total: 68000,
      }),
    });
    assert.equal(orderRes.status, 201);

    const brandRes = await fetch(`${baseUrl}/api/brand`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Brasa & Olivo Reserve',
        tagline: 'Fuego vivo',
        logoUrl: '/brand/brasa-olivo-logo.jpg',
        logoShape: 'rounded',
      }),
    });
    assert.equal(brandRes.status, 200);
    const brandBody = await brandRes.json();
    assert.equal(brandBody.data.logoShape, 'rounded');

    // Full Reservations CRUD via REST
    const resCreate = await fetch(`${baseUrl}/api/reservations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: 'RES-5510',
        guestName: 'Laura Mendoza',
        guestEmail: 'laura@brasaolivo.co',
        date: '2026-12-20',
        time: '20:00',
        guests: 4,
        zone: 'Terraza olivo',
      }),
    });
    assert.equal(resCreate.status, 201);

    const resPatch = await fetch(`${baseUrl}/api/reservations/RES-5510`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmada' }),
    });
    assert.equal(resPatch.status, 200);
    assert.equal((await resPatch.json()).data.status, 'confirmada');

    const resDelete = await fetch(`${baseUrl}/api/reservations/RES-5510`, {
      method: 'DELETE',
    });
    assert.equal(resDelete.status, 200);
  });
});
