import {useEffect, useState} from "react";
import {Button, FieldError, IconButton, Input, Modal} from "../../ui";
import {CiUser} from "react-icons/ci";
import {ReactComponent as Google} from "../../assets/icons/icons8-google.svg";
import {ReactComponent as Facebook} from "../../assets/icons/icons8-facebook.svg";
import {useForm} from "react-hook-form";
import {jwtDecode} from "jwt-decode";
import {toast} from "react-toastify";
import * as authenticationService from "../../core/services/AuthenticationService";
import {useNavigate} from "react-router-dom";
import {FaArrowLeftLong} from "react-icons/fa6";
import {IoMdClose} from "react-icons/io";
import {doSignInWithEmailAndPassword, doSignInWithFacebook, doSignInWithGoogle, useAuth} from '../../firebase'
import {IoIosWarning} from "react-icons/io";
import {ForgotPasswordView} from "./ForgotPasswordView";

const ModalMenuSignUp = ({isOpen, onClose, initialView}) => {

    const [isSignIn, setIsSignIn] = useState(false);
    const [isSignUp, setIsSignUp] = useState(initialView === "signup");
    const [isForgot, setIsForgot] = useState(false);
    const [notice, setNotice] = useState("");
    const isAuthenticated = authenticationService.isAuthenticated();
    const {
        register,
        handleSubmit,
        formState: {errors},
        reset,
        setFocus,
    } = useForm({criteriaMode: "all"});
    const navigate = useNavigate();

    const [validateError, setValidateError] = useState([]);

    // Vào màn đăng nhập (từ quên mật khẩu, đăng ký...): đưa focus vào ô email vì nút vừa bấm đã bị gỡ.
    useEffect(() => {
        if (isSignIn) setFocus("email");
    }, [isSignIn, setFocus]);

    const showSignIn = () => {
        setIsSignIn(true);
        setIsSignUp(false);
        setIsForgot(false);
        setNotice("");
        reset();
    };

    const showForgot = () => {
        setIsForgot(true);
        setIsSignIn(false);
        setIsSignUp(false);
        setNotice("");
    };

    // Đặt lại mật khẩu xong: về màn đăng nhập, điền sẵn email.
    const handleResetDone = (email) => {
        setIsForgot(false);
        setIsSignIn(true);
        setNotice("Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.");
        reset({email, password: ""});
    };

    const showSignUp = () => {
        setIsSignUp(true);
        setIsSignIn(false);
        setIsForgot(false);
        setNotice("");
        reset();
    };
    const handleBackClick = () => {
        setIsSignIn(false);
        setIsSignUp(false);
        setIsForgot(false);
        setNotice("");
        reset();
        setValidateError([]);
    };
    const handleSignInSubmit = async (data) => {
        try {
            const userData = await authenticationService.login(data);
            const user = {
                token: userData.token,
                fullName: userData.fullName,
                avatar: userData.avatar,
                userId: userData.userId,
            };
            if (user) {
                localStorage.setItem("user", JSON.stringify(user));
                const decodedToken = jwtDecode(userData.token);
                if (decodedToken && window.location.pathname !== "/login") {
                    onClose()
                    toast.success("Đăng nhập thành công!");
                }
                if (window.location.pathname == "/login") {
                    toast.success("Đăng nhập thành công!");
                    navigate("/dashboard");
                }
            }
            reset();
        } catch (error) {
            console.log('Error la :', error);

            setValidateError(error);
            toast.error("Đăng nhập thất bại");
        }
    };
    const handleSignUpSubmit = async (data) => {
        try {
            const userData = await authenticationService.register(data);
            if (userData.statusCode === 200) {
                const {newEmail, newPassword} = data; // Lấy giá trị từ object ban đầu
                const dataLogin = {
                    email: newEmail,
                    password: newPassword
                };
                await handleSignInSubmit(dataLogin);
                toast.success(userData.message);
            }
            // handleResetSignUp();
            setValidateError([]);
        } catch (error) {
            setValidateError(error);
            // handleResetSignUp();
        }
    };

    const logIn = (userData) => {
        if (userData.data.statusCode === 200) {
            const user = {
                token: userData.data.token,
                fullName: userData.data.fullName,
                avatar: userData.data.avatar,
                userId: userData.data.userId
            };
            if (user) {
                localStorage.setItem("user", JSON.stringify(user));
                const decodedToken = jwtDecode(userData.data.token);
                if (decodedToken && window.location.pathname !== "/login") {
                    onClose()
                    toast.success(userData.data.message);
                }
                if (window.location.pathname == "/login") {
                    toast.success(userData.data.message);
                    navigate("/dashboard");
                }
            }
            reset();
        }
    }
    const onGoogleSignIn = async (e) => {
        try {
            const userData = await doSignInWithGoogle();
            logIn(userData);
        } catch (error) {
            const message = error.duplicateEmail
                ? `Email ${error.duplicateEmail} đã được sử dụng bởi tài khoản khác. Vui lòng thử lại với tài khoản khác.`
                : "Đăng nhập thất bại do lỗi từ hệ thống!";
            toast.error(message);
            setValidateError(error);
            toast.error(error.response?.data.message);
        }
    };

    const onFacebookSignIn = async (e) => {
        try {
            const user = await doSignInWithFacebook();
            logIn(user);
        } catch (error) {
            const message = error.duplicateEmail
                ? `Email ${error.duplicateEmail} đã được sử dụng bởi tài khoản khác. Vui lòng thử lại với tài khoản khác.`
                : "Đăng nhập facebook thất bại do lỗi từ hệ thống!";
            toast.error(message);
            setValidateError(error);
        }
    };

    const dialogLabel = isForgot ? "Quên mật khẩu" : isSignUp ? "Đăng ký" : "Đăng nhập";
    const onLoginPage = window.location.pathname === "/login";
    const fieldError = (name) => {
        const message = errors?.[name]?.message || (typeof validateError?.[name] === "string" ? validateError[name] : null);
        return message ? <FieldError className="m-0 mt-1 pl-4">{message}</FieldError> : null;
    };
    const switchLink = (question, label, onClick) => (
        <p className="m-0 mt-4 text-center text-sm text-muted">
            {question}{" "}
            <button type="button" onClick={onClick}
                    className="cursor-pointer border-0 bg-transparent p-0 font-bold text-ink underline">{label}</button>
        </p>
    );
    const topBar = (
        <div className="mb-2 flex items-center justify-between">
            <IconButton label="Quay lại" size={40} onClick={handleBackClick}><FaArrowLeftLong size={18}/></IconButton>
            {!onLoginPage && <IconButton label="Đóng" size={40} onClick={onClose}><IoMdClose size={20}/></IconButton>}
        </div>
    );
    const socialBtn = "w-full max-w-sm justify-start border-[1.5px] border-line [&>svg]:h-5 [&>svg]:w-5";

    const body = (
        <>
            {!isSignIn && !isSignUp && !isForgot && (
                <>
                    <h2 className="m-0 text-center text-[26px] font-extrabold tracking-[-.02em] text-ink">Đăng nhập vào Music Streaming</h2>
                    <div className="mt-6 flex flex-col items-center gap-3">
                        <Button variant="outline" size="lg" className={socialBtn} icon={<CiUser size={21}/>} onClick={showSignIn}>
                            Sử dụng email / số điện thoại
                        </Button>
                        <Button variant="outline" size="lg" className={socialBtn} icon={<Google/>} disabled={isSignIn}
                                onClick={(e) => onGoogleSignIn(e)}>
                            {isSignIn ? "Đang đăng nhập ..." : "Đăng nhập với Google"}
                        </Button>
                        <Button variant="outline" size="lg" className={socialBtn} icon={<Facebook/>} disabled={isSignIn}
                                onClick={(e) => onFacebookSignIn(e)}>
                            {isSignIn ? "Đang đăng nhập ..." : "Đăng nhập với Facebook"}
                        </Button>
                        {validateError.duplicateEmail && (
                            <p role="alert" className="m-0 mt-2 flex items-start gap-2 text-sm text-down">
                                <IoIosWarning size={22} className="shrink-0"/>
                                Email "{validateError.duplicateEmail}" đã được sử dụng bởi phương thức đăng nhập khác.
                            </p>
                        )}
                    </div>
                    {switchLink("Bạn chưa có tài khoản", "Đăng ký", showSignUp)}
                    <p className="m-0 mt-3 text-center text-xs text-muted">
                        Việc bạn tiếp tục sử dụng trang web này đồng nghĩa bạn đồng ý với điều khoản sử dụng
                        của chúng tôi
                    </p>
                </>
            )}
            {/* Phần Đăng nhập tài khoản */}
            {isSignIn && (
                <>
                    {topBar}
                    <h2 className="m-0 text-center text-2xl font-extrabold text-ink">Đăng nhập</h2>
                    {notice && <p role="status" className="m-0 mt-3 text-center text-sm text-ink">{notice}</p>}
                    <form onSubmit={handleSubmit(handleSignInSubmit)} className="mt-6 flex flex-col gap-4">
                        <div>
                            <Input wrapperClassName="bg-soft" aria-label="Email"
                                   {...register("email", {required: "* Bắt buộc nhập trường này"})}
                                   type="email" placeholder="Nhập email"/>
                            {fieldError("email")}
                        </div>
                        <div>
                            <Input wrapperClassName="bg-soft" aria-label="Mật khẩu"
                                   {...register("password", {required: "* Bắt buộc nhập trường này"})}
                                   type="password" placeholder="Nhập mật khẩu"/>
                            {fieldError("password")}
                        </div>
                        <Button type="submit" size="lg">Đăng nhập</Button>
                    </form>
                    <p className="m-0 mt-3 text-center text-sm">
                        <button type="button" onClick={showForgot}
                                className="cursor-pointer border-0 bg-transparent p-0 font-bold text-ink underline">Quên mật khẩu?</button>
                    </p>
                    {switchLink("Bạn chưa có tài khoản ?", "Đăng ký", showSignUp)}
                </>
            )}

            {isForgot && (
                <ForgotPasswordView onBack={showSignIn} onDone={handleResetDone}/>
            )}

            {/* Phần Đăng ký tài khoản */}
            {isSignUp && (
                <>
                    {topBar}
                    <h2 className="m-0 text-center text-2xl font-extrabold text-ink">Đăng ký tài khoản</h2>
                    <form onSubmit={handleSubmit(handleSignUpSubmit)} className="mt-6 flex flex-col gap-4">
                        <div>
                            <Input wrapperClassName="bg-soft" aria-label="Email"
                                   {...register("newEmail", {required: "* Bắt buộc nhập trường này"})}
                                   type="email" placeholder="Nhập email "/>
                            {fieldError("newEmail")}
                        </div>
                        <div>
                            <Input wrapperClassName="bg-soft" aria-label="Mật khẩu"
                                   {...register("newPassword", {required: "* Bắt buộc nhập trường này"})}
                                   type="password" placeholder="Nhập mật khẩu"/>
                            {fieldError("newPassword")}
                        </div>
                        <div>
                            <Input wrapperClassName="bg-soft" aria-label="Xác nhận mật khẩu"
                                   {...register("confirmPassword", {required: "* Bắt buộc nhập trường này"})}
                                   type="password" placeholder="Xác nhận mật khẩu"/>
                            {fieldError("confirmPassword")}
                        </div>
                        <Button type="submit" size="lg">Đăng ký</Button>
                    </form>
                    {switchLink("Bạn đã có tài khoản ?", "Đăng nhập", showSignIn)}
                </>
            )}
        </>
    );

    // Trang /login: form nằm ngay trong trang (không phủ nền); nơi khác: hộp thoại.
    if (onLoginPage) {
        return isOpen
            ? <section aria-label={dialogLabel} className="mx-auto my-10 w-full max-w-[496px] rounded-card bg-card p-6 text-ink">{body}</section>
            : null;
    }
    return (
        <Modal open={isOpen} onClose={onClose} label={dialogLabel} className="max-w-[496px]">
            {body}
        </Modal>
    );
};

export default ModalMenuSignUp;
