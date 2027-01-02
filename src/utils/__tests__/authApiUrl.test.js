// Lời gọi cần cookie đăng nhập phải đi qua tên miền của trang khi chạy trên Vercel (Safari chặn cookie bên thứ ba).
import vercel from "../../../vercel.json";

jest.mock("axios", () => {
    const api = {get: jest.fn(), post: jest.fn(), interceptors: {request: {use: jest.fn()}, response: {use: jest.fn()}}};
    return {__esModule: true, default: {...api, defaults: {}, create: jest.fn(() => api)}};
});
jest.mock("firebase/auth", () => ({
    signInWithPopup: jest.fn(), signOut: jest.fn(), GoogleAuthProvider: class { setCustomParameters() {} }, FacebookAuthProvider: class {},
}));
jest.mock("../../firebase/firebaseConfig", () => ({auth: {}}));

const OLD = {...process.env};
afterEach(() => {
    process.env = {...OLD};
});

const urls = async (sameOrigin) => {
    process.env.REACT_APP_API_URL = "https://be.example.test";
    if (sameOrigin) process.env.REACT_APP_AUTH_SAME_ORIGIN = "true";
    const out = {};
    let run;
    jest.isolateModules(() => {
        const axios = require("axios").default;
        const fire = require("firebase/auth");
        axios.post.mockResolvedValue({data: {}});
        axios.create.mockReturnValue({post: axios.post, interceptors: {request: {use: jest.fn()}, response: {use: jest.fn()}}});
        fire.signInWithPopup.mockResolvedValue({user: {getIdToken: async () => "t"}});
        fire.signOut.mockResolvedValue();
        require("../axiosClient");
        out.client = axios.create.mock.calls[0][0].baseURL;
        const auth = require("../../core/services/AuthenticationService");
        const google = require("../../firebase/auth");
        const playlists = require("../../core/services/PlayListService");
        run = async () => {
            await auth.login({});
            await google.doSignInWithGoogle();
            await playlists.savePlaylistUser({});
            out.posts = axios.post.mock.calls.map(([url]) => url);
        };
    });
    await run();
    return out;
};

const PATHS = ["/api/auth/authenticate", "/api/auth/oauth2-login", "/api/public/playlists"];

test("trên Vercel: gọi tên miền của trang, và vercel.json có đường chuyển tiếp cho từng lời gọi", async () => {
    expect(await urls(true)).toEqual({client: "/api/auth", posts: PATHS});
    expect(vercel.buildCommand).toContain("REACT_APP_AUTH_SAME_ORIGIN=true");
    const sources = vercel.rewrites.map((r) => r.source);
    expect(sources).toEqual(["/api/auth/:path*", "/api/public/playlists"]);
    vercel.rewrites.forEach((r) => expect(r.destination.endsWith(r.source)).toBe(true));
});

test("chạy ở máy: gọi thẳng REACT_APP_API_URL", async () => {
    const be = "https://be.example.test";
    expect(await urls(false)).toEqual({client: `${be}/api/auth`, posts: PATHS.map((p) => be + p)});
});
