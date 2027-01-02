import Dashboard from "../pages/Dashboard/Dashboard";
import HomePage from "../pages/Home/HomePage";
import Library from "../pages/Library/Library";
import MChart from "../pages/MChart/MChart";
import LoginPage from "../pages/Login/LoginPage";
import NotFound from "../pages/NotFound/NotFound";
import AlbumsList from "../pages/Dashboard/Album/AlbumsList";
import CollaboratorList from "../pages/Dashboard/Collaborator/CollaboratorList";
import PlayList from "../pages/Dashboard/PlayList/PlayList";
import ArtistList from "../pages/Dashboard/Artist/ArtistList";
import SongList from "../pages/Dashboard/Song/SongList";
import SongCreate from "../pages/Dashboard/Song/SongCreate";
import BlockedTracks from "../pages/Dashboard/Song/BlockedTracks";
import {AlbumCreate} from "../pages/Dashboard/Album/AlbumCreate";
import {ArtistCreate} from "../pages/Dashboard/Artist/ArtistCreate";
import {Album} from "../pages/Album/Album";
import {LoginForm} from "../pages/Login/LoginForm";
import {TopWeek} from "../pages/TopWeek/TopWeek";
import {Artist} from "../pages/Artist/Artist";
import {Top100Songs} from "../pages/Top100/Top100Songs";
import {NewRatings} from "../pages/NewRatings/NewRatings";
import {FavoriteList} from "../pages/Favorite/FavoriteList";
import {MyPlaylists} from "../pages/Playlist/MyPlaylists";
import {Playlist} from "../pages/Playlist/Playlist";
import NewRelease from "../pages/NewRelease/NewRelease";
import JamendoImport from "../pages/Dashboard/Import/JamendoImport";
import FeedSources from "../pages/Dashboard/FeedSources/FeedSources";
import MyAppearance from "../pages/Appearance/MyAppearance";
import EventList from "../pages/Dashboard/Event/EventList";
import EventForm from "../pages/Dashboard/Event/EventForm";

export const userRoutes = [
  {
    path: '/',
    component: <HomePage/>,
    exact: true,
  },
  {
    path: '/library',
    component: <Library />,
  },
  {
    path: '/m-chart',
    component: <MChart />,
  },
  {
    path: '/m-chart-week/:national',
    component: <TopWeek />,
  },
  {
    path: '/new-songs-ratings',
    component: <NewRatings/>,
  },
  {
    path: '/top-100-songs',
    component: <Top100Songs />,
  },
  {
    path: '/albums/:id',
    component: <Album/>,
  },
  {
    path: '/artists/:artistName',
    component: <Artist/>,
  },
  {
    path: '/favorites',
    component: <FavoriteList />,
    private: true,
  },
  {
    path: '/playlists',
    component: <MyPlaylists />,
    private: true,
  },
  {
    path: '/playlists/:id',
    component: <Playlist />,
  },
  {
    path: '/me/appearance',
    component: <MyAppearance />,
    private: true,
  },
  {
    path: '/new-release/:option',
    component: <NewRelease />,
  },
  {
    path: '*',
    component: <NotFound />,
  },
];

export const adminRoutes = [
  {
    path: '/dashboard',
    component: <Dashboard/>,
    private: true,
  },
  {
    path: '/dashboard/collaborators',
    component: <CollaboratorList />,
    private: true,
  },
  {
    path: '/dashboard/songs',
    component: <SongList />,
    private: true,
  },
  {
    path: '/dashboard/song-create',
    component: <SongCreate />,
    private: true,
  },
  {
    path: '/dashboard/song-update/:id',
    component: <SongCreate />,
    private: true,
  },
  {
    path: '/dashboard/blocked-tracks',
    component: <BlockedTracks />,
    private: true,
  },
  {
    path: '/dashboard/import-jamendo',
    component: <JamendoImport />,
    private: true,
  },
  {
    path: '/dashboard/feed-sources',
    component: <FeedSources />,
    private: true,
  },
  {
    path: '/dashboard/artists',
    component: <ArtistList />,
    private: true,
  },
  {
    path: '/dashboard/artist-create',
    component: <ArtistCreate />,
    private: true,
  },
  {
    path: '/dashboard/artist-update/:id',
    component: <ArtistCreate />,
    private: true,
  },
  {
    path: '/dashboard/albums',
    component: <AlbumsList />,
    private: true,
  },
  {
    path: '/dashboard/album-create',
    component: <AlbumCreate />,
    private: true,
  },
  {
    path: '/dashboard/album-update/:id',
    component: <AlbumCreate />,
    private: true,
  },
  {
    path: '/dashboard/playlists',
    component: <PlayList />,
    private: true,
  },
  {
    path: '/dashboard/events',
    component: <EventList />,
    private: true,
  },
  {
    path: '/dashboard/event-create',
    component: <EventForm />,
    private: true,
  },
  {
    path: '/dashboard/event-update/:id',
    component: <EventForm />,
    private: true,
  },
  {
    path: '*',
    component: <NotFound />,
  },
];