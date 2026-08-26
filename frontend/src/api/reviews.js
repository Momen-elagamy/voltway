import client from './client';

export const getReviews = (params) =>
  client.get('/reviews/my/', { params });

export const createReview = (data) =>
  client.post('/reviews/my/', data);

export const updateReview = (id, data) =>
  client.patch(`/reviews/my/${id}/`, data);

export const deleteReview = (id) =>
  client.delete(`/reviews/my/${id}/`);

export const getStationReviews = (stationId) =>
  client.get(`/stations/${stationId}/reviews/`);

export const submitStationReview = (stationId, data) =>
  client.post(`/stations/${stationId}/reviews/`, data);
