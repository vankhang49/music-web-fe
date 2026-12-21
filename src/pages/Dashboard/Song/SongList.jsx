import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CiEdit } from "react-icons/ci";
import { Card, Container, IconButton, Pagination, SearchInput, Table } from "../../../ui";
import { PageHeader, RowActions } from "../DashboardParts";
import * as songService from "../../../core/services/SongService";
import {useForm} from "react-hook-form";

function SongList() {

    const navigate = useNavigate();
    const [songs, setSongs] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(null);
    const [contentSearch, setContentSearch] = useState("");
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
        setSongs(temp.content);
        setTotalPages(temp.totalPages);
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
            key: 'audio',
            title: 'Audio',
            render: (row) => <audio src={row.songUrl} autoPlay={false} controls={true} />,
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
                </RowActions>
            ),
        },
    ];

    return (
        <Container>
            <PageHeader title="Danh sách bài hát" actionLabel="Thêm mới" onAction={() => navigate("/dashboard/song-create")} />
            <Card className="flex flex-col gap-5">
                <form onSubmit={handleSubmit(onSubmit)} role="search" className="max-w-[400px]">
                    <SearchInput wrapperClassName="bg-soft" aria-label="Tìm kiếm bài hát" placeholder="Tìm kiếm bài hát ..." {...register("contentSearch")} />
                </form>
                <Table columns={columns} data={songs} rowKey="songId" />
                <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
            </Card>
        </Container>
    );
}

export default SongList;