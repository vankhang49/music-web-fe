import React from "react";
import {render, screen} from "@testing-library/react";
import "@testing-library/jest-dom";
import {MemoryRouter} from "react-router-dom";
import AlbumCard from "../AlbumCard";
import {usePlayMusic} from "../../../core/contexts/PlayMusicContext";

jest.mock("../../../core/contexts/PlayMusicContext", () => ({usePlayMusic: jest.fn()}));
jest.mock("../../../core/services/FavoriteService", () => ({addFavoriteAlbum: jest.fn()}));

// CRA bật resetMocks: gán lại cài đặt giả trước mỗi test.
beforeEach(() => {
    usePlayMusic.mockReturnValue({});
});

const artists = [{artistName: "Adele"}, {artistName: "X"}];
const renderCard = (album) => render(<MemoryRouter><AlbumCard album={album}/></MemoryRouter>);

test("không có đơn vị cung cấp thì hiện tên ca sĩ", () => {
    renderCard({albumId: 1, title: "25", provide: null, artists});
    expect(screen.getByText("Adele, X")).toBeInTheDocument();
});

test("có đơn vị cung cấp thì hiện đơn vị cung cấp", () => {
    renderCard({albumId: 1, title: "25", provide: "Sony", artists});
    expect(screen.getByText("Sony")).toBeInTheDocument();
    expect(screen.queryByText("Adele, X")).not.toBeInTheDocument();
});
