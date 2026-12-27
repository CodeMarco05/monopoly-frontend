"use client";

import { Icon } from "@/three/ui/icon";
import { useState } from "react";
import { ErrorText } from "@/components/layout/error-text";
import { PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApi } from "@/hooks/use-api";
import type { LoanQuote } from "@/lib/types";

/** Works without a login. */
export default function LoansPage() {
  const [query, setQuery] = useState("amount=1000&rounds=3");
  const { data, error } = useApi<LoanQuote>(`/loans/quote?${query}`);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 py-2">
      <PageHeader
        title="Loan calculator"
        scene="loans"
        description="A preview of the default terms. In a game you borrow from the Bank panel, where your ranking can lower the interest."
      />
      <Card>
        <CardContent>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              // Terms left empty are the server's defaults.
              const query = new URLSearchParams();
              for (const [key, value] of form) if (value) query.set(key, String(value));
              setQuery(query.toString());
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" name="amount" type="number" min={1} max={1000000000} defaultValue={1000} required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rounds">Rounds</Label>
              <Input id="rounds" name="rounds" type="number" min={1} max={100} defaultValue={3} required />
            </div>
            {(
              [
                ["base_percent", "Base interest %"],
                ["per_round_percent", "Per round %"],
              ] as const
            ).map(([name, label]) => (
              <div key={name} className="flex w-32 flex-col gap-1.5">
                <Label htmlFor={name}>{label}</Label>
                <Input id={name} name={name} type="number" min={0} max={100} placeholder="Default" />
              </div>
            ))}
            <Button type="submit">
              <Icon name="coins" size={22} />
              Calculate
            </Button>
          </form>
        </CardContent>
      </Card>
      <ErrorText error={error} />
      {data && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm">
              Borrow <strong>{data.amount}</strong> over {data.rounds} rounds at {data.interest_rate / 100} % for the
              whole term: <strong>{data.interest}</strong> interest, <strong>{data.total}</strong> to pay back.
            </p>
            <ol className="flex flex-wrap gap-2 text-sm">
              {data.payments.map((payment, i) => (
                <li key={i} className="stat flex items-center gap-2 rounded-lg border px-3 py-2">
                  <Icon name="coins" size={30} />
                  <span>
                  <span className="block text-xs text-muted-foreground">Round {i + 1}</span>
                  <span className="font-semibold tabular-nums">{payment}</span>
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
