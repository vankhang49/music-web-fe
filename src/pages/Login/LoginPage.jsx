import ModalMenuSignUp from "../../components/Modal/ModalMenuSign";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../core/contexts/AuthContext";

function LoginPage() {
  const navigate = useNavigate();
  // /register chuyển về đây với state.view = "signup" để mở sẵn màn đăng ký.
  const initialView = useLocation().state?.view;
  const { status } = useAuth();
  useEffect(() => {
    if (status === "authenticated") {
      navigate("/dashboard");
    }
  }, [navigate, status]);

  return (
    <main className="min-h-screen bg-bg px-4 py-6">
      <ModalMenuSignUp isOpen={true} initialView={initialView} />
    </main>
  );
}

export default LoginPage;
