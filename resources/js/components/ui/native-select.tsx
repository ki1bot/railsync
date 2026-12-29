import type { ComponentProps, ReactNode } from 'react';
import { cn } from 'cn';

import { inputStyles } from '@/components/ui/input';

function NativeSelect({
    className,
    icon,
    children,
    ...props
}: ComponentProps<'select'> & {
    icon?: ReactNode;
}) {
    return (
        <div className="relative">
            {icon && (
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground [&_svg]:size-4"
                >
                    {icon}
                </span>
            )}
            <select
                data-slot="native-select"
                className={cn(inputStyles, 'truncate pr-8', icon && 'pl-10', className)}
                {...props}
            >
                {children}
            </select>
        </div>
    );
}

export { NativeSelect };
