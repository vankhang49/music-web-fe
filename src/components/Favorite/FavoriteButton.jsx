import React from "react";
import {IoHeart, IoHeartOutline} from "react-icons/io5";
import {IconButton, cn} from "../../ui";
import {useFavorite} from "./useFavorite";

/** Nút tim thêm/bỏ nhanh yêu thích; kind: "song" | "album". */
export function FavoriteButton({kind = "song", item, size = 36, className}) {
    const {isFavorite, toggle} = useFavorite(kind, item);
    const Icon = isFavorite ? IoHeart : IoHeartOutline;
    return (
        <IconButton label={isFavorite ? "Bỏ khỏi yêu thích" : "Thêm vào yêu thích"} aria-pressed={isFavorite} size={size}
                    className={cn(isFavorite && "text-acc-text", className)} onClick={toggle}>
            <Icon size={Math.round(size * 0.5)} aria-hidden="true"/>
        </IconButton>
    );
}
