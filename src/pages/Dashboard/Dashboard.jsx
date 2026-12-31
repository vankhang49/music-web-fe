import React from 'react';
import {Link} from "react-router-dom";
import {Card, Container, Heading, Text} from '../../ui';
import {PageHeader} from "./DashboardParts";

const shortcuts = [
    {to: '/dashboard/songs', title: 'Bài hát', desc: 'Xem, thêm và sửa bài hát'},
    {to: '/dashboard/artists', title: 'Nghệ sĩ', desc: 'Xem, thêm và sửa nghệ sĩ'},
    {to: '/dashboard/albums', title: 'Albums', desc: 'Xem, thêm và sửa album'},
];

function Dashboard() {
    return (
        <Container>
            <PageHeader title="Trang quản lý"/>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {shortcuts.map((item) => (
                    <Card key={item.to} as={Link} to={item.to} className="flex flex-col gap-1 no-underline transition-opacity hover:opacity-90">
                        <Heading level={3}>{item.title}</Heading>
                        <Text size="sm" muted>{item.desc}</Text>
                    </Card>
                ))}
            </div>
        </Container>
    );
}

export default Dashboard;
