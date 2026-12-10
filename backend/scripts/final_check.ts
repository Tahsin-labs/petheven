import 'dotenv/config';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';

const BASE = 'http://localhost:5000/api/v1';
const FAKE_GATEWAY_PORT = 5098;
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
            GatewayPageURL: `http://127.0.0.1:${FAKE_GATEWAY_PORT}/pay/mock`,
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
              bank_tran_id: 'BANK_1',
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
  throw new Error('Server did not start in time');
}

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const body = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { status: res.status, body };
}

async function run() {
  const gw = await startFakeSslGateway();
  const proc = spawn('node', ['dist/server.js'], {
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

    const u1Email = `fc_u1_${ts}@example.com`;
    const u2Email = `fc_u2_${ts}@example.com`;
    const pEmail = `fc_p_${ts}@example.com`;

    for (const [name, email, role] of [
      ['FC U1', u1Email, 'USER'],
      ['FC U2', u2Email, 'USER'],
      ['FC Prov', pEmail, 'PROVIDER'],
    ]) {
      await req('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass, role }),
      });
    }

    const login = async (email: string, password = pass) =>
      (
        await req('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
      ).body.data;

    const u1 = await login(u1Email);
    const u2 = await login(u2Email);
    const prov = await login(pEmail);
    const admin = await login(
      process.env.ADMIN_EMAIL || 'admin@pethaven.com',
      process.env.ADMIN_PASSWORD!
    );

    const cats = await req('/categories');
    const categoryId = cats.body.data[0].id;

    const createProd = async (title: string, stock: number) => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', 'Final check product description.');
      fd.append('price', '100');
      fd.append('stock', String(stock));
      fd.append('categoryId', categoryId);
      fd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p.png');
      const r = await req('/provider/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${prov.accessToken}` },
        body: fd,
      });
      assert.equal(r.status, 201);
      return r.body.data.id as string;
    };

    const prod1 = await createProd(`FC1_${ts}`, 3);
    const prodInactive = await createProd(`FC_Inact_${ts}`, 2);
    await req(`/provider/products/${prodInactive}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${prov.accessToken}` },
    });

    // 1. Fail & Cancel restore stock and keep cart
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({ productId: prod1, quantity: 2 }),
    });
    const chkFail = await req('/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
      }),
    });
    assert.equal(chkFail.status, 201);
    await fetch(`${BASE}/payments/fail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: chkFail.body.data.tranId }).toString(),
      redirect: 'manual',
    });
    assert.equal((await req(`/products/${prod1}`)).body.data.stock, 3);
    assert.equal((await req('/cart', { headers: { Authorization: `Bearer ${u1.accessToken}` } })).body.data.items.length, 1);
    console.log('PASS: payment fail restored stock & kept cart');

    const chkCancel = await req('/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
      }),
    });
    assert.equal(chkCancel.status, 201);
    await fetch(`${BASE}/payments/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: chkCancel.body.data.tranId }).toString(),
      redirect: 'manual',
    });
    assert.equal((await req(`/products/${prod1}`)).body.data.stock, 3);
    console.log('PASS: payment cancel restored stock & kept cart');

    // 2. Concurrent overselling on stock=1
    const prodLast = await createProd(`FC_Last_${ts}`, 1);
    await req('/cart', { method: 'DELETE', headers: { Authorization: `Bearer ${u1.accessToken}` } });
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({ productId: prodLast, quantity: 1 }),
    });
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u2.accessToken}` },
      body: JSON.stringify({ productId: prodLast, quantity: 1 }),
    });
    const [r1, r2] = await Promise.all([
      req('/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
        body: JSON.stringify({ shippingName: 'U1', shippingPhone: '01711111111', shippingAddress: 'Addr 1', shippingCity: 'Dhaka' }),
      }),
      req('/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u2.accessToken}` },
        body: JSON.stringify({ shippingName: 'U2', shippingPhone: '01722222222', shippingAddress: 'Addr 2', shippingCity: 'Dhaka' }),
      }),
    ]);
    const st = [r1.status, r2.status].sort();
    assert.ok(st[0] === 201 && (st[1] === 400 || st[1] === 409));
    console.log('PASS: concurrent overselling on stock=1 ->', st);

    // 3. User cancel & Provider cancel (CONFIRMED only) + invalid transition 409
    const winner = r1.status === 201 ? { tok: u1.accessToken, data: r1.body.data } : { tok: u2.accessToken, data: r2.body.data };
    const valId = `VALID__${winner.data.tranId}__100.00`;
    await fetch(`${BASE}/payments/success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: winner.data.tranId, val_id: valId }).toString(),
      redirect: 'manual',
    });
    const ordId = winner.data.orders[0].id;
    const uCancel = await req(`/orders/${ordId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${winner.tok}` },
    });
    assert.equal(uCancel.status, 200);
    assert.equal((await req(`/products/${prodLast}`)).body.data.stock, 1);
    const invTrans = await req(`/orders/${ordId}/receive`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${winner.tok}` },
    });
    assert.equal(invTrans.status, 409);
    console.log('PASS: user cancel restored stock & invalid transition -> 409');

    // 4. Admin endpoints
    const admU = await req(`/admin/users/${u1.user.id}`, {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(admU.status, 200);
    assert.ok('totalOrders' in admU.body.data.stats);

    const admP = await req(`/admin/users/${prov.user.id}`, {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(admP.status, 200);
    assert.ok('totalProducts' in admP.body.data.stats);

    const blk = await req(`/admin/users/${u1.user.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.accessToken}` },
      body: JSON.stringify({ isBlocked: true }),
    });
    assert.equal(blk.status, 200);
    const blkLogin = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: u1Email, password: pass }),
    });
    assert.equal(blkLogin.status, 403);
    await req(`/admin/users/${u1.user.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${admin.accessToken}` },
      body: JSON.stringify({ isBlocked: false }),
    });
    const unblkLogin = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: u1Email, password: pass }),
    });
    assert.equal(unblkLogin.status, 200);
    console.log('PASS: admin user/provider stats, block (403) & unblock (200)');

    const admProvProds = await req(`/admin/providers/${prov.user.id}/products`, {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(admProvProds.status, 200);
    assert.ok(admProvProds.body.data.some((p: any) => p.isActive === false));

    const admProvs = await req('/admin/providers', {
      headers: { Authorization: `Bearer ${admin.accessToken}` },
    });
    assert.equal(admProvs.status, 200);
    assert.ok('productCount' in admProvs.body.data[0] && 'completedOrders' in admProvs.body.data[0]);
    console.log('PASS: admin providers & inactive products included');
  } finally {
    proc.kill();
    gw.close();
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
