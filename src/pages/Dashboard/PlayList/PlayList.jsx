import {Card, Container, Table} from "../../../ui";
import {PageHeader} from "../DashboardParts";

function PlayList() {
    return (
        <Container>
            <PageHeader title="Danh sách phát"/>
            <Card>
                <Table columns={[]} data={[]}/>
            </Card>
        </Container>
    );
}

export default PlayList;
