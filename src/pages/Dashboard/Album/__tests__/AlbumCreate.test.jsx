import React from "react";
import {render, screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import {MemoryRouter, Route, Routes} from "react-router-dom";
import {AlbumCreate} from "../AlbumCreate";
import * as artistService from "../../../../core/services/ArtistService";
import * as albumService from "../../../../core/services/AlbumService";

jest.mock("../../../../core/services/ArtistService", () => ({getAllArtist: jest.fn()}));
jest.mock("../../../../core/services/AlbumService", () => ({
    getAlbumById: jest.fn(), saveAlbum: jest.fn(), updateAlbum: jest.fn(),
}));
jest.mock("react-toastify", () => ({toast: {success: jest.fn(), warn: jest.fn(), error: jest.fn()}}));

test("sửa album không có đơn vị cung cấp vẫn lưu được", async () => {
    artistService.getAllArtist.mockResolvedValue([]);
    albumService.getAlbumById.mockResolvedValue(
        {albumId: 1, title: "30", provide: null, artists: [{artistId: 2, artistName: "Adele"}], songs: []});
    albumService.updateAlbum.mockResolvedValue({});
    render(
        <MemoryRouter initialEntries={["/dashboard/albums/edit/1"]}>
            <Routes><Route path="/dashboard/albums/edit/:id" element={<AlbumCreate/>}/></Routes>
        </MemoryRouter>
    );
    await screen.findByDisplayValue("30");
    await userEvent.click(screen.getByRole("button", {name: "Thêm mới"}));
    await waitFor(() => expect(albumService.updateAlbum).toHaveBeenCalled());
});
