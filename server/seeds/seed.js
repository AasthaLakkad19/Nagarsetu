require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User'), Department = require('../models/Department'), Category = require('../models/Category');
const Complaint = require('../models/Complaint'), History = require('../models/ComplaintHistory');
const Notification = require('../models/Notification'), Feedback = require('../models/Feedback'), Log = require('../models/ActivityLog');

const DEPTS = [
  ['Roads and Infrastructure', 'ROADS'], ['Water Supply', 'WATER'], ['Sanitation and Waste Management', 'SANIT'],
  ['Drainage and Sewage', 'DRAIN'], ['Electricity and Streetlights', 'ELEC'], ['Public Health', 'HEALTH'],
  ['Parks and Public Spaces', 'PARKS'], ['Traffic Management', 'TRAFFIC'], ['Animal Control', 'ANIMAL'],
  ['General Municipal Services', 'GENERAL']];
// [name, dept code, default priority, subcategories]
const CATS = [
  ['Potholes', 'ROADS', 'High', ['Large pothole', 'Damaged footpath']], ['Road Damage', 'ROADS', 'Medium', ['Broken divider', 'Cracks']],
  ['Water Leakage', 'WATER', 'High', ['Pipeline leak']], ['Water Supply Interruption', 'WATER', 'High', ['No supply', 'Low pressure']],
  ['Garbage Accumulation', 'SANIT', 'Medium', ['Overflowing dustbin', 'Illegal dumping']], ['Public Toilets', 'SANIT', 'Medium', ['Unclean toilet']],
  ['Blocked Drainage', 'DRAIN', 'High', ['Choked drain']], ['Sewage Overflow', 'DRAIN', 'Critical', ['Manhole overflow']],
  ['Streetlight Failure', 'ELEC', 'Medium', ['Light not working', 'Flickering']], ['Mosquito / Hygiene', 'HEALTH', 'Medium', ['Stagnant water']],
  ['Park Maintenance', 'PARKS', 'Low', ['Broken equipment', 'Overgrown plants']], ['Traffic Signal Problem', 'TRAFFIC', 'High', ['Damaged signal']],
  ['Stray Animals', 'ANIMAL', 'Medium', ['Stray dogs', 'Cattle on road']], ['Encroachment', 'GENERAL', 'Low', ['Footpath encroachment']],
  ['Other', 'GENERAL', 'Low', ['Other']]];
const AREAS = [['Kalawad Road', 22.2900, 70.7600], ['Raiya Road', 22.2850, 70.7850], ['University Road', 22.2800, 70.7500],
  ['Gondal Road', 22.2700, 70.7900], ['Yagnik Road', 22.3010, 70.7870], ['Race Course', 22.3000, 70.7840]];
// [title, category, area index, description]
const TPL = [
  ['Large pothole near Kalawad Road', 'Potholes', 0, 'A deep pothole has formed on the main carriageway and two-wheelers are at risk, especially at night.'],
  ['Streetlight not working in Raiya Road', 'Streetlight Failure', 1, 'Three consecutive streetlights have been off for over a week, making the stretch unsafe after dark.'],
  ['Garbage accumulation near residential area', 'Garbage Accumulation', 3, 'Garbage has not been collected for several days and is attracting stray animals and flies.'],
  ['Water leakage near University Road', 'Water Leakage', 2, 'A main pipeline is leaking continuously and water is flooding the roadside.'],
  ['Blocked drainage near Gondal Road', 'Blocked Drainage', 3, 'The drain is choked and dirty water spills onto the road after even light rain.'],
  ['Damaged footpath near Yagnik Road', 'Potholes', 4, 'Footpath slabs are broken, making it difficult for senior citizens to walk.'],
  ['Public park maintenance required', 'Park Maintenance', 5, 'Swings are broken and the grass is overgrown in the children\'s play area.'],
  ['Overflowing public dustbin', 'Garbage Accumulation', 5, 'The public dustbin near the market overflows daily and waste spreads onto the street.'],
  ['Water supply interruption', 'Water Supply Interruption', 1, 'No water supply has been received in our lane for two days.'],
  ['Damaged traffic signal', 'Traffic Signal Problem', 4, 'The signal at the junction is stuck on red for one side, causing long jams.']];
const STATUS_CYCLE = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Resolved', 'Rejected', 'On Hold', 'Reopened', 'In Progress'];
const OFFICER_NAMES = ['Rakesh Solanki', 'Meena Vora', 'Harsh Trivedi', 'Pooja Dave', 'Nilesh Chauhan', 'Kavita Joshi', 'Imran Sheikh', 'Bhavna Rathod'];
const CITIZEN_NAMES = ['Aarav Mehta', 'Riya Patel', 'Dhruv Shah', 'Nisha Parmar', 'Kunal Desai'];
const day = 86400000;

