import { useState } from "react";
import { Button, FieldError, IconButton, Input, Label, Modal } from "../../ui";
import { CiUser } from "react-icons/ci";
import { ReactComponent as Google } from "../../assets/icons/icons8-google.svg";
import { ReactComponent as Facebook } from "../../assets/icons/icons8-facebook.svg";
import { MdCancel } from "react-icons/md";
import { useForm } from "react-hook-form";
import { jwtDecode } from "jwt-decode";
import { toast } from "react-toastify";
import * as authenticationService from "../../core/services/AuthenticationService";
import { Link, Navigate, useNavigate } from "react-router-dom";

const ModalMenuSignUp = ({ isOpen, onClose }) => {
  const [isSignIn, setIsSignIn] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const isAuthenticated = authenticationService.isAuthenticated();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({ criteriaMode: "all" });
  const navigate = useNavigate();

  const [validateError, setValidateError] = useState([]);

  const showSignIn = () => {
    setIsSignIn(true);
    setIsSignUp(false);
  };

  const showSignUp = () => {
    setIsSignUp(true);
    setIsSignIn(false);
  };
  const handleBackClick = () => {
    setIsSignIn(false);
    setIsSignUp(false);
    handleResetSignIn();
    handleResetSignUp();
    setValidateError([]);
  };
  const handleResetSignIn = () => {
    reset({
      email: "",
      password: "",
      confirmPassword: "",
    });
  };
  const handleResetSignUp = () => {
    reset({
      newEmail: "",
      newPassword: "",
      confirmPassword: "",
    });
  };
  const handleSignInSubmit = async (data) => {
    try {
      const userData = await authenticationService.login(data);
      if (userData.token) {
        localStorage.setItem("token", userData.token);
        localStorage.setItem("fullName", userData.fullName);
        localStorage.setItem("avatar", userData.avatar);
        const decodedToken = jwtDecode(userData.token);
        if (decodedToken) {
          navigate("/dashboard");
          toast.success("Đăng nhập thành công!");
        }
      }
      handleResetSignIn();
    } catch (error) {
      handleResetSignIn();
      setValidateError(error);
      toast.error("Đăng nhập thất bại");
    }
  };
  const handleSignUpSubmit = async (data) => {
    try {
      const userData = await authenticationService.register(data);
      if (userData.statusCode === 200) {
        toast.success(userData.message);
      }
      // handleResetSignUp();
      setValidateError([]);
    } catch (error) {
      setValidateError(error);
      // handleResetSignUp();
    }
    handleResetSignUp();
  };

  // Lỗi từ react-hook-form hoặc từ máy chủ (validateError).
  const fieldError = (name) => (
    <>
      {errors[name] && <FieldError className="m-0">{errors[name].message}</FieldError>}
      {validateError?.[name] && <FieldError className="m-0">{validateError[name]}</FieldError>}
    </>
  );
  const field = (id, label, name, type, placeholder) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} wrapperClassName="bg-soft" {...register(name, { required: "* Bắt buộc nhập trường này" })} type={type} placeholder={placeholder} />
      {fieldError(name)}
    </div>
  );

  return (
    <Modal open={isOpen} onClose={onClose} label="Đăng nhập" className="max-w-md">
      {!isSignIn && !isSignUp && (
        <>
          <div className="flex justify-end">
            <IconButton label="Đóng" size={36} onClick={onClose}><MdCancel size={22} /></IconButton>
          </div>
          <h2 className="m-0 text-2xl font-extrabold text-ink">Đăng nhập vào Music Streaming</h2>
          <div className="mt-6 flex flex-col gap-3">
            <Button variant="outline" size="lg" icon={<CiUser size={21} />} onClick={showSignIn}>Sử dụng email / số điện thoại</Button>
            <Button variant="outline" size="lg" icon={<Google />}>Đăng nhập với Google</Button>
            <Button variant="outline" size="lg" icon={<Facebook />}>Đăng nhập với Facebook</Button>
            <p className="m-0 text-sm text-muted">
              Bạn chưa có tài khoản ?{" "}
              <button type="button" onClick={showSignUp} className="cursor-pointer border-0 bg-transparent p-0 font-bold text-ink underline">Đăng ký</button>
            </p>
            <p className="m-0 text-sm font-bold text-ink underline">Quên mật khẩu ?</p>
            <p className="m-0 text-xs text-muted">
              Việc bạn tiếp tục sử dụng trang web này đồng nghĩa bạn đồng ý
              với <a href="">điều khoản sử dụng</a> của chúng tôi
            </p>
          </div>
        </>
      )}

      {isSignIn && (
        <div className="flex flex-col gap-4">
          <Button variant="soft" size="sm" className="self-start" onClick={handleBackClick}>Quay lại</Button>
          <h2 className="m-0 text-2xl font-extrabold text-ink">Đăng nhập</h2>
          <form onSubmit={handleSubmit(handleSignInSubmit)} className="flex flex-col gap-4">
            {field("signin-email", "Email:", "email", "email", "Nhập email")}
            {field("signin-password", "Mật khẩu:", "password", "password", "Nhập mật khẩu")}
            <Button type="submit" size="lg">Đăng nhập</Button>
          </form>
        </div>
      )}
      {isSignUp && (
        <div className="flex flex-col gap-4">
          <Button variant="soft" size="sm" className="self-start" onClick={handleBackClick}>Quay lại</Button>
          <h2 className="m-0 text-2xl font-extrabold text-ink">Đăng ký</h2>
          <form onSubmit={handleSubmit(handleSignUpSubmit)} className="flex flex-col gap-4">
            {field("signup-email", "Email:", "newEmail", "email", "Nhập email")}
            {field("signup-password", "Mật khẩu:", "newPassword", "password", "Nhập mật khẩu")}
            {field("signup-confirm", "Xác nhận mật khẩu", "confirmPassword", "password", "Nhập lại mật khẩu")}
            <Button size="lg" type="submit">Đăng ký</Button>
          </form>
        </div>
      )}
    </Modal>
  );
};

export default ModalMenuSignUp;
