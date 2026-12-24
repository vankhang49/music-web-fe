import ModalMenuSignUp from "../../components/Modal/ModalMenuSign";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as authenticationService from "../../core/services/AuthenticationService";

function LoginPage() {
  const navigate = useNavigate();
  // /register chuyển về đây với state.view = "signup" để mở sẵn màn đăng ký.
  const initialView = useLocation().state?.view;
  useEffect(() => {
    if (authenticationService.isAuthenticated()) {
      navigate("/dashboard");
    }
  }, [navigate]);

  return (
    <main className="min-h-screen bg-bg px-4 py-6">
      <ModalMenuSignUp isOpen={true} initialView={initialView} />
    </main>
  );
}

export default LoginPage;
