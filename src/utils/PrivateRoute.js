import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../core/contexts/AuthContext';
import { AuthCheckError } from '../components/AuthCheckError/AuthCheckError';

// Chờ get-profile trả lời rồi mới quyết định: F5 khi đã đăng nhập không bị đẩy về /login.
// Lỗi mạng/5xx: không chuyển trang, hiện "Thử lại".
const PrivateRoute = ({ element }) => {
  const { status } = useAuth();
  if (status === "loading") return null;
  if (status === "error") return <AuthCheckError />;
  return status === "authenticated" ? element : <Navigate to="/login" />;
};

export default PrivateRoute;
