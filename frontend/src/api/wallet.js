import client from './client';

export const getWallet = () =>
  client.get('/wallet/my/');

export const topUpWallet = (amount, payment_method = 'credit_card') =>
  client.post('/wallet/my/topup/', { amount, payment_method });
