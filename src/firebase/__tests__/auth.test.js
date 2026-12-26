import axios from "axios";
import {signInWithPopup, signOut} from "firebase/auth";
import {auth} from "../firebaseConfig";
import {doSignInWithFacebook, doSignInWithGoogle} from "../auth";

jest.mock("axios", () => ({__esModule: true, default: {post: jest.fn()}}));
jest.mock("firebase/auth", () => ({
    signInWithPopup: jest.fn(),
    signOut: jest.fn(),
    GoogleAuthProvider: class { setCustomParameters() {} },
    FacebookAuthProvider: class { setCustomParameters() {} },
}));
jest.mock("../firebaseConfig", () => ({auth: {name: "auth"}}));

describe.each([
    ["Google", doSignInWithGoogle],
    ["Facebook", doSignInWithFacebook],
])("đăng nhập %s", (_, signIn) => {
    beforeEach(() => {
        signOut.mockReset();
        signOut.mockResolvedValue();
    });

    const popupReturns = (getIdToken) => signInWithPopup.mockResolvedValue({user: {getIdToken}});

    // Phiên đăng nhập là của BE (cookie httpOnly), không giữ phiên Firebase trong trình duyệt.
    test("signOut khỏi Firebase sau khi đã lấy ID token", async () => {
        const getIdToken = jest.fn().mockResolvedValue("id-token");
        popupReturns(getIdToken);
        axios.post.mockResolvedValue({data: {statusCode: 200}});

        await signIn();

        expect(signOut).toHaveBeenCalledWith(auth);
        expect(signOut.mock.invocationCallOrder[0]).toBeGreaterThan(getIdToken.mock.invocationCallOrder[0]);
    });

    test("BE lỗi vẫn signOut và giữ nguyên lỗi của BE", async () => {
        popupReturns(jest.fn().mockResolvedValue("id-token"));
        const error = new Error("409");
        axios.post.mockRejectedValue(error);

        await expect(signIn()).rejects.toBe(error);
        expect(signOut).toHaveBeenCalledWith(auth);
    });

    test("signOut lỗi không làm hỏng đăng nhập", async () => {
        popupReturns(jest.fn().mockResolvedValue("id-token"));
        const response = {data: {statusCode: 200}};
        axios.post.mockResolvedValue(response);
        signOut.mockRejectedValue(new Error("signOut"));

        await expect(signIn()).resolves.toBe(response);
    });

    test("gửi ID token dạng text/plain sang BE", async () => {
        const getIdToken = jest.fn().mockResolvedValue("id-token");
        signInWithPopup.mockResolvedValue({user: {getIdToken, accessToken: "khong-dung"}});
        const response = {data: {statusCode: 200}};
        axios.post.mockResolvedValue(response);

        await expect(signIn()).resolves.toBe(response);
        expect(signInWithPopup).toHaveBeenCalledWith(auth, expect.anything());
        expect(axios.post).toHaveBeenCalledWith(
            `${process.env.REACT_APP_API_URL}/api/auth/oauth2-login`,
            "id-token",
            {headers: {"Content-Type": "text/plain"}, withCredentials: true},
        );
    });
});
