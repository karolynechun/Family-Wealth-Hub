import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Settings, Palette, Grid3x3, Monitor, LayoutDashboard, Menu, Download, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useAppConfig } from "@/context/AppConfigContext";
import { useHousehold } from "@/context/HouseholdContext";
import { useAuth } from "@/context/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { AppConfig, OperatingMode } from "@/types";
import { ref, get, set } from "firebase/database";
import { db } from "@/lib/firebase/config";
import { toast } from "sonner";

function GeneralSettings() {
  const { config, updateConfig } = useAppConfig();
  const { household } = useHousehold();
  const [siteName, setSiteName] = useState(config?.site?.siteName ?? "Family Finance");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await updateConfig("site.siteName", siteName);
      toast.success("Settings saved");
    } catch { toast.error("Failed to save"); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold mb-1">General Settings</h2>
        <p className="text-sm text-muted-foreground">Configure your household's basic information</p>
      </div>
      <Separator />
      <div className="max-w-md space-y-4">
        <div className="space-y-1">
          <Label>Site Name</Label>
          <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="Family Finance" data-testid="input-site-name" />
        </div>
        <div className="space-y-1">
          <Label>Household Name</Label>
          <Input value={household?.householdName ?? ""} disabled className="opacity-60" />
          <p className="text-xs text-muted-foreground">Set during onboarding — contact admin to change</p>
        </div>
        <div className="space-y-1">
          <Label>Primary Currency</Label>
          <Input value={household?.currency ?? "KRW"} disabled className="opacity-60" />
        </div>
        <Button onClick={save} disabled={saving} data-testid="button-save-general">
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}

