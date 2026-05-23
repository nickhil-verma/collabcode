"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Terminal, Lock, Mail, User, ShieldAlert } from "lucide-react";
import { Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Suspense } from "react";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  // Set default tab based on URL search query parameters (e.g. ?tab=signup)
  const tabQuery = searchParams.get("tab") || "login";
  const [activeTab, setActiveTab] = React.useState(tabQuery);

  // Sync state if query updates
  React.useEffect(() => {
    if (tabQuery === "signup" || tabQuery === "login") {
      setActiveTab(tabQuery);
    }
  }, [tabQuery]);

  // Form input states
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(false);

  React.useEffect(() => {
    // 1. Session check redirect
    const session = localStorage.getItem("collab_user");
    if (session) {
      router.push("/dashboard");
      return;
    }
    
    // 2. Remember Me auto-fill check
    const remember = localStorage.getItem("collab_remember") === "true";
    if (remember) {
      setEmail(localStorage.getItem("collab_email") || "");
      setPassword(localStorage.getItem("collab_password") || "");
      setRememberMe(true);
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent, action: "login" | "signup") => {
    e.preventDefault();
    if (!email || !password || (action === "signup" && !username)) {
      toast("Please fill in all required fields.", "error");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, username, action }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      toast(data.message, "success");
      
      // Store session data into client local storage
      localStorage.setItem("collab_user", JSON.stringify(data.user));

      // Handle credentials saving
      if (rememberMe) {
        localStorage.setItem("collab_remember", "true");
        localStorage.setItem("collab_email", email);
        localStorage.setItem("collab_password", password);
      } else {
        localStorage.removeItem("collab_remember");
        localStorage.removeItem("collab_email");
        localStorage.removeItem("collab_password");
      }

      setTimeout(() => {
        router.push("/dashboard");
      }, 1000);
    } catch (err: any) {
      toast(err.message || "Failed to authenticate.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-955 p-4 select-none">
      {/* Background grids */}
      <div className="absolute inset-0 grid-bg grid-mask pointer-events-none z-0" />

      {/* Auth Card wrapper */}
      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in-95 duration-200">
        
        {/* Brand heading */}
        <div className="flex flex-col items-center mb-6">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 group-hover:border-brand-orange/60 transition-all duration-300">
              <Terminal className="h-5 w-5 text-brand-orange" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              Collab<span className="text-brand-orange">Code</span>
            </span>
          </Link>
          <p className="text-xs text-zinc-400 font-semibold tracking-wider uppercase mt-2">
            Multiplayer Development Workspace
          </p>
        </div>

        <Card className="glass-panel relative shadow-sm">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4/5 h-[1px] bg-gradient-to-r from-transparent via-brand-orange/50 to-transparent" />
          
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <CardHeader className="pb-4">
              <TabsList className="grid grid-cols-2 bg-zinc-900 p-1 rounded-lg">
                <TabsTrigger value="login" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-xs font-bold text-xs">Sign In</TabsTrigger>
                <TabsTrigger value="signup" className="data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-xs font-bold text-xs">Sign Up</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              {/* Login Tab Content */}
              <TabsContent value="login">
                <form onSubmit={(e) => handleSubmit(e, "login")} className="space-y-4 text-left">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 border-zinc-800 bg-zinc-900 text-zinc-150 focus-visible:ring-brand-orange"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 border-zinc-800 bg-zinc-900 text-zinc-150 focus-visible:ring-brand-orange"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 select-none">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border border-zinc-800 bg-zinc-900 text-brand-orange focus:ring-brand-orange h-3.5 w-3.5 accent-brand-orange cursor-pointer"
                        disabled={loading}
                      />
                      <span className="text-[11px] font-bold text-zinc-450 hover:text-zinc-300 transition-colors">Remember credentials</span>
                    </label>
                  </div>

                  <Button type="submit" className="w-full font-bold tracking-wide mt-2 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer" disabled={loading}>
                    {loading ? "Verifying Credentials..." : "Enter Workspace"}
                  </Button>
                </form>
              </TabsContent>

              {/* Signup Tab Content */}
              <TabsContent value="signup">
                <form onSubmit={(e) => handleSubmit(e, "signup")} className="space-y-4 text-left">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                      <Input
                        type="text"
                        placeholder="Nikhil Kumar"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="pl-10 border-zinc-800 bg-zinc-900 text-zinc-150 focus-visible:ring-brand-orange"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10 border-zinc-800 bg-zinc-900 text-zinc-150 focus-visible:ring-brand-orange"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">Secure Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                      <Input
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 border-zinc-800 bg-zinc-900 text-zinc-150 focus-visible:ring-brand-orange"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <Button type="submit" className="w-full font-bold tracking-wide mt-2 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer" disabled={loading}>
                    {loading ? "Creating Account..." : "Create Developer Profile"}
                  </Button>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>

          <CardFooter className="flex-col pb-6 text-center">
            <div className="flex items-center gap-1.5 justify-center text-[10px] text-zinc-500 font-semibold border-t border-zinc-800 pt-4 w-full">
              <ShieldAlert className="h-3.5 w-3.5 text-zinc-400" /> Simulated local sandboxed session.
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-zinc-955 flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <AuthForm />
    </Suspense>
  );
}
