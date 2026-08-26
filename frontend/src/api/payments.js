import client from './client';

export const getPayments = (params) =>
  client.get('/payments/my/', { params });

export const getInvoice = (paymentId) =>
  client.get(`/payments/my/${paymentId}/invoice/`);

