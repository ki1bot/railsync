import type { ComponentProps, ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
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
                className={cn(inputStyles, 'appearance-none truncate pr-9', icon && 'pl-10', className)}
                {...props}
            >
                {children}
            </select>
            <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
        </div>
    );
}

export { NativeSelect };
