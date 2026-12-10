import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { cleanupPendingOrders } from '../dist/jobs/cleanupPendingOrders.js';

const BASE = 'http://localhost:5000/api/v1';
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

async function waitForServer() {
  for (let i = 0; i < 20; i++) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Server did not start in time');
}

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function run() {
  await waitForServer();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const ts = Date.now();
    const pass = 'Pass1234';

    const u1Email = `d2g_u1_${ts}@example.com`;
    const u2Email = `d2g_u2_${ts}@example.com`;
    const pAEmail = `d2g_pA_${ts}@example.com`;
    const pBEmail = `d2g_pB_${ts}@example.com`;

    for (const [name, email, role] of [
      ['User1', u1Email, 'USER'],
      ['User2', u2Email, 'USER'],
      ['ProvA', pAEmail, 'PROVIDER'],
      ['ProvB', pBEmail, 'PROVIDER'],
    ]) {
      await req('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: pass, role }),
      });
    }

    const login = async (email) =>
      (
        await req('/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: pass }),
        })
      ).body.data;

    const u1 = await login(u1Email);
    const u2 = await login(u2Email);
    const pA = await login(pAEmail);
    const pB = await login(pBEmail);

    const cats = await req('/categories');
    const categoryId = cats.body.data[0].id;

    const createProd = async (token, title, stock) => {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('description', 'High quality pet product for testing.');
      fd.append('price', '100');
      fd.append('stock', String(stock));
      fd.append('categoryId', categoryId);
      fd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p.png');
      const r = await req('/provider/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      assert.equal(r.status, 201);
      return r.body.data.id;
    };

    const prodAId = await createProd(pA.accessToken, `GapA ${ts}`, 5);
    const prodBId = await createProd(pB.accessToken, `GapB ${ts}`, 5);

    // 3. Real checkout with 2 providers
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({ productId: prodAId, quantity: 2 }),
    });
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({ productId: prodBId, quantity: 1 }),
    });

    const chk = await req('/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({
        shippingName: 'Karim',
        shippingPhone: '01712345678',
        shippingAddress: 'House 5, Road 3',
        shippingCity: 'Chattogram',
      }),
    });
    assert.equal(chk.status, 201, `Expected 201 from /checkout, got ${chk.status}: ${JSON.stringify(chk.body)}`);
    assert.ok(chk.body.data.gatewayUrl.includes('sslcommerz.com'));
    assert.equal(chk.body.data.orders.length, 2);
    const tranId = chk.body.data.tranId;
    console.log('PASS 3: real POST /checkout -> 201, tranId:', tranId, 'gatewayUrl:', chk.body.data.gatewayUrl);

    const pAAfterChk = await req(`/products/${prodAId}`);
    assert.equal(pAAfterChk.body.data.stock, 3);
    console.log('PASS 3b: stock reserved (5 -> 3)');

    // 5. Fake val_id on /payments/success -> rejected, payment stays PENDING
    const fakeSuccess = await fetch(`${BASE}/payments/success`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: tranId, val_id: 'FAKE_VAL_ID_123' }).toString(),
      redirect: 'manual',
    });
    assert.ok(fakeSuccess.status >= 400);
    const payAfterFake = await req(`/payments/${tranId}`, {
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(payAfterFake.body.data.status, 'PENDING');
    console.log('PASS 5: fake val_id rejected, payment stays PENDING');

    // 4a. /payments/fail -> stock restored, orders CANCELLED, cart kept
    await fetch(`${BASE}/payments/fail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: tranId }).toString(),
      redirect: 'manual',
    });
    const pAAfterFail = await req(`/products/${prodAId}`);
    assert.equal(pAAfterFail.body.data.stock, 5);
    const cartAfterFail = await req('/cart', {
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(cartAfterFail.body.data.items.length, 2);
    console.log('PASS 4a: /payments/fail restored stock to 5 and kept cart');

    // 4b. Separate checkout -> /payments/cancel
    const chkCancel = await req('/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({
        shippingName: 'Karim',
        shippingPhone: '01712345678',
        shippingAddress: 'House 5, Road 3',
        shippingCity: 'Chattogram',
      }),
    });
    assert.equal(chkCancel.status, 201);
    await fetch(`${BASE}/payments/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ tran_id: chkCancel.body.data.tranId }).toString(),
      redirect: 'manual',
    });
    const pAAfterCancel = await req(`/products/${prodAId}`);
    assert.equal(pAAfterCancel.body.data.stock, 5);
    console.log('PASS 4b: /payments/cancel restored stock to 5');

    // 6. Overselling via REAL API
    const prodOneId = await createProd(pA.accessToken, `GapOne ${ts}`, 1);
    await req('/cart', { method: 'DELETE', headers: { Authorization: `Bearer ${u1.accessToken}` } });
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
      body: JSON.stringify({ productId: prodOneId, quantity: 1 }),
    });
    await req('/cart/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u2.accessToken}` },
      body: JSON.stringify({ productId: prodOneId, quantity: 1 }),
    });
    const [r1, r2] = await Promise.all([
      req('/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u1.accessToken}` },
        body: JSON.stringify({
          shippingName: 'U1',
          shippingPhone: '01711111111',
          shippingAddress: 'Addr 1',
          shippingCity: 'Dhaka',
        }),
      }),
      req('/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${u2.accessToken}` },
        body: JSON.stringify({
          shippingName: 'U2',
          shippingPhone: '01722222222',
          shippingAddress: 'Addr 2',
          shippingCity: 'Dhaka',
        }),
      }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.ok(statuses[0] === 201 && (statuses[1] === 400 || statuses[1] === 409), `Got ${statuses}`);
    console.log('PASS 6: real API overselling ->', statuses);

    // 7. User cancel (CONFIRMED), provider cancel, invalid transition 409, cleanupPendingOrders
    const prodCancelId = await createProd(pA.accessToken, `GapCancel ${ts}`, 3);
    const payC = await prisma.payment.create({
      data: {
        userId: u1.user.id,
        tranId: `TXN_C_${ts}`,
        totalAmount: 100,
        status: 'PAID',
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
      },
    });
    await prisma.product.update({ where: { id: prodCancelId }, data: { stock: 2 } });
    const ordU = await prisma.order.create({
      data: {
        orderNumber: `ORD-UC-${ts}`,
        paymentId: payC.id,
        userId: u1.user.id,
        providerId: pA.user.id,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
        subtotal: 100,
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
        items: { create: [{ productId: prodCancelId, title: `GapCancel ${ts}`, unitPrice: 100, quantity: 1 }] },
      },
    });
    const uCancelRes = await req(`/orders/${ordU.id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(uCancelRes.status, 200);
    const invTrans = await req(`/orders/${ordU.id}/receive`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${u1.accessToken}` },
    });
    assert.equal(invTrans.status, 409);
    console.log('PASS 7a: user cancel (CONFIRMED) & invalid transition -> 409');

    // Cleanup job test: 31 mins ago
    const oldPay = await prisma.payment.create({
      data: {
        userId: u1.user.id,
        tranId: `TXN_OLD_${ts}`,
        totalAmount: 100,
        status: 'PENDING',
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
      },
    });
    await prisma.product.update({ where: { id: prodCancelId }, data: { stock: 2 } });
    await prisma.order.create({
      data: {
        orderNumber: `ORD-OLD-${ts}`,
        paymentId: oldPay.id,
        userId: u1.user.id,
        providerId: pA.user.id,
        status: 'PENDING_PAYMENT',
        subtotal: 100,
        shippingName: 'U1',
        shippingPhone: '01711111111',
        shippingAddress: 'Addr 1',
        shippingCity: 'Dhaka',
        createdAt: new Date(Date.now() - 31 * 60 * 1000),
        items: { create: [{ productId: prodCancelId, title: `GapCancel ${ts}`, unitPrice: 100, quantity: 1 }] },
      },
    });
    const cleaned = await cleanupPendingOrders(30);
    assert.ok(cleaned >= 1);
    const pAfterClean = await req(`/products/${prodCancelId}`);
    assert.equal(pAfterClean.body.data.stock, 3);
    console.log('PASS 7b: cleanupPendingOrders(30) cancelled stale order and restored stock to 3');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
