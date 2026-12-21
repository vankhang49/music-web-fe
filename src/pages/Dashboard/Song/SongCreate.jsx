import {Button, Container, Field, Input, Select, Textarea} from "../../../ui";
import {BackIcon, Chip, ChipList, FormGrid, ImagePreview, PageHeader, Panel, RemoveButton, fileInputClass} from "../DashboardParts";
import {useForm} from "react-hook-form"
import {useNavigate, useParams} from "react-router-dom";
import {IoMdAdd} from "react-icons/io";
import {useEffect, useState} from "react";
import * as genreService from "../../../core/services/GenreService";
import * as artistService from "../../../core/services/ArtistService";
import * as albumService from "../../../core/services/AlbumService";
import {toast} from "react-toastify";
import {htmlToText, textToHtml} from "../../../utils/richText";
import {UploadOneImage} from "../../../firebase/UploadImage";
import {UploadMp3} from "../../../firebase/UploadMp3";
import * as songService from "../../../core/services/SongService";

function SongCreate() {
    const navigate = useNavigate();
    const {id} = useParams();
    const [song, setSong] = useState({});
    const [lyrics, setLyrics] = useState('');
    const [artists, setArtists] = useState([]);
    const [genre, setGenre] = useState({});
    const [genres, setGenres] = useState([]);
    const [albums, setAlbums] = useState([]);
    const [addGenres, setAddGenres] = useState([]);
    const [validateError, setValidateError] = useState([]);
    const [coverImageUrl, setCoverImageUrl] = useState(null);
    const [mp3Url, setMp3Url] = useState(null);
    const [addArtists, setAddArtists] = useState([]);
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm({

    });

    useEffect(() => {
        const fetchData = async () => {
            await getAllGenres();
            await getAllAlbums();
            await getAllArtists();
        }
        fetchData();
    }, []);

    useEffect(() => {
        if (id !== undefined) {
            const fetchData = async () => {
                await getSongById(id);
            }
            fetchData();
        }
    }, [id])

    const getSongById = async (songId) => {
        const temp = await songService.getSongById(songId);
        if (temp) {
            setSong(temp);
            setValue("songId", temp.songId);
            setValue("title", temp.title);
            setValue("songUrl", temp.songUrl);
            setValue("coverImageUrl", temp.coverImageUrl);
            setValue("duration", temp.duration);
            setValue("lyrics", temp.lyrics);
            setValue("dateCreate", temp.dateCreate);
            setValue("album", JSON.stringify(temp.album));
            setValue("artists", temp.artists);
            setValue("genres", temp.genres);
            setAddArtists(temp.artists);
            setAddGenres(temp.genres);
            setLyrics(htmlToText(temp.lyrics));
            setCoverImageUrl(temp.coverImageUrl);
            setMp3Url(temp.songUrl);

        }
    }

    const getAllGenres = async () => {
        const temp = await genreService.getAllGenre();
        setGenres(temp);
    }

    const getAllArtists = async () => {
        const temp = await artistService.getAllArtist();
        setArtists(temp);
    }

    const getAllAlbums = async () => {
        const temp = await albumService.getAllAlbums();
        setAlbums(temp);
    }

    const handleOneImageUrlChange = async (uploadedImageUrl) => {
        setCoverImageUrl(uploadedImageUrl);
    }

    const handleRemoveImg = () => {
        setCoverImageUrl(null);
    }

    const handleOneMp3UrlChange = async (uploadedMp3Url) => {
        setMp3Url(uploadedMp3Url);
    }

    const handleRemoveMp3 = () => {
        setMp3Url(null);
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

    const onSubmit = async (data) => {
        data.genres = addGenres;
        data.artists = addArtists;
        data.lyrics = textToHtml(lyrics);
        data.coverImageUrl = coverImageUrl;
        data.songUrl = mp3Url;
        if (data.album === '') {
            data.album = null;
        } else {
            data.album = JSON.parse(data.album)
        }
        console.log(data);
        try {
            if (id !== undefined) {
                await songService.updateSong(data);
            } else {
                await songService.saveSong(data);
            }
            toast.success("Thêm mới bài hát thành công!");
        } catch (e) {
            setValidateError(e.errorMessage);
            if(validateError) return toast.warn("Kiểm tra lại việc nhập!");
            toast.error("Thêm mới thất bại!");
        }
    }

    const handleAddGenre = (event) => {
        if (event.target.value === "") {
            return;
        }
        const genre = JSON.parse(event.target.value);
        if (!addGenres.some(g => g.genreName === genre.genreName)) {
            setAddGenres(prevGenres => [...prevGenres, genre]);
        }
    }

    const handlePopGenre = (genre) => {
        const parsedGenre = JSON.parse(genre);
        setAddGenres(prevGenres => prevGenres.filter(g => g.genreName !== parsedGenre.genreName));
    }

    const handleChangeLyrics = (value) => {
        setLyrics(value);
    }

    return (
        <Container>
            <PageHeader title="Thêm mới bài hát" actionLabel="Về danh sách" actionIcon={BackIcon} onAction={() => navigate("/dashboard/songs")} />
            <Panel>
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <FormGrid>
                        <Field label="Tên bài hát" htmlFor="song-title" error={validateError?.title}>
                            <Input wrapperClassName="bg-soft" id="song-title" placeholder="Tên bài hát"
                                   invalid={Boolean(validateError?.title)}
                                   {...register("title", {
                                       //    required: "Không được để trống!"
                                   })}
                            />
                        </Field>
                        <Field label="Nghệ sĩ thực hiện" htmlFor="song-artist">
                            <Select wrapperClassName="bg-soft" id="song-artist" value="" onChange={(e) => handleAddArtists(e)}>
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
                        <Field label="Hình ảnh bìa" error={validateError?.coverImageUrl}>
                            <UploadOneImage className={fileInputClass}
                                            onImageUrlChange={(url) => handleOneImageUrlChange(url)}/>
                            {coverImageUrl && <ImagePreview src={coverImageUrl} onRemove={handleRemoveImg} />}
                        </Field>
                        <Field label="Thể loại" htmlFor="song-genre">
                            <Select wrapperClassName="bg-soft" id="song-genre" value="" onChange={(e) => handleAddGenre(e)}>
                                <option value="">-- Thể loại --</option>
                                {genres && genres.map((genre) => (
                                    <option key={genre.genreId} value={JSON.stringify(genre)}>{genre.genreName}</option>
                                ))}
                            </Select>
                            <ChipList>
                                {addGenres && addGenres.map((genre) => (
                                    <Chip key={genre.genreId} onRemove={() => handlePopGenre(JSON.stringify(genre))}>{genre.genreName}</Chip>
                                ))}
                            </ChipList>
                        </Field>
                        <Field label="Bài hát" error={validateError?.songUrl}>
                            <UploadMp3 className={fileInputClass}
                                       onMp3UrlChange={(url) => handleOneMp3UrlChange(url)}/>
                            {mp3Url && (
                                <div className="flex items-center gap-2">
                                    <audio src={mp3Url} autoPlay={false} controls={true}/>
                                    <RemoveButton label="Gỡ file nhạc" onClick={handleRemoveMp3} />
                                </div>
                            )}
                        </Field>
                        <Field label="Thời lượng" htmlFor="song-duration">
                            <Input wrapperClassName="bg-soft" id="song-duration" placeholder="Thời lượng bài hát" type="number"
                                   {...register("duration", {
                                       //    required: "Không được để trống!"
                                   })}
                            />
                        </Field>
                        <Field label="Lời bài hát" htmlFor="song-lyrics">
                            <Textarea className="bg-soft" id="song-lyrics" value={lyrics} onChange={(e) => handleChangeLyrics(e.target.value)} />
                        </Field>
                        <Field label="Album" htmlFor="song-album">
                            <Select wrapperClassName="bg-soft" id="song-album" {...register("album")}>
                                <option value="">-- Chọn Album --</option>
                                {albums && albums.map((album) => (
                                    <option key={album.albumId} value={JSON.stringify(album)}>{album.title}</option>
                                ))}
                            </Select>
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

export default SongCreate;