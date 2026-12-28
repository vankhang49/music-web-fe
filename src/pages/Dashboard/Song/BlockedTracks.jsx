import React, {useEffect, useState} from 'react';
import {toast} from "react-toastify";
import {Button, Card, Container, Modal, Table} from "../../../ui";
import {PageHeader, RowActions} from "../DashboardParts";
import * as catalogService from "../../../core/services/CatalogService";

// blockedAt là LocalDateTime không kèm múi giờ: cắt chuỗi, không đổi múi giờ.
const formatDate = (value) => {
    const [year, month, day] = String(value || "").slice(0, 10).split("-");
    return day ? `${day}/${month}/${year}` : "—";
};

/** Bài đã xoá và bị chặn thêm lại từ kho nhạc; bỏ chặn để thêm lại được. */
function BlockedTracks() {
    const [tracks, setTracks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState(null);
    const [unblocking, setUnblocking] = useState(false);

    useEffect(() => {
        let stale = false;
        catalogService.getBlocked()
            .then((items) => {
                if (!stale) setTracks(Array.isArray(items) ? items : []);
            })
            .catch(() => {
                if (!stale) toast.error("Không tải được danh sách bài đã chặn");
            })
            .finally(() => {
                if (!stale) setLoading(false);
            });
        return () => {
            stale = true;
        };
    }, []);

    const confirmUnblock = async () => {
        const {itunesTrackId} = pending;
        setUnblocking(true);
        try {
            try {
                await catalogService.unblock(itunesTrackId);
            } catch (error) {
                // 404: đã được bỏ chặn từ trước, vẫn bỏ dòng.
                if (error?.response?.status !== 404) throw error;
            }
            setTracks((list) => list.filter((track) => track.itunesTrackId !== itunesTrackId));
            toast.success("Đã bỏ chặn bài");
        } catch (error) {
            toast.error("Bỏ chặn thất bại, thử lại sau");
        } finally {
            setUnblocking(false);
            setPending(null);
        }
    };

    // Đang gửi thì giữ hộp thoại, để yêu cầu cũ không đóng nhầm hộp thoại mở sau.
    const closeConfirm = () => {
        if (!unblocking) setPending(null);
    };

    const columns = [
        {key: 'title', title: 'Tên bài'},
        {key: 'artistName', title: 'Ca sĩ'},
        {key: 'blockedAt', title: 'Ngày chặn', render: (row) => formatDate(row.blockedAt)},
        {
            key: 'action',
            title: '',
            align: 'center',
            render: (row) => (
                <RowActions>
                    <Button variant="soft" aria-label={`Bỏ chặn ${row.title}`} onClick={() => setPending(row)}>Bỏ chặn</Button>
                </RowActions>
            ),
        },
    ];

    return (
        <Container>
            <PageHeader title="Bài đã chặn"/>
            <Card className="flex flex-col gap-5">
                <Table columns={columns} data={tracks} rowKey="itunesTrackId"
                       empty={loading ? "Đang tải..." : "Chưa có bài nào bị chặn"}/>
            </Card>
            <Modal open={Boolean(pending)} onClose={closeConfirm} title="Bỏ chặn bài">
                <p>Bỏ chặn bài này? Bài có thể được thêm lại từ kho nhạc.</p>
                <p className="mt-2 font-semibold">{pending?.title}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="soft" onClick={closeConfirm} disabled={unblocking}>Huỷ</Button>
                    <Button onClick={confirmUnblock} disabled={unblocking}>Bỏ chặn</Button>
                </div>
            </Modal>
        </Container>
    );
}

export default BlockedTracks;
