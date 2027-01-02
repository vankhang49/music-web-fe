import React from "react";
import {Link} from "react-router-dom";
import {Card, Heading, Text} from "../../ui";

function Library() {
    return (
        <div className="flex flex-col gap-6 px-4 pb-6 md:px-0">
            <Heading level={1} className="m-0">Thư viện</Heading>
            <Card className="rounded-[30px]">
                <Text muted>Bài hát, album và nghệ sĩ bạn đã thêm vào yêu thích.</Text>
                <Link to="/favorites" className="mt-4 inline-flex h-11 items-center rounded-full bg-acc px-6 text-sm font-bold text-on-acc no-underline">
                    Mở danh sách yêu thích
                </Link>
            </Card>
            <Card className="rounded-[30px]">
                <Text muted>Các playlist bạn tự tạo.</Text>
                <Link to="/playlists" className="mt-4 inline-flex h-11 items-center rounded-full bg-acc px-6 text-sm font-bold text-on-acc no-underline">
                    Mở playlist của tôi
                </Link>
            </Card>
        </div>
    );
}

export default Library;
