import {browserPopupRedirectResolver, inMemoryPersistence, initializeAuth} from "firebase/auth";

jest.mock("firebase/app", () => ({initializeApp: jest.fn(() => ({name: "app"}))}));
jest.mock("firebase/auth", () => ({
    initializeAuth: jest.fn(() => ({name: "auth"})),
    inMemoryPersistence: {type: "NONE"},
    browserPopupRedirectResolver: {name: "popup"},
}));

// CRA bật resetMocks nên phải nạp module trong test rồi mới xét lời gọi.
test("Firebase Auth chỉ giữ phiên trong bộ nhớ, vẫn đăng nhập được bằng popup", () => {
    const {auth} = require("../firebaseConfig");

    expect(initializeAuth).toHaveBeenCalledWith(expect.anything(), {
        persistence: inMemoryPersistence,
        popupRedirectResolver: browserPopupRedirectResolver,
    });
    expect(auth).toBe(initializeAuth.mock.results[0].value);
});
