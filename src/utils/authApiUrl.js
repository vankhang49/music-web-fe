/**
 * Gốc URL cho mọi lời gọi cần cookie đăng nhập.
 * Safari (và mọi trình duyệt trên iPhone) chặn cookie bên thứ ba: web ở vercel.app mà gọi thẳng BE ở
 * onrender.com thì cookie phiên bị bỏ. Bản trên Vercel (REACT_APP_AUTH_SAME_ORIGIN=true, đặt trong vercel.json)
 * gọi vào chính tên miền của trang, "rewrites" trong vercel.json chuyển tiếp sang BE, nên cookie là của trang.
 * Lời gọi công khai và WebSocket không cần cookie, vẫn đi thẳng tới REACT_APP_API_URL.
 */
export const authApiUrl = () =>
    process.env.REACT_APP_AUTH_SAME_ORIGIN === "true" ? "" : process.env.REACT_APP_API_URL;
