import React, {useCallback, useEffect, useRef, useState} from "react";
import {IoTrashOutline} from "react-icons/io5";
import {toast} from "react-toastify";
import {Button, Card, Container, Field, FieldError, IconButton, Input, Modal, Select, Table, cn} from "../../../ui";
import {PageHeader} from "../DashboardParts";
import * as feedService from "../../../core/services/FeedSourceService";
import * as genreService from "../../../core/services/GenreService";

const POLL_MS = 3000;
const TYPE_LABEL = {PLAYLIST: "Playlist", CHANNEL: "Kênh"};

// BE trả giờ địa phương dạng ISO: cắt chuỗi, không đổi múi giờ.
const formatTime = (iso) => {
    const [, month, day, time] = iso.match(/^\d{4}-(\d\d)-(\d\d)T(\d\d:\d\d)/) || [];
    return time ? `${day}/${month} ${time}` : iso;
}

function Toggle({checked, label, disabled, onChange}) {
    return (
        <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange}
                className={cn("relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-0 p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                    checked ? "bg-acc" : "bg-soft")}>
            <span aria-hidden="true"
                  className={cn("absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform", checked ? "translate-x-5 bg-on-acc" : "bg-muted")}/>
        </button>
    );
}

function FeedSources() {
    const [sources, setSources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);
    const [genres, setGenres] = useState([]);
    const [status, setStatus] = useState(null);
    const [starting, setStarting] = useState(false);
    const [running, setRunning] = useState(false);
    const [savingIds, setSavingIds] = useState([]);
    // null: hộp thoại đóng.
    const [form, setForm] = useState(null);
    const [adding, setAdding] = useState(false);
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    // lastRunAt ngay trước khi bấm "Cập nhật ngay"; null nếu lượt đang chờ không do người dùng bấm.
    const clicked = useRef(null);
    // Chỉ nhận danh sách của lần tải mới nhất.
    const listRequest = useRef(0);

    const loadSources = useCallback(async () => {
        const request = ++listRequest.current;
        try {
            const found = await feedService.list();
            if (request !== listRequest.current) return;
            setSources(found);
            setLoadError(null);
        } catch (e) {
            if (request !== listRequest.current) return;
            setLoadError(e.message);
        }
        setLoading(false);
    }, []);

    // Không lấy được trạng thái thì giữ trạng thái cũ và trả null.
    const loadStatus = useCallback(async () => {
        try {
            const next = await feedService.status();
            setStatus(next);
            return next;
        } catch (e) {
            return null;
        }
    }, []);

    useEffect(() => {
        loadSources();
        genreService.getAllGenre().then(setGenres);
        loadStatus().then((s) => s?.running && setRunning(true));
    }, [loadSources, loadStatus]);

    // Đang chạy thì hỏi trạng thái mỗi 3 giây; rời trang thì dừng.
    useEffect(() => {
        if (!running) return undefined;
        let stopped = false;
        let timer;
        const poll = () => {
            timer = setTimeout(async () => {
                const next = await loadStatus();
                if (stopped) return;
                if (!next || next.running) return poll();
                setRunning(false);
                // lastRunAt không đổi nghĩa là không có lượt mới: số bài là của lượt cũ, chỉ còn notice.
                if (clicked.current && next.lastRunAt !== clicked.current.lastRunAt) {
                    toast.success(`Đã thêm ${next.lastRunAdded} bài mới`);
                }
                clicked.current = null;
                loadSources();
            }, POLL_MS);
        }
        poll();
        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [running, loadSources, loadStatus]);

    const handleSync = async () => {
        setStarting(true);
        // Lịch tự động có thể đã chạy từ lúc tải trang: lấy lại mốc ngay trước khi bấm.
        const before = (await loadStatus()) || status;
        const mark = before && {lastRunAt: before.lastRunAt};
        try {
            await feedService.sync();
            clicked.current = mark;
            setRunning(true);
        } catch (e) {
            toast.error(e.message);
            // 409: đã có lượt đang chạy, chờ nó xong.
            if (e.status === 409) {
                clicked.current = mark;
                setRunning(true);
            } else {
                await loadStatus();
            }
        }
        setStarting(false);
    }

    const updateSource = async (source, changes) => {
        const id = source.feedSourceId;
        setSavingIds((prev) => [...prev, id]);
        try {
            const saved = await feedService.update(id, changes);
            setSources((prev) => prev.map((s) => s.feedSourceId === id ? saved : s));
        } catch (e) {
            toast.error(e.message);
        }
        setSavingIds((prev) => prev.filter((other) => other !== id));
    }

    const openForm = () => setForm({url: "", genreId: "", error: null});

    // Đang gửi thì giữ hộp thoại, để yêu cầu cũ không đóng nhầm hộp thoại mở sau.
    const closeForm = () => {
        if (!adding) setForm(null);
    }

    const handleAdd = async (event) => {
        event.preventDefault();
        setAdding(true);
        setForm((prev) => ({...prev, error: null}));
        try {
            await feedService.create({url: form.url.trim(), genreId: form.genreId ? Number(form.genreId) : null});
            setForm(null);
            await loadSources();
        } catch (e) {
            setForm((prev) => ({...prev, error: e.message}));
        }
        setAdding(false);
    }

    const closeConfirm = () => {
        if (!deleting) setPendingDelete(null);
    }

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            await feedService.remove(pendingDelete.feedSourceId);
        } catch (e) {
            toast.error(e.message);
        }
        // Lỗi cũng tải lại: nguồn có thể đã bị người khác xoá.
        await loadSources();
        setDeleting(false);
        setPendingDelete(null);
    }

    const columns = [
        {
            key: 'title',
            title: 'Nguồn',
            render: (row) => <a href={row.url} target="_blank" rel="noreferrer" className="font-semibold text-acc-text">{row.title}</a>,
        },
        {key: 'type', title: 'Loại', render: (row) => TYPE_LABEL[row.type] || row.type},
        {
            key: 'genre',
            title: 'Thể loại',
            render: (row) => (
                <Select wrapperClassName="bg-soft h-10 min-w-[130px]" aria-label={`Thể loại của ${row.title}`}
                        value={row.genreId ?? ""} disabled={savingIds.includes(row.feedSourceId)}
                        onChange={(e) => updateSource(row, {genreId: Number(e.target.value)})}>
                    {/* BE không bỏ được thể loại: dòng này chỉ để giữ chỗ cho nguồn chưa gán. */}
                    {row.genreId == null && <option value="" disabled>—</option>}
                    {row.genreId != null && !genres.some((g) => g.genreId === row.genreId) && (
                        <option value={row.genreId}>{row.genreName}</option>
                    )}
                    {genres.map((g) => <option key={g.genreId} value={g.genreId}>{g.genreName}</option>)}
                </Select>
            ),
        },
        {
            key: 'lastSync',
            title: 'Lần cập nhật',
            render: (row) => (
                <>
                    <span className="whitespace-nowrap tabular-nums">
                        {row.lastSyncAt ? `${formatTime(row.lastSyncAt)} +${row.lastAddedCount} bài` : "Chưa cập nhật"}
                    </span>
                    {row.lastError && <p className="m-0 mt-1 max-w-[320px] text-xs text-down">{row.lastError}</p>}
                </>
            ),
        },
        {
            key: 'enabled',
            title: 'Bật',
            align: 'center',
            render: (row) => (
                <Toggle checked={row.enabled} label={`Bật ${row.title}`} disabled={savingIds.includes(row.feedSourceId)}
                        onChange={() => updateSource(row, {enabled: !row.enabled})}/>
            ),
        },
        {
            key: 'action',
            title: '',
            align: 'center',
            render: (row) => (
                <IconButton label={`Xoá ${row.title}`} title="Xoá" size={36} onClick={() => setPendingDelete(row)}>
                    <IoTrashOutline size={18} aria-hidden="true"/>
                </IconButton>
            ),
        },
    ];

    const busy = starting || running;

    return (
        <Container>
            <PageHeader title="Nguồn tự động">
                <div className="flex flex-wrap gap-3">
                    <Button variant="soft" onClick={openForm}>+ Thêm nguồn</Button>
                    <Button disabled={busy} onClick={handleSync}>{busy ? "Đang cập nhật…" : "Cập nhật ngay"}</Button>
                </div>
            </PageHeader>
            <Card className="flex flex-col gap-5">
                {status?.notice && (
                    <div role="status" className="rounded-2xl bg-soft px-4 py-3 text-sm font-semibold text-ink">{status.notice}</div>
                )}
                {loadError && <FieldError className="text-sm">{loadError}</FieldError>}
                {!(loadError && sources.length === 0) && (
                    <Table columns={columns} data={sources} rowKey="feedSourceId" empty={loading ? "Đang tải…" : "Chưa có nguồn nào"}/>
                )}
            </Card>
            <Modal open={Boolean(form)} onClose={closeForm} title="Thêm nguồn">
                <form onSubmit={handleAdd} className="flex flex-col gap-4">
                    <Field label="Link kênh hoặc playlist" htmlFor="feed-url">
                        <Input wrapperClassName="bg-soft" id="feed-url" placeholder="https://www.youtube.com/..."
                               value={form?.url || ""} onChange={(e) => setForm({...form, url: e.target.value})}/>
                    </Field>
                    <Field label="Thể loại" htmlFor="feed-genre">
                        <Select wrapperClassName="bg-soft" id="feed-genre" value={form?.genreId || ""}
                                onChange={(e) => setForm({...form, genreId: e.target.value})}>
                            <option value="">Không chọn</option>
                            {genres.map((g) => <option key={g.genreId} value={g.genreId}>{g.genreName}</option>)}
                        </Select>
                    </Field>
                    {form?.error && <FieldError className="text-sm">{form.error}</FieldError>}
                    <div className="mt-2 flex justify-end gap-3">
                        <Button variant="soft" onClick={closeForm} disabled={adding}>Huỷ</Button>
                        <Button type="submit" disabled={adding || !form?.url.trim()}>Thêm</Button>
                    </div>
                </form>
            </Modal>
            <Modal open={Boolean(pendingDelete)} onClose={closeConfirm} title="Xoá nguồn">
                <p>Xoá nguồn này? Bài đã nhập vẫn giữ lại.</p>
                <p className="mt-2 font-semibold">{pendingDelete?.title}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="soft" onClick={closeConfirm} disabled={deleting}>Huỷ</Button>
                    <Button onClick={confirmDelete} disabled={deleting}>Xoá</Button>
                </div>
            </Modal>
        </Container>
    );
}

export default FeedSources;
