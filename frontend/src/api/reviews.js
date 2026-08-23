import client from './client';

export const getReviews = (params) =>
  client.get('/reviews/my/', { params });

export const createReview = (data) =>
  client.post('/reviews/my/', data);

export const updateReview = (id, data) =>
  client.patch(`/reviews/my/${id}/`, data);
