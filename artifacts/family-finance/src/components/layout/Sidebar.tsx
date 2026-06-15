import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Wallet, ArrowLeftRight, PieChart, TrendingUp, Target,
  Shield, CreditCard, CheckSquare, Megaphone, Users, Settings,
  ChevronLeft, ChevronRight, X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppConfig } from "@/context/AppConfigContext";
import { useHousehold } from "@/context/HouseholdContext";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

const ICON_MAP: Record<string, React.ElementType> = {
  "layout-dashboard": LayoutDashboard,
  "wallet": Wallet,
  "arrow-left-right": ArrowLeftRight,
  "pie-chart": PieChart,
  "trending-up": TrendingUp,
  "target": Target,
  "shield": Shield,
  "credit-card": CreditCard,
  "check-square": CheckSquare,
  "megaphone": Megaphone,
  "users": Users,
  "settings": Settings,
};

interface SidebarProps {
  collapsed: boolean;
  onCollapse: (v: boolean) => void;
  onClose?: () => void;
  mobile?: boolean;
}

const GROUP_LABELS: Record<string, string> = {
  FINANCE: "Finance",
  GROW: "Growth",
  PROTECT: "Protection",
  FAMILY: "Family",
  SYSTEM: "System",
};

export function Sidebar({ collapsed, onCollapse, onClose, mobile }: SidebarProps) {
  const [location] = useLocation();
  const { config, isModuleEnabled, operatingMode } = useAppConfig();
  const { household } = useHousehold();

  const menuItems = config?.menu?.items ?? [];
  const sortedItems = [...menuItems].sort((a, b) => a.order - b.order);

  const visibleItems = sortedItems.filter((item) => {
    if (!item.visible) return false;
    if (item.requiredModule && config && !isModuleEnabled(item.requiredModule as keyof typeof config.modules)) return false;
    if (operatingMode === "simple") {
      const simpleIds = ["dashboard", "transactions", "goals", "checklist", "settings"];
      return simpleIds.includes(item.id);
    }
    return true;
  });

  const groups = visibleItems.reduce<Record<string, typeof visibleItems>>((acc, item) => {
    const g = item.group ?? "SYSTEM";
    if (!acc[g]) acc[g] = [];
    acc[g].push(item);
    return acc;
  }, {});

  const groupOrder = ["FINANCE", "GROW", "PROTECT", "FAMILY", "SYSTEM"];

  return (
    <div className={cn(
      "flex flex-col bg-sidebar border-r border-sidebar-border h-full transition-all duration-200",
      collapsed && !mobile ? "w-16" : "w-64"
    )}>
      <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
        {(!collapsed || mobile) && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sidebar-foreground text-sm truncate">
              {household?.householdName ?? config?.site?.siteName ?? "Family Finance"}
            </span>
          </div>
        )}
        {collapsed && !mobile && (
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center mx-auto">
            <TrendingUp className="w-4 h-4 text-primary-foreground" />
          </div>
        )}
        {mobile ? (
          <Button variant="ghost" size="icon" onClick={onClose} className="ml-auto">
            <X className="w-4 h-4" />
          </Button>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => onCollapse(!collapsed)} className={cn(collapsed && "mx-auto mt-1")}>
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        )}
      </div>

      <ScrollArea className="flex-1 py-2">
        {groupOrder.map((group) => {
          const items = groups[group];
          if (!items?.length) return null;
          return (
            <div key={group} className="mb-1">
              {!collapsed && (
                <p className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {GROUP_LABELS[group]}
                </p>
              )}
              {collapsed && <Separator className="my-1 mx-2" />}
              {items.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;
                const isActive = location === item.path || location.startsWith(item.path + "/");
                return (
                  <Link key={item.id} href={item.path} onClick={onClose}>
                    <div
                      data-testid={`nav-${item.id}`}
                      className={cn(
                        "flex items-center gap-3 mx-2 px-2 py-2 rounded-md cursor-pointer transition-colors text-sm",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-primary font-medium"
                          : "text-sidebar-foreground hover:bg-sidebar-accent/50",
                        collapsed && !mobile && "justify-center px-0"
                      )}
                    >
                      <Icon className={cn("w-4 h-4 flex-shrink-0", isActive && "text-sidebar-primary")} />
                      {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </ScrollArea>
    </div>
  );
}
