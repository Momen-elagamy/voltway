import client from './client';

export const getStations = (params) =>
  client.get('/stations/', { params });

export const getStation = (id) =>
  client.get(`/stations/${id}/`);

export const createStation = (data) =>
  client.post('/stations/', data);

export const updateStation = (id, data) =>
  client.patch(`/stations/${id}/`, data);

export const deleteStation = (id) =>
  client.delete(`/stations/${id}/`);
