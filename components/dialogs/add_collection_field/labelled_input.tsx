import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HTMLInputTypeAttribute } from "react";

const LabelledInput = ({
  placeHolder,
  title,
  id,
  inputType,
  name,
  ...props
}: {
  placeHolder: string;
  title: string;
  id: string;
  inputType?: HTMLInputTypeAttribute;
} & React.ComponentProps<"input">) => {
  return (
    <div className="grid gap-3 my-3">
      <Label htmlFor={id} className="font-mono">
        {title}
      </Label>
      <Input
        {...props}
        id={id}
        // react-hook-form finds the field through this name, so never replace it.
        name={name ?? id}
        placeholder={placeHolder}
        className="font-mono"
      />
    </div>
  );
};

export default LabelledInput;
