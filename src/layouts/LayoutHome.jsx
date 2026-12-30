import { Outlet, useLocation } from "react-router-dom";
import {useRecentlyPlayed} from "../pages/Home/recentlyPlayed";
import {HomeAside} from "../pages/Home/HomeAside";
import {useEffect, useState} from "react";
import {toast} from "react-toastify";
import SockJS from "sockjs-client";
import {Stomp} from "@stomp/stompjs";
import {AppBackground, AppShell} from "../ui";
import {useAppearance} from "../core/contexts/AppearanceContext";
import {PlayMusicFooter} from "../components/Footer/PlayMusicFooter";
import {usePlayMusic} from "../core/contexts/PlayMusicContext";
import { ModalUserAccess } from "../components/Modal/ModalUserAccess";
import {LyricAndComment} from "../components/LyricAndComment/LyricAndComment";
import { SidebarHomeMobile } from "../components/SideBar/SidebarHomeMobile";
import {NotificationBox} from "../components/NotificationBox/NotificationBox";
import * as notificationService from "../core/services/NotificationService";
import ModalSearch from "../components/Modal/ModalSearch";
import ModalSongMenu from "../components/Modal/ModalSongMenu";
import CreatePlaylistModal from "../components/CreatePlaylistModal/CreatePlaylistModal";
import {ModalSelectTheme} from "../components/Modal/ModalSelectTheme";
import {EventPopup} from "../components/Event/EventPopup";
import {useEventSong} from "../core/appearance/useEventSong";
import {useAuth} from "../core/contexts/AuthContext";
import {canAccessDashboard} from "../utils/useAdminAccess";
import defaultBackdrop from "../assets/images/bg-st.jpg";
import {useCatalogAutofill} from "../core/player/catalogAutofill";

const BASE_URL = process.env.REACT_APP_API_URL;

var stompClient = null;


