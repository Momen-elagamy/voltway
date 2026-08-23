import client from './client';

export const getSessions = (params) =>
  client.get('/charging/my/', { params });

export const getSession = (id) =>
  client.get(`/charging/my/${id}/`);

export const startSession = (data) =>
  client.post('/charging/manage/start/', data);

export const stopSession = (id, energyKwh) =>
  client.post(`/charging/manage/${id}/stop/`, { energy_kwh: energyKwh });

export const failSession = (id, reason = '') =>
  client.post(`/charging/manage/${id}/fail/`, { reason });
