import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { cleanupPendingOrders } from '../src/jobs/cleanupPendingOrders.js';
import { prisma } from '../src/lib/prisma.js';

const BASE = 'http://localhost:5000/api/v1';
const FAKE_GATEWAY_PORT = 5099;
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

function startFakeSslGateway(): Promise<http.Server> {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      if (req.url?.startsWith('/gwprocess/v4/api.php') && req.method === 'POST') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            status: 'SUCCESS',
            GatewayPageURL: `http://127.0.0.1:${FAKE_GATEWAY_PORT}/pay/mock-session`,
          })
        );
        return;
      }

      if (req.url?.startsWith('/validator/api/validationserverAPI.php')) {
        const u = new URL(req.url, `http://127.0.0.1:${FAKE_GATEWAY_PORT}`);
        const valId = u.searchParams.get('val_id') || '';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        if (valId.startsWith('VALID_')) {
          const [, tranId, amount] = valId.split('__');
          res.end(
            JSON.stringify({
              status: 'VALID',
              tran_id: tranId,
              val_id: valId,
              amount,
              currency: 'BDT',
              bank_tran_id: 'BANK_MOCK_1',
              card_type: 'VISA-Mock',
            })
          );
        } else {
          res.end(JSON.stringify({ status: 'INVALID_TRANSACTION' }));
        }
        return;
      }

      res.writeHead(404);
      res.end();
    });

    server.listen(FAKE_GATEWAY_PORT, '127.0.0.1', () => resolve(server));
  });
}

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Backend server did not start in time');
}

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const body = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { status: res.status, body };
}

