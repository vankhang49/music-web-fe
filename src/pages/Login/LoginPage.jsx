import ModalMenuSignUp from "../../components/Modal/ModalMenuSign";
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../core/contexts/AuthContext";
import { SESSION_EXPIRED_MESSAGE, SESSION_EXPIRED_REASON } from "../../utils/axiosClient";

function LoginPage() {
  const navigate = useNavigate();
  // /register chuyển về đây với state.view = "signup" để mở sẵn màn đăng ký.
  const location = useLocation();
  const initialView = location.state?.view;
  // Bị chuyển tới đây vì hết phiên (axiosClient): báo lại sau khi tải trang, rồi bỏ tham số khỏi URL.
  const expired = new URLSearchParams(location.search).get("reason") === SESSION_EXPIRED_REASON;
  useEffect(() => {
    if (!expired) return;
    toast.warning(SESSION_EXPIRED_MESSAGE, { toastId: "session-expired" });
    navigate("/login", { replace: true, state: location.state });
  }, [expired, navigate, location.state]);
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
