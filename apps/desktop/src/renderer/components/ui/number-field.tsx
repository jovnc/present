import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

const BUTTON =
  "grid w-7 place-items-center text-muted-foreground outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:bg-foreground/8 focus-visible:text-foreground disabled:opacity-40 [&_svg]:size-4";

type NumberFieldProps = {
  value: number;
  min: number;
  max: number;
  step: number;
  label: string;
  lessLabel: string;
  moreLabel: string;
  onChange: (value: number) => void;
};

function NumberField({ value, label, lessLabel, moreLabel, onChange, ...range }: NumberFieldProps) {
  const [isEmpty, setIsEmpty] = useState(false);
  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      value={isEmpty ? null : value}
      onValueChange={(next) => {
        setIsEmpty(next === null);
        if (next !== null) onChange(next);
      }}
      onValueCommitted={() => setIsEmpty(false)}
      {...range}
    >
      <NumberFieldPrimitive.Group className="flex h-8 overflow-hidden rounded-lg border border-transparent bg-field focus-within:border-ring">
        <NumberFieldPrimitive.Decrement aria-label={lessLabel} className={BUTTON}>
          <Minus />
        </NumberFieldPrimitive.Decrement>
        <NumberFieldPrimitive.Input
          aria-label={label}
          className="w-12 border-x border-border bg-transparent text-center text-sm tabular-nums outline-none"
        />
        <NumberFieldPrimitive.Increment aria-label={moreLabel} className={BUTTON}>
          <Plus />
        </NumberFieldPrimitive.Increment>
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  );
}

export { NumberField };
