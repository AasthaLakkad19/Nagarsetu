// Pure unit tests: no database needed.
const toCsv = require('../utils/csv');
const { TRANSITIONS, RESOLUTION_HOURS, CLOSED } = require('../config/constants');
const { getPage, escapeRegex } = require('../utils/pagination');

describe('CSV export', () => {
  test('builds header and rows', () => {
    const out = toCsv([{ a: 1, b: 'x' }], [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]);
    expect(out).toBe('"A","B"\r\n"1","x"');
  });
  test('escapes quotes', () => { expect(toCsv([{ a: 'say "hi"' }], [{ key: 'a', label: 'A' }])).toContain('"say ""hi"""'); });
  test('neutralises spreadsheet formulas', () => {
    for (const bad of ['=1+1', '+cmd', '-2', '@SUM(A1)']) expect(toCsv([{ a: bad }], [{ key: 'a', label: 'A' }])).toContain(`"'${bad}"`);
  });
  test('empty values become empty cells', () => { expect(toCsv([{ a: null, b: 'x' }], [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }])).toContain('\r\n,"x"'); });
});

describe('status workflow', () => {
  const all = Object.keys(TRANSITIONS);
  test('every target is a known status', () => { for (const t of Object.values(TRANSITIONS).flat()) expect(all).toContain(t); });
  test('no status transitions to itself', () => { for (const [s, t] of Object.entries(TRANSITIONS)) expect(t).not.toContain(s); });
  test('Rejected is final and Resolved can only be reopened', () => { expect(TRANSITIONS.Rejected).toEqual([]); expect(TRANSITIONS.Resolved).toEqual(['Reopened']); });
  test('a complaint cannot skip straight from Submitted to Resolved', () => { expect(TRANSITIONS.Submitted).not.toContain('Resolved'); });
  test('closed statuses are real statuses', () => { for (const s of CLOSED) expect(all).toContain(s); });
});

describe('priority targets', () => {
  test('higher priority means a shorter deadline', () => {
    expect(RESOLUTION_HOURS.Critical).toBeLessThan(RESOLUTION_HOURS.High);
    expect(RESOLUTION_HOURS.High).toBeLessThan(RESOLUTION_HOURS.Medium);
    expect(RESOLUTION_HOURS.Medium).toBeLessThan(RESOLUTION_HOURS.Low);
  });
});

describe('pagination helpers', () => {
  test('clamps page and limit', () => {
    expect(getPage({ page: '-4', limit: '9999' })).toEqual({ page: 1, limit: 50, skip: 0 });
    expect(getPage({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
  });
  test('escapes regex characters', () => { expect(escapeRegex('a.b*(c)')).toBe('a\\.b\\*\\(c\\)'); });
});