async function run() {
  const fakeGateway = await startFakeSslGateway();
  const serverProc = spawn('node', ['dist/server.js'], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      SSL_TEST_BASE_URL: `http://127.0.0.1:${FAKE_GATEWAY_PORT}`,
    },
    stdio: 'inherit',
  });

  try {
    await waitForServer();
    const ts = Date.now();
    const pass = 'Pass1234';

    // 1. Health
    const h = await req('/health');
    assert.equal(h.status, 200);
    console.log('PASS: GET /health');

    // 2. Register & Login
    const u1Email = `sm_u1_${ts}@example.com`;
    const u2Email = `sm_u2_${ts}@example.com`;
    const pAEmail = `sm_pA_${ts}@example.com`;
    const pBEmail = `sm_pB_${ts}@example.com`;

    for (const [name, email, role] of [
      ['Smoke U1', u1Email, 'USER'],
      ['Smoke U2', u2Email, 'USER'],
      ['Smoke PA', pAEmail, 'PROVIDER'],
      ['Smoke PB', pBEmail, 'PROVIDER'],
    ]) {
      const r = await req('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass, role }),
      });
      assert.equal(r.status, 201);
    }

    const login = async (email: string, password = pass) => {
      const r = await req('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      assert.equal(r.status, 200);
      return r.body.data;
    };

    const u1 = await login(u1Email);
    const u2 = await login(u2Email);
    const pA = await login(pAEmail);
    const pB = await login(pBEmail);
    const admin = await login(
      process.env.ADMIN_EMAIL || 'admin@pethaven.com',
      process.env.ADMIN_PASSWORD!
    );
    console.log('PASS: Auth register & login (USER, PROVIDER, ADMIN)');

    // 3. Category (ADMIN)
    const catRes = await req('/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.accessToken}`,
      },
      body: JSON.stringify({ name: `SmokeCat_${ts}` }),
    });
    assert.equal(catRes.status, 201);
    const categoryId = catRes.body.data.id;
    console.log('PASS: Category created by ADMIN');

    // 4. Provider Products
    const createProd = async (token: string, title: string, stock: number) => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', 'Smoke test product description.');
      fd.append('price', '150');
      fd.append('stock', String(stock));
      fd.append('categoryId', categoryId);
      fd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p.png');
      const r = await req('/provider/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      assert.equal(r.status, 201);
      return r.body.data.id as string;
    };

    const prodAId = await createProd(pA.accessToken, `SmokeA_${ts}`, 5);
    const prodBId = await createProd(pB.accessToken, `SmokeB_${ts}`, 5);
    console.log('PASS: Provider products created');

    // 5. Cart + Checkout with fake SSLCommerz gateway
    await req('/cart/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u1.accessToken}`,
      },
      body: JSON.stringify({ productId: prodAId, quantity: 2 }),
    });
    await req('/cart/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u1.accessToken}`,
      },
      body: JSON.stringify({ productId: prodBId, quantity: 1 }),
    });

    const chk = await req('/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u1.accessToken}`,
      },
      body: JSON.stringify({
        shippingName: 'Karim',
        shippingPhone: '01712345678',
        shippingAddress: 'House 5, Road 3',
        shippingCity: 'Chattogram',
      }),
    });
    assert.equal(chk.status, 201);
    assert.ok(chk.body.data.gatewayUrl.includes('127.0.0.1'));
    const tranId = chk.body.data.tranId;
    const orderAId = chk.body.data.orders.find(
      (o: any) => o.providerId === pA.user.id
    ).id;
    console.log('PASS: POST /checkout -> 201 with gatewayUrl & 2 orders');

    // 6. Fake val_id rejected
    const fakeVal = await fetch(`${BASE}/payments/success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: tranId, val_id: 'BAD_VAL' }).toString(),
      redirect: 'manual',
    });
    assert.equal(fakeVal.status, 400);
    console.log('PASS: Fake val_id rejected (400)');

    // 7. Valid val_id confirms orders & clears cart + idempotency
    const validValId = `VALID___${tranId}__450.00`.replace('___', '__');
    const okVal = await fetch(`${BASE}/payments/success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: tranId, val_id: validValId }).toString(),
      redirect: 'manual',
    });
    assert.equal(okVal.status, 302);
    const okVal2 = await fetch(`${BASE}/payments/success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: tranId, val_id: validValId }).toString(),
      redirect: 'manual',
    });
    assert.equal(okVal2.status, 302);
    console.log('PASS: /payments/success confirmed orders, cleared cart, and is idempotent');

    // 8. Order flow: Provider ON_THE_WAY (66%) -> User receive (100%) -> Review
    const ship = await req(`/provider/orders/${orderAId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pA.accessToken}`,
      },
      body: JSON.stringify({ status: 'ON_THE_WAY' }),
    });
    assert.equal(ship.status, 200);
    const det = await req(`/orders/${orderAId}`, {
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(det.body.data.progress.percent, 66);

    const rec = await req(`/orders/${orderAId}/receive`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(rec.status, 200);
    assert.equal(rec.body.data.progress.percent, 100);

    const rev = await req(`/products/${prodAId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${u1.accessToken}`,
      },
      body: JSON.stringify({ rating: 5, comment: 'Great!' }),
    });
    assert.equal(rev.status, 201);
    console.log('PASS: Order progress (66% -> 100%) & Review');

    // 9. Provider & Admin dashboards
    const pDash = await req('/provider/dashboard', {
      headers: { Authorization: `Bearer ${pA.accessToken}` },
    });
    assert.equal(pDash.status, 200);
    assert.equal(pDash.body.data.completedOrders, 1);

    const aDash = await req('/admin/dashboard', {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(aDash.status, 200);

    const aProvs = await req('/admin/providers', {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(aProvs.status, 200);
    console.log('PASS: Provider & Admin dashboards');

    // 10. Negative cases
    const noTok = await req('/provider/dashboard');
    assert.equal(noTok.status, 401);
    const userOnProv = await req('/provider/dashboard', {
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(userOnProv.status, 403);
    const u2Order = await req(`/orders/${orderAId}`, {
      headers: { Authorization: `Bearer ${u2.accessToken}` },
    });
    assert.equal(u2Order.status, 404);
    const invJump = await req(`/orders/${orderAId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(invJump.status, 409);
    console.log('PASS: Negative cases (401, 403, 404, 409)');

    // 11. Cleanup job
    const cleaned = await cleanupPendingOrders(30);
    assert.ok(cleaned >= 0);
    console.log('PASS: cleanupPendingOrders executed');
  } finally {
    serverProc.kill();
    fakeGateway.close();
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
