import { getTodayStats } from "@/app/actions/appointments";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, DollarSign, Users, Clock } from "lucide-react";

export default async function DashboardPage() {
  const stats = await getTodayStats();

  const cards = [
    {
      title: "Today's Appointments",
      value: stats.count,
      icon: CalendarDays,
      description: "Scheduled for today",
    },
    {
      title: "Today's Revenue",
      value: `$${(stats.revenue / 100).toFixed(2)}`,
      icon: DollarSign,
      description: "From completed payments",
    },
    {
      title: "Total Clients",
      value: "--",
      icon: Users,
      description: "All time",
    },
    {
      title: "Upcoming",
      value: "--",
      icon: Clock,
      description: "Next 7 days",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
