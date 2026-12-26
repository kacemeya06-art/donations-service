jest.mock('../src/config/db', () => Object.assign(jest.fn(), { transaction: jest.fn() }));
jest.mock('../src/events/publisher');

const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');

const id = 'c2941317-ab2a-4248-9825-46b0ed1374de';
const user = { 'x-user-id': 'donor-1' };
let query;

beforeEach(() => {
  query = {
    where: jest.fn().mockReturnThis(),
    forUpdate: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockResolvedValue([{ id }]),
    returning: jest.fn().mockResolvedValue([{ id, status: 'pending' }]),
    first: jest.fn().mockResolvedValue({ id, isRecurring: false }),
    update: jest.fn().mockResolvedValue(1),
  };
  db.mockReturnValue(query);
  const trx = Object.assign(() => query, { raw: jest.fn() });
  db.transaction.mockImplementation((work) => work(trx));
});

const create = (body) => request(app).post('/donations').set(user).send(body);
const recur = (donationId = id) =>
  request(app).post(`/donations/${donationId}/recurring`).set(user).send({ frequency: 'monthly' });

test('health', async () => {
  await request(app).get('/health').expect(200);
});

test('creates a pending donation', async () => {
  const res = await create({ campaignId: 'camp-1', amount: 50 }).expect(201);
  expect(res.body.status).toBe('pending');
});

test('refuses bad amounts', async () => {
  await create({ campaignId: 'camp-1', amount: -5 }).expect(400);
});

test('refuses visitors who are not logged in', async () => {
  await request(app).get('/donations/me').expect(401);
});

test('lists my donations', async () => {
  const res = await request(app).get('/donations/me').set(user).expect(200);
  expect(res.body).toHaveLength(1);
});

test('makes a donation recurring', async () => {
  await recur().expect(201);
  await request(app).post(`/donations/${id}/recurring`).set(user).send({ frequency: 'weekly' }).expect(201);
});

test('handles recurring errors', async () => {
  await recur('abc').expect(400);
  query.first.mockResolvedValue(undefined);
  await recur().expect(404);
  query.first.mockResolvedValue({ id, isRecurring: true });
  await recur().expect(409);
});

test('refuses an unknown campaign', async () => {
  process.env.CAMPAIGNS_URL = 'http://campaigns';
  global.fetch = jest.fn().mockResolvedValue({ ok: false });
  await create({ campaignId: 'nope', amount: 10 }).expect(404);
  delete process.env.CAMPAIGNS_URL;
});

test('hides server errors', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  query.orderBy.mockRejectedValue(new Error('boom'));
  const res = await request(app).get('/donations/me').set(user).expect(500);
  expect(res.body.error).toBe('Server error');
});