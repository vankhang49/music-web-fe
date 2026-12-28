import React, {useState} from "react";
import {ImageField} from "../../components/Appearance/ImageField";
import {useAppearance} from "../../core/contexts/AppearanceContext";
import * as appearanceService from "../../core/services/AppearanceService";
import {Button, Card, FieldError, Heading, ModeToggle, ThemePicker} from "../../ui";

const MB = 1024 * 1024;

/** Ảnh đại diện / ảnh nền: nối ImageField với API rồi cập nhật context. */
const imageActions = (kind, apply) => ({
    onUpload: async (file) => apply((await appearanceService.uploadImage(kind, file)).url),
    onLink: async (link) => apply((await appearanceService.setImageLink(kind, link)).url),
    onRemove: async () => {
        await appearanceService.removeImage(kind);
        apply(null);
    },
});

function EventSection() {
    const {appearance, event, saveSettings, setEventDisabled} = useAppearance();
    const [error, setError] = useState("");

    const toggle = async (e) => {
        setError("");
        try {
            await saveSettings({eventsEnabled: e.target.checked});
        } catch (err) {
            setError(err.response?.data?.message || "Không lưu được cài đặt, vui lòng thử lại");
        }
    };

    const enable = async () => {
        setError("");
        try {
            await setEventDisabled(false);
        } catch (err) {
            setError(err.response?.data?.message || "Không bật lại được giao diện sự kiện, vui lòng thử lại");
        }
    };

    return (
        <Card className="flex flex-col gap-4">
            <Heading level={3} as="h2" className="m-0">Giao diện sự kiện</Heading>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                <input type="checkbox" role="switch" checked={appearance.eventsEnabled} onChange={toggle}
                       className="h-5 w-5 cursor-pointer accent-[var(--acc)]"/>
                Hiện giao diện sự kiện
            </label>
            {event?.disabled && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span>Bạn đã tắt giao diện “{event.name}”.</span>
                    <Button variant="soft" size="sm" onClick={enable}>Bật lại</Button>
                </div>
            )}
            {error && <FieldError className="m-0">{error}</FieldError>}
        </Card>
    );
}

export default function MyAppearance() {
    const {status, appearance, frameUrl, refresh, setAvatarUrl, setBackgroundUrl} = useAppearance();

    let content;
    if (appearance) {
        content = (
            <>
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    <Card>
                        {/* Card không overflow-hidden để khung sự kiện quanh ảnh không bị cắt. */}
                        <ImageField label="Ảnh đại diện" shape="circle" imageUrl={appearance.avatarUrl} maxBytes={2 * MB}
                                    frameUrl={frameUrl}
                                    {...imageActions("avatar", setAvatarUrl)}/>
                    </Card>
                    <Card>
                        <ImageField label="Ảnh nền" imageUrl={appearance.backgroundUrl} maxBytes={5 * MB}
                                    {...imageActions("background", setBackgroundUrl)}/>
                    </Card>
                </div>
                <Card className="flex flex-col gap-4">
                    <Heading level={3} as="h2" className="m-0">Bộ màu và chế độ</Heading>
                    <ThemePicker/>
                    <ModeToggle/>
                </Card>
                <EventSection/>
            </>
        );
    } else if (status === "ready") {
        content = (
            <Card className="flex flex-col items-start gap-3">
                <p role="alert" className="m-0">Không tải được giao diện của bạn.</p>
                <Button variant="soft" onClick={refresh}>Thử lại</Button>
            </Card>
        );
    } else {
        content = <Card role="status" className="animate-pulse text-muted">Đang tải...</Card>;
    }

    return (
        <div className="flex flex-col gap-4 px-4 pb-6 md:px-0">
            <Heading level={1} className="m-0">Giao diện của tôi</Heading>
            {content}
        </div>
    );
}
