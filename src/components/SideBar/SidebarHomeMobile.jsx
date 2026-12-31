import {Link, useLocation} from 'react-router-dom';
import {IoAdd, IoColorPaletteOutline} from "react-icons/io5";
import {moreNavItems} from '../../data';
import {Button, cn, Modal} from "../../ui";
import {isNavActive} from "../../ui/shell/nav";

/** Menu "Mục khác": mọi trang người dùng, tạo playlist, chọn chủ đề. Mở từ Rail (desktop) hoặc thanh trên (mobile). */
export const SidebarHomeMobile = ({isOpen, onClose, openPlaylistModal, openSelectThemeModal}) => {
    const {pathname} = useLocation();

    return (
        <Modal open={isOpen} onClose={onClose} title="Mục khác" className="mr-auto h-full max-w-xs">
            <nav aria-label="Mục khác">
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {moreNavItems.map((item) => {
                        const active = isNavActive(item, pathname);
                        const Icon = item.icon;
                        return (
                            <li key={item.id}>
                                <Link to={item.link} onClick={onClose} aria-current={active ? "page" : undefined}
                                      className={cn("flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold no-underline [&>svg]:h-5 [&>svg]:w-5",
                                          active ? "bg-soft text-acc-text" : "text-ink hover:bg-soft")}>
                                    <Icon aria-hidden="true"/>
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="mt-6 flex flex-col gap-2">
                <Button variant="soft" icon={<IoAdd size={18}/>} onClick={() => {
                    onClose();
                    openPlaylistModal();
                }}>Thêm mới Playlist</Button>
                <Button variant="soft" icon={<IoColorPaletteOutline size={18}/>} onClick={() => {
                    onClose();
                    openSelectThemeModal();
                }}>Chủ đề</Button>
            </div>
        </Modal>
    );
};
