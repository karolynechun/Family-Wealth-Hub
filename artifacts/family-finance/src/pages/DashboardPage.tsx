import { useMemo } from "react";
import { format, subMonths, getMonth, getYear } from "date-fns";
import { TrendingUp, TrendingDown, Wallet, BarChart3, PiggyBank, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { useFinancialSummary } from "@/hooks/useFinancialSummary";
import { useAccounts } from "@/hooks/useAccounts";
import { useTransactions } from "@/hooks/useTransactions";
import { useInvestments } from "@/hooks/useInvestments";
import { useGoals } from "@/hooks/useGoals";
import { useCards } from "@/hooks/useCards";
import { useInsurance } from "@/hooks/useInsurance";
import { useChecklist } from "@/hooks/useChecklist";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useSnapshots } from "@/hooks/useSnapshots";
import { useCategories } from "@/hooks/useCategories";
import { useAppConfig } from "@/context/AppConfigContext";
import { useHousehold } from "@/context/HouseholdContext";
import { formatCurrency, formatPercent, formatTimestamp } from "@/lib/format";

const CHART_COLORS = ["#3b82f6", "#f59e0b", "#22c55e", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

function StatCard({ title, value, subtitle, trend, icon: Icon, loading }: {
  title: string; value: string; subtitle?: string; trend?: number; icon: React.ElementType; loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
              {trend !== undefined && (
                <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? "text-green-600" : "text-red-500"}`}>
                  {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {formatPercent(trend)}
                </div>
              )}
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Icon className="w-5 h-5 text-primary" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { summary, loading: summaryLoading } = useFinancialSummary();
  const { accounts, loading: acLoading } = useAccounts();
  const { allTransactions, loading: txLoading } = useTransactions();
  const { investments, allocationByType, totalGain, gainPercent, loading: invLoading } = useInvestments();
  const { goals, loading: goalsLoading } = useGoals();
  const { cards, getCardProgress, loading: cardsLoading } = useCards();
  const { policies, totalMonthlyPremium, loading: insLoading } = useInsurance();
  const { getItemsForPeriod } = useChecklist();
  const { announcements } = useAnnouncements();
  const { last12: snapshots } = useSnapshots();
  const { categories } = useCategories();
  const { household } = useHousehold();
  const { config, isModuleEnabled } = useAppConfig();

  const currency = household?.currency ?? "KRW";
  const fmt = (n: number) => formatCurrency(n, currency);

  const weeklyItems = getItemsForPeriod("weekly");
  const completedCount = weeklyItems.filter((i) => i.isCompleted).length;

  const recentTransactions = useMemo(() =>
    [...allTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10),
    [allTransactions]
  );

  const netWorthChartData = useMemo(() => {
    if (snapshots.length > 0) {
      return snapshots.map((s) => ({
        name: `${s.year}-${String(s.month).padStart(2, "0")}`,
        netWorth: s.netWorth,
        assets: s.totalAssets,
      }));
    }
    return Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return { name: format(d, "MMM yy"), netWorth: summary.netWorth * (0.85 + i * 0.03), assets: summary.totalAssets * (0.85 + i * 0.03) };
    });
  }, [snapshots, summary]);

  const expenseChartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return format(d, "yyyy-MM");
    });
    return months.map((m) => {
      const monthTx = allTransactions.filter((t) => t.date.startsWith(m) && t.type === "expense");
      const total = monthTx.reduce((s, t) => s + t.amount, 0);
      return { name: m.slice(5), expenses: total };
    });
  }, [allTransactions]);

  const allocationData = useMemo(() =>
    Object.entries(allocationByType).map(([type, value]) => ({
      name: type.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      value,
    })),
    [allocationByType]
  );

  const savingsRate = summary.savingsRate;

  return (
    <div className="space-y-6">
      {/* Financial Summary */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Financial Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="Total Assets" value={fmt(summary.totalAssets)} icon={TrendingUp} loading={summaryLoading} />
          <StatCard title="Liabilities" value={fmt(summary.totalLiabilities)} icon={TrendingDown} loading={summaryLoading} />
          <StatCard title="Net Worth" value={fmt(summary.netWorth)} icon={PiggyBank} loading={summaryLoading} />
          <StatCard title="Monthly Income" value={fmt(summary.currentMonthIncome)} icon={TrendingUp} loading={summaryLoading} />
          <StatCard title="Monthly Expenses" value={fmt(summary.currentMonthExpenses)} icon={TrendingDown} loading={summaryLoading} />
          <StatCard title="Savings Rate" value={`${savingsRate.toFixed(1)}%`} icon={BarChart3} loading={summaryLoading} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Net Worth Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Net Worth Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={netWorthChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Line type="monotone" dataKey="netWorth" stroke="#3b82f6" strokeWidth={2} dot={false} name="Net Worth" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Expense Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Monthly Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={expenseChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                <Tooltip formatter={(v: number) => fmt(v)} />
                <Bar dataKey="expenses" fill="#f59e0b" name="Expenses" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Account Overview */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Accounts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {acLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
            ) : accounts.filter((a) => a.isActive).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No accounts yet</p>
            ) : (
              accounts.filter((a) => a.isActive).slice(0, 5).map((acc) => (
                <div key={acc.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-8 rounded-full" style={{ backgroundColor: acc.color || "#3b82f6" }} />
                    <div>
                      <p className="text-sm font-medium">{acc.accountName}</p>
                      <p className="text-xs text-muted-foreground capitalize">{acc.accountType}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold">{fmt(acc.currentBalance)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Investment Summary */}
        {isModuleEnabled("investments") && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Investments</CardTitle>
            </CardHeader>
            <CardContent>
              {invLoading ? <Skeleton className="h-32 w-full" /> : (
                <>
                  <div className="flex justify-between text-sm mb-3">
                    <span className="text-muted-foreground">Total Value</span>
                    <span className="font-semibold">{fmt(summary.totalInvestmentValue)}</span>
                  </div>
                  <div className={`flex justify-between text-sm mb-4 ${totalGain >= 0 ? "text-green-600" : "text-red-500"}`}>
                    <span>Gain/Loss</span>
                    <span className="font-medium">{totalGain >= 0 ? "+" : ""}{fmt(totalGain)} ({gainPercent.toFixed(1)}%)</span>
                  </div>
                  {allocationData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={120}>
                      <PieChart>
                        <Pie data={allocationData} cx="50%" cy="50%" outerRadius={50} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                          {allocationData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => fmt(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <p className="text-xs text-muted-foreground text-center py-4">No investments yet</p>}
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Goals */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {goalsLoading ? (
              Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
            ) : goals.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No goals set</p>
            ) : (
              goals.slice(0, 4).map((g) => {
                const pct = g.targetAmount > 0 ? Math.min((g.currentAmount / g.targetAmount) * 100, 100) : 0;
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{g.name}</span>
                      <span className="text-muted-foreground">{pct.toFixed(0)}%</span>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{fmt(g.currentAmount)}</span>
                      <span>{fmt(g.targetAmount)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Card Performance */}
        {isModuleEnabled("cards") && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Card Spending</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {cardsLoading ? <Skeleton className="h-24 w-full" /> :
              cards.length === 0 ? <p className="text-sm text-muted-foreground py-4 text-center">No cards tracked</p> :
              cards.slice(0, 3).map((card) => {
                const { progress, remaining } = getCardProgress(card);
                return (
                  <div key={card.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{card.cardName}</span>
                      <span className={`font-semibold ${progress >= 100 ? "text-green-600" : "text-muted-foreground"}`}>{progress.toFixed(0)}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{fmt(card.currentSpend)} spent</span>
                      <span>{fmt(remaining)} remaining</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Insurance Summary */}
        {isModuleEnabled("insurance") && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Insurance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {insLoading ? <Skeleton className="h-24 w-full" /> : (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Monthly Premium</span>
                    <span className="text-lg font-bold">{fmt(totalMonthlyPremium)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Active Policies</span>
                    <Badge variant="secondary">{policies.length}</Badge>
                  </div>
                  <div className="space-y-1 pt-1">
                    {policies.slice(0, 3).map((p) => (
                      <div key={p.id} className="flex justify-between text-xs">
                        <span className="text-muted-foreground truncate">{p.provider} — {p.productName}</span>
                        <span className="font-medium ml-2">{fmt(p.monthlyPremium)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Transactions */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-48">
              {txLoading ? (
                <div className="p-4 space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
              ) : recentTransactions.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">No transactions yet</p>
              ) : (
                recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-4 py-2.5 border-b border-border last:border-0">
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{tx.memo || "No description"}</p>
                      <p className="text-xs text-muted-foreground">{tx.date}</p>
                    </div>
                    <span className={`text-xs font-semibold ml-2 flex-shrink-0 ${
                      tx.type === "income" || tx.type === "dividend" ? "text-green-600" : "text-red-500"
                    }`}>
                      {tx.type === "income" || tx.type === "dividend" ? "+" : "-"}{fmt(tx.amount)}
                    </span>
                  </div>
                ))
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Checklist + Announcements */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isModuleEnabled("checklist") && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Weekly Checklist</CardTitle>
                <Badge variant="outline">{completedCount}/{weeklyItems.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              {weeklyItems.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No tasks this week</p>
              ) : (
                <div className="space-y-2">
                  {weeklyItems.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex items-center gap-2 text-sm">
                      <div className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center ${item.isCompleted ? "bg-primary border-primary" : "border-border"}`}>
                        {item.isCompleted && <span className="text-primary-foreground text-xs">✓</span>}
                      </div>
                      <span className={item.isCompleted ? "line-through text-muted-foreground" : ""}>{item.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {isModuleEnabled("announcements") && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Announcements</CardTitle>
            </CardHeader>
            <CardContent>
              {announcements.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No announcements</p>
              ) : (
                <div className="space-y-3">
                  {announcements.slice(0, 3).map((ann) => (
                    <div key={ann.id} className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        {ann.isPinned && <Badge variant="secondary" className="text-xs px-1 py-0">Pinned</Badge>}
                        <span className="text-sm font-medium">{ann.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{ann.content}</p>
                      <p className="text-xs text-muted-foreground">{ann.authorName} · {formatTimestamp(ann.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
