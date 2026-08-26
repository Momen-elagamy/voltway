import client from './client';

export const login = (email, password, otp) =>
  client.post('/auth/login/', { email, password, ...(otp ? { otp } : {}) });

export const register = (data) =>
  client.post('/auth/register/', data);

export const getMe = () =>
  client.get('/auth/me/');

export const updateProfile = (data) =>
  client.patch('/auth/me/', data);

export const uploadAvatar = (file) => {
  const formData = new FormData();
  formData.append('avatar', file);
  return client.post('/auth/me/avatar/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const refreshToken = (refresh) =>
  client.post('/auth/token/refresh/', { refresh });

export const logout = (refresh) =>
  client.post('/auth/logout/', { refresh });

export const forgotPassword = (email) =>
  client.post('/auth/password/forgot/', { email });

export const resetPassword = ({ uid, token, password, password_confirm }) =>
  client.post('/auth/password/reset/', { uid, token, password, password_confirm });

export const changePassword = (data) =>
  client.post('/auth/password/change/', data);

export const sendEmailVerification = () =>
  client.post('/auth/email/send-verification/', {});

export const verifyEmail = (token) =>
  client.get('/auth/email/verify/', { params: { token } });

export const setup2FA = () =>
  client.post('/auth/2fa/setup/', {});

export const activate2FA = (code) =>
  client.post('/auth/2fa/activate/', { code });

export const disable2FA = (password, code) =>
  client.post('/auth/2fa/disable/', { password, code });
