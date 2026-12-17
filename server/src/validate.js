// Small validation helpers shared by the route modules.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`);
}

function parseSeats(seats, capacity) {
  if (!Array.isArray(seats) || seats.length === 0) throw new HttpError(400, 'Select at least one seat.');
  if (seats.length > 6) throw new HttpError(400, 'A maximum of 6 seats can be booked at once.');
  const nums = seats.map(Number);
  if (nums.some((n) => !Number.isInteger(n) || n < 1 || n > capacity)) {
    throw new HttpError(400, `Seat numbers must be between 1 and ${capacity}.`);
  }
  if (new Set(nums).size !== nums.length) throw new HttpError(400, 'Duplicate seat numbers selected.');
  return nums;
}

module.exports = { HttpError, EMAIL_RE, DATE_RE, DATETIME_RE, requireFields, parseSeats };
