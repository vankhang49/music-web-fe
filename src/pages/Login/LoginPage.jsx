import ModalMenuSignUp from "../../components/Modal/ModalMenuSign";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import * as authenticationService from "../../core/services/AuthenticationService";

function LoginPage() {
  const navigate = useNavigate();
  useEffect(() => {
    if (authenticationService.isAuthenticated()) {
      navigate("/dashboard");
    }
  }, [navigate]);

  return (
    <main className="min-h-screen bg-bg px-4 py-6">
      <ModalMenuSignUp isOpen={true} />
    </main>
  );
}

export default LoginPage;
