import {useNavigate, useParams} from "react-router-dom";
import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import * as artistService from "../../../core/services/ArtistService";
import * as albumService from "../../../core/services/AlbumService";
import {toast} from "react-toastify";
import {Button, Container, Field, Input, Select} from "../../../ui";
import {BackIcon, Chip, ChipList, FormGrid, ImageLinkField, PageHeader, Panel} from "../DashboardParts";
import {IoMdAdd} from "react-icons/io";


export function AlbumCreate() {
    const navigate = useNavigate();
    const {id} = useParams();
    const [album, setAlbum] = useState({});
    const [addArtists, setAddArtists] = useState([]);
    const [artists, setArtists] = useState([]);
    const [coverImageUrl, setCoverImageUrl] = useState('');
    const [artistsError, setArtistsError] = useState(null);
    const [songsError, setSongsError] = useState(null);
    const [validateError, setValidateError] = useState([]);
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm({

    });

    useEffect(() => {
        const fetchData = async () => {
            await getAllArtists();
        }
        fetchData();
    }, []);

    useEffect(()=> {
        const fetchData = async () => {
            if (id !== undefined) {
                await getAlbumById(id);
            }
        }
        fetchData();
    }, [id])

    const getAlbumById = async (albumId) => {
        const temp = await albumService.getAlbumById(albumId);
        if (temp) {
            setAlbum(temp);
            setValue("albumId", temp.albumId);
            setValue("title", temp.title);
            setValue("coverImageUrl", temp.coverImageUrl);
            setValue("dateCreate", temp.dateCreate);
            setValue("songs", temp.songs);
            setValue("artists", temp.artists);
            setValue("provide", temp.provide);
            setAddArtists(temp.artists);
            setCoverImageUrl(temp.coverImageUrl);
        }
    }

    const getAllArtists = async () => {
        const temp = await artistService.getAllArtist();
        setArtists(temp);
    }

    const onSubmit = async (data) => {
        if (addArtists.length < 1) {
            setValidateError({artists: "Nghệ sĩ không được để trống!"});
            return;
        }
        try {
            data.coverImageUrl = coverImageUrl;
            data.artists = addArtists;
            console.log(data)
            if (id !== undefined) {
                await albumService.updateAlbum(data);
            } else {
                await albumService.saveAlbum(data);
            }
            toast.success("Thêm mới album thành công!");
        } catch (e) {
            setValidateError(e.errorMessage);
            if(validateError) return toast.warn("Kiểm tra lại việc nhập!");
            toast.error("Thêm mới thất bại!");
        }
    }

    // Bài không có ảnh bìa thì giữ nguyên link đang nhập.
    const handlePickSongCover = (event) => {
        const song = album.songs.find(s => String(s.songId) === event.target.value);
        if (song?.coverImageUrl) {
            setCoverImageUrl(song.coverImageUrl);
        }
    }

    const handleAddArtists = (event) => {
        if (event.target.value === "") {
            return;
        }
        const artist = JSON.parse(event.target.value);
        if (!addArtists.some(a => a.artistName === artist.artistName)) {
            setAddArtists(prevArtists => [...prevArtists, artist]);
        }
    }

    const handlePopArtist = (artist) => {
        const parsedArtist = JSON.parse(artist);
        setAddArtists(prevArtists => prevArtists.filter(a => a.artistName !== parsedArtist.artistName));
    }

    return (
        <Container>
            <PageHeader title="Thêm mới album" actionLabel="Về danh sách" actionIcon={BackIcon} onAction={() => navigate("/dashboard/albums")} />
            <Panel>
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <FormGrid>
                        <Field label="Tên album" htmlFor="album-title" error={errors?.title?.message || validateError?.title}>
                            <Input wrapperClassName="bg-soft" id="album-title" placeholder="Tên album"
                                   invalid={Boolean(errors?.title || validateError?.title)}
                                   {...register("title", {
                                       required: "Không được để trống!"
                                   })}
                            />
                        </Field>
                        <Field label="Nghệ sĩ thực hiện" htmlFor="album-artist" error={validateError?.artists}>
                            <Select wrapperClassName="bg-soft" id="album-artist" value="" onChange={(e) => handleAddArtists(e)}>
                                <option value="">-- Chọn nghệ sĩ --</option>
                                {artists && artists.map((artist) => (
                                    <option key={artist.artistId} value={JSON.stringify(artist)}>{artist.artistName}</option>
                                ))}
                            </Select>
                            <ChipList>
                                {addArtists && addArtists.map((artist) => (
                                    <Chip key={artist.artistId} onRemove={() => handlePopArtist(JSON.stringify(artist))}>{artist.artistName}</Chip>
                                ))}
                            </ChipList>
                        </Field>
                        <ImageLinkField id="album-cover" value={coverImageUrl} onChange={setCoverImageUrl} error={validateError?.coverImageUrl} />
                        {id !== undefined && album.songs?.length > 0 && (
                            <Field label="Lấy ảnh bìa từ bài trong album" htmlFor="album-cover-song">
                                <Select wrapperClassName="bg-soft" id="album-cover-song" value="" onChange={handlePickSongCover}>
                                    <option value="">-- Chọn bài hát --</option>
                                    {album.songs.map((song) => (
                                        <option key={song.songId} value={song.songId}>{song.title}</option>
                                    ))}
                                </Select>
                            </Field>
                        )}
                        <Field label="Cung cấp bởi" htmlFor="album-provide" error={errors?.provide?.message || validateError?.provide}>
                            <Input wrapperClassName="bg-soft" id="album-provide" placeholder="Bản quyền"
                                   invalid={Boolean(errors?.provide || validateError?.provide)}
                                   {...register("provide", {
                                       required: "Không được để trống!"
                                   })}
                            />
                        </Field>
                    </FormGrid>
                    <div className="mt-8">
                        <Button type="submit" size="lg" icon={<IoMdAdd aria-hidden="true" />}>Thêm mới</Button>
                    </div>
                </form>
            </Panel>
        </Container>
    );
}