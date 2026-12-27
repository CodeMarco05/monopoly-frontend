"use client";

import { useState } from "react";
import { ErrorText } from "@/components/layout/error-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import type { Loan, LoanQuote, Option } from "@/lib/types";
import { Icon } from "@/three/ui/icon";

export const LOAN_MOVES = ["take_loan", "repay_loan"];

type TakeChoices = { max_rounds: number; max_total: number | null };

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** What this loan would cost right now. */
function Quote({ gameId, amount, rounds }: { gameId: string; amount: number; rounds: number }) {
  const { data, error } = useApi<LoanQuote>(`/games/${gameId}/loans/quote?amount=${amount}&rounds=${rounds}`);
  if (!data) return error ? <ErrorText error={error} /> : <p className="text-xs">Calculating…</p>;
  return (
    <p className="rounded-lg bg-muted p-2 text-sm">
      Pay back <strong>{data.total}</strong> ({data.interest} interest, {data.interest_rate / 100} %), about{" "}
      <strong>{data.payments[0]}</strong> at the end of each of your turns.
      {data.discount_percent > 0 && ` Includes your ${data.discount_percent} % ranking discount.`}
    </p>
  );
}

function Borrow({
  gameId,
  version,
  choices,
  disabled,
  onTake,
}: {
  gameId: string;
  version: number;
  choices: TakeChoices;
  disabled: boolean;
  onTake: (params: { amount: number; rounds: number }) => void;
}) {
  const [amount, setAmount] = useState("500");
  const [rounds, setRounds] = useState("5");
  const a = Number(amount);
  const r = Number(rounds);
  const valid = Number.isInteger(a) && a >= 1 && a <= 1e9 && Number.isInteger(r) && r >= 1 && r <= choices.max_rounds;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onTake({ amount: a, rounds: r });
      }}
    >
      <div className="flex gap-2">
        <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
          Amount
          <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="flex w-20 flex-col gap-1 text-xs text-muted-foreground">
          Rounds
          <Input type="number" min={1} max={choices.max_rounds} value={rounds} onChange={(e) => setRounds(e.target.value)} />
        </label>
      </div>
      {/* The ranking discount can change with every move, so it is asked again. */}
      {valid && <Quote key={version} gameId={gameId} amount={a} rounds={r} />}
      {choices.max_total !== null && (
        <p className="text-xs text-muted-foreground">You may still owe {choices.max_total} more.</p>
      )}
      <Button type="submit" disabled={disabled || !valid}>
        <Icon name="bank" size={22} />
        Take loan
      </Button>
    </form>
  );
}

/** Your loans, what others owe and the form for a new one. */
export function LoanPanel({
  gameId,
  version,
  meId,
  loans,
  options,
  disabled,
  playerName,
  onAct,
}: {
  gameId: string;
  version: number;
  meId: string;
  loans: Loan[];
  options: Option[];
  disabled: boolean;
  playerName: (id: string) => string;
  onAct: (action: string, params?: unknown) => void;
}) {
  const take = options.find((o) => o.name === "take_loan")?.choices as TakeChoices | undefined;
  const repayable = options.find((o) => o.name === "repay_loan")?.choices;
  // The server lists loans or their ids.
  const canRepay = new Set(
    (Array.isArray(repayable) ? repayable : []).map((c) => (typeof c === "number" ? c : (c as Loan).id)),
  );
  if (!take && !loans.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon name="bank" size={36} />
          Bank
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {loans.map((loan) => (
          <div key={loan.id} className="flex items-center gap-2 rounded-lg border p-2 text-sm">
            <span className="flex-1">
              <strong>{loan.player === meId ? "You" : playerName(loan.player)}</strong> borrowed {loan.amount}
              <span className="block text-muted-foreground">
                {sum(loan.payments)} left in {loan.payments.length} payments
              </span>
            </span>
            {canRepay.has(loan.id) && (
              <Button size="sm" variant="outline" disabled={disabled} onClick={() => onAct("repay_loan", { id: loan.id })}>
                Pay off
              </Button>
            )}
          </div>
        ))}
        {take && (
          <Borrow gameId={gameId} version={version} choices={take} disabled={disabled} onTake={(p) => onAct("take_loan", p)} />
        )}
      </CardContent>
    </Card>
  );
}
