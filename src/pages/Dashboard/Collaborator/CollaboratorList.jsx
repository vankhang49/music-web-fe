import {Card, Container, Table} from "../../../ui";
import {PageHeader} from "../DashboardParts";

function CollaboratorList() {
    return (
        <Container>
            <PageHeader title="Danh sách Cộng tác viên"/>
            <Card>
                <Table columns={[]} data={[]}/>
            </Card>
        </Container>
    );
}

export default CollaboratorList;
