// End-to-end API tests. Needs a running MongoDB. Uses a throwaway database whose name must end in "_test".
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User'), Department = require('../models/Department'), Category = require('../models/Category'), Complaint = require('../models/Complaint');

const URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/nagarsetu_flow_test';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
let dept, cat, admin, officer, citizen, citizen2;
const A = { admin: null, officer: null, citizen: null, citizen2: null };
const complaint = (agent, over = {}) => {
  const r = agent.post('/api/complaints').field('title', over.title || 'Large pothole near main road').field('description', 'A deep pothole is causing accidents.')
    .field('categoryId', String(cat._id)).field('state', 'Gujarat').field('city', 'Rajkot').field('area', 'Kalawad Road').field('latitude', '22.29').field('longitude', '70.76');
  return over.noImage ? r : r.attach('images', over.file || PNG, { filename: over.name || 'p.png', contentType: 'image/png' });
};
const login = async (email, password) => { const a = request.agent(app); const r = await a.post('/api/auth/login').send({ email, password }); expect(r.status).toBe(200); return a; };

beforeAll(async () => {
  if (!/_test$/.test(new URL(URI).pathname.slice(1))) throw new Error('Refusing to run: test database name must end with _test');
  await connectDB(URI); await mongoose.connection.dropDatabase();
  const h = await bcrypt.hash('Passw0rd!', 4);
  dept = await Department.create({ name: 'Roads', departmentCode: 'ROADS' });
  cat = await Category.create({ name: 'Potholes', departmentId: dept._id, defaultPriority: 'High', subcategories: ['Large pothole'] });
  admin = await User.create({ fullName: 'Admin', email: 'admin@t.in', passwordHash: h, role: 'admin' });
  officer = await User.create({ fullName: 'Officer', email: 'officer@t.in', passwordHash: h, role: 'officer', departmentId: dept._id });
  citizen = await User.create({ fullName: 'Citizen One', email: 'c1@t.in', passwordHash: h, role: 'citizen', phone: '9876543210' });
  citizen2 = await User.create({ fullName: 'Citizen Two', email: 'c2@t.in', passwordHash: h, role: 'citizen' });
  A.admin = await login('admin@t.in', 'Passw0rd!'); A.officer = await login('officer@t.in', 'Passw0rd!');
  A.citizen = await login('c1@t.in', 'Passw0rd!'); A.citizen2 = await login('c2@t.in', 'Passw0rd!');
});
afterAll(async () => {
  for (const c of await Complaint.find()) [...c.images, ...c.resolutionImages].forEach(i => fs.unlink(path.join(__dirname, '..', i), () => {}));
  await mongoose.connection.dropDatabase(); await mongoose.disconnect();
});

describe('access control', () => {
  test('no login gives 401', async () => { expect((await request(app).get('/api/admin/dashboard')).status).toBe(401); });
  test('citizen and officer cannot use admin API', async () => {
    expect((await A.citizen.get('/api/admin/dashboard')).status).toBe(403);
    expect((await A.officer.get('/api/admin/users')).status).toBe(403);
  });
  test('citizen cannot use officer API; officer cannot submit complaints', async () => {
    expect((await A.citizen.get('/api/officer/dashboard')).status).toBe(403);
    expect((await complaint(A.officer)).status).toBe(403);
  });
  test('wrong password is rejected', async () => { expect((await request(app).post('/api/auth/login').send({ email: 'admin@t.in', password: 'nope' })).status).toBe(401); });
  test('suspended accounts cannot log in', async () => {
    await User.updateOne({ _id: citizen2._id }, { isActive: false });
    expect((await request(app).post('/api/auth/login').send({ email: 'c2@t.in', password: 'Passw0rd!' })).status).toBe(403);
    await User.updateOne({ _id: citizen2._id }, { isActive: true });
  });
});

