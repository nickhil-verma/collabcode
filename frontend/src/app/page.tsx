"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Terminal, Users, Zap, Shield, ChevronRight, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const router = useRouter();

  React.useEffect(() => {
    const session = localStorage.getItem("collab_user");
    if (session) {
      router.push("/dashboard");
    }
  }, [router]);
  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-zinc-950 text-zinc-350">
      {/* Dynamic Grid Background with Masking */}
      <div className="absolute inset-0 grid-bg grid-mask pointer-events-none z-0" />
      
      {/* Top Header Section */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2 select-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
            <Terminal className="h-5 w-5 text-brand-orange" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            Collab<span className="text-brand-orange">Code</span>
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-xs font-bold text-zinc-400 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link href="/login?tab=signup">
            <Button size="sm" variant="outline" className="border-zinc-800 hover:bg-zinc-900 text-zinc-300 bg-zinc-950 font-bold shadow-xs">
              Create Account
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Hero Workspace Section */}
      <main className="relative z-10 flex-1 flex flex-col lg:flex-row items-center justify-between max-w-7xl w-full mx-auto px-6 py-12 lg:py-24 gap-12">
        {/* Left Column: Hero Text */}
        <div className="flex flex-col max-w-2xl text-left space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-orange/30 bg-brand-orange/10 px-3 py-1 text-xs text-brand-orange font-bold tracking-wide animate-pulse-slow">
            <Zap className="h-3 w-3" /> Real-time state syncing with Yjs CRDT
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Unite your dev team <br />
            in a <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-orange to-orange-500">glowing editor.</span>
          </h1>
          
          <p className="text-sm md:text-base text-zinc-400 max-w-lg leading-relaxed font-semibold">
            Write, review, and compile code concurrently with team members. High-fidelity cursors, active developer rings, and zero-latency WebSocket synchronization.
          </p>

          {/* Action triggers */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" className="w-full gap-2 font-bold tracking-wide bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-sm cursor-pointer">
                Get Started Free <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="#preview" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full gap-2 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 border border-zinc-800 font-bold shadow-xs cursor-pointer">
                <Play className="h-3.5 w-3.5 text-brand-orange fill-brand-orange" /> Watch Live Preview
              </Button>
            </Link>
          </div>

          {/* Metrics grid */}
          <div className="grid grid-cols-3 gap-6 pt-10 border-t border-zinc-800 max-w-md">
            <div>
              <p className="text-xl font-extrabold text-white">0ms</p>
              <p className="text-xs text-zinc-400 font-bold">Sync Latency</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">99.9%</p>
              <p className="text-xs text-zinc-400 font-bold">Uptime Health</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">100%</p>
              <p className="text-xs text-zinc-400 font-bold">Open Source</p>
            </div>
          </div>
        </div>

        {/* Right Column: High Fidelity Editor Mockup Panel */}
        <div id="preview" className="w-full max-w-xl lg:max-w-none flex-1 relative animate-in fade-in slide-in-from-right-10 duration-500">
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-brand-orange to-orange-500 opacity-10 blur-xl pointer-events-none" />
          
          {/* Glassmorphic Mock Editor */}
          <div className="relative rounded-xl border border-zinc-800 bg-zinc-950/80 shadow-2xl backdrop-blur-md overflow-hidden text-zinc-350 font-mono text-xs md:text-sm">
            {/* Mock Editor Window Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-zinc-900/60 border-b border-zinc-800/60">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500/70" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/70" />
                <div className="h-3 w-3 rounded-full bg-green-500/70" />
                <span className="text-[10px] text-zinc-400 font-bold ml-2">fibonacci.js — CollabCode</span>
              </div>
              <div className="flex items-center gap-2 rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400 font-bold shadow-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-orange animate-ping" /> Live Syncing
              </div>
            </div>

            {/* Mock Code Workspace Body */}
            <div className="p-4 space-y-2 select-none overflow-x-auto min-h-[260px] bg-zinc-950">
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">1</span>
                <p className="text-zinc-500 italic">// Beautiful recursive fibonacci calculator</p>
              </div>
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">2</span>
                <p className="text-orange-400 font-bold">function <span className="text-blue-400 font-normal">fibonacci</span><span className="text-zinc-300 font-normal">(n) &#123;</span></p>
              </div>
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">3</span>
                <p className="text-zinc-300 pl-4">if (n &lt;= <span className="text-blue-400">1</span>) return n;</p>
              </div>
              
              {/* Highlight line displaying floating remote cursor simulation */}
              <div className="flex bg-brand-orange/5 border-l-2 border-brand-orange">
                <span className="w-8 text-brand-orange/60 text-right pr-4 select-none">4</span>
                <p className="text-zinc-300 pl-4 relative flex items-center">
                  return fibonacci(n - 1) + fibonacci(n - 2);
                  {/* Glowing Remote Cursor badge "NK" */}
                  <span className="inline-block h-4 w-[2px] bg-brand-orange ml-1 animate-pulse relative">
                    <span className="absolute -top-4 left-0.5 rounded bg-brand-orange text-[9px] font-bold text-white px-1 py-0.5 shadow-md whitespace-nowrap">
                      NK (Nikhil)
                    </span>
                  </span>
                </p>
              </div>
              
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">5</span>
                <p className="text-zinc-300">&#125;</p>
              </div>
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">6</span>
                <p></p>
              </div>
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">7</span>
                <p className="text-zinc-400"><span className="text-orange-400 font-bold">const</span> result = fibonacci(<span className="text-blue-400 font-semibold">8</span>);</p>
              </div>
              <div className="flex">
                <span className="w-8 text-zinc-600 text-right pr-4 select-none">8</span>
                <p className="text-zinc-300">console.log(<span className="text-green-400">`Result: $&#123;result&#125;`</span>);</p>
              </div>
            </div>
            
            {/* Mock Editor Window Footer */}
            <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/60 border-t border-zinc-800/60 text-[10px] text-zinc-500 font-bold">
              <div className="flex items-center gap-4">
                <span>Tab Size: 2</span>
                <span>Language: JavaScript</span>
              </div>
              <span>UTF-8</span>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Grids Section */}
      <section className="relative z-10 max-w-7xl w-full mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-zinc-900/60">
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 shadow-sm space-y-3 hover:border-zinc-700 transition-colors">
          <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-brand-orange/10 border border-brand-orange/30">
            <Users className="h-5 w-5 text-brand-orange" />
          </div>
          <h3 className="text-base font-extrabold text-white">Multiplayer Presence</h3>
          <p className="text-xs text-zinc-450 leading-relaxed font-semibold">
            See active team members online, their avatar border states, and typing indicators floating live on screen.
          </p>
        </div>
        
        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 shadow-sm space-y-3 hover:border-zinc-700 transition-colors">
          <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-brand-orange/10 border border-brand-orange/30">
            <Terminal className="h-5 w-5 text-brand-orange" />
          </div>
          <h3 className="text-base font-extrabold text-white">Compilation Console</h3>
          <p className="text-xs text-zinc-450 leading-relaxed font-semibold">
            Integrate workspace runs inside a central compiler sandbox displaying standard out logging metrics.
          </p>
        </div>

        <div className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/40 shadow-sm space-y-3 hover:border-zinc-700 transition-colors">
          <div className="h-10 w-10 flex items-center justify-center rounded-lg bg-brand-orange/10 border border-brand-orange/30">
            <Shield className="h-5 w-5 text-brand-orange" />
          </div>
          <h3 className="text-base font-extrabold text-white">State Conflict Free</h3>
          <p className="text-xs text-zinc-450 leading-relaxed font-semibold">
            Leverage Yjs CRDT architecture. Write side-by-side without overlapping overrides or data loss.
          </p>
        </div>
      </section>

      {/* Footer Branding */}
      <footer className="relative z-10 w-full py-6 text-center border-t border-zinc-900 bg-zinc-950 text-xs text-zinc-500 font-bold select-none">
        &copy; {new Date().getFullYear()} CollabCode. Designed for high performance developer team operations.
      </footer>
    </div>
  );
}
