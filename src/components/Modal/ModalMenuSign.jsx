import {useEffect, useState} from "react";
import {Button, FieldError, IconButton, Input, Modal} from "../../ui";
import {CiUser} from "react-icons/ci";
import {ReactComponent as Google} from "../../assets/icons/icons8-google.svg";
import {ReactComponent as Facebook} from "../../assets/icons/icons8-facebook.svg";
import {useForm} from "react-hook-form";
import {toast} from "react-toastify";
import * as authenticationService from "../../core/services/AuthenticationService";
import {FaArrowLeftLong} from "react-icons/fa6";
import {IoMdClose} from "react-icons/io";
import {doSignInWithFacebook, doSignInWithGoogle} from '../../firebase'
import {useAuth} from "../../core/contexts/AuthContext";
import {ForgotPasswordView} from "./ForgotPasswordView";

const NETWORK_MESSAGE = "Lỗi mạng, vui lòng thử lại";
// Đăng nhập 200 nhưng get-profile ngay sau đó không xác nhận phiên.
const SESSION_NOT_STORED = "SESSION_NOT_STORED";
const PROFILE_UNAVAILABLE = "PROFILE_UNAVAILABLE";
const AFTER_LOGIN_MESSAGES = {
    [SESSION_NOT_STORED]: "Đăng nhập thành công nhưng trình duyệt không lưu được phiên, hãy kiểm tra chặn cookie",
    [PROFILE_UNAVAILABLE]: "Không tải được thông tin tài khoản, vui lòng thử lại",
};
const afterLoginError = (code) => Object.assign(new Error(AFTER_LOGIN_MESSAGES[code]), {code});
const SILENT_SOCIAL_CODES = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
const SOCIAL_CODE_MESSAGES = {
    "auth/popup-blocked": "Trình duyệt đã chặn cửa sổ đăng nhập, hãy cho phép popup rồi thử lại",
    "auth/network-request-failed": NETWORK_MESSAGE,
    "auth/account-exists-with-different-credential": "Email này đã đăng ký bằng phương thức khác",
};

const ModalMenuSignUp = ({isOpen, onClose, initialView}) => {

    const [isSignIn, setIsSignIn] = useState(false);
    const [isSignUp, setIsSignUp] = useState(initialView === "signup");
    const [isForgot, setIsForgot] = useState(false);
    const [notice, setNotice] = useState("");
    const {refresh} = useAuth();
    const {
        register,
        handleSubmit,
        formState: {errors},
        reset,
        setFocus,
    } = useForm({criteriaMode: "all"});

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
    // JWT nằm trong cookie httpOnly do máy chủ đặt; thông tin người dùng lấy lại từ get-profile
    // và chỉ giữ trong bộ nhớ (không ghi localStorage/sessionStorage).
    const completeLogin = async (data, successMessage) => {
        const okStatus = data?.statusCode === undefined || data.statusCode === 200;
        if (!okStatus || data.userId === undefined || data.userId === null) {
            throw new Error("Phản hồi đăng nhập không hợp lệ");
        }
        // Xác định trước khi refresh(): trang /login (LoginPage) tự chuyển đi khi trạng thái thành authenticated,
        // nên ở đó hộp thoại không tự đóng hay navigate.
        const onLogin = window.location.pathname === "/login";
        const {status} = await refresh();
        // get-profile 401 sau khi BE đã đặt cookie → trình duyệt không lưu/gửi cookie; 5xx/mạng → error.
        if (status === "guest") throw afterLoginError(SESSION_NOT_STORED);
        if (status !== "authenticated") throw afterLoginError(PROFILE_UNAVAILABLE);
        if (!onLogin) onClose?.();
        toast.success(successMessage);
    };

    const handleSignInSubmit = async (data) => {
        try {
            const userData = await authenticationService.login(data);
            await completeLogin(userData, "Đăng nhập thành công!");
            reset();
        } catch (error) {
            setValidateError(error);
            // Lỗi từ máy chủ/mạng đã được login() báo; chỉ báo thêm cho lỗi khác.
            if (AFTER_LOGIN_MESSAGES[error.code]) toast.error(error.message);
            else if (!error.isAxiosError) toast.error("Đăng nhập thất bại");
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

    const logIn = async (userData) => {
        if (userData.data.statusCode === 200) {
            await completeLogin(userData.data, userData.data.message);
            reset();
        }
    }

    // Lỗi đăng nhập Google/Facebook. Người dùng tự đóng popup/từ chối thì không coi là lỗi.
    const handleSocialError = (error) => {
        if (SILENT_SOCIAL_CODES.includes(error.code)) return;
        if (AFTER_LOGIN_MESSAGES[error.code]) {
            toast.error(error.message);
            return;
        }
        const known = error.response?.data?.message
            || (error.isAxiosError && !error.response ? NETWORK_MESSAGE : SOCIAL_CODE_MESSAGES[error.code]);
        if (!known) console.error(error);
        toast.error(known || "Đăng nhập thất bại, thử lại sau");
    };

    const onGoogleSignIn = async () => {
        try {
            await logIn(await doSignInWithGoogle());
        } catch (error) {
            handleSocialError(error);
        }
    };

    const onFacebookSignIn = async () => {
        try {
            await logIn(await doSignInWithFacebook());
        } catch (error) {
            handleSocialError(error);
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
