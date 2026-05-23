"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Terminal, LogOut, Plus, LogIn, Code2, Globe, Clock, Users, ArrowUpRight, Copy, Check } from "lucide-react";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

interface Participant {
  email: string;
  username: string;
  initials: string;
  role: "creator" | "invited";
}

interface Room {
  id: string;
  name: string;
  language: string;
  participants: number;
  lastActive: string;
  isCustom?: boolean;
  code?: string;
  createdAt: string;
  people: Participant[];
}

const USER_COLORS = [
  "#A855F7", // Purple
  "#10B981", // Emerald
  "#EC4899", // Pink
  "#3B82F6", // Blue
  "#F59E0B", // Amber
];

const getRandomHexColor = (username: string) => {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % USER_COLORS.length;
  return USER_COLORS[index];
};

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "Just now";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch (e) {
    return "Just now";
  }
};


export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();

  // User session state
  const [user, setUser] = React.useState<{ username: string; email: string; initials: string } | null>(null);

  // Dialog States
  const [createOpen, setCreateOpen] = React.useState(false);
  const [joinOpen, setJoinOpen] = React.useState(false);

  // Input states for dialogs
  const [newRoomName, setNewRoomName] = React.useState("");
  const [newRoomLanguage, setNewRoomLanguage] = React.useState("javascript");
  const [joinRoomId, setJoinRoomId] = React.useState("");

  // Copy success indicator
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Collaborative rooms & dynamic activity history state
  const [rooms, setRooms] = React.useState<Room[]>([]);
  const [activities, setActivities] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Hover state for interactive pie/donut slices
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  // Client Session check
  React.useEffect(() => {
    const session = localStorage.getItem("collab_user");
    if (!session) {
      toast("Authentication required. Redirecting...", "error");
      window.location.href = "/login";
    } else {
      setUser(JSON.parse(session));
    }
  }, [toast]);

  // Fetch persistent rooms & dynamic activities from MongoDB on user load
  React.useEffect(() => {
    if (user) {
      const fetchData = async () => {
        setIsLoading(true);
        try {
          // Fetch rooms
          const roomsRes = await fetch(`/api/rooms?email=${encodeURIComponent(user.email)}`);
          const roomsData = await roomsRes.json();
          if (roomsRes.ok && roomsData.success) {
            const mapped = roomsData.rooms.map((r: any) => ({
              id: r.id,
              name: r.name,
              language: r.language,
              code: r.code || "",
              participants: r.participants ? r.participants.length : 1,
              lastActive: r.type === "created" ? "Created by you" : `Invited by ${r.creator}`,
              createdAt: r.createdAt || new Date().toISOString(),
              people: r.participants || [
                {
                  email: r.creator || "",
                  username: (r.creator || "Anonymous").split("@")[0],
                  initials: (r.creator || "AN").substring(0, 2).toUpperCase(),
                  role: "creator"
                }
              ]
            }));
            setRooms(mapped);
          }

          // Fetch activities
          const activitiesRes = await fetch(`/api/invite?email=${encodeURIComponent(user.email)}`);
          const activitiesData = await activitiesRes.json();
          if (activitiesRes.ok && activitiesData.success) {
            setActivities(activitiesData.activities || []);
          }
        } catch (err) {
          console.error("Error loading dashboard details:", err);
        } finally {
          setIsLoading(false);
        }
      };
      fetchData();
    }
  }, [user]);

  // Calculate lines of code written across all rooms
  const totalLinesOfCode = React.useMemo(() => {
    return rooms.reduce((acc, room) => {
      const codeStr = room.code || "";
      if (!codeStr.trim()) return acc;
      return acc + codeStr.split("\n").length;
    }, 0);
  }, [rooms]);

  // Language stats and SVG slice calculation
  const chartData = React.useMemo(() => {
    const total = rooms.length;
    if (total === 0) return [];
    
    const colors: Record<string, { fill: string; stroke: string; label: string }> = {
      javascript: { fill: "#f7df1e", stroke: "#d8c310", label: "JavaScript" },
      typescript: { fill: "#3178c6", stroke: "#235a97", label: "TypeScript" },
      python: { fill: "#3776ab", stroke: "#2b5c85", label: "Python" },
      cpp: { fill: "#f34b7d", stroke: "#d03865", label: "C++" },
      java: { fill: "#b07219", stroke: "#8d5910", label: "Java" },
    };

    const counts: Record<string, number> = {};
    rooms.forEach((room) => {
      const lang = room.language ? room.language.toLowerCase() : "unknown";
      counts[lang] = (counts[lang] || 0) + 1;
    });

    return Object.entries(counts).map(([lang, count]) => {
      const info = colors[lang] || { fill: "#a1a1aa", stroke: "#71717a", label: lang.toUpperCase() };
      return {
        id: lang,
        label: info.label,
        count,
        percentage: Math.round((count / total) * 100),
        fill: info.fill,
        stroke: info.stroke,
      };
    });
  }, [rooms]);

  // Donut slices geometry calculation
  const radius = 38;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius; // ~238.76

  const slices = React.useMemo(() => {
    let currentOffset = 0;
    return chartData.map((slice) => {
      const slicePercentage = (slice.count / rooms.length) * 100;
      const sliceLength = (slicePercentage / 100) * circumference;
      const strokeDashoffset = -currentOffset;
      currentOffset += sliceLength;
      return {
        ...slice,
        strokeDasharray: `${sliceLength} ${circumference}`,
        strokeDashoffset,
      };
    });
  }, [chartData, rooms.length]);

  const handleSignOut = () => {
    localStorage.removeItem("collab_user");
    toast("Signed out of collaboration workspace successfully.", "success");
    router.push("/login");
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) {
      toast("Please enter a room name.", "error");
      return;
    }

    const newId = Math.random().toString(36).substring(2, 6) + "-" + 
                  Math.random().toString(36).substring(2, 6) + "-" + 
                  Math.random().toString(36).substring(2, 6);

    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: newId,
          name: newRoomName.trim(),
          language: newRoomLanguage,
          creatorEmail: user?.email,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save room.");
      }

      // Generate a joining invitation log in parallel for creator so it lists in activities immediately
      await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: newId,
          roomName: newRoomName.trim(),
          invitedEmail: user?.email,
          invitedBy: user?.email,
          status: "accepted"
        })
      });

      const newRoom: Room = {
        id: newId,
        name: newRoomName.trim(),
        language: newRoomLanguage,
        code: data.room?.code || "",
        participants: 1,
        lastActive: "Created by you",
        isCustom: true,
        createdAt: data.room?.createdAt || new Date().toISOString(),
        people: [
          {
            email: user?.email || "",
            username: user?.username || "You",
            initials: user?.initials || "ME",
            role: "creator"
          }
        ]
      };

      setRooms((prev) => [newRoom, ...prev]);
      
      // Update activities locally
      setActivities((prev) => [
        {
          roomId: newId,
          roomName: newRoomName.trim(),
          invitedEmail: user?.email || "",
          invitedBy: user?.email || "",
          code: "CREATR",
          status: "accepted",
          createdAt: new Date().toISOString()
        },
        ...prev
      ]);

      setCreateOpen(false);
      setNewRoomName("");
      toast(`Room "${newRoom.name}" initialized and saved to database!`, "success");

      // Route straight to editor room
      setTimeout(() => {
        router.push(`/room/${newId}?lang=${newRoomLanguage}&name=${encodeURIComponent(newRoom.name)}`);
      }, 800);
    } catch (err: any) {
      toast(err.message || "Error creating room.", "error");
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const searchId = joinRoomId.trim();
    if (!searchId) {
      toast("Please enter a room ID or invitation code.", "error");
      return;
    }

    setJoinOpen(false);
    setJoinRoomId("");

    // Check if the input is a 6-character alphanumeric joining code
    if (searchId.length === 6 && /^[a-zA-Z0-9]+$/.test(searchId)) {
      toast("Resolving invitation code...", "info");
      try {
        const response = await fetch(`/api/invite?code=${searchId}`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Invitation code validation failed.");
        }

        toast("Code verified! Directing to collaborative room...", "success");
        setTimeout(() => {
          router.push(`/room/${data.roomId}?lang=${data.roomLanguage || "javascript"}&name=${encodeURIComponent(data.roomName)}`);
        }, 800);
      } catch (err: any) {
        toast(err.message || "Failed to join via invitation code.", "error");
      }
      return;
    }

    // Otherwise, treat as a direct room UUID
    const existingRoom = rooms.find((r) => r.id === searchId);
    toast("Establishing Live connection stream...", "success");

    setTimeout(() => {
      router.push(`/room/${searchId}?lang=${existingRoom?.language || "javascript"}&name=${encodeURIComponent(existingRoom?.name || "Collaborative Session")}`);
    }, 800);
  };

  const copyRoomId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast("Room ID copied to clipboard!", "success");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (!user || isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-zinc-950 text-zinc-300">
      {/* Background Grids */}
      <div className="absolute inset-0 grid-bg grid-mask pointer-events-none z-0" />

      {/* Header bar */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md">
        <div className="flex items-center gap-2 select-none">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
            <Terminal className="h-4.5 w-4.5 text-brand-orange" />
          </div>
          <span className="text-md font-bold tracking-tight text-white">
            Collab<span className="text-brand-orange">Code</span>
          </span>
        </div>

        {/* User profile dropdown drawer */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800/80 px-3 py-1.5 rounded-lg backdrop-blur-sm shadow-xs">
            <Avatar initials={user.initials} size="sm" borderColor="border-brand-orange" />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-zinc-200 leading-none">{user.username}</span>
              <span className="text-[9px] text-zinc-450 font-semibold leading-none mt-1">{user.email}</span>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleSignOut} title="Sign Out">
            <LogOut className="h-4.5 w-4.5 text-zinc-400 hover:text-red-500 transition-colors" />
          </Button>
        </div>
      </header>

      {/* Main Content Workspace Layout */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col lg:flex-row gap-8">
        
        {/* Left Side Panel: Room Workspace List */}
        <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
          <Card className="glass-panel shadow-sm border border-zinc-800/85 hover:border-zinc-800/95 transition-all">
            <CardHeader className="pb-4">
              <CardTitle className="text-md font-extrabold flex items-center gap-2 text-white">
                <Code2 className="h-4 w-4 text-brand-orange" /> Collaborative Rooms
              </CardTitle>
              <CardDescription className="text-zinc-450 font-medium">
                Join an active dev space or launch your own editor.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Quick Actions */}
              <div className="grid grid-cols-2 gap-3 pb-3 border-b border-zinc-800/80">
                <Button variant="primary" size="sm" className="gap-1.5 text-xs font-bold bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer rounded-lg py-2" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Create
                </Button>
                <Button variant="secondary" size="sm" className="gap-1.5 text-xs font-bold bg-zinc-900 text-zinc-200 hover:bg-zinc-800 border border-zinc-800 shadow-xs cursor-pointer rounded-lg py-2" onClick={() => setJoinOpen(true)}>
                  <LogIn className="h-3.5 w-3.5 text-brand-orange" /> Join
                </Button>
              </div>

              {/* Collaborative Room List */}
              <div className="space-y-2 mt-2 max-h-[350px] overflow-y-auto pr-1">
                {rooms.length === 0 ? (
                  <div className="text-center py-12 text-zinc-550 text-xs font-semibold">
                    No active rooms. Create or join one to begin coding!
                  </div>
                ) : (
                  rooms.map((room) => (
                    <div
                      key={room.id}
                      onClick={() => router.push(`/room/${room.id}?lang=${room.language}&name=${encodeURIComponent(room.name)}`)}
                      className="flex flex-col p-3.5 rounded-lg bg-zinc-900/40 border border-zinc-800/80 hover:border-brand-orange/40 hover:bg-zinc-900/70 hover:shadow-md transition-all duration-200 cursor-pointer group text-left relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-zinc-150 group-hover:text-brand-orange transition-colors tracking-tight line-clamp-1 pr-6">
                          {room.name}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400 group-hover:text-brand-orange transition-colors shrink-0" />
                      </div>

                      {/* Language and Role description */}
                      <div className="flex items-center justify-between mt-2 text-[9px] font-bold text-zinc-450">
                        <span className="uppercase text-[8px] bg-zinc-800/80 px-1.5 py-0.5 rounded border border-zinc-700/60 text-zinc-300 font-mono tracking-wider">
                          {room.language}
                        </span>
                        <span className="text-zinc-500 font-semibold">{room.lastActive}</span>
                      </div>

                      {/* Overlapping Participant Avatars and Created Date */}
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-zinc-800/50">
                        <div className="text-[9px] text-zinc-500 font-bold flex items-center gap-1">
                          <Clock className="h-3 w-3 text-zinc-500 animate-pulse" />
                          <span>{formatDate(room.createdAt)}</span>
                        </div>
                        
                        <div className="flex -space-x-1.5 overflow-hidden">
                          {room.people?.map((person, idx) => (
                            <div
                              key={person.email || idx}
                              title={`${person.username} (${person.role === "creator" ? "Host" : "Collaborator"})`}
                              className="inline-flex items-center justify-center h-5 w-5 rounded-full ring-2 ring-zinc-950 text-[8px] font-extrabold text-white border border-zinc-800/60 hover:scale-125 hover:z-10 transition-all cursor-default"
                              style={{ backgroundColor: getRandomHexColor(person.username) }}
                            >
                              {person.initials || "U"}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Copy Room ID Button */}
                      <button
                        onClick={(e) => copyRoomId(room.id, e)}
                        className="absolute top-2 right-8 p-1 rounded hover:bg-zinc-800/80 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Copy Room ID"
                      >
                        {copiedId === room.id ? (
                          <Check className="h-3 w-3 text-brand-orange" />
                        ) : (
                          <Copy className="h-3 w-3 text-zinc-400 hover:text-zinc-200" />
                        )}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Panel: Workspace Feed and Metrics */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="glass-panel p-4 flex items-center justify-between shadow-sm hover:border-green-500/20 transition-all duration-200 border border-zinc-800/80">
              <div>
                <p className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider">Sync State</p>
                <p className="text-lg font-bold text-zinc-200 mt-1">WS Connected</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-green-500/10 border border-green-500/30 flex items-center justify-center">
                <Globe className="h-4.5 w-4.5 text-green-500" />
              </div>
            </Card>
 
            <Card className="glass-panel p-4 flex items-center justify-between shadow-sm hover:border-brand-orange/20 transition-all duration-200 border border-zinc-800/80">
              <div>
                <p className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider">Code Notebooks</p>
                <p className="text-lg font-bold text-zinc-200 mt-1">{rooms.length} Channels</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-brand-orange/10 border border-brand-orange/30 flex items-center justify-center">
                <Code2 className="h-4.5 w-4.5 text-brand-orange" />
              </div>
            </Card>
 
            <Card className="glass-panel p-4 flex items-center justify-between shadow-sm hover:border-purple-500/20 transition-all duration-200 border border-zinc-800/80">
              <div>
                <p className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider">Lines of Code</p>
                <p className="text-lg font-bold text-zinc-200 mt-1">{totalLinesOfCode.toLocaleString()} Lines</p>
              </div>
              <div className="h-9 w-9 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
                <Terminal className="h-4.5 w-4.5 text-purple-500" />
              </div>
            </Card>
          </div>

          {/* Statistics Grid and Collaboration Feed */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 flex-1 items-stretch">
            
            {/* Interactive SVG Donut Chart Card */}
            <Card className="glass-panel flex flex-col shadow-sm border border-zinc-800/80">
              <CardHeader className="pb-4">
                <CardTitle className="text-md font-extrabold flex items-center gap-2 text-white">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-brand-orange animate-pulse" /> Language Distribution
                </CardTitle>
                <CardDescription className="text-zinc-450 font-medium">
                  Workspace programming environment percentages and notebook counts.
                </CardDescription>
              </CardHeader>
              
              <CardContent className="flex-1 flex flex-col sm:flex-row items-center gap-6 justify-center">
                {/* SVG Donut */}
                <div className="relative flex-shrink-0 select-none">
                  {rooms.length === 0 ? (
                    <div className="w-48 h-48 flex items-center justify-center">
                      <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle
                          cx="50"
                          cy="50"
                          r={radius}
                          fill="transparent"
                          stroke="#27272A"
                          strokeWidth={strokeWidth}
                        />
                        <circle cx="50" cy="50" r="28" fill="#09090B" />
                        <text x="50" y="47" textAnchor="middle" className="fill-zinc-550 text-[6px] font-extrabold uppercase tracking-wider">
                          Rooms
                        </text>
                        <text x="50" y="58" textAnchor="middle" className="fill-zinc-450 text-sm font-black">
                          0
                        </text>
                      </svg>
                    </div>
                  ) : (
                    <div className="w-48 h-48">
                      <svg viewBox="0 0 100 100" className="w-full h-full rotate-[-90deg]">
                        {slices.map((slice, idx) => {
                          const isHovered = hoveredIdx === idx;
                          return (
                            <circle
                              key={slice.id}
                              cx="50"
                              cy="50"
                              r={radius}
                              fill="transparent"
                              stroke={slice.fill}
                              strokeWidth={isHovered ? strokeWidth + 2 : strokeWidth}
                              strokeDasharray={slice.strokeDasharray}
                              strokeDashoffset={slice.strokeDashoffset}
                              onMouseEnter={() => setHoveredIdx(idx)}
                              onMouseLeave={() => setHoveredIdx(null)}
                              className="transition-all duration-300 cursor-pointer origin-center"
                              style={{
                                  filter: isHovered ? `drop-shadow(0 0 8px ${slice.fill}B3)` : "none",
                              }}
                            />
                          );
                        })}
                        {/* Donut hole center */}
                        <circle cx="50" cy="50" r="28" fill="#09090B" className="rotate-[90deg] origin-center" />
                        
                        {/* Re-rotate center text */}
                        <g transform="rotate(90 50 50)">
                          {hoveredIdx !== null ? (
                            <>
                              <text x="50" y="44" textAnchor="middle" className="fill-zinc-400 text-[5.5px] font-bold uppercase tracking-wider">
                                {slices[hoveredIdx].label}
                              </text>
                              <text x="50" y="55" textAnchor="middle" className="fill-white text-xs font-black">
                                {slices[hoveredIdx].count} room{slices[hoveredIdx].count > 1 ? "s" : ""}
                              </text>
                              <text x="50" y="66" textAnchor="middle" className="fill-brand-orange text-[7.5px] font-black">
                                {slices[hoveredIdx].percentage}%
                              </text>
                            </>
                          ) : (
                            <>
                              <text x="50" y="47" textAnchor="middle" className="fill-zinc-450 text-[6px] font-bold uppercase tracking-wider">
                                Total Rooms
                              </text>
                              <text x="50" y="58" textAnchor="middle" className="fill-brand-orange text-md font-black">
                                {rooms.length}
                              </text>
                            </>
                          )}
                        </g>
                      </svg>
                    </div>
                  )}
                </div>

                {/* Legend Panel */}
                <div className="flex-1 w-full flex flex-col justify-center gap-2">
                  {rooms.length === 0 ? (
                    <div className="text-zinc-550 text-xs font-semibold text-center py-4">
                      Create active channels to populate language charts.
                    </div>
                  ) : (
                    chartData.map((slice, idx) => (
                      <div 
                        key={slice.id}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className={`flex items-center justify-between p-2 rounded-lg border transition-all duration-300 cursor-pointer ${
                          hoveredIdx === idx 
                            ? "bg-zinc-900 border-zinc-800 shadow-xs translate-x-1" 
                            : "bg-zinc-900/40 border-transparent hover:border-zinc-900"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shadow-xs" style={{ backgroundColor: slice.fill }} />
                          <span className="text-xs font-bold text-zinc-300">{slice.label}</span>
                        </div>
                        <div className="font-mono text-right flex items-center gap-2">
                          <span className="text-xs font-extrabold text-zinc-200">{slice.count}</span>
                          <span className="text-[10px] text-zinc-450 font-bold">({slice.percentage}%)</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

              </CardContent>
            </Card>

            {/* Dynamic Activity History Feed */}
            <Card className="glass-panel flex flex-col shadow-sm border border-zinc-800/80">
              <CardHeader className="pb-4">
                <CardTitle className="text-md font-extrabold flex items-center gap-2 text-white">
                  <Clock className="h-4 w-4 text-brand-orange animate-pulse" /> Collaboration Feed
                </CardTitle>
                <CardDescription className="text-zinc-450 font-medium">Recent development logs across your collaborative sync channels.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between overflow-y-auto max-h-[350px] pr-1">
                <div className="space-y-3.5 text-left">
                  {activities.length === 0 ? (
                    <div className="text-center py-12 text-zinc-550 text-xs font-semibold">
                      No recent activities recorded. Create or join rooms to generate activity logs!
                    </div>
                  ) : (
                    activities.map((act) => {
                      const isCreator = act.invitedBy.toLowerCase().trim() === user.email.toLowerCase().trim();
                      const timeStr = formatDate(act.createdAt);
                      
                      let title = "";
                      let detail = "";
                      let dotColor = "bg-brand-orange";

                      if (isCreator) {
                        if (act.invitedEmail.toLowerCase().trim() === user.email.toLowerCase().trim()) {
                          title = `You created and initialized "${act.roomName}"`;
                          detail = `Live workspace channel established • Code: ${act.code}`;
                          dotColor = "bg-emerald-500";
                        } else {
                          title = `You invited ${act.invitedEmail.split("@")[0]} to "${act.roomName}"`;
                          detail = `Pending collaborator sync • Status: ${act.status} • Code: ${act.code}`;
                          dotColor = "bg-brand-orange";
                        }
                      } else {
                        title = `${act.invitedBy.split("@")[0]} invited you to "${act.roomName}"`;
                        detail = `Collaborative invite received • Status: ${act.status} • Code: ${act.code}`;
                        dotColor = "bg-purple-500";
                      }

                      return (
                        <div
                          key={act._id || act.code}
                          onClick={() => router.push(`/room/${act.roomId}`)}
                          className="flex gap-4 p-3 rounded-lg bg-zinc-900/40 border border-zinc-800/80 hover:border-brand-orange/40 hover:bg-zinc-900/70 transition-all duration-200 shadow-xs cursor-pointer group"
                        >
                          <div className={`h-2 w-2 rounded-full ${dotColor} mt-1.5 shrink-0 group-hover:scale-125 transition-transform`} />
                          <div className="flex-1">
                            <p className="text-xs font-bold text-zinc-200 group-hover:text-white transition-colors">
                              {title}
                            </p>
                            <p className="text-[10px] text-zinc-450 font-semibold mt-1 flex items-center justify-between">
                              <span>{detail}</span>
                              <span className="text-zinc-500">{timeStr}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>

          </div>
        </div>

      </main>

      {/* CREATE ROOM DIALOG MODAL */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent onClose={() => setCreateOpen(false)} className="bg-zinc-950 border border-zinc-800 text-zinc-300">
          <DialogHeader>
            <DialogTitle className="text-white font-extrabold text-md">Launch Custom IDE Room</DialogTitle>
            <DialogDescription className="text-zinc-400 font-medium">Initialize a collaborative coding canvas with zero conflict state syncing.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <div className="space-y-1 text-left">
              <label className="text-xs font-semibold text-zinc-400">Workspace / Room Name</label>
              <Input
                type="text"
                placeholder="Productivity Dashboard API"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-zinc-200"
              />
            </div>
            
            <div className="space-y-1 text-left">
              <label className="text-xs font-semibold text-zinc-400">Primary Programming Language</label>
              <select
                value={newRoomLanguage}
                onChange={(e) => setNewRoomLanguage(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-250 focus:outline-none focus:ring-1 focus:ring-brand-orange focus:border-brand-orange shadow-xs"
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>
            </div>

            <Button type="submit" className="w-full font-bold tracking-wide mt-2 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer">
              Launch Development Room
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* JOIN ROOM DIALOG MODAL */}
      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent onClose={() => setJoinOpen(false)} className="bg-zinc-950 border border-zinc-800 text-zinc-300">
          <DialogHeader>
            <DialogTitle className="text-white font-extrabold text-md">Connect to Remote Channel</DialogTitle>
            <DialogDescription className="text-zinc-400 font-medium">Enter the workspace UUID or 6-char invitation code of the room you wish to join.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJoinRoom} className="space-y-4">
            <div className="space-y-1 text-left">
              <label className="text-xs font-semibold text-zinc-400">Collaborative Room UUID / Joining Code</label>
              <Input
                type="text"
                placeholder="7ea2-a1f9-42b8 or a1b2c3"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value)}
                className="bg-zinc-900 border-zinc-800 text-zinc-200"
              />
            </div>

            <Button type="submit" className="w-full font-bold tracking-wide mt-2 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer">
              Establish Live Connection
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Footer bar */}
      <footer className="relative z-10 w-full py-4 text-center border-t border-zinc-900 bg-zinc-950 text-[10px] text-zinc-550 font-semibold select-none">
        CollabCode IDE Dashboard. System architecture bound on WebSocket protocol feeds.
      </footer>
    </div>
  );
}

// Gorgeous High-Fidelity Animated Skeleton Loading Component matching the layout structure exactly
function DashboardSkeleton() {
  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-zinc-950 text-zinc-300">
      <div className="absolute inset-0 grid-bg grid-mask pointer-events-none z-0" />
      
      {/* Header bar Skeleton */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-zinc-900 border border-zinc-850 rounded-lg animate-pulse" />
          <div className="h-5 w-24 bg-zinc-850 rounded animate-pulse" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-9 w-32 bg-zinc-900 border border-zinc-850 rounded-lg animate-pulse" />
          <div className="h-8 w-8 bg-zinc-850 rounded-lg animate-pulse" />
        </div>
      </header>

      {/* Main Skeleton Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col lg:flex-row gap-8">
        
        {/* Left Side Panel Skeleton: Rooms List */}
        <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/20 p-5 space-y-4 shadow-sm backdrop-blur-md">
            <div className="h-5 w-36 bg-zinc-800 rounded animate-pulse" />
            <div className="h-3.5 w-full bg-zinc-850 rounded animate-pulse" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-8 bg-zinc-800 rounded-lg animate-pulse" />
              <div className="h-8 bg-zinc-800 rounded-lg animate-pulse" />
            </div>
            <div className="space-y-3 pt-4 border-t border-zinc-850/50">
              <div className="h-20 bg-zinc-900/40 rounded-lg border border-zinc-800/50 animate-pulse" />
              <div className="h-20 bg-zinc-900/40 rounded-lg border border-zinc-800/50 animate-pulse" />
              <div className="h-20 bg-zinc-900/40 rounded-lg border border-zinc-800/50 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Right Panel Skeleton */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-zinc-850 bg-zinc-900/25 p-5 h-20 flex items-center justify-between shadow-xs animate-pulse">
              <div className="space-y-2">
                <div className="h-2.5 w-16 bg-zinc-800 rounded" />
                <div className="h-4.5 w-24 bg-zinc-800 rounded" />
              </div>
              <div className="h-9 w-9 bg-zinc-850 rounded-lg border border-zinc-800/60" />
            </div>
            <div className="rounded-xl border border-zinc-850 bg-zinc-900/25 p-5 h-20 flex items-center justify-between shadow-xs animate-pulse">
              <div className="space-y-2">
                <div className="h-2.5 w-24 bg-zinc-800 rounded" />
                <div className="h-4.5 w-20 bg-zinc-800 rounded" />
              </div>
              <div className="h-9 w-9 bg-zinc-850 rounded-lg border border-zinc-800/60" />
            </div>
            <div className="rounded-xl border border-zinc-850 bg-zinc-900/25 p-5 h-20 flex items-center justify-between shadow-xs animate-pulse">
              <div className="space-y-2">
                <div className="h-2.5 w-20 bg-zinc-800 rounded" />
                <div className="h-4.5 w-16 bg-zinc-800 rounded" />
              </div>
              <div className="h-9 w-9 bg-zinc-850 rounded-lg border border-zinc-800/60" />
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 flex-1 items-stretch">
            {/* Chart Skeleton */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/20 p-5 space-y-4 shadow-sm backdrop-blur-md h-96 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-4 w-40 bg-zinc-800 rounded animate-pulse" />
                <div className="h-3 w-64 bg-zinc-850 rounded animate-pulse" />
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-6 justify-center flex-1 py-4">
                <div className="h-36 w-36 rounded-full border-[10px] border-zinc-850 bg-transparent animate-pulse flex-shrink-0" />
                <div className="w-full space-y-2 flex-1">
                  <div className="h-8 bg-zinc-850 rounded animate-pulse" />
                  <div className="h-8 bg-zinc-850 rounded animate-pulse" />
                  <div className="h-8 bg-zinc-850 rounded animate-pulse" />
                </div>
              </div>
            </div>

            {/* Feed Skeleton */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/20 p-5 space-y-4 shadow-sm backdrop-blur-md h-96 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-4 w-36 bg-zinc-800 rounded animate-pulse" />
                <div className="h-3 w-56 bg-zinc-850 rounded animate-pulse" />
              </div>
              <div className="flex-1 space-y-3 py-4">
                <div className="h-14 bg-zinc-900/40 rounded-lg border border-zinc-850 animate-pulse" />
                <div className="h-14 bg-zinc-900/40 rounded-lg border border-zinc-850 animate-pulse" />
                <div className="h-14 bg-zinc-900/40 rounded-lg border border-zinc-850 animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center border-t border-zinc-900 bg-zinc-950 text-[10px] text-zinc-650 font-semibold select-none">
        CollabCode IDE Dashboard. System architecture bound on WebSocket protocol feeds.
      </footer>
    </div>
  );
}
