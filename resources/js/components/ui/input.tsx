import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from 'cn';

export const inputStyles =
    'min-h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground transition-colors duration-100 outline-none file:mr-3 file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive motion-reduce:transition-none';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
    return <InputPrimitive type={type} data-slot="input" className={cn(inputStyles, className)} {...props} />;
}

export { Input };
