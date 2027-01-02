import {useEffect, useMemo, useRef, useState} from "react";
import {Chart as ChartJS, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler} from "chart.js";
import {Line} from "react-chartjs-2";
import * as songService from "../../core/services/SongService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {playFromList} from "../../utils/playFromList";
import {CoverImage, useTheme, Text} from "../../ui";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return {acc: v("--acc", "#ff2e93"), ink: v("--ink", "#1b1a1c"), line: v("--line", "#e2dcd3"), muted: v("--muted", "#7a746c"), card: v("--card", "#ffffff")};
};

const dayKey = (d) => new Date(d).toISOString().split("T")[0];

const TIP_WIDTH = 220;

/** Nhãn của điểm đang rê chuột; các bài trùng điểm thì mỗi bài một dòng. */
function ChartTip({tip, songs}) {
    const left = Math.max(0, Math.min(tip.x - TIP_WIDTH / 2, tip.width - TIP_WIDTH));
    const above = tip.y > tip.height / 2;
    return (
        <div data-testid="chart-tip" className="pointer-events-none absolute z-10 flex flex-col gap-2 rounded-2xl bg-bg p-2 text-ink shadow-[0_10px_30px_rgba(0,0,0,.25)]"
             style={{left, width: TIP_WIDTH, ...(above ? {bottom: tip.height - tip.y + 14} : {top: tip.y + 14})}}>
            {tip.items.filter(({index}) => songs[index]).map(({index, total}) => (
                <div key={index} className="flex items-center gap-2.5">
                    <CoverImage src={songs[index].coverImageUrl} alt="" className="h-10 w-10 shrink-0 rounded-xl"/>
                    <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{songs[index].title}</div>
                        <div className="text-xs text-muted">{total.toLocaleString("vi-VN")} lượt nghe</div>
                    </div>
                </div>
            ))}
        </div>
    );
}

export function LineChart() {
    const play = usePlayMusic();
    const {theme, mode} = useTheme();
    const chartRef = useRef(null);
    const [top3Songs, setTop3Songs] = useState([]);
    // BE trả 204 (không nội dung) khi 7 ngày qua không có lượt nghe: phải phân biệt "đang tải" với "trống".
    const [loaded, setLoaded] = useState(false);
    // Nhãn khi rê chuột: {x, y, width, height, items: [{index, total}]}; null là ẩn.
    const [tip, setTip] = useState(null);
    const [colors, setColors] = useState(readColors);

    // Token CSS được áp lên <html> bởi ThemeProvider (layout effect), nên đọc lại sau mỗi lần đổi theme/mode.
    useEffect(() => {
        setColors(readColors());
    }, [theme, mode]);

    const timeLabels = useMemo(() => Array.from({length: 7}, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return dayKey(date);
    }), []);

    useEffect(() => {
        let alive = true;
        songService.getTop3SongsIn7Days()
            .then((t) => { if (alive && Array.isArray(t)) setTop3Songs(t); })
            .catch(console.error)
            .finally(() => { if (alive) setLoaded(true); });
        return () => { alive = false; };
    }, []);

    const chartData = useMemo(() => {
        if (top3Songs.length === 0) return null;
        const lineColors = [colors.acc, colors.ink, colors.muted];
        return {
            labels: timeLabels,
            datasets: top3Songs.map((song, index) => {
                const color = lineColors[index % lineColors.length];
                const listens = Array.isArray(song.songListens) ? song.songListens : [];
                return {
                    data: timeLabels.map((label) => {
                        const hit = listens.find((l) => l?.dateCreate && dayKey(l.dateCreate) === label);
                        return hit ? Number(hit.total) || 0 : 0;
                    }),
                    label: song.title,
                    borderColor: color,
                    backgroundColor: color,
                    pointBackgroundColor: colors.card,
                    pointBorderColor: color,
                    pointRadius: 4,
                    pointHoverRadius: 8,
                    pointHitRadius: 10,
                    borderWidth: 4,
                    hoverBorderWidth: 5,
                    tension: 0.3,
                    fill: false,
                };
            }),
        };
    }, [top3Songs, timeLabels, colors]);

    const options = useMemo(() => ({
        maintainAspectRatio: false,
        responsive: true,
        scales: {
            x: {grid: {color: colors.line}, border: {display: false}, ticks: {color: colors.muted, callback(value) { const l = String(this.getLabelForValue(value)); return `${l.slice(8, 10)}/${l.slice(5, 7)}`; }}},
            y: {beginAtZero: true, grid: {color: colors.line}, border: {display: false}, ticks: {display: false}},
        },
        plugins: {
            title: {display: false},
            tooltip: {
                enabled: false,
                // Chart.js gọi lại ở mỗi khung hình: chỉ đổi state khi nhãn thật sự đổi.
                external: ({chart, tooltip}) => {
                    const next = tooltip.opacity === 0 ? null : {
                        x: tooltip.caretX, y: tooltip.caretY, width: chart.width, height: chart.height,
                        items: tooltip.dataPoints.map((p) => ({index: p.datasetIndex, total: p.parsed.y})),
                    };
                    setTip((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
                },
            },
            legend: {display: false},
        },
    }), [colors]);

    const onClick = (event) => {
        const chart = chartRef.current;
        if (!chart) return;
        const points = chart.getElementsAtEventForMode(event, "nearest", {intersect: true}, false);
        if (points.length > 0) {
            playFromList(play, top3Songs, points[0].datasetIndex);
        }
    };

    if (!chartData) return <Text muted>{loaded ? "Chưa có lượt nghe trong 7 ngày qua." : "Đang tải…"}</Text>;

    const lineColors = [colors.acc, colors.ink, colors.muted];
    return (
        <div className="flex h-full flex-col gap-3">
            <div className="relative min-h-0 flex-1">
                <Line ref={chartRef} data={chartData} options={options} onClick={onClick}/>
                {tip && <ChartTip tip={tip} songs={top3Songs}/>}
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
                {top3Songs.map((song, i) => (
                    <li key={song.songId ?? i} className="flex min-w-0 items-center gap-2 text-sm text-muted">
                        <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{background: lineColors[i % lineColors.length]}}/>
                        <span className="max-w-[220px] truncate">{song.title}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
