import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { useAuth } from './AuthContext';
import { readJSON, STORAGE_KEYS, writeJSON } from '../utils/storage';
import { createBooking, hasConflictingBooking } from '../utils/bookingUtils';
import { processSimulatedPayment } from '../utils/paymentService';
import { cancelBookingReminders, scheduleReturnReminders } from '../utils/notifications';

const BookingsContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'SET_BOOKINGS':
      return action.bookings;
    case 'CREATE_BOOKING':
      return [action.booking, ...state];
    case 'UPDATE_BOOKING':
      return state.map((b) => (b.id === action.booking.id ? action.booking : b));
    default:
      return state;
  }
}

export function BookingsProvider({ children }) {
  const { user } = useAuth();
  const [bookings, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await readJSON(STORAGE_KEYS.bookings, []);
        if (active) dispatch({ type: 'SET_BOOKINGS', bookings: Array.isArray(saved) ? saved : [] });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loading) return;
    writeJSON(STORAGE_KEYS.bookings, bookings).catch(() => {});
  }, [bookings, loading]);

  const updateOne = useCallback((booking) => {
    dispatch({ type: 'UPDATE_BOOKING', booking });
    if (['completed', 'cancelled', 'rejected'].includes(booking.status)) {
      cancelBookingReminders(booking.id);
    } else if (['approved', 'active', 'returnSubmitted'].includes(booking.status)) {
      scheduleReturnReminders(booking);
    }
  }, []);

  const requestBooking = useCallback(({ tool, startDate, endDate, message }) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    if (tool.ownerId === user.id) return { ok: false, error: 'You cannot borrow your own tool' };
    if (tool.available === false) return { ok: false, error: 'This tool is currently unavailable' };
    if (hasConflictingBooking(bookings, tool.id, startDate, endDate)) {
      return { ok: false, error: 'This tool is already booked for those dates' };
    }
    const booking = createBooking({ tool, borrower: user, startDate, endDate, message });
    dispatch({ type: 'CREATE_BOOKING', booking });
    return { ok: true, booking };
  }, [bookings, user]);

  const approveBooking = useCallback((bookingId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.ownerId !== user.id) return { ok: false, error: 'Only the tool owner can approve requests' };
    if (hasConflictingBooking(bookings, booking.toolId, booking.startDate, booking.endDate, booking.id)) {
      return { ok: false, error: 'Another confirmed booking overlaps these dates' };
    }
    updateOne({ ...booking, status: 'approved', updatedAt: new Date().toISOString() });
    return { ok: true };
  }, [bookings, user, updateOne]);

  const rejectBooking = useCallback((bookingId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.ownerId !== user.id) return { ok: false, error: 'Only the tool owner can reject requests' };
    updateOne({ ...booking, status: 'rejected', updatedAt: new Date().toISOString() });
    return { ok: true };
  }, [bookings, user, updateOne]);

  const cancelBooking = useCallback((bookingId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.borrowerId !== user.id && booking.ownerId !== user.id) {
      return { ok: false, error: 'You cannot cancel this booking' };
    }
    updateOne({ ...booking, status: 'cancelled', updatedAt: new Date().toISOString() });
    return { ok: true };
  }, [bookings, user, updateOne]);

  const payBooking = useCallback(async (bookingId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.borrowerId !== user.id) return { ok: false, error: 'Only the borrower can pay' };
    if (booking.status !== 'approved') return { ok: false, error: 'This booking is not awaiting payment' };
    const payment = await processSimulatedPayment({ booking, pricing: booking.pricing });
    updateOne({
      ...booking,
      status: 'active',
      payment,
      depositStatus: 'held',
      updatedAt: new Date().toISOString(),
    });
    return { ok: true, payment };
  }, [bookings, user, updateOne]);

  const saveConditionPhotos = useCallback((bookingId, stage, photos) => {
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    const key = stage === 'before' ? 'beforePhotos' : 'afterPhotos';
    updateOne({ ...booking, [key]: photos, updatedAt: new Date().toISOString() });
    return { ok: true };
  }, [bookings, updateOne]);

  const submitReturn = useCallback((bookingId) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.borrowerId !== user.id) return { ok: false, error: 'Only the borrower can return the tool' };
    if (booking.status !== 'active') return { ok: false, error: 'This booking is not active' };
    updateOne({ ...booking, status: 'returnSubmitted', updatedAt: new Date().toISOString() });
    return { ok: true };
  }, [bookings, user, updateOne]);

  const confirmReturn = useCallback((bookingId, damageReport = null) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, error: 'Booking not found' };
    if (booking.ownerId !== user.id) return { ok: false, error: 'Only the tool owner can confirm a return' };
    if (!['active', 'returnSubmitted'].includes(booking.status)) {
      return { ok: false, error: 'This booking is not awaiting return confirmation' };
    }
    updateOne({
      ...booking,
      status: 'completed',
      damageReport: damageReport ? { note: damageReport, reportedAt: new Date().toISOString() } : null,
      depositStatus: damageReport ? 'disputed' : 'refunded',
      payment: booking.payment?.status === 'paid_simulated'
        ? { ...booking.payment, refundStatus: damageReport ? 'disputed' : 'refunded_simulated' }
        : booking.payment,
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  }, [bookings, user, updateOne]);

  const myBookings = useMemo(
    () => bookings.filter((b) => b.ownerId === user?.id || b.borrowerId === user?.id),
    [bookings, user?.id],
  );

  const value = useMemo(
    () => ({
      bookings,
      myBookings,
      loading,
      requestBooking,
      approveBooking,
      rejectBooking,
      cancelBooking,
      payBooking,
      saveConditionPhotos,
      submitReturn,
      confirmReturn,
    }),
    [bookings, myBookings, loading, requestBooking, approveBooking, rejectBooking, cancelBooking, payBooking, saveConditionPhotos, submitReturn, confirmReturn],
  );

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings() {
  const ctx = useContext(BookingsContext);
  if (!ctx) throw new Error('useBookings must be used inside BookingsProvider');
  return ctx;
}

export default BookingsContext;
