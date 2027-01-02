import React from "react";
import {useCachedList} from "../../core/cache/cachedList";
import * as songService from "../../core/services/SongService";
import {ChartPage} from "../../components/Chart/ChartParts";

export function NewRatings() {
    const songs = useCachedList("new-100", songService.getNew100Songs);
    return <ChartPage kicker="BẢNG XẾP HẠNG" title="NHẠC MỚI" songs={songs}/>;
}
