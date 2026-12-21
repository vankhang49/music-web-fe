import { Link, useLocation } from 'react-router-dom';
import { Modal, cn, isDashboardItemActive } from '../../ui';

/** Menu quản trị trên màn hình hẹp. `items`: cùng định dạng với DashboardShell. */
export const SidebarDashboardMobile = ({ isOpen, onClose, items = [] }) => {
    const { pathname } = useLocation();
    return (
        <Modal open={isOpen} onClose={onClose} title="Quản trị" className="max-w-sm">
            <nav aria-label="Menu quản trị" className="flex flex-col gap-1">
                {items.map((item) => {
                    const active = isDashboardItemActive(item, pathname);
                    return (
                        <Link
                            key={item.id}
                            to={item.link}
                            onClick={onClose}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold no-underline',
                                active ? 'bg-soft text-acc-text' : 'text-ink'
                            )}
                        >
                            {item.icon}
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        </Modal>
    );
};
