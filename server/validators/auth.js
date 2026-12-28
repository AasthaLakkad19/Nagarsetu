const { z } = require('zod');
const password = z.string().min(8, 'Min 8 characters').regex(/[A-Z]/, 'Needs an uppercase letter').regex(/[a-z]/, 'Needs a lowercase letter').regex(/\d/, 'Needs a digit');
exports.register = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password, city: z.string().trim().min(2), area: z.string().trim().optional()
});
exports.login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1), remember: z.boolean().optional() });
exports.forgot = z.object({ email: z.string().trim().toLowerCase().email() });
exports.reset = z.object({ token: z.string().min(20), password });
