import React from "react";
import { IoClose, IoArrowBackSharp } from "react-icons/io5";
import { Button, Card, Heading, Row, cn } from "../../ui";

/** Đầu trang quản trị: tiêu đề + một nút hành động (nếu có). */
export function PageHeader({ title, actionLabel, actionIcon, onAction }) {
    return (
        <Row align="center" justify="between" gap={12} className="mb-6 min-h-[44px] flex-wrap">
            <Heading level={1} className="text-[28px]">{title}</Heading>
            {onAction ? <Button icon={actionIcon} onClick={onAction}>{actionLabel}</Button> : null}
        </Row>
    );
}

export const BackIcon = <IoArrowBackSharp aria-hidden="true" />;

export function Panel({ className, ...rest }) {
    return <Card className={cn("p-5 md:p-7", className)} {...rest} />;
}

/** Nút nhỏ để bỏ một mục đã chọn. */
export function RemoveButton({ label = "Xóa", onClick, className }) {
    return (
        <button
            type="button"
            aria-label={label}
            onClick={onClick}
            className={cn("inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-ink p-0 text-card", className)}
        >
            <IoClose size={14} aria-hidden="true" />
        </button>
    );
}

/** Mục đã chọn (thể loại, nghệ sĩ, album) kèm nút bỏ chọn. */
export function Chip({ children, onRemove }) {
    return (
        <span className="inline-flex items-center gap-2 rounded-full bg-soft py-1.5 pl-4 pr-2 text-sm font-semibold text-ink">
            {children}
            <RemoveButton label={`Bỏ ${typeof children === "string" ? children : "mục này"}`} onClick={onRemove} />
        </span>
    );
}

export function ChipList({ children }) {
    return <div className="flex flex-wrap gap-2">{children}</div>;
}

/** Ảnh đã tải lên + nút gỡ. */
export function ImagePreview({ src, onRemove }) {
    return (
        <div className="relative h-[150px] w-[150px]">
            <img src={src} alt="" className="h-full w-full rounded-[20px] object-cover" />
            <RemoveButton label="Gỡ ảnh" onClick={onRemove} className="absolute -right-2 -top-2" />
        </div>
    );
}

export function RowActions({ children }) {
    return <div className="flex items-center justify-center gap-1">{children}</div>;
}

/** Biểu mẫu nhiều cột trên màn hình rộng. */
export function FormGrid({ children }) {
    return <div className="grid grid-cols-1 gap-6 md:grid-cols-2">{children}</div>;
}

export const fileInputClass =
    "cursor-pointer text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-soft file:px-4 file:py-1.5 file:font-semibold file:text-ink";
