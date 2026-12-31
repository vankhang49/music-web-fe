import {Card, Container, IconButton, Pagination, SearchInput, Table} from "../../../ui";
import {PageHeader, RowActions} from "../DashboardParts";
import {useNavigate} from "react-router-dom";
import React, {useEffect, useState} from "react";
import {CiEdit} from "react-icons/ci";
import Moment from "moment";
import * as albumService from "../../../core/services/AlbumService";
import {useForm} from "react-hook-form";

function AlbumsList() {
    const navigate = useNavigate();
    const [albums, setAlbums] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(null);
    const [contentSearch, setContentSearch] = useState("");
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm({

    });

    useEffect(() => {

        const fetchProducts = async () => {
            await getAlbumsList(contentSearch, currentPage);
        }
        fetchProducts().then().catch(console.error);
    }, [contentSearch, currentPage]);

    const getAlbumsList = async (contentSearch, page) => {
        const temp = await albumService.getAllAlbumsWithPage(contentSearch, page);
        setAlbums(temp.content);
        setTotalPages(temp.totalPages);
    }

    const handlePageChange = (page) => {
        setCurrentPage(page);
    };

    const columns = [
        {
            key: 'album',
            title: 'Tên album',
            render: (row) => row.title,
        },
        {
            key: 'dateCreate',
            title: 'Ngày phát hành',
            render: (row) => Moment(row.dateCreate).format("DD/MM/yyyy"),
        },
        {
            key: 'artist',
            title: 'Nghệ sĩ thực hiện',
            render: (row) => row.artists.map(artist => artist.artistName).join(", "),
        },
        {
            key: 'action',
            title: '',
            align: 'center',
            render: (row) => (
                <RowActions>
                    <IconButton label={`Sửa ${row.title}`} title="Sửa" size={36} onClick={() => navigate(`/dashboard/album-update/${row.albumId}`)}>
                        <CiEdit size={20} aria-hidden="true" />
                    </IconButton>
                </RowActions>
            ),
        },
    ];

    const onSubmit = (data) => {
        console.log(data)
        setContentSearch(data.contentSearch);
    }
    return (
        <Container>
            <PageHeader title="Danh sách Albums" actionLabel="Thêm mới" onAction={() => navigate("/dashboard/album-create")} />
            <Card className="flex flex-col gap-5">
                <form onSubmit={handleSubmit(onSubmit)} role="search" className="max-w-[400px]">
                    <SearchInput wrapperClassName="bg-soft" aria-label="Tìm kiếm album" placeholder="Tìm kiếm album ..." {...register("contentSearch")} />
                </form>
                <Table columns={columns} data={albums} rowKey="albumId" />
                <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
            </Card>
        </Container>
    );
}

export default AlbumsList;
