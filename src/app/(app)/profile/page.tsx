"use client";

import { PieceCard } from "@/three/avatar/piece-card";
import type { IconName } from "@/three/ui/icon-models";
import { Icon } from "@/three/ui/icon";
import { ErrorText } from "@/components/layout/error-text";
import { PageHeader } from "@/components/layout/page";
import { Card, CardContent } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import type { Me } from "@/lib/types";

const STAT_ICONS: Record<string, IconName> = {
  Started: "flag",
  Finished: "hourglass",
  Won: "trophy",
  Lost: "bin",
  "Win rate": "star",
  Bankruptcies: "lock",
  "Rent collected": "coins",
  "Rent paid": "key",
  "Taxes paid": "bank",
  "Dice rolls": "dice",
  "Times past start": "flag",
  "Properties bought": "house",
  "Auctions won": "gavel",
  "Houses built": "hammer",
  "Prison visits": "lock",
};

export default function ProfilePage() {
  const { data, error } = useApi<Me>("/me");
  if (!data) return error ? <ErrorText error={error} /> : <p>Loading…</p>;

  const s = data.stats;
  const { games_won: won, games_lost: lost } = s;
  // Wins and losses stay 0 until the server can finish games.
  const groups = {
    Games: [
      ["Started", s.games_started],
      ["Finished", s.games_played],
      ["Won", won],
      ["Lost", lost],
      ["Win rate", won + lost ? `${Math.round((won / (won + lost)) * 100)} %` : "–"],
      ["Bankruptcies", s.bankruptcies],
    ],
    Money: [
      ["Rent collected", s.rent_collected],
      ["Rent paid", s.rent_paid],
      ["Taxes paid", s.taxes_paid],
    ],
    "On the board": [
      ["Dice rolls", s.dice_rolls],
      ["Times past start", s.starts_passed],
      ["Properties bought", s.properties_bought],
      ["Auctions won", s.auctions_won],
      ["Houses built", s.houses_built],
      ["Prison visits", s.prison_visits],
    ],
  } as const;

  return (
    <div className="mx-auto flex h-full min-h-0 max-w-6xl flex-col gap-3">
      <PageHeader scene="profile" title={data.user.display_name} description={`@${data.user.username}`} />
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <div className="min-h-0 overflow-y-auto">
        <PieceCard />
      </div>
      <div className="flex min-h-0 flex-col gap-2 overflow-y-auto">
      {Object.entries(groups).map(([title, stats]) => (
        <section key={title} className="flex flex-col gap-2">
          <h2 className="font-heading font-semibold">{title}</h2>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats.map(([label, value]) => (
              <Card key={label} size="sm" className="stat">
                <CardContent className="flex items-center gap-3">
                  <Icon name={STAT_ICONS[label] ?? "star"} size={40} />
                  <div className="flex flex-col-reverse">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-heading text-xl font-semibold tabular-nums">{value ?? 0}</dd>
                  </div>
                </CardContent>
              </Card>
            ))}
          </dl>
        </section>
      ))}
      </div>
      </div>
    </div>
  );
}
