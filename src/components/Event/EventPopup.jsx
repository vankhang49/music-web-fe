import React, {useState} from "react";
import {useAppearance} from "../../core/contexts/AppearanceContext";
import {Button, FieldError, Modal, Text} from "../../ui";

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

    return (
        <Modal open={open} onClose={dismiss} title={event?.name}>
            {event?.message && <Text className="m-0 whitespace-pre-line">{event.message}</Text>}
            {event?.backgroundUrl && event.backgroundUrl !== brokenUrl && (
                <img src={event.backgroundUrl} alt="" onError={() => setBrokenUrl(event.backgroundUrl)}
                     className="mt-3 aspect-video w-full shrink-0 rounded-card object-cover"/>
            )}
            {error && <FieldError className="m-0 mt-3 text-sm">{error}</FieldError>}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button variant="outline" onClick={turnOff} disabled={pending}>Tắt giao diện sự kiện</Button>
                <Button onClick={dismiss} disabled={pending} autoFocus>Tuyệt</Button>
            </div>
        </Modal>
    );
}
