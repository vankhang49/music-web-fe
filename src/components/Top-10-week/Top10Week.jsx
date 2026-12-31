import React, {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {IoPlay} from "react-icons/io5";
import * as songService from "../../core/services/SongService";
import {Card, Heading, IconButton, Pill, Row} from "../../ui";
import {RankedList, usePlayFromList} from "../Chart/ChartParts";

// Khối top 5 của một quốc gia trong "Bảng xếp hạng tuần".
export function Top10Week({national}) {
    const [songs, setSongs] = useState([]);
    const play = usePlayFromList(songs);

    useEffect(() => {
        let alive = true;
        songService.getTop100SongsWithTimes(national, 5).then((t) => {
            if (alive && Array.isArray(t)) setSongs(t);
        });
        return () => { alive = false; };
    }, [national]);

    return (
        <Card className="flex min-w-0 flex-col gap-4 rounded-[30px]">
            <Row align="center" justify="between">
                <Heading level={3}>{national}</Heading>
                {songs.length > 0 && (
                    <IconButton variant="accent" label={`Phát ${national}`} onClick={() => play(0)}>
                        <IoPlay aria-hidden="true"/>
                    </IconButton>
                )}
            </Row>
            <RankedList songs={songs} onPlay={play} size="md" showListens={false}/>
            {songs.length >= 5 && (
                <Pill as={Link} to={`/m-chart-week/${national}`} variant="soft" className="self-center no-underline">Xem tất cả</Pill>
            )}
        </Card>
    );
}
