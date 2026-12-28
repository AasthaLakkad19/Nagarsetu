require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
if (!process.env.JWT_SECRET) { console.error('JWT_SECRET missing. Copy .env.example to .env'); process.exit(1); }
const PORT = process.env.PORT || 5000;
connectDB().then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
