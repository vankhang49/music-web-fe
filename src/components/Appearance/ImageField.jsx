import React, {useId, useState} from "react";
import {Avatar, Button, FieldError, Input, Label} from "../../ui";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_LINK = 500;
const LINK_MESSAGE = "Link ảnh phải bắt đầu bằng https:// và dài tối đa 500 ký tự";
const FALLBACK_MESSAGE = "Không đổi được ảnh, vui lòng thử lại";

/**
 * Một ảnh đổi được: xem trước, tải file lên, dán link, gỡ.
 * Chỉ lo giao diện và kiểm tra phía FE; onUpload(file) / onLink(url) / onRemove() trả promise,
 * ném lỗi axios thì hiện message của server. shape="circle" cho ảnh đại diện (kèm frameUrl nếu có).
 * preview thay phần xem trước khi đã có ảnh; không truyền onRemove thì không có nút gỡ.
 */
export function ImageField({label, imageUrl, maxBytes, onUpload, onLink, onRemove, shape = "wide", frameUrl, preview: customPreview}) {
    const id = useId();
    const [link, setLink] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const run = async (action) => {
        setError("");
        setBusy(true);
        try {
            await action();
            return true;
        } catch (e) {
            setError(e.response?.data?.message || FALLBACK_MESSAGE);
            return false;
        } finally {
            setBusy(false);
        }
    };

    const pickFile = (e) => {
        const file = e.target.files?.[0];
        // Xoá giá trị để chọn lại đúng file đó vẫn phát sự kiện change.
        e.target.value = "";
        if (!file) return;
        // Chặn trước khi gửi: server có thể cắt kết nối với file quá lớn nên không trả được câu lỗi.
        if (file.size > maxBytes) {
            setError(`Ảnh quá lớn (tối đa ${Math.round(maxBytes / (1024 * 1024))} MB)`);
            return;
        }
        run(() => onUpload(file));
    };

    const submitLink = async (e) => {
        e.preventDefault();
        const url = link.trim();
        if (!url.startsWith("https://") || url.length > MAX_LINK) {
            setError(LINK_MESSAGE);
            return;
        }
        if (await run(() => onLink(url))) setLink("");
    };

    const preview = `Xem trước ${label}`;
    const circle = shape === "circle";

    return (
        <section aria-label={label} aria-busy={busy || undefined} className="flex flex-col gap-4">
            <h2 className="m-0 text-lg font-extrabold text-ink">{label}</h2>
            {imageUrl && customPreview}
            {imageUrl && !customPreview && circle && <Avatar src={imageUrl} alt={preview} size={112} frameUrl={frameUrl} className="self-start"/>}
            {imageUrl && !customPreview && !circle && <img src={imageUrl} alt={preview} className="aspect-video w-full max-w-md rounded-[24px] object-cover"/>}
            {!imageUrl && (
                <div className={`flex items-center justify-center bg-soft text-sm text-muted ${circle ? "h-28 w-28 rounded-full" : "aspect-video w-full max-w-md rounded-[24px]"}`}>
                    Chưa có ảnh
                </div>
            )}
            <div className="flex flex-col gap-2">
                <Label htmlFor={`${id}-file`}>Tải ảnh lên</Label>
                <input id={`${id}-file`} type="file" accept={ACCEPT} disabled={busy} onChange={pickFile}
                       className="max-w-full text-sm text-muted"/>
            </div>
            <form className="flex flex-col gap-2" onSubmit={submitLink} noValidate>
                <Label htmlFor={`${id}-link`}>Link ảnh</Label>
                <div className="flex flex-wrap gap-2">
                    <Input id={`${id}-link`} type="url" placeholder="https://..." value={link} disabled={busy}
                           onChange={(e) => setLink(e.target.value)} wrapperClassName="min-w-[200px] flex-1 !bg-soft"/>
                    <Button type="submit" variant="soft" disabled={busy}>Dùng link</Button>
                </div>
            </form>
            {imageUrl && onRemove && (
                <Button variant="outline" size="sm" className="self-start" disabled={busy} onClick={() => run(onRemove)}>
                    Gỡ ảnh
                </Button>
            )}
            {busy && <p role="status" className="m-0 text-xs text-muted">Đang lưu ảnh...</p>}
            {error && <FieldError className="m-0">{error}</FieldError>}
        </section>
    );
}
