import React from "react";
import {Button} from "../../ui";
import {useAuth} from "../../core/contexts/AuthContext";

/** get-profile lỗi mạng/5xx: không biết có đăng nhập hay không → không chuyển trang, cho thử lại. */
export function AuthCheckError() {
    const {refresh} = useAuth();
    return (
        <div role="alert" className="mx-auto mt-24 flex max-w-sm flex-col items-center gap-4 p-6 text-center text-ink">
            <p className="m-0">Không kiểm tra được đăng nhập. Vui lòng thử lại.</p>
            <Button onClick={() => refresh()}>Thử lại</Button>
        </div>
    );
}
