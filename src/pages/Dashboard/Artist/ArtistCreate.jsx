import {Button, Container, Field, Input, Select, Textarea} from "../../../ui";
import {BackIcon, Chip, ChipList, FormGrid, ImagePreview, PageHeader, Panel, RemoveButton, fileInputClass} from "../DashboardParts";
import {htmlToText, textToHtml} from "../../../utils/richText";
import {UploadOneImage} from "../../../firebase/UploadImage";
import {IoMdAdd} from "react-icons/io";
import * as artistService from "../../../core/services/ArtistService";
import {toast} from "react-toastify";
import * as genreService from "../../../core/services/GenreService";
import {useEffect, useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate, useParams} from "react-router-dom";
import * as albumService from "../../../core/services/AlbumService";
import * as songService from "../../../core/services/SongService";
import {getArtistById} from "../../../core/services/ArtistService";


export function ArtistCreate(){
    const navigate = useNavigate();
    const {id} = useParams();
    const [artist, setArtist] = useState({});
    const [biography, setBiography] = useState('');
    const [genres, setGenres] = useState([]);
    const [addGenres, setAddGenres] = useState([]);
    const [albums, setAlbums] = useState([]);
    const [addAlbums, setAddAlbums] = useState([]);
    const [songs, setSongs] = useState([]);
    const [addSongs, setAddSongs] = useState([]);
    const [genresError, setGenresError] = useState(null);
    const [validateError, setValidateError] = useState([]);
    const [avatar, setAvatar] = useState(null);
    const {register, handleSubmit, formState: {errors}, setValue, control} = useForm();

    useEffect(() => {
        const fetchData = async () => {
            await getAllGenres();
            await getAllAlbums();
            await getAllSongs();
        }
        fetchData();
    }, []);

    useEffect(()=> {
        if (id !== undefined) {
            const fetchData = async () => {
                await getArtistById(id);
            }
            fetchData();
        }
    }, [id])

    const getArtistById = async (artistId) => {
        const temp = await artistService.getArtistById(artistId);
        if (temp) {
            setArtist(temp);
            setValue("artistId", temp.artistId);
            setValue("artistName", temp.artistName);
            setValue("avatar", temp.avatar);
            setValue("biography", temp.biography);
            setValue("genres", temp.genres);
            setValue("songs", temp.songs);
            setValue("albums", temp.albums);
            setAvatar(temp.avatar);
            setAddGenres(temp.genres);
            setAddSongs(temp.songs);
            setAddAlbums(temp.albums);
            setBiography(htmlToText(temp.biography));
        }
    }

    const getAllGenres = async () => {
        const temp = await genreService.getAllGenre();
        setGenres(temp);
    }

    const getAllAlbums = async () => {
        const temp = await albumService.getAllAlbums();
        setAlbums(temp);
    }

    const getAllSongs = async () => {
        const temp = await songService.getAllSongs();
        setSongs(temp)
    }

    const handleOneImageUrlChange = async (uploadedImageUrl) => {
        setAvatar(uploadedImageUrl);
    }

    const handleRemoveImg = () => {
        setAvatar(null);
    }

    const onSubmit = async (data) => {
        data.genres = addGenres;
        data.biography = textToHtml(biography);
        data.avatar = avatar;
        data.songs = addSongs;
        data.albums = addAlbums;
        console.log(data);

        let flag = false;
        if (addGenres.length < 1) {
            flag = true;
            setValidateError({genres: "Thể loại không được để trống!"});
        }
        if (avatar === null) {
            flag = true;
            setValidateError({avatar: "Ảnh đại diện không được để trống!"})
        }
        if (flag === true) {
            return ;
        }
        try {
            if (id !== undefined) {
                await artistService.updateArtist(data);
            } else {
                await artistService.saveArtist(data);
            }
            toast.success("Thêm mới nghệ sĩ thành công!");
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

    const handlePopAlbum = (album) => {
        const parsedAlbum = JSON.parse(album);
        setAddAlbums(prevAlbums => prevAlbums.filter(a => a.title !== parsedAlbum.title));
    }

    const handleAddAlbums = (event) => {
        if (event.target.value === "") {
            return;
        }
        const album = JSON.parse(event.target.value);
        if (!addAlbums.some(a => a.title === album.title)) {
            setAddAlbums(prevAlbums => [...prevAlbums, album]);
        }
    }

    const handleAddSongs = (event) => {
        if (event.target.value === "") {
            return;
        }
        const song = JSON.parse(event.target.value);
        if (!addSongs.some(s => s.title === song.title)) {
            setAddSongs(prevSongs => [...prevSongs, song]);
        }
    }

    const handlePopSong = (song) => {
        const parsedSong = JSON.parse(song);
        setAddSongs(prevSongs => prevSongs.filter(s => s.title !== parsedSong.title));
    }

    const handleChangeBiography = (value) => {
        setBiography(value);
    }

    return (
        <Container>
            <PageHeader title="Thêm mới nghệ sĩ" actionLabel="Về danh sách" actionIcon={BackIcon} onAction={() => navigate("/dashboard/artists")} />
            <Panel>
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <FormGrid>
                        <Field label="Tên nghệ sĩ" htmlFor="artist-name" error={errors?.artistName?.message || validateError?.artistName}>
                            <Input wrapperClassName="bg-soft" id="artist-name" placeholder="Tên nghệ sĩ"
                                   invalid={Boolean(errors?.artistName || validateError?.artistName)}
                                   {...register("artistName", {
                                       required: "Không được để trống!"
                                   })}
                            />
                        </Field>
                        <Field label="Thể loại" htmlFor="artist-genre" error={validateError?.genres}>
                            <Select wrapperClassName="bg-soft" id="artist-genre" value="" onChange={(e) => handleAddGenre(e)}>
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
                        <Field label="Hình ảnh đại diện" error={validateError?.avatar}>
                            <UploadOneImage className={fileInputClass}
                                            onImageUrlChange={(url) => handleOneImageUrlChange(url)}/>
                            {avatar && <ImagePreview src={avatar} onRemove={handleRemoveImg} />}
                        </Field>
                        <Field label="Danh sách bài hát" htmlFor="artist-song" error={validateError?.songs}>
                            <Select wrapperClassName="bg-soft" id="artist-song" value="" onChange={(e) => handleAddSongs(e)}>
                                <option value="">-- Chọn bài hát --</option>
                                {songs && songs.map((song) => (
                                    <option key={song.songId} value={JSON.stringify(song)}>{song.title}</option>
                                ))}
                            </Select>
                            <div className="flex flex-col gap-3">
                                {addSongs && addSongs.map((song) => (
                                    <div key={song.songId} className="flex flex-col gap-1">
                                        <span className="text-sm font-semibold text-ink">{song.title}</span>
                                        <div className="flex items-center gap-2">
                                            <audio src={song.songUrl} autoPlay={false} controls={true}/>
                                            <RemoveButton label={`Bỏ ${song.title}`} onClick={() => handlePopSong(JSON.stringify(song))} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Field>
                        <Field label="Album" htmlFor="artist-album" error={validateError?.albums}>
                            <Select wrapperClassName="bg-soft" id="artist-album" value="" onChange={(e) => handleAddAlbums(e)}>
                                <option value="">-- Chọn Album --</option>
                                {albums && albums.map((album) => (
                                    <option key={album.albumId} value={JSON.stringify(album)}>{album.title}</option>
                                ))}
                            </Select>
                            <ChipList>
                                {addAlbums && addAlbums.map((album) => (
                                    <Chip key={album.albumId} onRemove={() => handlePopAlbum(JSON.stringify(album))}>{album.title}</Chip>
                                ))}
                            </ChipList>
                        </Field>
                        <Field label="Tiểu sử" htmlFor="artist-bio" error={validateError?.biography}>
                            <Textarea className="bg-soft" id="artist-bio" value={biography} onChange={(e) => handleChangeBiography(e.target.value)} />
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