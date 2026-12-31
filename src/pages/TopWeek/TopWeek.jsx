import React, {useEffect, useState} from "react";
import {Link, useParams} from "react-router-dom";
import * as songService from "../../core/services/SongService";
import {Pill} from "../../ui";
import {ChartPage} from "../../components/Chart/ChartParts";

const NATIONALS = ["Việt Nam", "Âu Mỹ", "Hàn Quốc"];

export function TopWeek() {
    const {national} = useParams();
    const [songs, setSongs] = useState([]);

    useEffect(() => {
        let alive = true;
        songService.getTop100SongsWithTimes(national).then((t) => {
            if (alive && Array.isArray(t)) setSongs(t);
        });
        return () => { alive = false; };
    }, [national]);

    const filters = (
        <nav aria-label="Quốc gia" className="flex flex-wrap gap-2">
            {NATIONALS.map((n) => (
                <Pill key={n} as={Link} to={`/m-chart-week/${n}`} variant={n === national ? "solid" : "outline"}
                      aria-current={n === national ? "page" : undefined} className="no-underline">{n}</Pill>
            ))}
        </nav>
    );
    return <ChartPage kicker="BẢNG XẾP HẠNG TUẦN" title="TOP TUẦN" filters={filters} songs={songs}/>;
}
