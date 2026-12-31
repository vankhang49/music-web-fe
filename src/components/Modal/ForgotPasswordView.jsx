import {useEffect, useRef, useState} from "react";
import {useForm} from "react-hook-form";
import {Button, FieldError, Input} from "../../ui";
import * as passwordResetService from "../../core/services/PasswordResetService";
import {
    RESEND_COOLDOWN_SECONDS, codeRules, confirmPasswordRules, emailRules, newPasswordRules,
    digitsOnly, resetErrorMessage, useCountdown,
} from "./passwordResetForm";

const linkBtn = "cursor-pointer border-0 bg-transparent p-0 font-bold text-ink underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50";

/** Quên mật khẩu hai bước dùng mã email, nằm trong thẻ đăng nhập (không có route riêng). */
export function ForgotPasswordView({initialEmail = "", onBack, onDone}) {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState(initialEmail);
    const [notice, setNotice] = useState("");
    const [serverError, setServerError] = useState("");
    const [busy, setBusy] = useState(false);
    const [left, setLeft] = useCountdown();
    const emailForm = useForm({defaultValues: {email: initialEmail}});
    const confirmForm = useForm({defaultValues: {code: "", newPassword: "", confirmPassword: ""}});
    const newPassword = useRef("");
    newPassword.current = confirmForm.watch("newPassword");
    const inFlight = useRef(false); // chặn gửi trùng khi bấm Enter hai lần liên tiếp
    const {setFocus: focusEmailField} = emailForm;
    const {setFocus: focusConfirmField} = confirmForm;

    // Đổi bước: nút bị gỡ khỏi DOM nên đưa focus vào ô nhập của bước mới.
    useEffect(() => {
        if (step === 1) focusEmailField("email");
        else focusConfirmField("code");
    }, [step, focusEmailField, focusConfirmField]);

    const send = async (address) => {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setServerError("");
        try {
            const res = await passwordResetService.requestPasswordReset(address);
            setEmail(address);
            setNotice(res?.message || "Nếu email tồn tại, mã đặt lại mật khẩu đã được gửi.");
            setLeft(RESEND_COOLDOWN_SECONDS);
            setStep(2);
            if (step === 2) focusConfirmField("code"); // gửi lại mã: giữ focus ở ô mã
        } catch (e) {
            setServerError(resetErrorMessage(e));
        } finally {
            inFlight.current = false;
            setBusy(false);
        }
    };

    const confirm = async (data) => {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setServerError("");
        try {
            await passwordResetService.confirmPasswordReset({email, ...data});
            onDone(email);
        } catch (e) {
            setServerError(resetErrorMessage(e));
        } finally {
            inFlight.current = false;
            setBusy(false);
        }
    };

    const onCodePaste = (e) => {
        e.preventDefault();
        confirmForm.setValue("code", digitsOnly(e.clipboardData.getData("text")), {shouldValidate: confirmForm.formState.isSubmitted});
    };

    const err = (form, name) => {
        const message = form.formState.errors?.[name]?.message;
        return message ? <FieldError className="m-0 mt-1 pl-4">{message}</FieldError> : null;
    };
    const alertBox = serverError ? (
        <p role="alert" className="m-0 text-sm text-down">{serverError}</p>
    ) : null;
    const backLink = (
        <p className="m-0 mt-4 text-center text-sm">
            <button type="button" onClick={onBack} className={linkBtn}>Quay lại đăng nhập</button>
        </p>
    );

    if (step === 1) {
        return (
            <>
                <h2 className="m-0 text-center text-2xl font-extrabold text-ink">Quên mật khẩu</h2>
                <p className="m-0 mt-2 text-center text-sm text-muted">Nhập email tài khoản, chúng tôi sẽ gửi mã xác nhận 6 số.</p>
                <form onSubmit={emailForm.handleSubmit((d) => send(d.email.trim()))} noValidate className="mt-6 flex flex-col gap-4">
                    <div>
                        <Input wrapperClassName="bg-soft" aria-label="Email" type="email" placeholder="Nhập email"
                               autoComplete="email" invalid={!!emailForm.formState.errors.email}
                               {...emailForm.register("email", emailRules)}/>
                        {err(emailForm, "email")}
                    </div>
                    {alertBox}
                    <Button type="submit" size="lg" disabled={busy}>{busy ? "Đang gửi..." : "Gửi mã"}</Button>
                </form>
                {backLink}
            </>
        );
    }

    return (
        <>
            <h2 className="m-0 text-center text-2xl font-extrabold text-ink">Đặt lại mật khẩu</h2>
            <p role="status" className="m-0 mt-2 text-center text-sm text-muted">{notice}</p>
            <form onSubmit={confirmForm.handleSubmit(confirm)} noValidate className="mt-6 flex flex-col gap-4">
                <div>
                    <Input wrapperClassName="bg-soft" aria-label="Mã xác nhận" placeholder="Mã 6 số" inputMode="numeric"
                           maxLength={6} autoComplete="one-time-code" invalid={!!confirmForm.formState.errors.code}
                           onPaste={onCodePaste}
                           {...confirmForm.register("code", {...codeRules, onChange: (e) => {e.target.value = digitsOnly(e.target.value);}})}/>
                    {err(confirmForm, "code")}
                </div>
                <div>
                    <Input wrapperClassName="bg-soft" aria-label="Mật khẩu mới" type="password" placeholder="Mật khẩu mới"
                           autoComplete="new-password" invalid={!!confirmForm.formState.errors.newPassword}
                           {...confirmForm.register("newPassword", newPasswordRules)}/>
                    {err(confirmForm, "newPassword")}
                </div>
                <div>
                    <Input wrapperClassName="bg-soft" aria-label="Xác nhận mật khẩu mới" type="password" placeholder="Xác nhận mật khẩu mới"
                           autoComplete="new-password" invalid={!!confirmForm.formState.errors.confirmPassword}
                           {...confirmForm.register("confirmPassword", confirmPasswordRules(() => newPassword.current))}/>
                    {err(confirmForm, "confirmPassword")}
                </div>
                {alertBox}
                <Button type="submit" size="lg" disabled={busy}>{busy ? "Đang xử lý..." : "Đặt lại mật khẩu"}</Button>
            </form>
            <p className="m-0 mt-4 text-center text-sm text-muted">
                Chưa nhận được mã?{" "}
                <button type="button" className={linkBtn} disabled={left > 0 || busy} onClick={() => send(email)}>
                    {left > 0 ? `Gửi lại mã (${left}s)` : "Gửi lại mã"}
                </button>
            </p>
            {backLink}
        </>
    );
}