function LayoutHome() {
    // Màn Đang phát: mở từ trình phát, tab mặc định tùy nút bấm (lời / hàng chờ).
    const [nowPlaying, setNowPlaying] = useState({open: false, tab: "lyrics"});
    const [isOpenSongMenu, setIsOpenSongMenu] = useState(false);
    const [isModalPlaylistOpen, setIsModalPlaylistOpen] = useState(false);
    const [searchValue, setSearchValue] = useState('');
    const {
        playSongList,
        songIndexList,
    } = usePlayMusic();
    const {status: authStatus, user} = useAuth();
    const isLoggedIn = authStatus === "authenticated";
    const {backgroundUrl, frameUrl} = useAppearance();
    useEventSong();
    useCatalogAutofill();
    // Lối vào /dashboard theo vai trò trong get-profile.
    const isAdmin = isLoggedIn && canAccessDashboard(user?.roles);

    const [openModalSearch, setOpenModalSearch] = useState(false)
    const [openModalAvatar, setOpenModalAvatar] = useState(false)
    const [openModalMenuHome, setOpenModalMenuHome] = useState(false)
    const [openModalSelectTheme, setOpenModalSelectTheme] = useState(false)
    const [openNotification, setOpenNotification] = useState(false)
    const [numberNotification, setNumberNotification] = useState(0)
    const [notifications, setNotifications] = useState([])

    const connect = () => {
        let Sock = new SockJS(`${BASE_URL}/ws`);
        stompClient = Stomp.over(Sock);
        stompClient.connect({}, onConnected, onError);
    }

    const onConnected = () => {
        stompClient.subscribe('/topic/noti-album', onMessageAlbum);
        stompClient.subscribe('/topic/noti-song', onMessageSong);
    }
    const onMessageAlbum =(message)=>{
        toast.dark("Vừa có album mới!", {autoClose: 500})
        getAllNotifications(3)
    }
    const onMessageSong =(message)=>{
        toast.dark("Vừa có song mới!", {autoClose: 500})
        getAllNotifications(3)
    }
    const onError=(error)=>{
        console.log(error)
    }

    useEffect(() => {
        connect();
        return () => {
            if (stompClient) {
                stompClient.disconnect();
            }
        };
    }, []);

    // Thông báo theo user: chỉ hỏi khi get-profile đã xác nhận đăng nhập.
    useEffect(() => {
            if (!isLoggedIn) return;
            getAllNotifications(3);
            if(openNotification === true){
                updateMarkAllRead();
            }
            // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [openNotification, isLoggedIn]);
    const getAllNotifications =(roleId)=>{
        notificationService.getAllNotifications(roleId).then(res => {
            const list = Array.isArray(res) ? res : [];
            setNotifications(list);
            const count = list.reduce((acc, notification) =>
                !notification.statusRead ? acc + 1 : acc, 0
            );
            setNumberNotification(count)
        }).catch(err=>console.log(err))
    }
    const updateMarkAllRead =()=>{
        notificationService.updateMarkAllRead().then(res => console.log(res)).catch()
    }

    const openNowPlaying = (tab = "lyrics") => setNowPlaying({open: true, tab});
    const closeNowPlaying = () => setNowPlaying((s) => ({...s, open: false}));

    const handleOpenSearch = (value = "") => {
        setSearchValue(value);
        setOpenModalSearch(true);
    }

    const currentSong = playSongList[songIndexList];
    const location = useLocation();
    // Chuyển trang (vd. bấm tên nghệ sĩ trong hàng chờ) thì đóng màn Đang phát để thấy trang mới.
    useEffect(() => {
        closeNowPlaying();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.key]);
    // Cột phải của AppShell chỉ có nội dung ở trang chủ.
    const recentSongs = useRecentlyPlayed(currentSong);
    const isHome = location.pathname === "/";

    return (
        <>
            <AppBackground url={backgroundUrl}/>
            <AppShell
                hasBackground={Boolean(backgroundUrl)}
                frameUrl={frameUrl}
                showPlayer={playSongList.length > 0}
                aside={isHome && currentSong ? <HomeAside onOpenNowPlaying={() => openNowPlaying("lyrics")}/> : null}
                backdropSrc={currentSong?.coverImageUrl || defaultBackdrop}
                avatar={user?.avatar}
                userName={user?.fullName}
                accountLoading={authStatus === "loading"}
                isAdmin={isAdmin}
                accountActive={openModalAvatar}
                notificationCount={numberNotification}
                onOpenAccount={() => setOpenModalAvatar(true)}
                onOpenTheme={() => setOpenModalSelectTheme(true)}
                onOpenMenu={() => setOpenModalMenuHome(true)}
                onOpenSearch={handleOpenSearch}
                onOpenNotifications={() => setOpenNotification(true)}
                renderPlayer={(variant) => (
                    <PlayMusicFooter
                        variant={variant}
                        onOpenNowPlaying={() => openNowPlaying("lyrics")}
                        onOpenLyrics={() => openNowPlaying("lyrics")}
                        onOpenQueue={() => openNowPlaying("queue")}
                        openMenuSongFooter={() => setIsOpenSongMenu(true)}
                    />
                )}
            >
                <Outlet context={{recentSongs}}/>
            </AppShell>

            <EventPopup/>
            <LyricAndComment open={nowPlaying.open} onClose={closeNowPlaying} defaultTab={nowPlaying.tab}/>
            <ModalSearch isOpen={openModalSearch} searchValue={searchValue}
                         onClose={() => setOpenModalSearch(false)}/>
            <ModalUserAccess isOpen={openModalAvatar} onClose={() => setOpenModalAvatar(false)} />
            <SidebarHomeMobile
                isOpen={openModalMenuHome}
                onClose={() => setOpenModalMenuHome(false)}
                openPlaylistModal={() => setIsModalPlaylistOpen(true)}
                openSelectThemeModal={() => setOpenModalSelectTheme(true)}
            />

            <NotificationBox openNotification={openNotification} callOpenNotification={() => setOpenNotification(false)}
                             notifications={notifications}/>

            {currentSong &&
                <ModalSongMenu
                    isOpen={isOpenSongMenu}
                    onClose={() => setIsOpenSongMenu(false)}
                    song={currentSong}
                    onOpenLyrics={() => openNowPlaying("lyrics")}
                />
            }
            <CreatePlaylistModal
                isOpen={isModalPlaylistOpen}
                onClose={() => setIsModalPlaylistOpen(false)}
            />
            <ModalSelectTheme
                isOpen={openModalSelectTheme}
                onClose={() => setOpenModalSelectTheme(false)}
            />
        </>
    );
}

export default LayoutHome;
