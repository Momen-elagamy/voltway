import client from './client';

export const getBookings = (params) =>
  client.get('/bookings/', { params });

export const createBooking = (data) =>
  client.post('/bookings/', data);

export const cancelBooking = (id) =>
  client.post(`/bookings/${id}/cancel/`);

export const confirmBooking = (id) =>
  client.post(`/bookings/${id}/confirm/`);
