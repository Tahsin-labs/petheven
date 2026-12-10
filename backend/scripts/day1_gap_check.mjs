import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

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
  const ts = Date.now();
  const pass = 'Pass1234';

  // Setup: register user, provider1, provider2
  const userEmail = `gap_u_${ts}@example.com`;
  const prov1Email = `gap_p1_${ts}@example.com`;
  const prov2Email = `gap_p2_${ts}@example.com`;

  await req('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Gap User', email: userEmail, password: pass, role: 'USER' }),
  });
  await req('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Gap Prov1', email: prov1Email, password: pass, role: 'PROVIDER', businessName: 'Shop1' }),
  });
  await req('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Gap Prov2', email: prov2Email, password: pass, role: 'PROVIDER', businessName: 'Shop2' }),
  });

  const lUser = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: userEmail, password: pass }),
  });
  const userToken = lUser.body.data.accessToken;
  const userId = lUser.body.data.user.id;

  const lProv1 = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: prov1Email, password: pass }),
  });
  const prov1Token = lProv1.body.data.accessToken;
  const prov1Id = lProv1.body.data.user.id;

  const lProv2 = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: prov2Email, password: pass }),
  });
  const prov2Token = lProv2.body.data.accessToken;

  const cats = await req('/categories');
  const categoryId = cats.body.data[0].id;

  // 1. Avatar upload tests
  const fd1 = new FormData();
  fd1.append('avatar', new Blob([PNG_1X1], { type: 'image/png' }), 'a1.png');
  const av1 = await req('/users/me/avatar', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${userToken}` },
    body: fd1,
  });
  assert.equal(av1.status, 200);
  assert.ok(av1.body.data.avatarUrl.includes('res.cloudinary.com'));
  console.log('PASS 1a: avatar upload -> Cloudinary URL');

  const fd2 = new FormData();
  fd2.append('avatar', new Blob([PNG_1X1], { type: 'image/png' }), 'a2.png');
  const av2 = await req('/users/me/avatar', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${userToken}` },
    body: fd2,
  });
  assert.equal(av2.status, 200);
  assert.notEqual(av2.body.data.avatarUrl, av1.body.data.avatarUrl);
  console.log('PASS 1b: second avatar upload replaces old one');

  const fdTxt = new FormData();
  fdTxt.append('avatar', new Blob(['hello'], { type: 'text/plain' }), 'bad.txt');
  const avTxt = await req('/users/me/avatar', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${userToken}` },
    body: fdTxt,
  });
  assert.equal(avTxt.status, 400);
  console.log('PASS 1c: .txt avatar rejected (400)');

  const bigBuf = Buffer.alloc(2.5 * 1024 * 1024, 0);
  const fdBig = new FormData();
  fdBig.append('avatar', new Blob([bigBuf], { type: 'image/png' }), 'big.png');
  const avBig = await req('/users/me/avatar', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${userToken}` },
    body: fdBig,
  });
  assert.equal(avBig.status, 400);
  console.log('PASS 1d: >2MB avatar rejected (400)');

  // 2. Provider create product with 2 images, 0 images, 6 images, invalid categoryId
  const pFd = new FormData();
  pFd.append('title', `Pet Toy ${ts}`);
  pFd.append('description', 'A great durable pet toy for dogs and cats.');
  pFd.append('price', '450.50');
  pFd.append('stock', '10');
  pFd.append('categoryId', categoryId);
  pFd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p1.png');
  pFd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p2.png');
  const pCreate = await req('/provider/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${prov1Token}` },
    body: pFd,
  });
  assert.equal(pCreate.status, 201);
  assert.equal(pCreate.body.data.images.length, 2);
  assert.ok(pCreate.body.data.images[0].url.includes('res.cloudinary.com'));
  const productId = pCreate.body.data.id;
  const firstPublicId = pCreate.body.data.images[0].publicId;
  console.log('PASS 2a: POST /provider/products with 2 Cloudinary images -> 201');

  const pFd0 = new FormData();
  pFd0.append('title', 'No Image Product');
  pFd0.append('description', 'Description at least 10 chars');
  pFd0.append('price', '100');
  pFd0.append('stock', '5');
  pFd0.append('categoryId', categoryId);
  const pCreate0 = await req('/provider/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${prov1Token}` },
    body: pFd0,
  });
  assert.equal(pCreate0.status, 400);
  console.log('PASS 2b: 0 images rejected -> 400');

  const pFd6 = new FormData();
  pFd6.append('title', 'Six Image Product');
  pFd6.append('description', 'Description at least 10 chars');
  pFd6.append('price', '100');
  pFd6.append('stock', '5');
  pFd6.append('categoryId', categoryId);
  for (let i = 0; i < 6; i++) {
    pFd6.append('images', new Blob([PNG_1X1], { type: 'image/png' }), `i${i}.png`);
  }
  const pCreate6 = await req('/provider/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${prov1Token}` },
    body: pFd6,
  });
  assert.equal(pCreate6.status, 400);
  console.log('PASS 2c: 6 images rejected -> 400');

  const pFdBadCat = new FormData();
  pFdBadCat.append('title', 'Bad Cat Product');
  pFdBadCat.append('description', 'Description at least 10 chars');
  pFdBadCat.append('price', '100');
  pFdBadCat.append('stock', '5');
  pFdBadCat.append('categoryId', '00000000-0000-0000-0000-000000000000');
  pFdBadCat.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p1.png');
  const pCreateBadCat = await req('/provider/products', {
    method: 'POST',
    headers: { Authorization: `Bearer ${prov1Token}` },
    body: pFdBadCat,
  });
  assert.ok(pCreateBadCat.status === 404 || pCreateBadCat.status === 400);
  console.log('PASS 2d: invalid categoryId rejected ->', pCreateBadCat.status);

  // 3. PATCH /provider/products/:id (price/stock + add 1 + remove 1)
  const uFd = new FormData();
  uFd.append('price', '500');
  uFd.append('stock', '15');
  uFd.append('removeImageIds', JSON.stringify([firstPublicId]));
  uFd.append('images', new Blob([PNG_1X1], { type: 'image/png' }), 'p3.png');
  const pUpdate = await req(`/provider/products/${productId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${prov1Token}` },
    body: uFd,
  });
  assert.equal(pUpdate.status, 200);
  assert.equal(pUpdate.body.data.images.length, 2);
  assert.ok(!pUpdate.body.data.images.some((i) => i.publicId === firstPublicId));
  console.log('PASS 3: PATCH /provider/products/:id updated price/stock & swapped image');

  // 4. Second provider tries PATCH and DELETE -> 404
  const p2Patch = await req(`/provider/products/${productId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${prov2Token}` },
    body: new FormData(),
  });
  assert.equal(p2Patch.status, 404);
  const p2Del = await req(`/provider/products/${productId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${prov2Token}` },
  });
  assert.equal(p2Del.status, 404);
  console.log('PASS 4: second provider PATCH/DELETE -> 404');

  // 6. Public list search, filters, sort, pagination & GET /products/:id (before soft delete)
  const pubList = await req(
    `/products?search=${encodeURIComponent(`Pet Toy ${ts}`)}&categoryId=${categoryId}&providerId=${prov1Id}&minPrice=400&maxPrice=600&sortBy=price&order=asc&page=1&limit=5`
  );
  assert.equal(pubList.status, 200);
  assert.equal(pubList.body.data.length, 1);
  assert.ok(pubList.body.meta && pubList.body.meta.total === 1);
  console.log('PASS 6a: public list search/filters/sort/pagination');

  const pubDetail = await req(`/products/${productId}`);
  assert.equal(pubDetail.status, 200);
  assert.ok(pubDetail.body.data.category && pubDetail.body.data.provider);
  assert.ok('avgRating' in pubDetail.body.data && 'ratingCount' in pubDetail.body.data);
  console.log('PASS 6b: GET /products/:id returns category, provider, rating fields');

  // 5. Soft delete
  const pDel = await req(`/provider/products/${productId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${prov1Token}` },
  });
  assert.equal(pDel.status, 200);
  const pubAfterDel = await req(`/products/${productId}`);
  assert.equal(pubAfterDel.status, 404);
  console.log('PASS 5: soft delete removes product from public GET /products/:id (404)');

  // 7. Blocked user
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  await prisma.user.update({ where: { id: userId }, data: { isBlocked: true } });
  await prisma.$disconnect();
  await pool.end();

  const blockedLogin = await req('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: userEmail, password: pass }),
  });
  assert.equal(blockedLogin.status, 403);
  const blockedMe = await req('/users/me', {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(blockedMe.status, 403);
  console.log('PASS 7: blocked user gets 403 on login and on /users/me');

  // 8. Rate limiter on /auth/login
  let got429 = false;
  for (let i = 0; i < 35; i++) {
    const r = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'wrong' }),
    });
    if (r.status === 429) {
      got429 = true;
      break;
    }
  }
  assert.ok(got429, 'Expected 429 from rate limiter');
  console.log('PASS 8: rate limiter blocks abuse on /auth/login (429)');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
