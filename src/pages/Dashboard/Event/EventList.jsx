import React, {useEffect, useState} from "react";
import {Link, useNavigate} from "react-router-dom";
import {CiEdit} from "react-icons/ci";
import {IoTrashOutline} from "react-icons/io5";
import {toast} from "react-toastify";
import {Button, Card, Container, IconButton, Modal, Pill, Table} from "../../../ui";
import {PageHeader, RowActions} from "../DashboardParts";
import * as eventService from "../../../core/services/EventAdminService";

// Ngày của gói là yyyy-MM-dd theo giờ Việt Nam nên so chuỗi trực tiếp, không qua Date.
const todayInVietnam = () => new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Ho_Chi_Minh"}).format(new Date());

const formatDate = (value) => {
    const [year, month, day] = String(value || "").split("-");
    return day ? `${day}/${month}/${year}` : "—";
};

const statusOf = ({enabled, startDate, endDate}, today) => {
    if (!enabled) return "Tạm tắt";
    if (endDate < today) return "Đã qua";
    return startDate > today ? "Sắp tới" : "Đang áp dụng";
};

/** Danh sách gói giao diện sự kiện. */
function EventList() {
    const navigate = useNavigate();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pending, setPending] = useState(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        let stale = false;
        eventService.listEvents()
            .then((items) => {
                if (!stale) setEvents(Array.isArray(items) ? items : []);
            })
            .catch(() => {
                if (!stale) toast.error("Không tải được danh sách gói sự kiện");
            })
            .finally(() => {
                if (!stale) setLoading(false);
            });
        return () => {
            stale = true;
        };
    }, []);

    const confirmDelete = async () => {
        const {eventId} = pending;
        setDeleting(true);
        try {
            try {
                await eventService.deleteEvent(eventId);
            } catch (error) {
                // 404: đã bị xoá từ trước, vẫn bỏ dòng.
                if (error?.response?.status !== 404) throw error;
            }
            setEvents((list) => list.filter((event) => event.eventId !== eventId));
            toast.success("Đã xoá gói");
        } catch (error) {
            toast.error(error?.response?.data?.message || "Xoá gói thất bại, thử lại sau");
        } finally {
            setDeleting(false);
            setPending(null);
        }
    };

    // Đang xoá thì giữ hộp thoại, để yêu cầu cũ không đóng nhầm hộp thoại mở sau.
    const closeConfirm = () => {
        if (!deleting) setPending(null);
    };

    const today = todayInVietnam();
    const columns = [
        {
            key: "name",
            title: "Tên gói",
            render: (row) => (
                <>
                    <Link to={`/dashboard/event-update/${row.eventId}`} className="font-bold text-ink">{row.name}</Link>
                    {/* Không có ảnh nền thì BE không áp dụng gói dù đang trong ngày. */}
                    {!row.backgroundUrl && <span className="block text-xs text-down">Chưa có ảnh nền</span>}
                </>
            ),
        },
        {key: "time", title: "Thời gian", render: (row) => `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`},
        {key: "song", title: "Bài hát", render: (row) => row.songTitle || "—"},
        {
            key: "status",
            title: "Trạng thái",
            render: (row) => <Pill size="sm" className="whitespace-nowrap">{statusOf(row, today)}</Pill>,
        },
        {
            key: "action",
            title: "",
            align: "center",
            render: (row) => (
                <RowActions>
                    <IconButton label={`Sửa ${row.name}`} title="Sửa" size={36}
                                onClick={() => navigate(`/dashboard/event-update/${row.eventId}`)}>
                        <CiEdit size={20} aria-hidden="true"/>
                    </IconButton>
                    <IconButton label={`Xoá ${row.name}`} title="Xoá" size={36} onClick={() => setPending(row)}>
                        <IoTrashOutline size={18} aria-hidden="true"/>
                    </IconButton>
                </RowActions>
            ),
        },
    ];

    return (
        <Container>
            <PageHeader title="Sự kiện" actionLabel="Thêm mới" onAction={() => navigate("/dashboard/event-create")}/>
            <Card className="flex flex-col gap-5">
                <Table columns={columns} data={events} rowKey="eventId"
                       empty={loading ? "Đang tải..." : "Chưa có gói sự kiện nào"}/>
            </Card>
            <Modal open={Boolean(pending)} onClose={closeConfirm} title="Xoá gói sự kiện">
                <p>Xoá gói này? Ảnh nền và khung của gói cũng bị xoá.</p>
                <p className="mt-2 font-semibold">{pending?.name}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="soft" onClick={closeConfirm} disabled={deleting}>Huỷ</Button>
                    <Button onClick={confirmDelete} disabled={deleting}>Xoá</Button>
                </div>
            </Modal>
        </Container>
    );
}

export default EventList;
