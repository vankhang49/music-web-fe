import mv1 from "../assets/audio/EmXinh-MONOOnionn-12581640.mp3";
import mv2 from "../assets/audio/LacTroi-SonTungMTP-4725907.mp3";
import mv3 from "../assets/audio/NoiNayCoAnh-SonTungMTP-4772041.mp3";
import mv4 from "../assets/audio/Imagine-Dragons-Thunder-(RawPraise.ng).mp3";
import mv5 from "../assets/audio/NgayDauSauChiaTay-DucPhuc-15004525.mp3";
import ex from "../assets/images/ex.jpg";
import lt from "../assets/images/son-tung-mtp/lt.jpg";
import nnca from "../assets/images/son-tung-mtp/nnca.jpg";
import ndsct from "../assets/images/ndsct.jpg";
import td from "../assets/images/td.jpg";
import { ReactComponent as Library } from '../assets/icons/library.svg'
import { ReactComponent as MChart } from '../assets/icons/zing-chart.svg'
import { ReactComponent as Rank } from '../assets/icons/rank.svg'
import { ReactComponent as Top100 } from '../assets/icons/top100.svg'
import { ReactComponent as LoveSong } from '../assets/icons/love.svg'
import { FaPeopleGroup } from "react-icons/fa6";
import { CiLogout } from "react-icons/ci";
import { MdOutlineDashboard } from "react-icons/md";
import { IoBanOutline, IoCalendarOutline, IoHeartOutline, IoHomeOutline, IoCloudDownloadOutline, IoLibraryOutline, IoMusicalNotes, IoSparklesOutline, IoStatsChartOutline, IoSyncOutline } from "react-icons/io5";
import { GiMicrophone } from "react-icons/gi";
import { BiSolidAlbum } from "react-icons/bi";
import { RiPlayList2Line } from "react-icons/ri";
import React from "react";

export const songsData = [
    {
        "songId": 1,
        "title" : "Em Xinh",
        "artists" : [
            {
            "artistId" : 1,
            "artistName": "MONO"
            }
        ],
        "genre": "POP",
        "coverImageUrl": ex,
        "songUrl" : mv1
    },
    {
        "songId": 2,
        "title" : "Lạc Trôi",
        "artists" : [
            {
                "artistId" : 2,
                "artistName": "Sơn Tùng M-TP"
            }
        ],
        "genre": "POP",
        "coverImageUrl": lt,
        "songUrl" : mv2
    },
    {
        "songId": 3,
        "title" : "Nơi này có anh",
        "artists" : [
            {
                "artistId" : 2,
                "artistName": "Sơn Tùng M-TP"
            }
        ],
        "genre": "POP",
        "coverImageUrl": nnca,
        "songUrl" : mv3
    },
    {
        "songId": 4,
        "title" : "Ngày Đầu Sau Chia Tay",
        "artists" : [
            {
                "artistId" : 3,
                "artistName": "Đức Phúc"
            }
        ],
        "genre": "ballad",
        "coverImageUrl": ndsct,
        "songUrl" : mv5
    },
    {
        "songId": 5,
        "title" : "Thunder",
        "artists" : [
            {
                "artistId" : 4,
                "artistName": "Imagine Dragons"
            }
        ],
        "genre": "EDM",
        "coverImageUrl": td,
        "songUrl" : mv4
    }
]

// Điều hướng chính (spec 5.7): mỗi mục chỉ trỏ tới route đã có.
// icon là component (không phải element) để nơi dùng tự chọn cỡ.
// match: các tiền tố đường dẫn làm mục này sáng (mặc định = link).
export const railNavItems = [
    { id: "home", label: "Trang chủ", link: "/", icon: IoHomeOutline },
    { id: "m-chart", label: "BXH", link: "/m-chart", icon: IoStatsChartOutline,
        match: ["/m-chart", "/m-chart-week", "/top-100-songs", "/new-songs-ratings"] },
    { id: "new-release", label: "Mới phát hành", link: "/new-release/songs", icon: IoSparklesOutline, match: ["/new-release"] },
    { id: "library", label: "Thư viện", link: "/library", icon: IoLibraryOutline, match: ["/library", "/playlists"] },
    { id: "favorites", label: "Yêu thích", link: "/favorites", icon: IoHeartOutline },
];

// Thanh tab mobile: Trang chủ, BXH, Thư viện (+ nút Tài khoản do MobileTabBar tự vẽ).
export const mobileTabItems = railNavItems.filter((item) => ["home", "m-chart", "library"].includes(item.id));

// Menu "Mục khác": toàn bộ trang người dùng có route thật (bỏ /hub, /history, /album vì chưa có route).
export const moreNavItems = [
    { id: "library", label: "Thư viện", link: "/library", icon: Library },
    { id: "zing-chart", label: "#M-Chart", link: "/m-chart", icon: MChart },
    { id: "rank", label: "BXH Nhạc mới", link: "/new-songs-ratings", icon: Rank },
    { id: "top100", label: "Top 100", link: "/top-100-songs", icon: Top100 },
    { id: "new-release", label: "Mới phát hành", link: "/new-release/songs", icon: IoSparklesOutline, match: ["/new-release"] },
    { id: "playlists", label: "Playlist của tôi", link: "/playlists", icon: RiPlayList2Line },
    { id: "love-song", label: "Bài hát yêu thích", link: "/favorites", icon: LoveSong },
];

export const navigationDashboardItems1 = [
    { id: 'dashboard', label: 'Dashboard', link: '/dashboard', icon: <MdOutlineDashboard size={22} />, iconPosition: 'left' },
    { id: 'collaborators', label: 'Cộng tác viên', link: '/dashboard/collaborators', icon: <FaPeopleGroup size={22} />, iconPosition: 'left' },
    { id: 'songs', label: 'Bài hát', link: '/dashboard/songs', icon: <IoMusicalNotes size={22} />, iconPosition: 'left' },
    { id: 'blocked-tracks', label: 'Bài đã chặn', link: '/dashboard/blocked-tracks', icon: <IoBanOutline size={22} />, iconPosition: 'left' },
    { id: 'import-jamendo', label: 'Nhập từ Jamendo', link: '/dashboard/import-jamendo', icon: <IoCloudDownloadOutline size={22} />, iconPosition: 'left' },
    { id: 'feed-sources', label: 'Nguồn tự động', link: '/dashboard/feed-sources', icon: <IoSyncOutline size={22} />, iconPosition: 'left' },
    { id: 'artists', label: 'Nghệ sĩ', link: '/dashboard/artists', icon: <GiMicrophone size={22} />, iconPosition: 'left' },
    { id: 'albums', label: 'Albums', link: '/dashboard/albums', icon: <BiSolidAlbum size={22} />, iconPosition: 'left' },
    { id: 'playlists', label: 'Danh sách phát', link: '/dashboard/playlists', icon: <RiPlayList2Line size={22} />, iconPosition: 'left' },
    { id: 'events', label: 'Sự kiện', link: '/dashboard/events', icon: <IoCalendarOutline size={22} />, iconPosition: 'left' },
];

export const navigationDashboardItems2 = [

];

export const navigationDashboardItems3 = [
    { id: 'logout', label: 'Đăng xuất', link: '', icon: <CiLogout size={22} />, iconPosition: 'left' },
];
