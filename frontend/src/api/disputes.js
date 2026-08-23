import client from './client';

export const getDisputes = (params) =>
  client.get('/disputes/my/', { params });

export const createDispute = (data) =>
  client.post('/disputes/my/', data);

export const updateDispute = (id, data) =>
  client.patch(`/disputes/my/${id}/`, data);
