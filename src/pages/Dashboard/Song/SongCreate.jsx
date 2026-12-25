import {Button, Container, Field, FieldError, Input, Pill, Select, Textarea, formatDuration} from "../../../ui";
import {BackIcon, Chip, ChipList, FormGrid, ImagePreview, PageHeader, Panel, fileInputClass} from "../DashboardParts";
import {useForm} from "react-hook-form"
import {Link, useNavigate, useParams} from "react-router-dom";
import {IoMdAdd} from "react-icons/io";
import {useEffect, useRef, useState} from "react";
import * as genreService from "../../../core/services/GenreService";
import * as artistService from "../../../core/services/ArtistService";
import * as albumService from "../../../core/services/AlbumService";
import {toast} from "react-toastify";
import {htmlToText, textToHtml} from "../../../utils/richText";
import {UploadOneImage} from "../../../firebase/UploadImage";
import * as songService from "../../../core/services/SongService";
import * as importService from "../../../core/services/ImportService";
import {sourceLabel} from "../../../utils/sourceLabel";

const TABS = [["YOUTUBE", "YouTube"], ["JAMENDO", "Jamendo"]];

/** Thông tin lấy từ YouTube, chỉ đọc: ảnh, tên, thời lượng, kênh. */
function VideoCard({image, title, duration, channel}) {
    return (
        <div data-testid="youtube-preview" className="flex items-center gap-4 rounded-[20px] bg-soft p-3">
            {image && <img src={image} alt="" className="h-[90px] w-[160px] shrink-0 rounded-[14px] object-cover"/>}
            <div className="flex min-w-0 flex-col gap-1 text-sm">
                <span className="font-semibold text-ink">{title}</span>
                <span className="tabular-nums text-muted">{formatDuration(duration)}</span>
                {channel && <span className="text-muted">{channel}</span>}
            </div>
        </div>
    );
}

