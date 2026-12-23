import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { useAuth } from './AuthContext';
import { useBookings } from './BookingsContext';
import { createId, readJSON, STORAGE_KEYS, writeJSON } from '../utils/storage';

const ReviewsContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'SET_REVIEWS':
      return action.reviews;
    case 'ADD_REVIEW':
      return [action.review, ...state];
    default:
      return state;
  }
}

export function ReviewsProvider({ children }) {
  const { user } = useAuth();
  const { bookings } = useBookings();
  const [reviews, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await readJSON(STORAGE_KEYS.reviews, []);
        if (active) dispatch({ type: 'SET_REVIEWS', reviews: Array.isArray(saved) ? saved : [] });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loading) return;
    writeJSON(STORAGE_KEYS.reviews, reviews).catch(() => {});
  }, [reviews, loading]);

  const hasReviewed = useCallback(
    (bookingId, reviewerId = user?.id) =>
      reviews.some((r) => r.bookingId === bookingId && r.reviewerId === reviewerId),
    [reviews, user?.id],
  );

  const addReview = useCallback(({ bookingId, revieweeId, rating, comment }) => {
    if (!user) return { ok: false, error: 'Please sign in first' };
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking || booking.status !== 'completed') {
      return { ok: false, error: 'You can only review completed bookings' };
    }
    if (booking.borrowerId !== user.id && booking.ownerId !== user.id) {
      return { ok: false, error: 'You are not part of this booking' };
    }
    if (!revieweeId || revieweeId === user.id) {
      return { ok: false, error: 'Please choose the other person in this booking' };
    }
    const otherParty = booking.borrowerId === user.id ? booking.ownerId : booking.borrowerId;
    if (revieweeId !== otherParty) {
      return { ok: false, error: 'Invalid review recipient' };
    }
    if (reviews.some((r) => r.bookingId === bookingId && r.reviewerId === user.id)) {
      return { ok: false, error: 'You have already reviewed this booking' };
    }
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return { ok: false, error: 'Please choose between 1 and 5 stars' };
    }
    const review = {
      id: createId('review'),
      bookingId,
      toolId: booking.toolId,
      toolName: booking.toolName,
      reviewerId: user.id,
      reviewerName: user.name,
      revieweeId,
      rating: stars,
      comment: String(comment || '').trim(),
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_REVIEW', review });
    return { ok: true, review };
  }, [bookings, reviews, user]);

  const getReviewsForUser = useCallback(
    (userId) => reviews.filter((r) => r.revieweeId === userId),
    [reviews],
  );

  const getAverageRating = useCallback((userId) => {
    const list = reviews.filter((r) => r.revieweeId === userId);
    if (!list.length) return { average: 0, count: 0 };
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return { average: sum / list.length, count: list.length };
  }, [reviews]);

  const value = useMemo(
    () => ({ reviews, loading, addReview, hasReviewed, getReviewsForUser, getAverageRating }),
    [reviews, loading, addReview, hasReviewed, getReviewsForUser, getAverageRating],
  );

  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>;
}

export function useReviews() {
  const ctx = useContext(ReviewsContext);
  if (!ctx) throw new Error('useReviews must be used inside ReviewsProvider');
  return ctx;
}

export default ReviewsContext;
