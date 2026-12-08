// Route tests for link reorder, link move and board order, run against an in-memory stand-in for Prisma.
// Run: npm test (from server/)
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../app.js';

// Only the Prisma calls these routes make. Each $transaction works on a copy and is kept only if it finishes,
// so a test can see that a refused request changed nothing.
function fakePrisma(seed) {
  let state = structuredClone(seed);
  const matches = (row, where = {}) => Object.entries(where).every(([key, value]) => row[key] === value);
  // read() returns the rows to work on: the saved state, or a transaction's draft.
  const client = (read) => ({
    board: {
      findUnique: async ({ where, select }) => {
        const board = read().boards.find((row) => row.id === where.id);
        if (!board) return null;
        const userUid = select?.members?.where?.userUid;
        return { ...board, members: read().members.filter((m) => m.boardId === board.id && (!userUid || m.userUid === userUid)) };
      },
      findMany: async ({ where }) => read().boards.filter((row) => matches(row, where)),
      update: async ({ where, data }) => Object.assign(read().boards.find((row) => row.id === where.id), data),
    },
    link: {
      findFirst: async ({ where }) => read().links.find((row) => matches(row, where)) || null,
      findMany: async ({ where }) => read().links.filter((row) => matches(row, where)),
      update: async ({ where, data }) => Object.assign(read().links.find((row) => row.id === where.id), data),
    },
  });
  return {
    ...client(() => state),
    $transaction: async (fn) => {
      const draft = structuredClone(state);
      const result = await fn(client(() => draft));
      state = draft;
      return result;
    },
    get state() { return state; },
  };
}

const SEED = {
  boards: [
    { id: 'a1', ownerUid: 'alice', sortOrder: 0 },
    { id: 'a2', ownerUid: 'alice', sortOrder: 1 },
    { id: 'a3', ownerUid: 'alice', sortOrder: 2 },
    { id: 'b1', ownerUid: 'bob', sortOrder: 0 }, // alice is a member
    { id: 'b2', ownerUid: 'bob', sortOrder: 1 }, // private to bob
  ],
  members: [{ boardId: 'b1', userUid: 'alice' }],
  links: [
    { id: 'l1', boardId: 'a1', position: 0 },
    { id: 'l2', boardId: 'a1', position: 1 },
    { id: 'l3', boardId: 'a2', position: 0 },
    { id: 'l4', boardId: 'b2', position: 0 },
  ],
};

let prisma;
let app;
beforeEach(async () => {
  prisma = fakePrisma(SEED);
  // A Proxy so a test can swap in different seed data after the app is built.
  app = await buildApp({
    prisma: new Proxy({}, { get: (_target, key) => prisma[key] }),
    verifyIdToken: async (token) => {
      if (token === 'bad') throw new Error('invalid token');
      return { uid: token, email: `${token}@example.test` };
    },
    logger: false,
  });
});

const call = (method, url, uid, payload) => app.inject({
  method,
  url,
  payload,
  headers: uid ? { authorization: `Bearer ${uid}` } : {},
});

const linkIds = (boardId) => prisma.state.links
  .filter((link) => link.boardId === boardId)
  .sort((a, b) => a.position - b.position)
  .map((link) => link.id);

// --- reorder links within a board ---

test('reorders links within a board', async () => {
  const response = await call('PUT', '/api/boards/a1/links/order', 'alice', { ids: ['l2', 'l1'] });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(linkIds('a1'), ['l2', 'l1']);
});

test('refuses a link order that does not match the board', async () => {
  const response = await call('PUT', '/api/boards/a1/links/order', 'alice', { ids: ['l1'] });
  assert.equal(response.statusCode, 409);
  assert.deepEqual(linkIds('a1'), ['l1', 'l2']);
});

test('cannot reorder links on a board the user cannot edit', async () => {
  const response = await call('PUT', '/api/boards/b2/links/order', 'alice', { ids: ['l4'] });
  assert.equal(response.statusCode, 404);
});

