"use client";

import type { IconName } from "@/three/ui/icon-models";
import { Icon } from "@/three/ui/icon";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Option } from "@/lib/types";

type Way = { from: string; to: string; direction: string };

const LABELS: Record<string, string> = {
  roll: "Roll dice",
  end_turn: "End turn",
  buy: "Buy",
  start_auction: "Start auction",
  pass: "Pass",
  pay_bail: "Pay bail",
  skip: "Don't buy",
};

const ICONS: Record<string, IconName> = {
  roll: "dice",
  end_turn: "hourglass",
  buy: "house",
  start_auction: "gavel",
  pass: "door",
  pay_bail: "key",
  skip: "door",
};

/** A move that needs a field, to be chosen on the board. */
export type Target = {
  action: string;
  title: string;
  lots: string[];
  radius?: number;
  percent?: number;
  /** How a target reads in the list, if not just the field name. */
  label?: (lot: string) => string;
  /** A price tag shown on the target itself. */
  tag?: (lot: string) => { text: string; free: boolean };
  params: (lot: string) => unknown;
};

type Props = {
  option: Option;
  disabled: boolean;
  fieldName: (id: string) => string;
  onAct: (action: string, params?: unknown) => void;
  onTarget: (target: Target) => void;
  /** What moves cost whose options don't say. */
  prices?: Record<string, number | undefined>;
};

function Bid({ option, disabled, onAct }: Props) {
  const { min, max } = option.choices as { min: number; max: number };
  const [amount, setAmount] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onAct(option.name, { amount: Number(amount || min) });
      }}
    >
      <Input
        type="number"
        aria-label="Bid amount"
        className="w-28"
        min={min}
        max={max}
        step={1}
        placeholder={String(min)}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <Button type="submit" disabled={disabled}>
        <Icon name="gavel" size={22} />
        Bid
      </Button>
    </form>
  );
}

/** Buttons for one entry of `/options`. */
export function Move(props: Props) {
  const { option, disabled, fieldName, onAct, onTarget, prices } = props;
  const price = prices?.[option.name];

  if (option.name === "bid") return <Bid {...props} />;

  if (option.name === "choose_direction") {
    return (option.choices as Way[]).map((way) => (
      <Button
        key={way.direction}
        disabled={disabled}
        onClick={() => onAct(option.name, { direction: way.direction })}
      >
        <Icon name="flag" />
        Go {way.direction} to {fieldName(way.to)}
      </Button>
    ));
  }

  if (option.name === "build") {
    return (
      <Button
        variant="secondary"
        disabled={disabled}
        onClick={() =>
          onTarget({ action: option.name, title: "Build a house", lots: option.choices as string[], params: (lot) => ({ lot }) })
        }
      >
        <Icon name="hammer" />
        Build a house
      </Button>
    );
  }

  // Moves added by new rules show up too, as long as they need no params.
  return (
    <Button disabled={disabled} onClick={() => onAct(option.name)}>
      <Icon name={ICONS[option.name] ?? "star"} />
      {LABELS[option.name] ?? option.name.replaceAll("_", " ")}
      {price !== undefined && ` for ${price}`}
    </Button>
  );
}
