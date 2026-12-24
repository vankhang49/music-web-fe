import {useEffect, useMemo, useRef, useState} from "react";
import {Chart as ChartJS, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler} from "chart.js";
import {Line} from "react-chartjs-2";
import * as songService from "../../core/services/SongService";
import {usePlayMusic} from "../../core/contexts/PlayMusicContext";
import {useTheme, Text} from "../../ui";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler);

const readColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return {acc: v("--acc", "#ff2e93"), ink: v("--ink", "#1b1a1c"), line: v("--line", "#e2dcd3"), muted: v("--muted", "#7a746c"), card: v("--card", "#ffffff")};
};

const dayKey = (d) => new Date(d).toISOString().split("T")[0];

export function LineChart() {
    const {playSongList, addSongList, changeSongIndex} = usePlayMusic();
    const {theme, mode} = useTheme();
    const chartRef = useRef(null);
    const [top3Songs, setTop3Songs] = useState([]);
    // BE trả 204 (không nội dung) khi 7 ngày qua không có lượt nghe: phải phân biệt "đang tải" với "trống".
    const [loaded, setLoaded] = useState(false);
    const [images, setImages] = useState({});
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

    useEffect(() => {
        let alive = true;
        const urls = [...new Set(top3Songs.map((s) => s.coverImageUrl).filter(Boolean))];
        Promise.all(urls.map((url) => new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve([url, img]);
            img.onerror = () => resolve(null);
            img.src = url;
        }))).then((pairs) => {
            if (alive) setImages(Object.fromEntries(pairs.filter(Boolean)));
        });
        return () => { alive = false; };
    }, [top3Songs]);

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
                callbacks: {
                    labelPointStyle: (item) => {
                        const image = images[top3Songs[item.datasetIndex]?.coverImageUrl];
                        return image ? {pointStyle: image, rotation: 0} : {};
                    },
                },
                usePointStyle: true,
                backgroundColor: "rgba(0, 0, 0, 0.8)",
                titleColor: "#fff",
                bodyColor: "#fff",
                padding: 12,
                caretSize: 6,
                cornerRadius: 12,
                position: "nearest",
            },
            legend: {display: false},
        },
    }), [colors, images, top3Songs]);

    const onClick = (event) => {
        const chart = chartRef.current;
        if (!chart) return;
        const points = chart.getElementsAtEventForMode(event, "nearest", {intersect: true}, false);
        if (points.length > 0) {
            if (playSongList !== top3Songs) addSongList(top3Songs);
            changeSongIndex(points[0].datasetIndex);
        }
    };

    if (!chartData) return <Text muted>{loaded ? "Chưa có lượt nghe trong 7 ngày qua." : "Đang tải…"}</Text>;

    const lineColors = [colors.acc, colors.ink, colors.muted];
    return (
        <div className="flex h-full flex-col gap-3">
            <div className="min-h-0 flex-1"><Line ref={chartRef} data={chartData} options={options} onClick={onClick}/></div>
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
