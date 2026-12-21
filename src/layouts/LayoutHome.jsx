import { Outlet, useLocation } from "react-router-dom";
import {useRecentlyPlayed} from "../pages/Home/recentlyPlayed";
import {HomeAside} from "../pages/Home/HomeAside";
import {useEffect, useState} from "react";
import {toast} from "react-toastify";
import SockJS from "sockjs-client";
import {Stomp} from "@stomp/stompjs";
import {AppShell} from "../ui";
import {PlayMusicFooter} from "../components/Footer/PlayMusicFooter";
import {usePlayMusic} from "../core/contexts/PlayMusicContext";
import { ModalUserAccess } from "../components/Modal/ModalUserAccess";
import {LyricAndComment} from "../components/LyricAndComment/LyricAndComment";
import { SidebarHomeMobile } from "../components/SideBar/SidebarHomeMobile";
import {NotificationBox} from "../components/NotificationBox/NotificationBox";
import * as notificationService from "../core/services/NotificationService";
import * as authenticationService from "../core/services/AuthenticationService";
import ModalSearch from "../components/Modal/ModalSearch";
import ModalSongMenu from "../components/Modal/ModalSongMenu";
import CreatePlaylistModal from "../components/CreatePlaylistModal/CreatePlaylistModal";
import {ModalSelectTheme} from "../components/Modal/ModalSelectTheme";
import defaultBackdrop from "../assets/images/bg-st.jpg";

const BASE_URL = process.env.REACT_APP_API_URL;

var stompClient = null;

const readUser = () => {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
        return null;
    }
};
const hasAdminRole = (user) => Array.isArray(user?.roles) && user.roles.some((role) => role.roleName === "ROLE_ADMIN");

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
    const user = readUser();
    const [isAdmin, setIsAdmin] = useState(hasAdminRole(user));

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

    // Lối vào /dashboard: vai trò lưu kèm user, hoặc hỏi máy chủ khi đã có token.
    useEffect(() => {
        if (hasAdminRole(user)) return;
        if (!authenticationService.isAuthenticated()) return;
        let alive = true;
        authenticationService.isAdmin().then((admin) => {
            if (alive) setIsAdmin(Boolean(admin));
        }).catch(() => {});
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        connect();
        return () => {
            if (stompClient) {
                stompClient.disconnect();
            }
        };
    }, []);

    useEffect(() => {
            getAllNotifications(3);
            if(openNotification === true){
                updateMarkAllRead();
            }
    }, [openNotification]);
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
    // Cột phải của AppShell chỉ có nội dung ở trang chủ.
    const recentSongs = useRecentlyPlayed(currentSong);
    const isHome = useLocation().pathname === "/";

    return (
        <>
            <AppShell
                showPlayer={playSongList.length > 0}
                aside={isHome && currentSong ? <HomeAside onOpenNowPlaying={() => openNowPlaying("lyrics")}/> : null}
                backdropSrc={currentSong?.coverImageUrl || defaultBackdrop}
                avatar={user?.avatar}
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
