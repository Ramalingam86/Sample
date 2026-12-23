const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const babel = require('@babel/core');

function loadESModule(relPath) {
  const file = path.join(__dirname, '..', 'src', relPath);
  const code = babel.transformFileSync(file, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  }).code;
  const mod = new Module(file, module);
  mod.filename = file;
  mod.paths = Module._nodeModulePaths(path.dirname(file));
  mod._compile(code, file);
  return mod.exports;
}

const dateUtils = loadESModule('utils/dateUtils.js');
const validation = loadESModule('utils/validation.js');
const bookingUtils = loadESModule('utils/bookingUtils.js');
const paymentService = loadESModule('utils/paymentService.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS ' + name);
  } catch (err) {
    console.log('FAIL ' + name + ': ' + err.message);
    process.exitCode = 1;
  }
}

const today = dateUtils.startOfDay(new Date());

test('startOfDay zeroes time', () => {
  const d = dateUtils.startOfDay(new Date('2026-12-23T15:45:12Z'));
  assert.strictEqual(d.getHours(), 0);
  assert.strictEqual(d.getMinutes(), 0);
});

test('daysLeft / isDueToday / formatDueLabel', () => {
  assert.strictEqual(dateUtils.daysLeft(dateUtils.addDays(today, 0), today), 0);
  assert.strictEqual(dateUtils.isDueToday(dateUtils.addDays(today, 0), today), true);
  assert.strictEqual(dateUtils.formatDueLabel(dateUtils.addDays(today, 0), today), 'Due today');
  assert.strictEqual(dateUtils.formatDueLabel(dateUtils.addDays(today, 1), today), 'Due tomorrow');
  assert.strictEqual(dateUtils.isOverdue(dateUtils.addDays(today, -1), today), true);
  assert.strictEqual(dateUtils.formatDueLabel(dateUtils.addDays(today, -2), today), 'Overdue by 2 days');
});

test('completed bookings are never overdue', () => {
  const past = dateUtils.addDays(today, -5);
  assert.strictEqual(dateUtils.isOverdue(past, today, 'completed'), false);
  assert.strictEqual(dateUtils.isOverdue(past, today, 'cancelled'), false);
  assert.strictEqual(dateUtils.formatDueLabel(past, today, 'completed'), 'Returned');
});

test('authentication validation rules', () => {
  assert.strictEqual(validation.isValidEmail('bad@email'), false);
  assert.strictEqual(validation.isValidEmail('neighbour@example.com'), true);
  assert.strictEqual(validation.isValidPhone('+1 555 123 4567'), true);
  assert.strictEqual(validation.isValidPhone('123'), false);
  const reg = validation.validateRegister({
    name: '', email: 'bad', phone: '12', password: '123', confirmPassword: '456',
  });
  assert.ok(reg.name && reg.email && reg.phone && reg.password && reg.confirmPassword);
  assert.strictEqual(validation.isFormValid(validation.validateRegister({
    name: 'Alex', email: 'alex@example.com', phone: '9876543210', password: 'secret123', confirmPassword: 'secret123',
  })), true);
  assert.strictEqual(validation.validateLogin({ email: 'a@b.co', password: 'short' }).password, 'Password must be at least 6 characters');
});

test('tool validation', () => {
  assert.strictEqual(validation.isFormValid(validation.validateTool({
    name: 'Drill', category: 'Power Tools', description: 'Cordless', dailyPrice: '8', weekendPrice: '20', deposit: '40',
  })), true);
  assert.ok(validation.validateTool({ name: '', category: '', description: '', dailyPrice: '-1', weekendPrice: '', deposit: '' }).deposit);
});

test('rental pricing: daily vs weekend', () => {
  const tool = { dailyPrice: 8, weekendPrice: 20, deposit: 40 };
  // Friday to Sunday (2026-12-25 is Friday)
  const weekend = bookingUtils.calculateRental(new Date(2026, 11, 25), new Date(2026, 11, 27), tool);
  assert.strictEqual(weekend.isWeekend, true);
  assert.strictEqual(weekend.rentalCost, 20);
  assert.strictEqual(weekend.total, 60);
  const weekday = bookingUtils.calculateRental(new Date(2026, 11, 28), new Date(2026, 11, 29), tool);
  assert.strictEqual(weekday.isWeekend, false);
  assert.strictEqual(weekday.rentalCost, 16);
});

test('overlapping confirmed bookings are blocked', () => {
  const existing = [
    { id: 'b1', toolId: 't1', status: 'approved', startDate: '2026-12-25', endDate: '2026-12-27' },
    { id: 'b2', toolId: 't1', status: 'cancelled', startDate: '2026-12-25', endDate: '2026-12-27' },
  ];
  assert.strictEqual(bookingUtils.hasConflictingBooking(existing, 't1', '2026-12-26', '2026-12-28'), true);
  assert.strictEqual(bookingUtils.hasConflictingBooking(existing, 't1', '2026-12-28', '2026-12-30'), false);
  assert.strictEqual(bookingUtils.hasConflictingBooking(existing, 't1', '2026-12-25', '2026-12-27', 'b1'), false);
});

(async () => {
  const payment = await paymentService.processSimulatedPayment({
    booking: { id: 'b1' },
    pricing: { total: 60, rentalCost: 20, deposit: 40 },
  });
  assert.strictEqual(payment.simulated, true);
  assert.strictEqual(payment.mode, 'SIMULATED');
  assert.strictEqual(payment.amount, 60);
  assert.ok(payment.transactionId.startsWith('SIM_'));
  passed += 1;
  console.log('PASS simulated payment flow is clearly labelled');
  console.log('All ' + passed + ' tests passed.');
})();
