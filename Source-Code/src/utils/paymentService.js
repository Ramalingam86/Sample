// Isolated simulated payment layer.
// No real transactions are processed. Replace `processSimulatedPayment` with a Razorpay
// order + checkout + signature verification flow later without touching UI or booking state.

export const PAYMENT_MODE = 'SIMULATED';

export async function processSimulatedPayment({ booking, pricing }) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const amount = Number(pricing?.total ?? booking?.payment?.amount ?? 0);
  const deposit = Number(pricing?.deposit ?? booking?.payment?.deposit ?? 0);
  const rentalCost = Number(pricing?.rentalCost ?? booking?.payment?.rentalCost ?? Math.max(0, amount - deposit));

  return {
    status: 'paid_simulated',
    mode: PAYMENT_MODE,
    simulated: true,
    amount,
    rentalCost,
    deposit,
    refundable: true,
    transactionId: `SIM_${Date.now().toString(36).toUpperCase()}`,
    paidAt: new Date().toISOString(),
    note: 'Simulated payment for testing only - no real money was charged.',
  };
}