function AppearanceSettings() {
  const { config, updateConfig } = useAppConfig();
  const themeMode = config?.theme?.mode ?? "light";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold mb-1">Appearance</h2>
        <p className="text-sm text-muted-foreground">Customize the look of the app</p>
      </div>
      <Separator />
      <div className="max-w-md space-y-4">
        <div className="space-y-1">
          <Label>Theme</Label>
          <Select value={themeMode} onValueChange={(v) => updateConfig("theme.mode", v)}>
            <SelectTrigger data-testid="select-theme-mode"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
              <SelectItem value="system">System Default</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

const MODULE_INFO: { key: keyof AppConfig["modules"]; label: string; description: string }[] = [
  { key: "investments", label: "Investments", description: "Track investment portfolio value and allocation" },
  { key: "insurance", label: "Insurance", description: "Track insurance policies and monthly premiums" },
  { key: "cards", label: "Cards", description: "Track credit card spending requirements" },
  { key: "budgeting", label: "Budgeting", description: "Set and track monthly spending budgets" },
  { key: "goals", label: "Goals", description: "Set and track financial goals" },
  { key: "checklist", label: "Checklist", description: "Weekly, monthly, and annual task lists" },
  { key: "announcements", label: "Announcements", description: "Family announcement board" },
  { key: "reports", label: "Reports", description: "Financial reports and analysis (coming soon)" },
];

function ModuleSettings() {
  const { config, updateConfig } = useAppConfig();
  const { role } = useHousehold();
  const canManage = role ? hasPermission(role, "canManageModules") : false;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold mb-1">Feature Modules</h2>
        <p className="text-sm text-muted-foreground">Enable or disable feature modules for your household</p>
      </div>
      <Separator />
      {!canManage && (
        <div className="bg-muted/50 text-muted-foreground text-sm rounded-lg p-3">
          Only the owner can manage modules.
        </div>
      )}
      <div className="space-y-3">
        {MODULE_INFO.map((mod) => {
          const enabled = config?.modules?.[mod.key]?.enabled ?? true;
          return (
            <div key={mod.key} className="flex items-center justify-between p-4 border border-border rounded-lg">
              <div>
                <p className="font-medium text-sm">{mod.label}</p>
                <p className="text-xs text-muted-foreground">{mod.description}</p>
              </div>
              <Switch
                checked={enabled}
                disabled={!canManage}
                onCheckedChange={(v) => updateConfig(`modules.${mod.key}.enabled`, v)}
                data-testid={`toggle-module-${mod.key}`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ModeSettings() {
  const { config, updateConfig } = useAppConfig();
  const operatingMode = config?.operatingMode ?? "standard";
  const beginnerMode = config?.beginnerMode ?? false;
  const { role } = useHousehold();
  const canManage = role ? hasPermission(role, "canManageSettings") : false;

  const modes: { value: OperatingMode; label: string; description: string }[] = [
    { value: "simple", label: "Simple", description: "Dashboard, Transactions, Goals, Checklist only" },
    { value: "standard", label: "Standard", description: "All modules with full functionality (recommended)" },
    { value: "advanced", label: "Advanced", description: "All modules including advanced features" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold mb-1">Operating Mode</h2>
        <p className="text-sm text-muted-foreground">Control which features are visible in the app</p>
      </div>
      <Separator />
      <div className="space-y-3">
        {modes.map((m) => (
          <button
            key={m.value}
            disabled={!canManage}
            onClick={() => updateConfig("operatingMode", m.value)}
            className={`w-full text-left p-4 rounded-lg border-2 transition-colors ${
              operatingMode === m.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
            } ${!canManage ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
            data-testid={`button-mode-${m.value}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">{m.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>
              </div>
              {operatingMode === m.value && <Badge>Active</Badge>}
            </div>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between p-4 border border-border rounded-lg">
        <div>
          <p className="font-medium text-sm">Beginner Mode</p>
          <p className="text-xs text-muted-foreground">Simplifies the interface by hiding advanced options</p>
        </div>
        <Switch
          checked={beginnerMode}
          disabled={!canManage}
          onCheckedChange={(v) => updateConfig("beginnerMode", v)}
          data-testid="toggle-beginner-mode"
        />
      </div>
    </div>
  );
}

function BackupSettings() {
  const { householdId } = useHousehold();
  const { role } = useHousehold();
  const canManage = role ? hasPermission(role, "canManageSettings") : false;
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!householdId) return;
    try {
      setExporting(true);
      const snapshot = await get(ref(db, `households/${householdId}`));
      const data = snapshot.val();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `family-finance-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup exported successfully");
    } catch { toast.error("Export failed"); } finally { setExporting(false); }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !householdId) return;
    if (!confirm("This will overwrite all household data. Are you sure?")) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      await set(ref(db, `households/${householdId}`), data);
      toast.success("Data imported successfully");
    } catch { toast.error("Import failed — invalid backup file"); }
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold mb-1">Backup & Restore</h2>
        <p className="text-sm text-muted-foreground">Export or import all household data</p>
      </div>
      <Separator />
      <div className="space-y-4 max-w-md">
        <div className="p-4 border border-border rounded-lg space-y-3">
          <div>
            <p className="font-medium text-sm">Export Data</p>
            <p className="text-xs text-muted-foreground">Download all household data as a JSON backup file</p>
          </div>
          <Button onClick={handleExport} disabled={exporting} variant="outline" className="gap-2" data-testid="button-export">
            <Download className="w-4 h-4" />
            {exporting ? "Exporting..." : "Export Backup"}
          </Button>
        </div>
        {canManage && (
          <div className="p-4 border border-border rounded-lg space-y-3">
            <div>
              <p className="font-medium text-sm">Import Data</p>
              <p className="text-xs text-muted-foreground text-red-500">Warning: this will overwrite all existing data</p>
            </div>
            <Label htmlFor="import-file" className="cursor-pointer">
              <Button variant="outline" className="gap-2" asChild data-testid="button-import-backup">
                <span>Choose Backup File</span>
              </Button>
            </Label>
            <Input id="import-file" type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>
        )}
      </div>
    </div>
  );
}

const SETTINGS_TABS = [
  { value: "general", label: "General", icon: Settings, component: GeneralSettings },
  { value: "appearance", label: "Appearance", icon: Palette, component: AppearanceSettings },
  { value: "modules", label: "Modules", icon: Grid3x3, component: ModuleSettings },
  { value: "mode", label: "Mode", icon: Monitor, component: ModeSettings },
  { value: "backup", label: "Backup", icon: Download, component: BackupSettings },
];

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Settings</h1>
      <Tabs defaultValue="general">
        <TabsList className="flex-wrap h-auto gap-1 p-1">
          {SETTINGS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 text-xs" data-testid={`tab-settings-${tab.value}`}>
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {SETTINGS_TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-6">
            <tab.component />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
