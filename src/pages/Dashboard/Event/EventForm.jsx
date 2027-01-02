import React, {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router-dom";
import {toast} from "react-toastify";
import {Avatar, Button, Container, CoverImage, Field, FieldError, Input, SearchInput, Textarea} from "../../../ui";
import {BackIcon, Chip, ChipList, FormGrid, PageHeader, Panel} from "../DashboardParts";
import {ImageField} from "../../../components/Appearance/ImageField";
import useDebounce from "../../../hooks/UseDebounce";
import * as eventService from "../../../core/services/EventAdminService";
import * as songService from "../../../core/services/SongService";
import * as searchService from "../../../core/services/SearchService";
import * as catalogService from "../../../core/services/CatalogService";
import CatalogTrackList, {CatalogSkeleton} from "../../../components/Catalog/CatalogTrackList";
import {addTrackErrorMessage} from "../../../utils/catalogErrors";

const MAX_IMAGE = 5 * 1024 * 1024;
const EMPTY = {name: "", message: "", startDate: "", endDate: "", songId: null, songTitle: null, enabled: true};

const toForm = (event) => ({
    name: event.name || "",
    message: event.message || "",
    startDate: event.startDate || "",
    endDate: event.endDate || "",
    songId: event.songId ?? null,
    songTitle: event.songTitle ?? null,
    enabled: event.enabled,
});

// Cùng luật và cùng câu lỗi với BE.
const validate = ({name, message, startDate, endDate}) => {
    if (!name.trim() || name.trim().length > 100) return "Tên gói phải có từ 1 đến 100 ký tự";
    if (message.trim().length > 300) return "Lời chào dài tối đa 300 ký tự";
    if (!startDate || !endDate) return "Phải chọn ngày bắt đầu và ngày kết thúc";
    if (startDate > endDate) return "Ngày bắt đầu phải trước hoặc trùng ngày kết thúc";
    return "";
};

/** Tìm bài để gắn vào gói: bài đã có trong hệ thống, hoặc bài ở kho nhạc (chọn thì thêm vào hệ thống luôn). */
function SongPicker({songId, songTitle, onChange}) {
    const [keyword, setKeyword] = useState("");
    const debounced = useDebounce(keyword.trim(), 400);
    const [results, setResults] = useState(null);
    const [catalog, setCatalog] = useState({loading: false, items: []});
    // Dòng kho nhạc đang thêm: "it-{itunesTrackId}".
    const [busy, setBusy] = useState(null);

    useEffect(() => {
        setResults(null);
        if (!debounced) return undefined;
        let stale = false;
        // Service ghép từ khoá thẳng vào query string nên phải mã hoá ở đây (&, # ...).
        songService.getAllSongsWithPage(encodeURIComponent(debounced), 1).then((page) => {
            if (!stale) setResults(page?.content || []);
        });
        return () => {
            stale = true;
        };
    }, [debounced]);

    useEffect(() => {
        const searching = debounced.length >= 2;
        setCatalog({loading: searching, items: []});
        if (!searching) return undefined;
        let stale = false;
        searchService.searchCatalog(debounced).then((items) => {
            if (!stale) setCatalog({loading: false, items});
        });
        return () => {
            stale = true;
        };
    }, [debounced]);

    const addFromCatalog = async (itunesTrackId) => {
        setBusy(`it-${itunesTrackId}`);
        try {
            pick(await catalogService.addTrack(itunesTrackId));
        } catch (e) {
            toast.error(addTrackErrorMessage(e));
        } finally {
            setBusy(null);
        }
    };

    const pick = (song) => {
        onChange(song.songId, song.title);
        setKeyword("");
        setResults(null);
    };

    return (
        <Field label="Bài hát sự kiện" htmlFor="event-song">
            {songId !== null && (
                <ChipList>
                    <Chip onRemove={() => onChange(null, null)}>{songTitle || `Bài #${songId}`}</Chip>
                </ChipList>
            )}
            <SearchInput id="event-song" wrapperClassName="bg-soft" aria-label="Tìm bài hát sự kiện"
                         placeholder="Tìm bài hát ..." value={keyword} onChange={(e) => setKeyword(e.target.value)}
                         onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}/>
            {keyword.trim() && results?.length === 0 && !catalog.loading && catalog.items.length === 0 && <p className="m-0 text-xs text-muted">Không tìm thấy bài hát</p>}
            {keyword.trim() && results?.length > 0 && (
                <ul className="m-0 flex max-h-64 list-none flex-col gap-1 overflow-auto p-0">
                    {results.map((song) => (
                        <li key={song.songId} className="flex items-center gap-3 px-2 py-1">
                            <CoverImage src={song.coverImageUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-bold">{song.title}</span>
                                <span className="block truncate text-xs text-muted">
                                    {song.artists?.map((artist) => artist.artistName).join(", ")}
                                </span>
                            </span>
                            <Button variant="soft" size="sm" aria-label={`Chọn ${song.title}`} onClick={() => pick(song)}>Chọn</Button>
                        </li>
                    ))}
                </ul>
            )}
            {keyword.trim().length >= 2 && (catalog.loading || catalog.items.length > 0) && (
                <section>
                    <h3 className="m-0 mt-2 text-sm font-bold text-ink">Thêm từ kho nhạc</h3>
                    {catalog.loading ? <CatalogSkeleton className="mt-2"/> : (
                        <CatalogTrackList tracks={catalog.items} busy={busy} onAdd={addFromCatalog} className="mt-2 max-h-64 overflow-auto"/>
                    )}
                </section>
            )}
        </Field>
    );
}

/** Ảnh nền và khung của gói đã có id. Nằm ngoài form chính vì ImageField có form riêng. */
function EventImages({eventId, images, onChange}) {
    const field = (slot, key) => ({
        maxBytes: MAX_IMAGE,
        imageUrl: images[key],
        onUpload: async (file) => {
            const {url} = await eventService.uploadEventImage(eventId, slot, file);
            onChange(key, url);
        },
        onLink: async (link) => {
            const {url} = await eventService.setEventImageLink(eventId, slot, link);
            onChange(key, url);
        },
    });

    return (
        <Panel className="mt-6">
            <FormGrid>
                <ImageField key={`${eventId}-background`} label="Ảnh nền sự kiện" {...field("background", "backgroundUrl")}/>
                <ImageField
                    key={`${eventId}-frame`}
                    label="Khung ảnh đại diện"
                    shape="circle"
                    {...field("frame", "frameUrl")}
                    preview={
                        <Avatar src="/logo192.png" alt="Xem trước khung trên ảnh đại diện mẫu" size={112}
                                frameUrl={images.frameUrl} className="self-start"/>
                    }
                    onRemove={async () => {
                        await eventService.removeEventFrame(eventId);
                        onChange("frameUrl", null);
                    }}
                />
            </FormGrid>
            {!images.backgroundUrl && (
                <p className="mb-0 mt-4 text-sm text-muted">Gói chỉ được áp dụng khi đã có ảnh nền.</p>
            )}
        </Panel>
    );
}

function EventEditor({id}) {
    const navigate = useNavigate();
    const [form, setForm] = useState(EMPTY);
    const [images, setImages] = useState({backgroundUrl: null, frameUrl: null});
    const [status, setStatus] = useState(id ? "loading" : "ready");
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    // BE không có API lấy một gói: lấy danh sách rồi tìm theo id.
    useEffect(() => {
        if (!id) return undefined;
        let stale = false;
        eventService.listEvents()
            .then((events) => {
                if (stale) return;
                const found = events.find((event) => String(event.eventId) === id);
                if (!found) {
                    setStatus("Không tìm thấy gói sự kiện");
                    return;
                }
                setForm(toForm(found));
                setImages({backgroundUrl: found.backgroundUrl, frameUrl: found.frameUrl});
                setStatus("ready");
            })
            .catch(() => {
                if (!stale) setStatus("Không tải được gói sự kiện");
            });
        return () => {
            stale = true;
        };
    }, [id]);

    const set = (key) => (e) => setForm((current) => ({...current, [key]: e.target.value}));

    const submit = async (e) => {
        e.preventDefault();
        const invalid = validate(form);
        setError(invalid);
        if (invalid) return;
        setSaving(true);
        const body = {
            name: form.name.trim(),
            message: form.message.trim(),
            startDate: form.startDate,
            endDate: form.endDate,
            // null = BE giữ ảnh đang có; ảnh được đổi riêng ở phần bên dưới.
            backgroundUrl: null,
            frameUrl: null,
            songId: form.songId,
            enabled: form.enabled,
        };
        try {
            if (id) {
                setForm(toForm(await eventService.updateEvent(id, body)));
                toast.success("Đã lưu gói sự kiện");
            } else {
                const {eventId} = await eventService.createEvent(body);
                toast.success("Đã tạo gói, hãy thêm ảnh nền");
                navigate(`/dashboard/event-update/${eventId}`, {replace: true});
            }
        } catch (e2) {
            setError(e2.response?.data?.message || "Lưu gói thất bại, vui lòng thử lại");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Container>
            <PageHeader title={id ? "Sửa gói sự kiện" : "Thêm gói sự kiện"} actionLabel="Về danh sách" actionIcon={BackIcon}
                        onAction={() => navigate("/dashboard/events")}/>
            {status !== "ready" && (
                <Panel><p className="m-0 text-muted">{status === "loading" ? "Đang tải..." : status}</p></Panel>
            )}
            {status === "ready" && (
                <>
                    <Panel>
                        <form onSubmit={submit} noValidate>
                            <FormGrid>
                                <Field label="Tên gói" htmlFor="event-name">
                                    <Input wrapperClassName="bg-soft" id="event-name" placeholder="Tên gói"
                                           value={form.name} onChange={set("name")}/>
                                </Field>
                                <Field label="Lời chào" htmlFor="event-message">
                                    <Textarea className="!min-h-[96px] !bg-soft" id="event-message"
                                              placeholder="Lời chào hiện trong popup (tối đa 300 ký tự)"
                                              value={form.message} onChange={set("message")}/>
                                </Field>
                                <Field label="Ngày bắt đầu" htmlFor="event-start">
                                    <Input wrapperClassName="bg-soft" id="event-start" type="date"
                                           value={form.startDate} onChange={set("startDate")}/>
                                </Field>
                                <Field label="Ngày kết thúc" htmlFor="event-end">
                                    <Input wrapperClassName="bg-soft" id="event-end" type="date"
                                           value={form.endDate} onChange={set("endDate")}/>
                                </Field>
                                <SongPicker songId={form.songId} songTitle={form.songTitle}
                                            onChange={(songId, songTitle) => setForm((current) => ({...current, songId, songTitle}))}/>
                                <label className="flex cursor-pointer items-center gap-3 self-start text-sm font-semibold text-ink">
                                    <input type="checkbox" className="h-5 w-5 accent-[var(--acc)]" checked={form.enabled}
                                           onChange={(e) => setForm((current) => ({...current, enabled: e.target.checked}))}/>
                                    Bật gói
                                </label>
                            </FormGrid>
                            {error && <FieldError className="mb-0 mt-4 text-sm">{error}</FieldError>}
                            <div className="mt-8">
                                <Button type="submit" size="lg" disabled={saving}>Lưu</Button>
                            </div>
                        </form>
                    </Panel>
                    {id && <EventImages eventId={id} images={images}
                                        onChange={(key, url) => setImages((current) => ({...current, [key]: url}))}/>}
                </>
            )}
        </Container>
    );
}

/** Dùng chung cho tạo và sửa; key theo id để trang nạp lại khi chuyển từ tạo sang sửa. */
function EventForm() {
    const {id} = useParams();
    return <EventEditor key={id || "new"} id={id}/>;
}

export default EventForm;
