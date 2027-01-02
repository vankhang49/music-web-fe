import {signInWithPopup, signOut, GoogleAuthProvider, FacebookAuthProvider} from "firebase/auth";
import axios from "axios";
import {authApiUrl} from "../utils/authApiUrl";
import {auth} from "./firebaseConfig";

// Mở popup của nhà cung cấp rồi đổi ID token Firebase lấy phiên đăng nhập của BE.
const signInWithProvider = async (Provider) => {
    const provider = new Provider();
    provider.setCustomParameters({
        prompt: 'consent'
    });

    const result = await signInWithPopup(auth, provider);
    try {
        const idToken = await result.user.getIdToken();
        return await axios.post(`${authApiUrl()}/api/auth/oauth2-login`, idToken, {
            headers: {"Content-Type": "text/plain"},
            withCredentials: true,
        });
    } finally {
        // Firebase chỉ dùng để lấy ID token, không giữ phiên; lỗi signOut không được che kết quả đăng nhập.
        await signOut(auth).catch(() => {});
    }
};

// Google Sign-In
export const doSignInWithGoogle = () => signInWithProvider(GoogleAuthProvider);

// Facebook Sign-In
export const doSignInWithFacebook = () => signInWithProvider(FacebookAuthProvider);
