import React from "react";
import {useCachedList} from "../../core/cache/cachedList";
import * as songService from "../../core/services/SongService";
import {ChartPage} from "../../components/Chart/ChartParts";

export function Top100Songs() {
    const songs = useCachedList("top-100", songService.getTop100Songs);
    return <ChartPage kicker="BẢNG XẾP HẠNG" title="TOP 100" songs={songs}/>;
}
