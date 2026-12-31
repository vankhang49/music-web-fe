import React, {useCallback, useEffect, useState} from "react";
import {useLocation} from "react-router-dom";
import {SongMenu} from "./SongMenu";
import {SongMenuContext} from "./SongMenuContext";
import {anchorOf} from "./menuPosition";

/** Một menu duy nhất cho cả trang. onOpenNowPlaying(tab) mở màn Đang phát. */
export function SongMenuProvider({onOpenNowPlaying, children}) {
    const [target, setTarget] = useState(null);
    const location = useLocation();

    const open = useCallback((event, song) => {
        event.preventDefault();
        event.stopPropagation();
        setTarget({song, anchor: anchorOf(event)});
    }, []);
    const close = useCallback(() => setTarget(null), []);

    useEffect(() => close(), [location.key, close]);

    return (
        <SongMenuContext.Provider value={open}>
            {children}
            {target && <SongMenu song={target.song} anchor={target.anchor} onClose={close} onOpenNowPlaying={onOpenNowPlaying}/>}
        </SongMenuContext.Provider>
    );
}
