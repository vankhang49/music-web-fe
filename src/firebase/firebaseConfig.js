import { initializeApp } from "firebase/app";
import { browserPopupRedirectResolver, inMemoryPersistence, initializeAuth } from "firebase/auth";

// Cấu hình web của Firebase là giá trị công khai (nằm sẵn trong bundle), chỉ dùng cho đăng nhập Google/Facebook.
const firebaseConfig = {
  apiKey: "AIzaSyB2KWgqUSNugdc5ZnQlooTYzKrpx4EP_c8",
  authDomain: "music-app-b31dc.firebaseapp.com",
  projectId: "music-app-b31dc",
  messagingSenderId: "784201762783",
  appId: "1:784201762783:web:340dee22aee1fa2f7c666a",
};

const app = initializeApp(firebaseConfig);
// Phiên đăng nhập do BE quản lý (cookie httpOnly): không để Firebase lưu refresh token trong trình duyệt.
const auth = initializeAuth(app, {
  persistence: inMemoryPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
});

export { app, auth };