// --- move a link to another board ---

test('moves a link to another board at the given position', async () => {
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'a2', ids: ['l1', 'l3'] });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(linkIds('a1'), ['l2']);
  assert.deepEqual(linkIds('a2'), ['l1', 'l3']);
});

test('a collaborator can move a link onto a shared board', async () => {
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'b1', ids: ['l1'] });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(linkIds('b1'), ['l1']);
});

test('cannot move a link onto a board the user cannot edit', async () => {
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'b2', ids: ['l1', 'l4'] });
  assert.equal(response.statusCode, 404);
  assert.deepEqual(linkIds('a1'), ['l1', 'l2']);
});

test('cannot move a link out of a board the user cannot edit', async () => {
  const response = await call('POST', '/api/boards/b2/links/l4/move', 'alice', { toBoardId: 'a1', ids: ['l1', 'l2', 'l4'] });
  assert.equal(response.statusCode, 404);
  assert.deepEqual(linkIds('b2'), ['l4']);
});

test('refuses to move a link that is not on the source board', async () => {
  const response = await call('POST', '/api/boards/a1/links/l3/move', 'alice', { toBoardId: 'a3', ids: ['l3'] });
  assert.equal(response.statusCode, 409);
  assert.deepEqual(linkIds('a2'), ['l3']);
});

test('refuses a move whose order does not match the target board', async () => {
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'a2', ids: ['l1'] });
  assert.equal(response.statusCode, 409);
  assert.deepEqual(linkIds('a1'), ['l1', 'l2']);
  assert.deepEqual(linkIds('a2'), ['l3']);
});

test('refuses to move a link onto a full board', async () => {
  const full = Array.from({ length: 200 }, (_, position) => ({ id: `f${position}`, boardId: 'a3', position }));
  prisma = fakePrisma({ ...SEED, links: [...SEED.links, ...full] });
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'a3', ids: [...full.map((link) => link.id), 'l1'] });
  assert.equal(response.statusCode, 400);
  assert.match(response.json().error, /at most 200 links/);
  assert.deepEqual(linkIds('a1'), ['l1', 'l2']);
});

test('refuses a move within the same board', async () => {
  const response = await call('POST', '/api/boards/a1/links/l1/move', 'alice', { toBoardId: 'a1', ids: ['l2', 'l1'] });
  assert.equal(response.statusCode, 400);
});

// --- board order ---

const sortOrders = (uid) => Object.fromEntries(prisma.state.boards.filter((b) => b.ownerUid === uid).map((b) => [b.id, b.sortOrder]));

test('saves the order of all the user’s boards at once', async () => {
  const response = await call('PUT', '/api/boards/order', 'alice', { ids: ['a3', 'a1', 'a2'] });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(sortOrders('alice'), { a1: 1, a2: 2, a3: 0 });
});

test('refuses a board order that leaves a board out', async () => {
  const response = await call('PUT', '/api/boards/order', 'alice', { ids: ['a2', 'a1'] });
  assert.equal(response.statusCode, 409);
  assert.deepEqual(sortOrders('alice'), { a1: 0, a2: 1, a3: 2 });
});

test('refuses a board order that includes someone else’s board', async () => {
  const response = await call('PUT', '/api/boards/order', 'alice', { ids: ['a1', 'a2', 'b1'] });
  assert.equal(response.statusCode, 409);
  assert.deepEqual(sortOrders('bob'), { b1: 0, b2: 1 });
});

test('rejects a malformed board order', async () => {
  const response = await call('PUT', '/api/boards/order', 'alice', { ids: 'a1' });
  assert.equal(response.statusCode, 400);
});

// --- sign-in ---

test('requires a valid sign-in token', async () => {
  assert.equal((await call('PUT', '/api/boards/order', null, { ids: [] })).statusCode, 401);
  assert.equal((await call('PUT', '/api/boards/order', 'bad', { ids: [] })).statusCode, 401);
});
