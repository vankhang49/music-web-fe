import React, {useId, useRef, useState} from "react";
import {IoCloudUploadOutline, IoImageOutline, IoTrashOutline} from "react-icons/io5";
import {Avatar, Button, FieldError, Input} from "../../ui";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_LINK = 500;
const LINK_MESSAGE = "Link ảnh phải bắt đầu bằng https:// và dài tối đa 500 ký tự";
const FALLBACK_MESSAGE = "Không đổi được ảnh, vui lòng thử lại";

/**
 * Một ảnh đổi được: xem trước, tải file lên, dán link, gỡ.
 * Chỉ lo giao diện và kiểm tra phía FE; onUpload(file) / onLink(url) / onRemove() trả promise,
 * ném lỗi axios thì hiện message của server. shape="circle" cho ảnh đại diện (kèm frameUrl nếu có,
 * fallbackName để hiện chữ cái đầu khi chưa có ảnh hoặc ảnh lỗi).
 * preview thay phần xem trước khi đã có ảnh; không truyền onRemove thì không có nút gỡ.
 */
export function ImageField({label, imageUrl, maxBytes, onUpload, onLink, onRemove, shape = "wide", frameUrl,
                               fallbackName, preview: customPreview}) {
    const id = useId();
    const fileRef = useRef(null);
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

    const openPicker = () => {
        if (!busy) fileRef.current?.click();
    };

    const previewLabel = `Xem trước ${label}`;
    const circle = shape === "circle";
    const mb = Math.round(maxBytes / (1024 * 1024));

    let previewNode;
    if (imageUrl && customPreview) {
        previewNode = customPreview;
    } else if (circle) {
        previewNode = imageUrl
            ? <Avatar src={imageUrl} alt={previewLabel} name={fallbackName} size={112} frameUrl={frameUrl} className="shrink-0"/>
            : <Avatar name={fallbackName} size={112} frameUrl={frameUrl} className="shrink-0"/>;
    } else if (imageUrl) {
        previewNode = <img src={imageUrl} alt={previewLabel} className="aspect-[21/9] max-h-56 w-full rounded-[24px] object-cover"/>;
    } else {
        previewNode = (
            <div aria-hidden="true" onClick={openPicker}
                 className="flex aspect-[21/9] max-h-56 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[24px] border-2 border-dashed border-line bg-soft text-muted transition-colors hover:text-ink">
                <IoImageOutline size={32}/>
                <span className="text-sm font-semibold">Chưa có ảnh, bấm để chọn</span>
            </div>
        );
    }

    const actions = (
        <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} id={`${id}-file`} type="file" accept={ACCEPT} disabled={busy} onChange={pickFile}
                   className="peer sr-only"/>
            <label htmlFor={`${id}-file`}
                   className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-acc px-5 text-sm font-bold text-on-acc transition-opacity hover:opacity-90 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--acc)] peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                <IoCloudUploadOutline size={18} aria-hidden="true"/>
                Tải ảnh lên
            </label>
            {imageUrl && onRemove && (
                <Button variant="outline" disabled={busy} onClick={() => run(onRemove)}>
                    <IoTrashOutline size={16} aria-hidden="true"/>
                    Gỡ ảnh
                </Button>
            )}
        </div>
    );

    return (
        <section aria-label={label} aria-busy={busy || undefined} className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 className="m-0 text-lg font-extrabold text-ink">{label}</h2>
                <span className="text-xs text-muted">JPG, PNG, WebP · tối đa {mb} MB</span>
            </div>
            {circle ? (
                <div className="flex flex-wrap items-center gap-5">
                    {previewNode}
                    <div className="flex flex-col gap-2">
                        {actions}
                        <p className="m-0 text-xs text-muted">Ảnh vuông nhìn đẹp nhất.</p>
                    </div>
                </div>
            ) : (
                <>
                    {previewNode}
                    {actions}
                </>
            )}
            <form className="flex flex-col gap-2" onSubmit={submitLink} noValidate>
                <span aria-hidden="true" className="text-xs font-semibold text-muted">Hoặc dán link ảnh</span>
                <div className="flex gap-2">
                    <Input id={`${id}-link`} type="url" aria-label="Link ảnh" placeholder="https://..." value={link}
                           disabled={busy} onChange={(e) => {
                        setLink(e.target.value);
                        if (error) setError("");
                    }} wrapperClassName="min-w-0 flex-1 !bg-soft"/>
                    <Button type="submit" variant="soft" disabled={busy}>Dùng link</Button>
                </div>
            </form>
            {busy && <p role="status" className="m-0 text-xs text-muted">Đang lưu ảnh...</p>}
            {error && <FieldError className="m-0">{error}</FieldError>}
        </section>
    );
}
