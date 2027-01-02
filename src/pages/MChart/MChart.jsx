import React from "react";
import {useCachedList} from "../../core/cache/cachedList";
import * as songService from "../../core/services/SongService";
import {Card, Grid, Heading} from "../../ui";
import {LineChart} from "../../components/Chart/LineChart";
import {Top10Week} from "../../components/Top-10-week/Top10Week";
import {ChartPage} from "../../components/Chart/ChartParts";

function MChart() {
    const top100 = useCachedList("top-week:", () => songService.getTop100SongsWithTimes(""));

    return (
        <div className="flex flex-col gap-10">
            <ChartPage kicker="BẢNG XẾP HẠNG" title="M-CHART" songs={top100}>
                <Card className="rounded-[30px]">
                    <Heading level={3} className="mb-3">Xu hướng top 3</Heading>
                    <div className="h-[300px]"><LineChart/></div>
                </Card>
            </ChartPage>
            <section className="px-4 pb-6 md:px-6">
                <Heading level={2} className="mb-4">Bảng xếp hạng tuần</Heading>
                <Grid className="gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <Top10Week national="Việt Nam"/>
                    <Top10Week national="Âu Mỹ"/>
                    <Top10Week national="Hàn Quốc"/>
                </Grid>
            </section>
        </div>
    );
}

export default MChart;
