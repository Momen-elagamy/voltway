import client from './client';

export const getStations = (params) =>
  client.get('/stations/', { params });

export const getStationCities = () =>
  client.get('/stations/cities/');

export const getStation = (id) =>
  client.get(`/stations/${id}/`);

export const getFavoriteStations = () =>
  client.get('/stations/favorites/');

export const addFavorite = (id) =>
  client.post(`/stations/${id}/favorite/`);

export const removeFavorite = (id) =>
  client.delete(`/stations/${id}/favorite/`);