function SongForm() {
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
    const [addArtists, setAddArtists] = useState([]);
    const [tab, setTab] = useState("YOUTUBE");
    const [link, setLink] = useState("");
    const [preview, setPreview] = useState(null);
    const [previewError, setPreviewError] = useState(null);
    const [previewing, setPreviewing] = useState(false);
    const [channelAsArtist, setChannelAsArtist] = useState(false);
    const [saveError, setSaveError] = useState(null);
    // Chỉ nhận kết quả của lần xem trước mới nhất và đúng với link đang nhập.
    const previewRequest = useRef(0);
    const isEdit = id !== undefined;
    const isYouTube = isEdit ? song.source === "YOUTUBE" : true;
    const {register, handleSubmit, formState: {errors, isSubmitting}, setValue, control} = useForm({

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

    const handleLinkChange = (value) => {
        previewRequest.current += 1;
        setLink(value);
        setPreview(null);
        setPreviewError(null);
        setPreviewing(false);
        setSaveError(null);
    }

    const handlePreview = async () => {
        if (!link.trim()) return;
        const request = ++previewRequest.current;
        setPreview(null);
        setPreviewError(null);
        setSaveError(null);
        setPreviewing(true);
        try {
            const result = await importService.previewYouTube(link.trim());
            if (request !== previewRequest.current) return;
            setPreview(result);
            setValue("title", result.title);
        } catch (e) {
            if (request !== previewRequest.current) return;
            setPreviewError(e.message);
        }
        setPreviewing(false);
    }

    const handleLinkKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            handlePreview();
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

    const onSubmit = async (data) => {
        data.genres = addGenres;
        data.artists = addArtists;
        data.lyrics = textToHtml(lyrics);
        data.coverImageUrl = coverImageUrl;
        if (data.album === '') {
            data.album = null;
        } else {
            data.album = JSON.parse(data.album)
        }
        setSaveError(null);
        setValidateError([]);
        try {
            if (isEdit) {
                await songService.updateSong(data);
            } else {
                // BE tự lấy thời lượng, ảnh bìa và link từ YouTube theo externalId.
                data.source = "YOUTUBE";
                data.externalId = preview?.videoId;
                await songService.createSong(data, {channelAsArtist});
            }
            toast.success("Thêm mới bài hát thành công!");
        } catch (e) {
            if (e?.errorMessage) {
                setValidateError(e.errorMessage);
                return toast.warn("Kiểm tra lại việc nhập!");
            }
            if (e?.message) return setSaveError(e.message);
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
                {!isEdit && (
                    <div role="tablist" aria-label="Nguồn bài hát" className="mb-6 flex gap-2">
                        {TABS.map(([value, label]) => (
                            <Pill key={value} as="button" type="button" role="tab" aria-selected={tab === value}
                                  variant={tab === value ? "accent" : "soft"} className="cursor-pointer border-0"
                                  onClick={() => setTab(value)}>
                                {label}
                            </Pill>
                        ))}
                    </div>
                )}
                {!isEdit && tab === "JAMENDO" ? (
                    <p role="tabpanel" className="text-sm text-ink">
                        Bài Jamendo được thêm ở trang <Link to="/dashboard/import-jamendo" className="font-semibold text-acc-text">Nhập từ Jamendo</Link>
                    </p>
                ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    {isEdit && song.songId && (
                        <p data-testid="song-source" className="mb-6 text-sm font-semibold text-ink">Nguồn: {sourceLabel(song.source)}</p>
                    )}
                    {!isEdit && (
                        <div className="mb-6 flex flex-col gap-3">
                            <Field label="Link YouTube" htmlFor="song-link">
                                <div className="flex flex-wrap items-center gap-3">
                                    <Input wrapperClassName="bg-soft min-w-0 flex-1" id="song-link" type="url" placeholder="https://youtu.be/..."
                                           value={link} onChange={(e) => handleLinkChange(e.target.value)} onKeyDown={handleLinkKeyDown}/>
                                    <Button type="button" variant="soft" disabled={previewing || !link.trim()} onClick={handlePreview}>Xem trước</Button>
                                </div>
                            </Field>
                            {previewError && <FieldError className="text-sm">{previewError}</FieldError>}
                            {preview && (
                                <>
                                    <VideoCard image={preview.thumbnailUrl} title={preview.title}
                                               duration={preview.durationSec} channel={preview.channelTitle}/>
                                    {preview.alreadyImportedSongId !== null && preview.alreadyImportedSongId !== undefined && (
                                        <p className="text-sm text-down">
                                            <span>Bài này đã có</span>{" · "}
                                            <Link to={`/dashboard/song-update/${preview.alreadyImportedSongId}`} className="font-semibold text-acc-text">Sửa bài này</Link>
                                        </p>
                                    )}
                                </>
                            )}
                            <label className="flex w-max cursor-pointer items-center gap-2 text-sm text-ink">
                                <input type="checkbox" checked={channelAsArtist} onChange={(e) => setChannelAsArtist(e.target.checked)}/>
                                Dùng kênh làm nghệ sĩ
                            </label>
                        </div>
                    )}
                    {isEdit && isYouTube && (
                        <div className="mb-6">
                            <VideoCard image={song.coverImageUrl} title={song.title} duration={song.duration}/>
                        </div>
                    )}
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
                        {!isYouTube && (
                            <Field label="Hình ảnh bìa" error={validateError?.coverImageUrl}>
                                <UploadOneImage className={fileInputClass}
                                                onImageUrlChange={(url) => handleOneImageUrlChange(url)}/>
                                {coverImageUrl && <ImagePreview src={coverImageUrl} onRemove={handleRemoveImg} />}
                            </Field>
                        )}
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
                        {!isYouTube && (
                            <Field label="Thời lượng" htmlFor="song-duration">
                                <Input wrapperClassName="bg-soft" id="song-duration" placeholder="Thời lượng bài hát" type="number"
                                       {...register("duration", {
                                           //    required: "Không được để trống!"
                                       })}
                                />
                            </Field>
                        )}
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
                    {saveError && <FieldError className="mt-6 text-sm">{saveError}</FieldError>}
                    <div className="mt-8">
                        <Button type="submit" size="lg" disabled={isSubmitting} icon={<IoMdAdd aria-hidden="true" />}>Lưu</Button>
                    </div>
                </form>
                )}
            </Panel>
        </Container>
    );
}

// Tạo và sửa dùng chung form: đổi bài (vd. bấm "Sửa bài này") thì dựng lại từ đầu.
function SongCreate() {
    const {id} = useParams();
    return <SongForm key={id ?? "new"}/>;
}

export default SongCreate;