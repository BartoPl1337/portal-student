import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { field, primaryButton } from "./portal-styles";

type FieldProps = {
  name: string;
  label: string;
  meta: {
    isTouched: boolean;
    isValid: boolean;
    errors: Array<{ message?: string } | undefined>;
  };
  children: (props: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
  className?: string;
};

export function PortalField({
  name,
  label,
  meta,
  children,
  className,
}: FieldProps) {
  const invalid = meta.isTouched && !meta.isValid;
  const errorId = name + "-error";
  return (
    <Field
      data-invalid={invalid}
      className={cn(
        "min-w-0 gap-0 text-[14px] data-[invalid=true]:text-ink",
        className,
      )}
    >
      <FieldLabel
        htmlFor={name}
        className="mb-[5px] leading-[1.45] font-normal"
      >
        {label}
      </FieldLabel>
      {children({
        id: name,
        name,
        "aria-invalid": invalid,
        "aria-describedby": invalid ? errorId : undefined,
      })}
      {invalid && (
        <FieldError
          id={errorId}
          className="mt-[3px] text-[13px] leading-[1.45] font-semibold text-urgent"
          errors={meta.errors}
        />
      )}
    </Field>
  );
}

export function PortalInput({
  className,
  ...props
}: ComponentProps<typeof Input>) {
  return (
    <Input
      {...props}
      className={cn(
        field,
        "h-auto text-[14px] leading-[1.45] shadow-none placeholder:text-current/50 focus-visible:border-rule focus-visible:ring-0 focus-visible:outline-solid aria-invalid:border-urgent md:text-[14px]",
        className,
      )}
    />
  );
}

export function SubmitButton({
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "type">) {
  return (
    <Button
      {...props}
      type="submit"
      className={cn(
        primaryButton,
        "mt-1.5 h-auto leading-[1.45] hover:bg-accent focus-visible:ring-0 focus-visible:outline-solid",
        className,
      )}
    />
  );
}
