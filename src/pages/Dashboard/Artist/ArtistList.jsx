import React, {useEffect, useState} from 'react';
import {Card, Container, IconButton, Pagination, SearchInput, Table} from "../../../ui";
import {PageHeader, RowActions} from "../DashboardParts";
import {useNavigate} from "react-router-dom";
import {CiEdit} from "react-icons/ci";
import * as artistService from "../../../core/services/ArtistService";
import {useForm} from "react-hook-form";

function ArtistList() {
    const [artists, setArtists] = useState([]);
    const navigate = useNavigate();
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(null);
    const [contentSearch, setContentSearch] = useState("");
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm({

    });

    useEffect(() => {
        const fetchData = async ()=> {
            await getAllArtists(contentSearch, currentPage);
        }
        fetchData();
    }, [contentSearch, currentPage]);

    const getAllArtists = async (artistName, currentPage) => {
        const temp = await artistService.getAllArtistWithPage(artistName, currentPage);
        setArtists(temp.content);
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
            key: 'artist',
            title: 'Tên nghệ sĩ',
            render: (row) => row.artistName,
        },
        {
            key: 'genre',
            title: 'Thể loại',
            render: (row) => row.genres.map(genre => genre.genreName).join(", "),
        },
        {
            key: 'album',
            title: 'Albums',
            render: (row) => row.albums.map(album => album.title).join(", "),
        },
        {
            key: 'action',
            title: '',
            align: 'center',
            render: (row) => (
                <RowActions>
                    <IconButton label={`Sửa ${row.artistName}`} title="Sửa" size={36} onClick={() => navigate(`/dashboard/artist-update/${row.artistId}`)}>
                        <CiEdit size={20} aria-hidden="true" />
                    </IconButton>
                </RowActions>
            ),
        },
    ];

    return (
        <Container>
            <PageHeader title="Danh sách nghệ sĩ" actionLabel="Thêm mới" onAction={() => navigate("/dashboard/artist-create")} />
            <Card className="flex flex-col gap-5">
                <form onSubmit={handleSubmit(onSubmit)} role="search" className="max-w-[400px]">
                    <SearchInput wrapperClassName="bg-soft" aria-label="Tìm kiếm nghệ sĩ" placeholder="Tìm kiếm nghệ sĩ ..." {...register("contentSearch")} />
                </form>
                <Table columns={columns} data={artists} rowKey="artistId" />
                <Pagination page={currentPage} totalPages={totalPages} onChange={handlePageChange} />
            </Card>
        </Container>
    );
}

export default ArtistList;