describe('complaint lifecycle', () => {
  let c1, c2;
  test('citizen submits a complaint: ID format, auto department, priority, deadline', async () => {
    const r = await complaint(A.citizen); expect(r.status).toBe(201);
    c1 = r.body.data; expect(c1.complaintId).toMatch(/^NS-\d{4}-\d{6}$/);
    const doc = await Complaint.findById(c1._id);
    expect(String(doc.departmentId)).toBe(String(dept._id)); expect(doc.status).toBe('Submitted'); expect(doc.priority).toBe('High');
    expect(doc.deadline.getTime()).toBeGreaterThan(Date.now()); expect(doc.images).toHaveLength(1);
  });
  test('second complaint gets the next ID', async () => {
    c2 = (await complaint(A.citizen, { title: 'Second complaint here' })).body.data;
    expect(Number(c2.complaintId.slice(-6))).toBe(Number(c1.complaintId.slice(-6)) + 1);
  });
  test('validation: missing title, bad image type', async () => {
    expect((await A.citizen.post('/api/complaints').field('description', 'x'.repeat(20)).field('categoryId', String(cat._id)).field('state', 'G').field('city', 'Rajkot').field('area', 'Area')).status).toBe(400);
    expect((await complaint(A.citizen, { file: Buffer.from('not an image'), name: 'fake.png' })).status).toBe(400);
  });
  test('admins are notified of new complaints and the citizen gets a confirmation', async () => {
    expect((await A.admin.get('/api/notifications')).body.unreadCount).toBeGreaterThanOrEqual(2);
    expect((await A.citizen.get('/api/notifications')).body.data.some(n => /submitted/i.test(n.title))).toBe(true);
  });
  test('public tracking hides personal data', async () => {
    const r = await request(app).get(`/api/complaints/track/${c1.complaintId}`); expect(r.status).toBe(200);
    expect(r.body.data.timeline).toHaveLength(1); const s = JSON.stringify(r.body);
    expect(s).not.toContain('c1@t.in'); expect(s).not.toContain('9876543210'); expect(s).not.toContain('Citizen One');
    expect((await request(app).get('/api/complaints/track/NS-1999-000000')).status).toBe(404);
  });
  test('another citizen cannot open it', async () => { expect((await A.citizen2.get(`/api/complaints/${c1._id}`)).status).toBe(403); });
  test('officer cannot act before assignment; admin assigns; officer is notified', async () => {
    expect((await A.officer.put(`/api/officer/complaints/${c1._id}/accept`)).status).toBe(403);
    const r = await A.admin.put(`/api/admin/complaints/${c1._id}/assign`).send({ officerId: String(officer._id) });
    expect(r.status).toBe(200); expect(r.body.data.status).toBe('Assigned');
    expect((await A.officer.get('/api/notifications')).body.data.some(n => /assignment/i.test(n.title))).toBe(true);
  });
  test('officer accepts, cannot resolve without evidence, then resolves', async () => {
    expect((await A.officer.put(`/api/officer/complaints/${c1._id}/accept`)).status).toBe(200);
    expect((await A.officer.post(`/api/officer/complaints/${c1._id}/resolve`).field('resolutionDescription', 'Filled the pothole with asphalt.')).status).toBe(400);
    const r = await A.officer.post(`/api/officer/complaints/${c1._id}/resolve`).field('resolutionDescription', 'Filled the pothole with asphalt.').attach('images', PNG, { filename: 'after.png', contentType: 'image/png' });
    expect(r.status).toBe(200); expect(r.body.data.status).toBe('Resolved');
  });
  test('history keeps every status change in order', async () => {
    const h = (await A.admin.get(`/api/complaints/${c1._id}/history`)).body.data;
    expect(h.map(x => x.newStatus)).toEqual(['Submitted', 'Assigned', 'In Progress', 'Resolved']);
  });
  test('invalid transitions are refused', async () => {
    expect((await A.admin.put(`/api/admin/complaints/${c1._id}/status`).send({ status: 'Rejected', remarks: 'trying' })).status).toBe(400);
  });
  test('citizen rates the resolved complaint once; unresolved ones cannot be rated', async () => {
    expect((await A.citizen.post('/api/feedback').send({ complaintId: c1._id, rating: 5, comment: 'Great' })).status).toBe(201);
    expect((await A.citizen.post('/api/feedback').send({ complaintId: c1._id, rating: 4 })).status).toBe(409);
    expect((await A.citizen.post('/api/feedback').send({ complaintId: c2._id, rating: 4 })).status).toBe(400);
    expect((await A.citizen2.post('/api/feedback').send({ complaintId: c1._id, rating: 4 })).status).toBe(403);
  });
  test('citizen can reopen a resolved complaint', async () => {
    const r = await A.citizen.post(`/api/complaints/${c1._id}/reopen`).send({ reason: 'The hole has reopened' }); expect(r.status).toBe(200);
    expect(r.body.data.status).toBe('Reopened');
  });
  test('comments: internal remarks are hidden from citizens', async () => {
    await A.admin.post(`/api/complaints/${c2._id}/comments`).send({ message: 'internal note', visibility: 'internal' });
    await A.citizen.post(`/api/complaints/${c2._id}/comments`).send({ message: 'public note' });
    const forCitizen = (await A.citizen.get(`/api/complaints/${c2._id}`)).body.data.comments.map(c => c.message);
    expect(forCitizen).toEqual(['public note']);
  });
  test('admin dashboard numbers come from the database', async () => {
    const t = (await A.admin.get('/api/admin/dashboard')).body.data.totals;
    expect(t.complaints).toBe(2); expect(t.officers).toBe(1); expect(t.citizens).toBe(2); expect(t.departments).toBe(1);
  });
  test('search and filters', async () => {
    expect((await A.admin.get(`/api/admin/complaints?q=${c2.complaintId}`)).body.data).toHaveLength(1);
    expect((await A.admin.get('/api/admin/complaints?status=Reopened')).body.data).toHaveLength(1);
    expect((await A.admin.get('/api/admin/complaints?priority=Low')).body.data).toHaveLength(0);
    expect((await A.citizen2.get('/api/citizens/complaints')).body.data).toHaveLength(0);
  });
  test('CSV export', async () => {
    const r = await A.admin.get('/api/admin/reports?type=all&format=csv'); expect(r.status).toBe(200);
    expect(r.headers['content-type']).toMatch(/text\/csv/); expect(r.text).toContain('Complaint ID'); expect(r.text).toContain(c1.complaintId);
  });
  test('contact form is stored and visible to admins only', async () => {
    expect((await request(app).post('/api/contact').send({ name: 'Visitor', email: 'v@x.in', subject: 'Hello', message: 'This is a test message' })).status).toBe(201);
    expect((await A.admin.get('/api/admin/contact-messages')).body.data).toHaveLength(1);
    expect((await A.citizen.get('/api/admin/contact-messages')).status).toBe(403);
  });
});
