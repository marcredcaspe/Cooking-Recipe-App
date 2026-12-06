import Icon from './Icon';

export default function EmptyState({ icon = 'pot', title, children, action }) {
    return (
        <div className="card flex flex-col items-center px-6 py-12 text-center">
            <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <Icon name={icon} className="size-7" />
            </span>
            <h3 className="text-xl font-bold">{title}</h3>
            {children && <div className="mt-2 max-w-md text-muted">{children}</div>}
            {action && <div className="mt-6">{action}</div>}
        </div>
    );
}
