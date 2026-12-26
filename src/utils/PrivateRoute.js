import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../core/contexts/AuthContext';

// Chờ get-profile trả lời rồi mới quyết định: F5 khi đã đăng nhập không bị đẩy về /login.
const PrivateRoute = ({ element }) => {
  const { status } = useAuth();
  if (status === "loading") return null;
  return status === "authenticated" ? element : <Navigate to="/login" />;
};

export default PrivateRoute;
