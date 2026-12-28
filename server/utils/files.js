const fs = require('fs');
const path = require('path');
const { ApiError } = require('./helpers');
const dir = path.join(__dirname, '..', 'uploads');
const remove = (files = []) => files.forEach(f => fs.unlink(f.path || path.join(dir, path.basename(f)), () => {}));
// Checks real file signatures (not just the client-supplied MIME type).
const okSignature = (p) => {
  const b = Buffer.alloc(12); const fd = fs.openSync(p, 'r'); fs.readSync(fd, b, 0, 12, 0); fs.closeSync(fd);
  const jpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const webp = b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP';
  return jpg || png || webp;
};
exports.verifyImages = (files = []) => {
  for (const f of files) if (!okSignature(f.path)) { remove(files); throw new ApiError(400, 'One of the files is not a valid image'); }
  return files.map(f => `/uploads/${f.filename}`);
};
exports.remove = remove;
