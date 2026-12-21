import React from "react";
import {Link} from "react-router-dom";
import {Button, Card, Heading, Num, Text} from "../../ui";

function NotFound() {
    return (
        <div className="px-4 py-10 md:px-0">
            <Card className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-[30px] py-10 text-center">
                <Num size="xl" className="text-acc-text">404</Num>
                <Heading level={2} className="m-0">Không tìm thấy trang</Heading>
                <Text muted>Đường dẫn này không tồn tại hoặc đã được chuyển đi.</Text>
                <Button as={Link} to="/" className="no-underline">Về trang chủ</Button>
            </Card>
        </div>
    );
}

export default NotFound;
