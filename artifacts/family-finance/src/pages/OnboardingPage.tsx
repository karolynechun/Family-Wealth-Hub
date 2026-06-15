import { useState } from "react";
import { useLocation } from "wouter";
import { TrendingUp, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHousehold } from "@/context/HouseholdContext";
import { toast } from "sonner";

export default function OnboardingPage() {
  const { createHousehold } = useHousehold();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [householdName, setHouseholdName] = useState("");
  const [currency, setCurrency] = useState("KRW");
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!householdName.trim()) {
      toast.error("Please enter a household name");
      return;
    }
    try {
      setLoading(true);
      await createHousehold(householdName.trim(), currency);
      setStep(3);
      setTimeout(() => setLocation("/dashboard"), 1500);
    } catch (err) {
      toast.error("Failed to create household. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-2">
            <TrendingUp className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Welcome to Family Finance Manager</h1>
          <p className="text-muted-foreground text-sm">Let's set up your household in a few steps</p>
        </div>

        <div className="flex items-center justify-center gap-2 mb-2">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold transition-colors ${
              s < step ? "bg-primary text-primary-foreground" :
              s === step ? "bg-primary text-primary-foreground" :
              "bg-muted text-muted-foreground"
            }`}>
              {s < step ? <Check className="w-4 h-4" /> : s}
            </div>
          ))}
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Name your household</CardTitle>
              <CardDescription>This will appear in your dashboard and reports</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="household-name">Household Name</Label>
                <Input
                  id="household-name"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  placeholder="e.g. HR & HW Family"
                  data-testid="input-household-name"
                />
              </div>
              <Button className="w-full" onClick={() => setStep(2)} disabled={!householdName.trim()} data-testid="button-next-step">
                Next
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Select primary currency</CardTitle>
              <CardDescription>This will be used for all financial summaries</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger data-testid="select-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="KRW">KRW — Korean Won (₩)</SelectItem>
                  <SelectItem value="USD">USD — US Dollar ($)</SelectItem>
                  <SelectItem value="EUR">EUR — Euro (€)</SelectItem>
                  <SelectItem value="JPY">JPY — Japanese Yen (¥)</SelectItem>
                </SelectContent>
              </Select>

              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                <Button className="flex-1" onClick={handleCreate} disabled={loading} data-testid="button-create-household">
                  {loading ? "Creating..." : "Create Household"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardContent className="py-10 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Household Created!</h2>
                <p className="text-muted-foreground text-sm mt-1">Redirecting to your dashboard...</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
