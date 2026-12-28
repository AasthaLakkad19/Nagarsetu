// Requires a running MongoDB at MONGO_URI_TEST (default mongodb://127.0.0.1:27017/nagarsetu_test).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.CLIENT_URL = 'http://localhost:5173';
jest.mock('../utils/mailer', () => ({ sendMail: jest.fn().mockResolvedValue({ sent: true }) }));
const request = require('supertest');
const mongoose = require('mongoose');
const { sendMail } = require('../utils/mailer');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');

beforeAll(() => connectDB(process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/nagarsetu_test'));
afterAll(async () => { await User.deleteMany({}); await mongoose.disconnect(); });
const tokenFrom = (call) => new URL(call[0].text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');

test('register requires email verification before login', async () => {
  const body = { fullName: 'Test User', email: 't@x.in', phone: '9876543210', password: 'Passw0rdX', city: 'Rajkot' };
  expect((await request(app).post('/api/auth/register').send(body)).status).toBe(201);
  expect((await request(app).post('/api/auth/register').send(body)).status).toBe(409);
  expect(sendMail).toHaveBeenCalledTimes(1);
  const blocked = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password });
  expect(blocked.status).toBe(403); expect(blocked.body.code).toBe('EMAIL_NOT_VERIFIED');
  expect((await request(app).post('/api/auth/verify-email').send({ token: 'x'.repeat(64) })).status).toBe(400);
  const token = tokenFrom(sendMail.mock.calls[0]);
  expect((await request(app).post('/api/auth/verify-email').send({ token })).status).toBe(200);
  expect((await request(app).post('/api/auth/verify-email').send({ token })).status).toBe(400); // single use
  const login = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password });
  expect(login.status).toBe(200);
  expect((await request(app).get('/api/auth/me')).status).toBe(401);
  const me = await request(app).get('/api/auth/me').set('Cookie', login.headers['set-cookie']);
  expect(me.body.data.role).toBe('citizen');
});
test('resend is generic and rate limited per account', async () => {
  await request(app).post('/api/auth/register').send({ fullName: 'Second', email: 's@x.in', phone: '9876543212', password: 'Passw0rdX', city: 'Rajkot' });
  const before = sendMail.mock.calls.length;
  expect((await request(app).post('/api/auth/resend-verification').send({ email: 's@x.in' })).status).toBe(200);
  expect((await request(app).post('/api/auth/resend-verification').send({ email: 'nobody@x.in' })).status).toBe(200);
  expect(sendMail.mock.calls.length).toBe(before); // second send within a minute is skipped; unknown email sends nothing
});
test('role cannot be escalated at registration', async () => {
  await request(app).post('/api/auth/register').send({ fullName: 'Evil', email: 'e@x.in', phone: '9876543211', password: 'Passw0rdX', city: 'Rajkot', role: 'admin' });
  expect((await User.findOne({ email: 'e@x.in' })).role).toBe('citizen');
});
