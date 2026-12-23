import { addDays, daysBetween, isWeekendRange, startOfDay, toDate, toISODate } from './dateUtils';

export const BOOKING_STATUSES = {
  pending: 'Pending',
  approved: 'Approved',
  active: 'Active',
  returnSubmitted: 'Return Submitted',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

export const CONFIRMED_STATUSES = ['approved', 'active', 'returnSubmitted'];

export function calculateRental(startDate, endDate, tool) {
  const start = startOfDay(startDate);
  const end = startOfDay(endDate);
  const days = Math.max(1, daysBetween(start, end) + 1);
  const isWeekend = isWeekendRange(start, end);
  const dailyRate = Number(tool?.dailyPrice || 0);
  const weekendRate = Number(tool?.weekendPrice || dailyRate);
  const rentalCost = isWeekend ? weekendRate : dailyRate * days;
  const deposit = Number(tool?.deposit || 0);
  return {
    days,
    isWeekend,
    dailyRate,
    weekendRate,
    rentalCost,
    deposit,
    total: rentalCost + deposit,
  };
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  const as = startOfDay(aStart).getTime();
  const ae = startOfDay(aEnd).getTime();
  const bs = startOfDay(bStart).getTime();
  const be = startOfDay(bEnd).getTime();
  return as <= be && bs <= ae;
}

export function hasConflictingBooking(bookings, toolId, startDate, endDate, excludeBookingId = null) {
  return bookings.some((booking) => {
    if (booking.id === excludeBookingId) return false;
    if (booking.toolId !== toolId) return false;
    if (!CONFIRMED_STATUSES.includes(booking.status)) return false;
    return rangesOverlap(startDate, endDate, booking.startDate, booking.endDate);
  });
}

export function createBooking({ tool, borrower, startDate, endDate, message }) {
  const now = new Date().toISOString();
  const start = addDays(startOfDay(startDate), 0);
  const end = addDays(startOfDay(endDate), 0);
  const pricing = calculateRental(start, end, tool);
  return {
    id: `booking_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    toolId: tool.id,
    toolName: tool.name,
    toolImage: tool.image,
    ownerId: tool.ownerId,
    ownerName: tool.ownerName,
    borrowerId: borrower.id,
    borrowerName: borrower.name,
    startDate: toISODate(start),
    endDate: toISODate(end),
    dueDate: toISODate(end),
    message: String(message || '').trim(),
    status: 'pending',
    pricing,
    payment: {
      status: 'unpaid',
      mode: 'SIMULATED',
      amount: pricing.total,
      rentalCost: pricing.rentalCost,
      deposit: pricing.deposit,
      refundable: true,
      simulated: true,
      paidAt: null,
      transactionId: null,
    },
    depositStatus: 'pending',
    beforePhotos: [],
    afterPhotos: [],
    damageReport: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function getDueDate(booking) {
  return toDate(booking.dueDate || booking.endDate);
}

export function isActiveLoan(booking) {
  return ['active', 'returnSubmitted'].includes(booking.status);
}
