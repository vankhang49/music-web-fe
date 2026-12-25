import axios from "axios";
import {signInWithPopup} from "firebase/auth";
import {auth} from "../firebaseConfig";
import {doSignInWithFacebook, doSignInWithGoogle} from "../auth";

jest.mock("axios", () => ({__esModule: true, default: {post: jest.fn()}}));
jest.mock("firebase/auth", () => ({
    signInWithPopup: jest.fn(),
    GoogleAuthProvider: class { setCustomParameters() {} },
    FacebookAuthProvider: class { setCustomParameters() {} },
}));
jest.mock("../firebaseConfig", () => ({auth: {name: "auth"}}));

describe.each([
    ["Google", doSignInWithGoogle],
    ["Facebook", doSignInWithFacebook],
])("đăng nhập %s", (_, signIn) => {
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
