import client from './client';

export const getPayments = (params) =>
  client.get('/payments/my/', { params });

export const getPayment = (id) =>
  client.get(`/payments/my/${id}/`);
