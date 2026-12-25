import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Cấu hình web của Firebase là giá trị công khai (nằm sẵn trong bundle), chỉ dùng cho đăng nhập Google/Facebook.
const firebaseConfig = {
  apiKey: "AIzaSyB2KWgqUSNugdc5ZnQlooTYzKrpx4EP_c8",
  authDomain: "music-app-b31dc.firebaseapp.com",
  projectId: "music-app-b31dc",
  messagingSenderId: "784201762783",
  appId: "1:784201762783:web:340dee22aee1fa2f7c666a",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { app, auth };
