import client from './client';

export const getBookings = (params) =>
  client.get('/bookings/', { params });

export const getBooking = (id) =>
  client.get(`/bookings/${id}/`);

export const createBooking = (data) =>
  client.post('/bookings/', data);

export const cancelBooking = (id) =>
  client.post(`/bookings/${id}/cancel/`);
