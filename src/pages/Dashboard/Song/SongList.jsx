import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CiEdit } from "react-icons/ci";
import { IoTrashOutline } from "react-icons/io5";
import { toast } from "react-toastify";
import { Button, Card, Container, IconButton, Modal, Pagination, SearchInput, Select, Table } from "../../../ui";
import { PageHeader, RowActions } from "../DashboardParts";
import * as songService from "../../../core/services/SongService";
import {sourceLabel} from "../../../utils/sourceLabel";
import {useForm} from "react-hook-form";

function SongList() {

    const navigate = useNavigate();
    const [songs, setSongs] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(null);
    const [contentSearch, setContentSearch] = useState("");
    const [sourceFilter, setSourceFilter] = useState("");
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm({

    });

    useEffect(() => {

        const fetchProducts = async () => {
            await getSongsList(contentSearch, currentPage);
        }
        fetchProducts().then().catch(console.error);
    }, [contentSearch, currentPage]);

    const getSongsList = async (contentSearch, currentPage) => {
        const temp = await songService.getAllSongsWithPage(contentSearch, currentPage);
        // Danh sách rỗng (BE trả 404) thì service trả [].
        setSongs(temp.content || []);
        setTotalPages(temp.totalPages);
    }

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            await songService.deleteSong(pendingDelete.songId);
            toast.success("Đã xoá bài");
            // Xoá bài cuối của trang sau: lùi một trang (useEffect tự tải lại).
            if (songs.length === 1 && currentPage > 1) {
                setCurrentPage(currentPage - 1);
            } else {
                await getSongsList(contentSearch, currentPage);
            }
        } catch (error) {
            toast.error(error?.message || "Xoá bài thất bại!");
            // Bài có thể đã bị người khác xoá.
            await getSongsList(contentSearch, currentPage);
        } finally {
            setDeleting(false);
            setPendingDelete(null);
        }
    }

    // Đang xoá thì giữ hộp thoại, để yêu cầu cũ không đóng nhầm hộp thoại mở sau.
    const closeConfirm = () => {
        if (!deleting) setPendingDelete(null);
    }

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const onSubmit = (data) => {
        setContentSearch(data.contentSearch);
    }


    const columns = [
        {
            key: 'name',
            title: 'Tên bài hát',
            render: (row) => row.title,
        },
        {
            key: 'genre',
            title: 'Thể loại',
            render: (row) => row.genres.map(genre => genre.genreName).join(", "),
        },
        {
            key: 'artist',
            title: 'Nghệ sĩ thực hiện',
            render: (row) => row.artists.map(artist => artist.artistName).join(", "),
        },
        {
            key: 'source',
            title: 'Nguồn',
            render: (row) => sourceLabel(row.source),
        },
        {
            key: 'audio',
            title: 'Audio',
            render: (row) => row.songUrl ? <audio src={row.songUrl} autoPlay={false} controls={true} /> : "—",
        },
        {
            key: 'action',
            title: '',
            align: 'center',
            render: (row) => (
                <RowActions>
                    <IconButton label={`Sửa ${row.title}`} title="Sửa" size={36} onClick={() => navigate(`/dashboard/song-update/${row.songId}`)}>
                        <CiEdit size={20} aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Xoá ${row.title}`} title="Xoá" size={36} onClick={() => setPendingDelete(row)}>
                        <IoTrashOutline size={18} aria-hidden="true" />
                    </IconButton>
                </RowActions>
            ),
        },
    ];

    // Lọc ngay trên FE, trong trang đang xem.
    const visibleSongs = sourceFilter ? songs?.filter((song) => song.source === sourceFilter) : songs;

    return (
        <Container>
            <PageHeader title="Danh sách bài hát" actionLabel="Thêm mới" onAction={() => navigate("/dashboard/song-create")} />
            <Card className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-3">
                    <form onSubmit={handleSubmit(onSubmit)} role="search" className="w-full max-w-[400px]">
                        <SearchInput wrapperClassName="bg-soft" aria-label="Tìm kiếm bài hát" placeholder="Tìm kiếm bài hát ..." {...register("contentSearch")} />
                    </form>
                    <div className="w-[200px]">
                        <Select wrapperClassName="bg-soft" aria-label="Lọc theo nguồn" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
                            <option value="">Tất cả nguồn</option>
                            <option value="YOUTUBE">YouTube</option>
                            <option value="JAMENDO">Jamendo</option>
                        </Select>
                    </div>
                </div>
                <Table columns={columns} data={visibleSongs} rowKey="songId" />
                <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
            </Card>
            <Modal open={Boolean(pendingDelete)} onClose={closeConfirm} title="Xoá bài hát">
                <p>Xoá bài này? Lượt nghe, yêu thích và bình luận của bài cũng bị xoá.</p>
                <p className="mt-2 font-semibold">{pendingDelete?.title}</p>
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="soft" onClick={closeConfirm} disabled={deleting}>Huỷ</Button>
                    <Button onClick={confirmDelete} disabled={deleting}>Xoá</Button>
                </div>
            </Modal>
        </Container>
    );
}

export default SongList;