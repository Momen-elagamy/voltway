import client from './client';

export const getDisputes = (params) =>
  client.get('/disputes/my/', { params });

export const createDispute = (data) =>
  client.post('/disputes/my/', data);

export const getDisputeMessages = (disputeId) =>
  client.get(`/disputes/my/${disputeId}/messages/`);

export const sendDisputeMessage = (disputeId, body) =>
  client.post(`/disputes/my/${disputeId}/messages/`, { body });
