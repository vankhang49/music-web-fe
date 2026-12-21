import React, {useEffect, useState} from "react";
import * as songService from "../../core/services/SongService";
import {ChartPage} from "../../components/Chart/ChartParts";

export function NewRatings() {
    const [songs, setSongs] = useState([]);
    useEffect(() => {
        let alive = true;
        songService.getNew100Songs().then((t) => {
            if (alive && Array.isArray(t)) setSongs(t);
        });
        return () => { alive = false; };
    }, []);
    return <ChartPage kicker="BẢNG XẾP HẠNG" title="NHẠC MỚI" songs={songs}/>;
}
