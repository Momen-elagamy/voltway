import client from './client';

export const ownerRegister = (data) =>
  client.post('/auth/owner/register/', data);

export const ownerLogin = (email, password) =>
  client.post('/auth/owner/login/', { email, password });

export const getOwnerApplicationStatus = () =>
  client.get('/auth/owner/status/');

export const submitOwnerApplication = (data) =>
  client.put('/auth/owner/onboarding/', data);

export const updateOwnerApplication = (data) =>
  client.patch('/auth/owner/onboarding/', data);