(async () => {
  await connectDB();
  const hash = {};
  const mkUser = async (email, data, pw) => {
    hash[pw] = hash[pw] || await bcrypt.hash(pw, 12);
    return User.findOneAndUpdate({ email }, { $set: { ...data, email, emailVerified: true }, $setOnInsert: { passwordHash: hash[pw] } }, { upsert: true, new: true });
  };
  const depts = {};
  for (const [name, code] of DEPTS)
    depts[code] = await Department.findOneAndUpdate({ departmentCode: code }, { name, departmentCode: code, description: `${name} department of Rajkot Municipal Corporation (demo)`, contactEmail: `${code.toLowerCase()}@nagsetu.demo`, contactPhone: '0281-2000000' }, { upsert: true, new: true });
  const cats = {};
  for (const [name, code, priority, subs] of CATS) {
    cats[name] = await Category.findOneAndUpdate({ name }, { name, departmentId: depts[code]._id, defaultPriority: priority, subcategories: subs, description: name }, { upsert: true, new: true });
  }
  for (const code of Object.keys(depts)) await Department.updateOne({ _id: depts[code]._id }, { categories: Object.values(cats).filter(c => String(c.departmentId) === String(depts[code]._id)).map(c => c._id) });

  const admin = await mkUser('admin@nagsetu.demo', { fullName: 'Admin NagarSetu', role: 'admin', phone: '9000000001', city: 'Rajkot' }, 'Admin@123');
  const citizens = [];
  for (let i = 0; i < 5; i++)
    citizens.push(await mkUser(i === 0 ? 'citizen@nagsetu.demo' : `citizen${i + 1}@nagsetu.demo`, { fullName: CITIZEN_NAMES[i], role: 'citizen', phone: `98250000${10 + i}`, city: 'Rajkot', area: AREAS[i][0] }, 'Citizen@123'));
  const deptCodes = Object.keys(depts);
  const officers = [];
  for (let i = 0; i < 8; i++)
    officers.push(await mkUser(i === 0 ? 'officer@nagsetu.demo' : `officer${i + 1}@nagsetu.demo`, { fullName: OFFICER_NAMES[i], role: 'officer', phone: `97250000${10 + i}`, city: 'Rajkot', departmentId: depts[deptCodes[i]]._id }, 'Officer@123'));

  const now = Date.now();
  const complaints = [];
  for (let n = 0; n < 30; n++) {
    const [title, catName, ai, desc] = TPL[n % 10];
    const cat = cats[catName], [area, lat, lng] = AREAS[ai];
    const status = STATUS_CYCLE[n % 10], submittedAt = new Date(now - (60 - n * 2) * day);
    const deptId = cat.departmentId;
    const officer = ['Submitted', 'Under Review'].includes(status) ? undefined : officers.find(o => String(o.departmentId) === String(deptId)) || officers[0];
    const hours = { Low: 240, Medium: 120, High: 72, Critical: 24 }[cat.defaultPriority];
    const resolved = status === 'Resolved';
    const doc = {
      complaintId: `NS-2026-${String(n + 1).padStart(6, '0')}`, citizenId: citizens[n % 5]._id,
      title: n < 10 ? title : `${title} (#${n + 1})`, description: desc, categoryId: cat._id, subcategory: cat.subcategories[0],
      departmentId: deptId, assignedOfficerId: officer && officer._id, priority: cat.defaultPriority, status,
      location: { state: 'Gujarat', city: 'Rajkot', area, street: area, landmark: 'Near main chowk', postalCode: '360001', latitude: lat + (n % 7) * 0.002, longitude: lng + (n % 5) * 0.002 },
      deadline: new Date(submittedAt.getTime() + hours * 3600000), submittedAt, createdAt: submittedAt,
      resolutionDescription: resolved ? 'Work completed and site inspected by the officer.' : undefined, resolvedAt: resolved ? new Date(submittedAt.getTime() + hours * 1800000) : undefined };
    const c = await Complaint.findOneAndUpdate({ complaintId: doc.complaintId }, { $set: doc }, { upsert: true, new: true });
    complaints.push(c);
    if (!(await History.exists({ complaintId: c._id }))) {
      await History.create({ complaintId: c._id, newStatus: 'Submitted', changedBy: c.citizenId, remarks: 'Complaint submitted', createdAt: submittedAt });
      if (status !== 'Submitted') await History.create({ complaintId: c._id, previousStatus: 'Submitted', newStatus: status, changedBy: (officer || admin)._id, remarks: `Status updated to ${status}` });
    }
  }
  if (!(await Notification.exists({ title: /demo seed/i }))) {
    for (let i = 0; i < 20; i++) {
      const c = complaints[i];
      await Notification.create({ userId: i % 4 === 3 && c.assignedOfficerId ? c.assignedOfficerId : c.citizenId, title: 'Complaint update (demo seed)', message: `Complaint ${c.complaintId} is now ${c.status}.`, type: 'status', relatedComplaintId: c._id, isRead: i % 3 === 0 });
    }
  }
  const resolvedOnes = complaints.filter(c => c.status === 'Resolved').slice(0, 10);
  for (const [i, c] of resolvedOnes.entries())
    await Feedback.findOneAndUpdate({ complaintId: c._id }, { complaintId: c._id, citizenId: c.citizenId, rating: 3 + (i % 3), comment: 'Issue was fixed; thanks for the update.' }, { upsert: true });
  if ((await Log.countDocuments()) < 10)
    for (let i = 0; i < 10; i++) await Log.create({ userId: admin._id, action: ['LOGIN', 'ASSIGN', 'STATUS_CHANGE', 'USER_CREATE'][i % 4], description: `Demo activity ${i + 1}`, entityType: 'Complaint', entityId: complaints[i].complaintId });

  console.log(`Seeded: ${await User.countDocuments()} users, ${await Department.countDocuments()} departments, ${await Category.countDocuments()} categories, ${await Complaint.countDocuments()} complaints.`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed failed:', e); process.exit(1); });
