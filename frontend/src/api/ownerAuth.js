import client from './client';

export const ownerRegister = (data) =>
  client.post('/auth/owner/register/', data);

export const getOwnerApplicationStatus = () =>
  client.get('/auth/owner/status/');

export const submitOwnerApplication = (data) =>
  client.put('/auth/owner/onboarding/', data);
