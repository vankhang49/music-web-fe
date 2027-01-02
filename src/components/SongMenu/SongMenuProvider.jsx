import React, {useCallback, useEffect, useState} from "react";
import {useLocation} from "react-router-dom";
import {AddToPlaylistModal} from "../Playlist/AddToPlaylistModal";
import {useLoginGate} from "../Playlist/useLoginGate";
import {SongMenu} from "./SongMenu";
import {AddToPlaylistContext, SongMenuContext} from "./SongMenuContext";
import {anchorOf} from "./menuPosition";

/** Một menu duy nhất cho cả trang. onOpenNowPlaying(tab) mở màn Đang phát. */
export function SongMenuProvider({onOpenNowPlaying, children}) {
    const [target, setTarget] = useState(null);
    // Bài đang chọn playlist để thêm vào
    const [adding, setAdding] = useState(null);
    const requireLogin = useLoginGate();
    const location = useLocation();

    const open = useCallback((event, song) => {
        event.preventDefault();
        event.stopPropagation();
        setTarget({song, anchor: anchorOf(event)});
    }, []);
    const close = useCallback(() => setTarget(null), []);

    const addToPlaylist = (song) => {
        if (requireLogin() != null) setAdding(song);
    };

    useEffect(() => close(), [location.key, close]);

    return (
        <SongMenuContext.Provider value={open}>
            <AddToPlaylistContext.Provider value={addToPlaylist}>{children}</AddToPlaylistContext.Provider>
            {target && <SongMenu song={target.song} anchor={target.anchor} onClose={close} onOpenNowPlaying={onOpenNowPlaying}
                                 onAddToPlaylist={addToPlaylist}/>}
            {adding && <AddToPlaylistModal song={adding} onClose={() => setAdding(null)}/>}
        </SongMenuContext.Provider>
    );
}
