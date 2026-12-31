import React, {useState} from "react";
import {ImageField} from "../../components/Appearance/ImageField";
import {useAppearance} from "../../core/contexts/AppearanceContext";
import * as appearanceService from "../../core/services/AppearanceService";
import {Button, Card, FieldError, Heading, ModeToggle, ThemePicker} from "../../ui";
import {useAuth} from "../../core/contexts/AuthContext";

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
            <label className="flex cursor-pointer items-center justify-between gap-4">
                <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-ink">Hiện giao diện sự kiện</span>
                    <span className="text-xs text-muted">Nền, khung ảnh đại diện và bài hát của các dịp lễ.</span>
                </span>
                <span className="relative inline-flex shrink-0">
                    <input type="checkbox" role="switch" checked={appearance.eventsEnabled} onChange={toggle}
                           aria-label="Hiện giao diện sự kiện" className="peer sr-only"/>
                    <span aria-hidden="true"
                          className="h-7 w-12 rounded-full bg-line transition-colors peer-checked:bg-acc peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--acc)]"/>
                    <span aria-hidden="true"
                          className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${appearance.eventsEnabled ? "translate-x-5" : ""}`}/>
                </span>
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
    const {user} = useAuth();

    let content;
    if (appearance) {
        content = (
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="flex flex-col gap-4">
                    <Card>
                        {/* Card không overflow-hidden để khung sự kiện quanh ảnh không bị cắt. */}
                        <ImageField label="Ảnh đại diện" shape="circle" imageUrl={appearance.avatarUrl} maxBytes={2 * MB}
                                    frameUrl={frameUrl} fallbackName={user?.fullName}
                                    {...imageActions("avatar", setAvatarUrl)}/>
                    </Card>
                    <Card className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <Heading level={3} as="h2" className="m-0">Bộ màu và chế độ</Heading>
                            <div className="flex items-center gap-2 text-sm text-muted">
                                Sáng / tối <ModeToggle/>
                            </div>
                        </div>
                        <ThemePicker/>
                    </Card>
                </div>
                <div className="flex flex-col gap-4">
                    <Card>
                        <ImageField label="Ảnh nền" imageUrl={appearance.backgroundUrl} maxBytes={5 * MB}
                                    {...imageActions("background", setBackgroundUrl)}/>
                    </Card>
                    <EventSection/>
                </div>
            </div>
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
            <div className="flex flex-col gap-1">
                <Heading level={1} className="m-0">Giao diện của tôi</Heading>
                <p className="m-0 text-sm text-muted">Ảnh đại diện, ảnh nền và màu sắc được lưu theo tài khoản của bạn.</p>
            </div>
            {content}
        </div>
    );
}
