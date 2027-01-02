import React, {useState} from "react";
import {useAppearance} from "../../core/contexts/AppearanceContext";
import {IoClose} from "react-icons/io5";
import {Button, FieldError, IconButton, Modal, Text} from "../../ui";

// Popup sự kiện luôn sáng, kể cả khi trang ở chế độ tối.
const LIGHT = {
    "--ink": "#2a1a14", "--muted": "#6d5348", "--line": "rgba(42, 26, 20, .28)",
    "--soft": "rgba(255, 255, 255, .8)", "--card": "#fff8ec",
};

/** Thông báo gói sự kiện, mỗi ngày một lần. Đóng bằng bất kỳ cách nào (trừ tắt sự kiện) đều tính là "Tuyệt". */
export function EventPopup() {
    const {event, popupDue, setEventDisabled, markSeen} = useAppearance();
    // Đang chờ BE tắt sự kiện: giữ popup mở dù trạng thái lạc quan đã tắt, để còn báo lỗi.
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    // Ảnh nền tải lỗi thì ẩn; nhớ theo URL để gói khác vẫn hiện ảnh của nó.
    const [brokenUrl, setBrokenUrl] = useState(null);
    const open = Boolean(event) && (popupDue || pending);

    const dismiss = () => {
        if (pending) return;
        setError("");
        markSeen({popup: true});
    };

    const turnOff = async () => {
        setPending(true);
        setError("");
        try {
            await setEventDisabled(true);
            markSeen({popup: true});
        } catch (e) {
            setError(e.response?.data?.message || "Không tắt được giao diện sự kiện. Hãy thử lại.");
        } finally {
            setPending(false);
        }
    };

    const image = event?.backgroundUrl && event.backgroundUrl !== brokenUrl ? event.backgroundUrl : null;

    return (
        <Modal open={open} onClose={dismiss} label={event?.name} className="bg-[#fff8ec] p-0"
               backdropClassName="bg-black/20 [-webkit-backdrop-filter:blur(6px)] [backdrop-filter:blur(6px)]">
            <div className="relative isolate shrink-0 overflow-hidden text-ink" style={LIGHT}>
                {image && (
                    <>
                        <img src={image} alt="" onError={() => setBrokenUrl(image)}
                             className="block aspect-video w-full object-cover"/>
                        {/* Nền lấy màu từ chính ảnh sự kiện: ảnh làm mờ dưới một lớp kem. */}
                        <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
                            <img src={image} alt="" className="h-full w-full object-cover [filter:blur(36px)] [transform:scale(1.4)]"/>
                            <div className="absolute inset-0 bg-[#fff8ec]/70"/>
                        </div>
                    </>
                )}
                <IconButton label="Đóng" size={36} onClick={dismiss} className="absolute right-4 top-4">
                    <IoClose size={18} aria-hidden="true"/>
                </IconButton>
                <div className="p-6">
                    <h2 className={`m-0 text-2xl font-black ${image ? "" : "pr-12"}`}>{event?.name}</h2>
                    {event?.message && <Text className="m-0 mt-3 whitespace-pre-line">{event.message}</Text>}
                    {error && <FieldError className="m-0 mt-3 text-sm">{error}</FieldError>}
                    <div className="mt-6 flex flex-wrap justify-end gap-3">
                        <Button variant="outline" onClick={turnOff} disabled={pending}>Tắt giao diện sự kiện</Button>
                        <Button onClick={dismiss} disabled={pending} autoFocus>Tuyệt</Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
