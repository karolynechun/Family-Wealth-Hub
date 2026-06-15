import { TrendingUp, ExternalLink, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";

const ENV_VARS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_DATABASE_URL",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
];

export default function SetupRequiredPage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(ENV_VARS.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-2">
            <TrendingUp className="w-6 h-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Firebase Setup Required</h1>
          <p className="text-muted-foreground text-sm">
            Configure your Firebase credentials to start using Family Finance Manager
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Step 1: Create a Firebase Project</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
              <li>Go to <a href="https://console.firebase.google.com" target="_blank" rel="noreferrer" className="text-primary underline">Firebase Console</a> and create a new project</li>
              <li>Enable <strong className="text-foreground">Authentication</strong> → Sign-in methods → Google and/or Email/Password</li>
              <li>Enable <strong className="text-foreground">Realtime Database</strong> → Create database → Start in test mode</li>
              <li>Go to Project Settings → Your apps → Add web app → Copy the config</li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Step 2: Set Environment Variables</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              In Replit, go to <strong className="text-foreground">Secrets</strong> (lock icon in the sidebar) and add these variables:
            </p>
            <div className="bg-muted rounded-lg p-3 font-mono text-xs space-y-1">
              {ENV_VARS.map((v) => (
                <p key={v} className="text-foreground">{v}</p>
              ))}
            </div>
            <Button variant="outline" size="sm" className="gap-2" onClick={handleCopy}>
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy variable names"}
            </Button>
            <p className="text-xs text-muted-foreground">
              After adding all secrets, the app will reload automatically.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Firebase Realtime Database Rules</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Set these rules in Firebase Console → Realtime Database → Rules:
            </p>
            <pre className="bg-muted rounded-lg p-3 text-xs overflow-auto">{`{
  "rules": {
    "households": {
      "$householdId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}`}</pre>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button variant="outline" asChild className="gap-2">
            <a href="https://firebase.google.com/docs/web/setup" target="_blank" rel="noreferrer">
              <ExternalLink className="w-4 h-4" />
              Firebase Web Setup Guide
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
