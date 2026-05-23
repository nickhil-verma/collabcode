"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Editor, { Monaco } from "@monaco-editor/react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { Terminal as TerminalIcon, Users, Play, Clock, ArrowLeft, Copy, Check, UserPlus, Share2, Mail, Hash, ShieldCheck, Minimize2, Maximize2, History, RotateCcw, Plus, Trash2 } from "lucide-react";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface Participant {
  name: string;
  initials: string;
  color: string;
  status: "editing" | "idle";
}

const defaultCodeByLanguage: Record<string, string> = {
  javascript: `// Simplified JS Real-Time Workspace\nfunction calculateFactorial(num) {\n  if (num <= 1) return 1;\n  return num * calculateFactorial(num - 1);\n}\n\nconst val = 5;\nconsole.log(\`[Runtime] Factorial of \${val} is: \${calculateFactorial(val)}\`);\n`,
  typescript: `// Simplified TS Real-Time Workspace\ninterface Developer {\n  name: string;\n  isCollaborating: boolean;\n}\n\nconst activeDev: Developer = {\n  name: "Active Collaborator",\n  isCollaborating: true\n};\n\nconsole.log(\`[TS] Active Dev: \${activeDev.name} is writing code.\`);\n`,
  python: `# Simplified Python Real-Time Workspace\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\nterms = 6\nprint(f"[Python] Fibonacci terms: {[fibonacci(i) for i in range(terms)]}")\n`,
  cpp: `#include<bits/stdc++.h>\nusing namespace std;\nint main(){\n  cout<<"hello";\n  return 0;\n}\n`,
  java: `// Simplified Java Real-Time Workspace\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("[Java] Hello from sandboxed room!");\n    }\n}\n`,
};

const getDefaultTestCases = (lang: string) => {
  if (lang === "javascript" || lang === "typescript") {
    return [
      { id: "1", input: "5", expectedOutput: "120" },
      { id: "2", input: "6", expectedOutput: "720" },
    ];
  }
  if (lang === "python") {
    return [
      { id: "1", input: "5", expectedOutput: "5" },
      { id: "2", input: "6", expectedOutput: "8" },
    ];
  }
  if (lang === "cpp") {
    return [
      { id: "1", input: "test", expectedOutput: "hello" },
    ];
  }
  if (lang === "java") {
    return [
      { id: "1", input: "test", expectedOutput: "[Java] Hello from sandboxed room!" },
    ];
  }
  return [
    { id: "1", input: "5", expectedOutput: "120" },
    { id: "2", input: "6", expectedOutput: "720" },
  ];
};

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

import { Suspense } from "react";

function RoomContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  
  const roomId = (params?.id as string) || "sandbox";
  const urlLang = searchParams.get("lang") || "javascript";
  const roomTitle = searchParams.get("name") || "Collaborative Session";

  // Host User Session state
  const [user, setUser] = React.useState<{ username: string; email: string; initials: string } | null>(null);
  
  // UI toggle states
  const [language, setLanguage] = React.useState(urlLang);
  const [roomName, setRoomName] = React.useState(roomTitle);
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [showSidebar, setShowSidebar] = React.useState(true);
  const [roomFetched, setRoomFetched] = React.useState(false);

  // Google Docs Version History states
  const [showHistorySidebar, setShowHistorySidebar] = React.useState(false);
  const [versions, setVersions] = React.useState<any[]>([]);
  const [previewVersion, setPreviewVersion] = React.useState<any | null>(null);

  // Invite modal states
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [generatedInviteCode, setGeneratedInviteCode] = React.useState<string | null>(null);

  // Compilation Terminal states
  const [terminalOutput, setTerminalOutput] = React.useState<string>(`[Workspace] Welcome to CollabCode Simple Workspace Terminal.\n[Workspace] Room ID: ${roomId}\n[Workspace] Click 'Run Code' to compile. Output logs will print below.\n`);
  const [isRunning, setIsRunning] = React.useState(false);
  const [executionTime, setExecutionTime] = React.useState("0.00s");

  // Leetcode-style testcase states
  const [testCases, setTestCases] = React.useState<{ id: string; input: string; expectedOutput: string }[]>([]);
  const [activeTestCaseIdx, setActiveTestCaseIdx] = React.useState<number>(0);
  const [testResults, setTestResults] = React.useState<any[] | null>(null);
  const [activeResultIdx, setActiveResultIdx] = React.useState<number>(0);
  const [isTesting, setIsTesting] = React.useState<boolean>(false);
  const [activeConsoleTab, setActiveConsoleTab] = React.useState<"console" | "testcases" | "results">("console");

  // Resizer state for console drawer
  const [consoleWidth, setConsoleWidth] = React.useState(460);
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = consoleWidth;

    const doDrag = (moveEvent: MouseEvent) => {
      const deltaX = startX - moveEvent.clientX;
      const newWidth = Math.max(300, Math.min(800, startWidth + deltaX));
      setConsoleWidth(newWidth);
    };

    const stopDrag = () => {
      document.removeEventListener("mousemove", doDrag);
      document.removeEventListener("mouseup", stopDrag);
    };

    document.addEventListener("mousemove", doDrag);
    document.addEventListener("mouseup", stopDrag);
  }, [consoleWidth]);

  // Refs to prevent state update race condition on first WebSocket connection
  const languageRef = React.useRef(urlLang);
  const initialDbCodeRef = React.useRef("");
  const initialDbTestCasesRef = React.useRef<any[]>([]);

  React.useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Simplified Active participants list
  const [participants, setParticipants] = React.useState<Participant[]>([]);

  // Client Session check
  React.useEffect(() => {
    const session = localStorage.getItem("collab_user");
    if (!session) {
      toast("Authentication required to access editor room.", "error");
      window.location.href = "/login";
    } else {
      setUser(JSON.parse(session));
    }
  }, [toast]);

  // Fetch persistent room details from MongoDB
  React.useEffect(() => {
    if (!roomId) return;
    if (roomId === "sandbox") {
      setRoomFetched(true);
      return;
    }
    if (!user) return; // Wait for user session to be fully loaded

    // Block Yjs from initializing until the DB fetch has successfully completed
    setRoomFetched(false);
    initialDbCodeRef.current = "";
    initialDbTestCasesRef.current = [];
    languageRef.current = urlLang;

    const fetchRoomDetails = async () => {
      try {
        const response = await fetch(`/api/rooms?roomId=${roomId}`);
        const data = await response.json();
        if (response.ok && data.success && data.room) {
          setRoomName(data.room.name);
          setLanguage(data.room.language);
          languageRef.current = data.room.language;
          initialDbCodeRef.current = data.room.code || "";
          initialDbTestCasesRef.current = data.room.testCases || [];
          toast(`Synced workspace settings for: ${data.room.name}`, "success");

          // Whenever a user joins an existing room, push joining invitation/membership record
          // to MongoDB using the serverless invite API so it dynamically shows up in their dashboard!
          if (user && user.email) {
            fetch("/api/invite", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                roomId: roomId,
                roomName: data.room.name,
                invitedEmail: user.email,
                invitedBy: data.room.creatorEmail || "system",
                status: "accepted"
              })
            }).then(res => res.json())
              .then(d => {
                if (d.success) {
                  console.log("Successfully logged room joining association in MongoDB:", d);
                }
              })
              .catch(e => console.error("Error auto-linking joining user to room:", e));
          }
        } else {
          // Room does not exist in DB yet. Auto-create it!
          console.log(`Auto-creating missing room ${roomId} in MongoDB...`);
          const createRes = await fetch("/api/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              roomId: roomId,
              name: roomName || roomTitle,
              language: urlLang,
              creatorEmail: user.email,
            }),
          });
          const createData = await createRes.json();
          if (createRes.ok && createData.success) {
            setRoomName(roomName || roomTitle);
            setLanguage(urlLang);
            languageRef.current = urlLang;
            initialDbCodeRef.current = createData.room?.code || "";
            initialDbTestCasesRef.current = createData.room?.testCases || [];
            toast(`Created new persistent room workspace in database!`, "success");
          }
        }
      } catch (err) {
        console.error("Error fetching or auto-creating room details from database:", err);
      } finally {
        setRoomFetched(true);
      }
    };

    fetchRoomDetails();
  }, [roomId, urlLang, user, toast, roomTitle, roomName]);

  const editorRef = React.useRef<any>(null);
  const docRef = React.useRef<Y.Doc | null>(null);
  const providerRef = React.useRef<any>(null);
  const bindingRef = React.useRef<any>(null);
  const lastCommittedCodeRef = React.useRef<string>("");
  const autoCommitTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const bindEditor = async (editor: any, doc: Y.Doc, provider: any) => {
    if (!editor || !doc || !provider) return;

    if (bindingRef.current) {
      bindingRef.current.destroy();
      bindingRef.current = null;
    }

    try {
      const { MonacoBinding } = await import("y-monaco");
      const yText = doc.getText("monaco");

      bindingRef.current = new MonacoBinding(
        yText,
        editor.getModel(),
        new Set([editor]),
        provider.awareness
      );
    } catch (err) {
      console.error("y-monaco binding error:", err);
    }
  };

  // Establish standard Yjs WebSockets synchronization client provider
  React.useEffect(() => {
    if (!user || !roomFetched) return;

    const doc = new Y.Doc();
    docRef.current = doc;

    let provider: any;
    try {
      const getWsServerUrl = () => {
        const envUrl = process.env.NEXT_PUBLIC_WS_SERVER_URL;
        if (envUrl) {
          return envUrl;
        }
        if (typeof window !== "undefined") {
          const host = window.location.hostname;
          if (host === "localhost" || host === "127.0.0.1" || host.startsWith("192.168.")) {
            return "ws://localhost:8080";
          }
          const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
          return `${protocol}//${window.location.host}`;
        }
        return "ws://localhost:8080";
      };

      const wsUrl = getWsServerUrl();
      provider = new WebsocketProvider(wsUrl, roomId, doc);
      providerRef.current = provider;

      provider.on("status", (event: any) => {
        if (event.status === "connected") {
          toast("Connected to Yjs workspace server!", "success");
        }
      });

      // Unified autosave helper debounced for 5 seconds
      const triggerAutosave = () => {
        if (autoCommitTimeoutRef.current) {
          clearTimeout(autoCommitTimeoutRef.current);
        }

        autoCommitTimeoutRef.current = setTimeout(() => {
          if (!docRef.current) return;
          const code = docRef.current.getText("monaco").toString();
          const currentTestCases = docRef.current.getArray("test-cases").toArray();

          // Save both code and test cases persistently in MongoDB Atlas
          if (roomId && roomId !== "sandbox") {
            fetch("/api/rooms", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ roomId, code, testCases: currentTestCases }),
            }).catch(e => console.error("Error auto-saving room state:", e));
          }

          // Commit to version history snapshot if the code changed
          if (code !== lastCommittedCodeRef.current) {
            const yHistory = docRef.current.getArray("version-history");

            const getChangeSummary = (oldCode: string, newCode: string) => {
              if (!oldCode) return "Initial Snapshot";
              const oldLines = oldCode.split("\n");
              const newLines = newCode.split("\n");
              const lineDiff = newLines.length - oldLines.length;
              const charDiff = newCode.length - oldCode.length;

              if (lineDiff > 0) return `+${lineDiff} line${lineDiff > 1 ? "s" : ""}`;
              if (lineDiff < 0) return `-${Math.abs(lineDiff)} line${Math.abs(lineDiff) > 1 ? "s" : ""}`;
              return `Edited ${Math.abs(charDiff)} char${Math.abs(charDiff) > 1 ? "s" : ""}`;
            };

            const newVersion = {
              id: Math.random().toString(36).substring(2, 9),
              timestamp: Date.now(),
              code,
              author: user.username,
              authorEmail: user.email,
              authorInitials: user.initials,
              changeSummary: getChangeSummary(lastCommittedCodeRef.current, code)
            };

            docRef.current.transact(() => {
              yHistory.push([newVersion]);
            });
            lastCommittedCodeRef.current = code;
          }
        }, 5000);
      };

      // Wait until sync is fully completed to prevent template race conditions
      provider.on("sync", (isSynced: boolean) => {
        if (isSynced) {
          const yText = doc.getText("monaco");
          const yMap = doc.getMap("shared-metadata");
          const yTestCases = doc.getArray("test-cases");

          // Sync the language from metadata if it exists
          let activeLang = languageRef.current;
          if (yMap.has("language")) {
            const remoteLang = yMap.get("language") as string;
            if (remoteLang) {
              activeLang = remoteLang;
              setLanguage(remoteLang);
              languageRef.current = remoteLang;
            }
          } else {
            yMap.set("language", activeLang);
          }

          // Populate the persistent or default template ONLY if the document is absolutely empty on the server
          if (yText.toString().length === 0) {
            const codeToInsert = initialDbCodeRef.current || defaultCodeByLanguage[activeLang] || "";
            yText.insert(0, codeToInsert);
            lastCommittedCodeRef.current = codeToInsert;
          } else {
            lastCommittedCodeRef.current = yText.toString();
          }

          // Populate test cases if Yjs array is empty
          if (yTestCases.length === 0) {
            const casesToInsert = (initialDbTestCasesRef.current && initialDbTestCasesRef.current.length > 0)
              ? initialDbTestCasesRef.current
              : getDefaultTestCases(activeLang);
            doc.transact(() => {
              yTestCases.push(casesToInsert);
            });
          }

          // Bind editor now that we are synced!
          if (editorRef.current) {
            bindEditor(editorRef.current, doc, provider);
          }
        }
      });

      // Observe shared text changes to auto-commit revisions
      const yText = doc.getText("monaco");
      yText.observe((event) => {
        // Only run auto-commits on local keystrokes
        if (event.transaction.local) {
          triggerAutosave();
        }
      });

      // Observe shared test cases changes to sync React state and trigger DB save
      const yTestCases = doc.getArray("test-cases");
      const updateTestCases = (event: any) => {
        setTestCases(yTestCases.toArray() as any[]);
        if (event && event.transaction.local) {
          triggerAutosave();
        }
      };
      yTestCases.observe(updateTestCases);
      setTestCases(yTestCases.toArray() as any[]);

      // Observe shared history array changes to sync the UI versions sidebar
      const yHistory = doc.getArray("version-history");
      const updateVersions = () => {
        setVersions(yHistory.toArray());
      };
      yHistory.observe(updateVersions);
      updateVersions();

      // Set local user awareness details
      const userColor = getRandomHexColor(user.username);
      provider.awareness.setLocalStateField("user", {
        name: user.username,
        initials: user.initials,
        color: userColor,
        status: "idle",
      });

      // Listen to awareness changes to dynamically update participants
      provider.awareness.on("change", () => {
        const states = Array.from(provider.awareness.getStates().values());
        const mappedParticipants: Participant[] = states
          .filter((state: any) => state.user && state.user.name !== user.username)
          .map((state: any) => {
            const matchColor = USER_COLORS.indexOf(state.user.color);
            const borderClasses = [
              "border-purple-500",
              "border-emerald-500",
              "border-pink-500",
              "border-blue-500",
              "border-amber-500"
            ];
            const borderColor = matchColor !== -1 ? borderClasses[matchColor] : "border-zinc-500";
            return {
              name: state.user.name,
              initials: state.user.initials || state.user.name.substring(0, 2).toUpperCase(),
              color: borderColor,
              status: state.user.status || "idle",
            };
          });
        setParticipants(mappedParticipants);
      });

      // Observe shared language metadata changes and compile states across everyone in the room
      const yMap = doc.getMap("shared-metadata");
      yMap.observe(() => {
        if (yMap.has("language")) {
          const remoteLang = yMap.get("language") as string;
          if (remoteLang && remoteLang !== languageRef.current) {
            setLanguage(remoteLang);
          }
        }
        if (yMap.has("isRunning")) {
          setIsRunning(yMap.get("isRunning") as boolean);
        }
        if (yMap.has("isTesting")) {
          setIsTesting(yMap.get("isTesting") as boolean);
        }
        if (yMap.has("terminalOutput")) {
          setTerminalOutput(yMap.get("terminalOutput") as string);
        }
        if (yMap.has("testResults")) {
          const res = yMap.get("testResults") as string;
          if (res) {
            try {
              setTestResults(JSON.parse(res));
            } catch (e) {
              setTestResults(null);
            }
          } else {
            setTestResults(null);
          }
        }
        if (yMap.has("activeConsoleTab")) {
          const val = yMap.get("activeConsoleTab") as string;
          if (val === "console" || val === "results" || val === "testcases") {
            setActiveConsoleTab(val);
          }
        }
        if (yMap.has("executionTime")) {
          setExecutionTime(yMap.get("executionTime") as string);
        }
        if (yMap.has("activeResultIdx")) {
          setActiveResultIdx(yMap.get("activeResultIdx") as number);
        }
      });

      // If the editor is already mounted when provider initializes, bind it
      if (editorRef.current && provider.synced) {
        bindEditor(editorRef.current, doc, provider);
      }

    } catch (error) {
      console.error("WebSocket provider error:", error);
    }

    return () => {
      if (autoCommitTimeoutRef.current) {
        clearTimeout(autoCommitTimeoutRef.current);
      }
      if (bindingRef.current) {
        bindingRef.current.destroy();
        bindingRef.current = null;
      }
      if (provider) {
        provider.destroy();
      }
      doc.destroy();
      docRef.current = null;
      providerRef.current = null;
    };
  }, [roomId, user, roomFetched]);

  const handleLanguageChange = async (newLang: string) => {
    setLanguage(newLang);
    languageRef.current = newLang;

    let updatedCode = "";

    if (docRef.current) {
      const yText = docRef.current.getText("monaco");
      const yMap = docRef.current.getMap("shared-metadata");
      const yTestCases = docRef.current.getArray("test-cases");

      docRef.current.transact(() => {
        // Sync the language dropdown choice to all clients
        yMap.set("language", newLang);
        
        // Clean and replace the template code if empty or matches an existing template
        const currentText = yText.toString().trim();
        const templates = Object.values(defaultCodeByLanguage).map(t => t.trim());
        if (currentText === "" || templates.includes(currentText)) {
          yText.delete(0, yText.length);
          yText.insert(0, defaultCodeByLanguage[newLang] || "");
          updatedCode = defaultCodeByLanguage[newLang] || "";
        } else {
          updatedCode = yText.toString();
        }

        // Swaps test cases if they are still standard default ones
        const currentCases = yTestCases.toArray() as any[];
        const isDefaultCaseList = (cases: any[]) => {
          if (cases.length === 0) return true;
          const caseJSONs = Object.keys(defaultCodeByLanguage).map(lang => JSON.stringify(getDefaultTestCases(lang)));
          return caseJSONs.includes(JSON.stringify(cases));
        };

        if (isDefaultCaseList(currentCases)) {
          yTestCases.delete(0, yTestCases.length);
          yTestCases.push(getDefaultTestCases(newLang));
        }
      });
      toast(`Workspace synced to ${newLang.toUpperCase()}`, "success");
    } else {
      toast(`Workspace updated to ${newLang.toUpperCase()}`, "info");
    }

    // Save language and code update to database persistently
    try {
      const bodyPayload: any = { roomId, language: newLang };
      if (updatedCode) {
        bodyPayload.code = updatedCode;
      }
      await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });
    } catch (err) {
      console.error("Failed to save language settings to database:", err);
    }
  };

  const handleAddTestCase = () => {
    if (!docRef.current) return;
    const yTestCases = docRef.current.getArray("test-cases");
    const newCase = {
      id: Math.random().toString(36).substring(2, 9),
      input: "",
      expectedOutput: "",
    };
    docRef.current.transact(() => {
      yTestCases.push([newCase]);
    });
    setActiveTestCaseIdx(yTestCases.length - 1);
    toast("Test case added successfully!", "success");
  };

  const handleDeleteTestCase = (idx: number) => {
    if (!docRef.current) return;
    const yTestCases = docRef.current.getArray("test-cases");
    if (yTestCases.length <= 1) {
      toast("You must have at least one test case.", "error");
      return;
    }
    docRef.current.transact(() => {
      yTestCases.delete(idx, 1);
    });
    setActiveTestCaseIdx(prev => Math.max(0, prev - 1));
    toast("Test case removed.", "info");
  };

  const handleUpdateTestCase = (idx: number, field: "input" | "expectedOutput", value: string) => {
    if (!docRef.current) return;
    const yTestCases = docRef.current.getArray("test-cases");
    const currentCase = yTestCases.get(idx) as any;
    if (!currentCase) return;

    const updatedCase = {
      ...currentCase,
      [field]: value
    };

    docRef.current.transact(() => {
      yTestCases.delete(idx, 1);
      yTestCases.insert(idx, [updatedCase]);
    });
  };

  // Google Docs restoration action
  const handleRestoreVersion = (ver: any) => {
    if (docRef.current) {
      const yText = docRef.current.getText("monaco");
      docRef.current.transact(() => {
        yText.delete(0, yText.length);
        yText.insert(0, ver.code);
      });

      // Save a new savepoint indicating the restore event
      const yHistory = docRef.current.getArray("version-history");
      const restoreVersion = {
        id: Math.random().toString(36).substring(2, 9),
        timestamp: Date.now(),
        code: ver.code,
        author: user?.username || "System",
        authorEmail: user?.email || "",
        authorInitials: user?.initials || "SYS",
        changeSummary: `Restored: version by ${ver.author}`
      };

      docRef.current.transact(() => {
        yHistory.push([restoreVersion]);
      });
      lastCommittedCodeRef.current = ver.code;

      // Save restored code to MongoDB
      if (roomId && roomId !== "sandbox") {
        fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roomId, code: ver.code }),
        }).catch(e => console.error("Error saving restored code:", e));
      }

      toast(`Restored code successfully to version of ${new Date(ver.timestamp).toLocaleTimeString()}!`, "success");
    }
  };

  // Monaco compilation errors marker parser
  const parseAndHighlightError = (output: string) => {
    if (!editorRef.current) return;
    const model = editorRef.current.getModel();
    if (!model) return;

    // Reset markers
    const monaco = (window as any).monaco;
    if (!monaco) return;
    monaco.editor.setModelMarkers(model, "compiler", []);

    let errorLine = -1;
    let errorColumn = 1;
    let errorMessage = "";

    // 1. GCC C++ style match (main.cpp:line:col: error: msg)
    const cppMatch = output.match(/(?:main|source)\.cpp:(\d+):(\d+):(?:\s+error:\s+)?(.+)/i);
    // 2. Python style match (File "main.py", line line_num)
    const pythonMatch = output.match(/File\s+"(?:main|source)\.py",\s+line\s+(\d+)(?:\s+(.+))?/i);
    // 3. NodeJS style match (main.js:line)
    const jsMatch = output.match(/(?:main|source)\.js:(\d+)(?::(\d+))?/i) || output.match(/SyntaxError:\s+(.+)\s+at\s+.*:(\d+):(\d+)/i);
    // 4. Java style match (Main.java:line: error: msg)
    const javaMatch = output.match(/(?:Main|source)\.java:(\d+):(?:\s+error:\s+)?(.+)/i);

    if (cppMatch) {
      errorLine = parseInt(cppMatch[1], 10);
      errorColumn = parseInt(cppMatch[2], 10);
      errorMessage = cppMatch[3]?.trim() || "C++ Compilation Error";
    } else if (pythonMatch) {
      errorLine = parseInt(pythonMatch[1], 10);
      errorMessage = pythonMatch[2]?.trim() || "Python Execution Error";
      const lines = output.split("\n");
      const fileLineIdx = lines.findIndex(l => l.includes(`line ${errorLine}`));
      if (fileLineIdx !== -1 && fileLineIdx + 2 < lines.length) {
        const caretLine = lines[fileLineIdx + 2];
        const caretCol = caretLine.indexOf("^");
        if (caretCol !== -1) {
          errorColumn = caretCol + 1;
        }
      }
    } else if (jsMatch) {
      const lines = output.split("\n");
      // Find the first line containing 'Error' or 'SyntaxError'
      errorMessage = lines.find(l => l.includes("Error") || l.includes("SyntaxError")) || "JavaScript Execution/Syntax Error";
      
      const caretIdx = lines.findIndex(l => l.trim() === "^");
      if (caretIdx !== -1) {
        errorColumn = lines[caretIdx].indexOf("^") + 1;
      }
      
      // Extract line and column numbers using regex
      const lineMatch = output.match(/:(\d+):(\d+)/) || output.match(/:(\d+)/);
      if (lineMatch) {
        errorLine = parseInt(lineMatch[1], 10);
        if (lineMatch[2]) errorColumn = parseInt(lineMatch[2], 10);
      }
    } else if (javaMatch) {
      errorLine = parseInt(javaMatch[1], 10);
      errorMessage = javaMatch[2]?.trim() || "Java Compilation Error";
    }

    if (errorLine !== -1) {
      // Paint the model markers onto the line
      monaco.editor.setModelMarkers(model, "compiler", [
        {
          startLineNumber: errorLine,
          startColumn: errorColumn,
          endLineNumber: errorLine,
          endColumn: errorColumn + 12,
          message: errorMessage,
          severity: monaco.MarkerSeverity.Error,
        }
      ]);
      toast(`Compiler flagged mistake on Line ${errorLine}!`, "error");
    }
  };

  // Custom premium Monaco editor dark theme configurations
  const handleEditorDidMount = (editor: any, monaco: Monaco) => {
    editorRef.current = editor;
    (window as any).monaco = monaco;

    monaco.editor.defineTheme("collab-simple-dark-theme", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "", background: "0A0A0A" },
        { token: "comment", foreground: "6A737D", fontStyle: "italic" },
        { token: "keyword", foreground: "FF5722", fontStyle: "bold" },
        { token: "string", foreground: "9ECE6A" },
        { token: "number", foreground: "E0AF68" },
      ],
      colors: {
        "editor.background": "#0A0A0A",
        "editor.lineHighlightBackground": "#18181B",
        "editorCursor.foreground": "#FF5722",
        "editorLineNumber.foreground": "#52525B",
        "editorLineNumber.activeForeground": "#FF5722",
        "editor.selectionBackground": "#FF572230",
      },
    });

    monaco.editor.setTheme("collab-simple-dark-theme");

    // Bind to Yjs if doc & provider are synced
    if (docRef.current && providerRef.current && providerRef.current.synced) {
      bindEditor(editor, docRef.current, providerRef.current);
    }

    // Set editor focus and track user typing state inside awareness
    editor.onDidFocusEditorText(() => {
      if (providerRef.current) {
        providerRef.current.awareness.setLocalStateField("user", {
          name: user?.username || "Anonymous",
          initials: user?.initials || "AN",
          color: getRandomHexColor(user?.username || "Anonymous"),
          status: "editing",
        });
      }
    });

    editor.onDidBlurEditorText(() => {
      if (providerRef.current) {
        providerRef.current.awareness.setLocalStateField("user", {
          name: user?.username || "Anonymous",
          initials: user?.initials || "AN",
          color: getRandomHexColor(user?.username || "Anonymous"),
          status: "idle",
        });
      }
    });
  };

  // Compile code using Gemini API
  const handleRunCode = async () => {
    if (isRunning) return;
    if (!editorRef.current) {
      toast("Editor is still initializing...", "error");
      return;
    }
    
    const code = editorRef.current.getValue();
    if (!code.trim()) {
      toast("Code editor is empty. Write some code first!", "error");
      return;
    }

    if (docRef.current) {
      const yMap = docRef.current.getMap("shared-metadata");
      docRef.current.transact(() => {
        yMap.set("isRunning", true);
        yMap.set("isTesting", false);
        yMap.set("activeConsoleTab", "console");
        yMap.set("terminalOutput", `\n[Compiler] Spawning dynamic runtime sandboxes via Gemini AI...\n`);
        yMap.set("executionTime", "0.00s");
      });
    } else {
      setIsRunning(true);
      setActiveConsoleTab("console");
      setTerminalOutput((prev) => prev + `\n[Compiler] Spawning dynamic runtime sandboxes via Gemini AI...\n`);
      setExecutionTime("0.00s");
    }
    
    let timerVal = 0.0;
    const interval = setInterval(() => {
      timerVal += 0.08;
      const tStr = timerVal.toFixed(2) + "s";
      if (docRef.current) {
        docRef.current.getMap("shared-metadata").set("executionTime", tStr);
      } else {
        setExecutionTime(tStr);
      }
    }, 80);

    try {
      const response = await fetch("/api/compile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          language,
        }),
      });

      const data = await response.json();
      clearInterval(interval);

      if (docRef.current) {
        const yMap = docRef.current.getMap("shared-metadata");
        docRef.current.transact(() => {
          yMap.set("isRunning", false);
          yMap.set("terminalOutput", (yMap.get("terminalOutput") || "") + (data.output || "") + "\n");
        });
      } else {
        setIsRunning(false);
        setTerminalOutput((prev) => prev + (data.output || "") + "\n");
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to execute code.");
      }

      // Parse compile output to draw squigglies in Monaco
      if (data.output) {
        parseAndHighlightError(data.output);
      }
      
      toast("Code run completed via Gemini compiler!", "success");

    } catch (err: any) {
      clearInterval(interval);
      if (docRef.current) {
        const yMap = docRef.current.getMap("shared-metadata");
        docRef.current.transact(() => {
          yMap.set("isRunning", false);
          yMap.set("terminalOutput", (yMap.get("terminalOutput") || "") + `\n[Execution Error] ${err.message || "Something went wrong."}\n`);
        });
      } else {
        setIsRunning(false);
        setTerminalOutput((prev) => prev + `\n[Execution Error] ${err.message || "Something went wrong."}\n`);
      }
      toast(err.message || "Compilation failed.", "error");
    }
  };

  const handleRunAllTests = async () => {
    if (isTesting) return;
    if (!editorRef.current) {
      toast("Editor is still initializing...", "error");
      return;
    }

    const code = editorRef.current.getValue();
    if (!code.trim()) {
      toast("Code editor is empty. Write some code first!", "error");
      return;
    }

    if (docRef.current) {
      const yMap = docRef.current.getMap("shared-metadata");
      docRef.current.transact(() => {
        yMap.set("isTesting", true);
        yMap.set("isRunning", false);
        yMap.set("activeConsoleTab", "results");
        yMap.set("testResults", null);
        yMap.set("activeResultIdx", 0);
        yMap.set("executionTime", "0.00s");
      });
    } else {
      setIsTesting(true);
      setActiveConsoleTab("results");
      setTestResults(null);
      setActiveResultIdx(0);
      setExecutionTime("0.00s");
    }
    
    let timerVal = 0.0;
    const interval = setInterval(() => {
      timerVal += 0.08;
      const tStr = timerVal.toFixed(2) + "s";
      if (docRef.current) {
        docRef.current.getMap("shared-metadata").set("executionTime", tStr);
      } else {
        setExecutionTime(tStr);
      }
    }, 80);

    try {
      const response = await fetch("/api/compile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          code,
          language,
          testCases
        }),
      });

      const data = await response.json();
      clearInterval(interval);

      if (docRef.current) {
        const yMap = docRef.current.getMap("shared-metadata");
        docRef.current.transact(() => {
          yMap.set("isTesting", false);
          if (data.results) {
            yMap.set("testResults", JSON.stringify(data.results));
          } else if (data.output) {
            yMap.set("testResults", JSON.stringify([{
              id: testCases[0]?.id || "1",
              status: "Runtime Error",
              stdout: data.output,
              stderr: "Compiler/runtime errors occurred.",
              actualOutput: data.output,
              expectedOutput: testCases[0]?.expectedOutput || ""
            }]));
          }
        });
      } else {
        setIsTesting(false);
        if (data.results) {
          setTestResults(data.results);
        } else if (data.output) {
          setTestResults([{
            id: testCases[0]?.id || "1",
            status: "Runtime Error",
            stdout: data.output,
            stderr: "Compiler/runtime errors occurred.",
            actualOutput: data.output,
            expectedOutput: testCases[0]?.expectedOutput || ""
          }]);
        }
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to execute test cases.");
      }

      const resultsToCheck = data.results || [];
      const allPassed = resultsToCheck.length > 0 && resultsToCheck.every((r: any) => r.status === "Accepted");
      if (allPassed) {
        toast("Accepted! All test cases passed! ✅", "success");
      } else {
        toast("Wrong Answer or Runtime Error in test cases. ❌", "error");
      }

    } catch (err: any) {
      clearInterval(interval);
      if (docRef.current) {
        const yMap = docRef.current.getMap("shared-metadata");
        docRef.current.transact(() => {
          yMap.set("isTesting", false);
        });
      } else {
        setIsTesting(false);
      }
      toast(err.message || "Test execution failed.", "error");
    }
  };

  // Trigger serverless database invite logging
  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      toast("Please provide an email address.", "error");
      return;
    }

    setInviting(true);
    setGeneratedInviteCode(null);

    try {
      const response = await fetch("/api/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId,
          roomName: roomTitle,
          invitedEmail: inviteEmail.trim(),
          invitedBy: user?.email || "anonymous-host@example.com",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to log invite.");
      }

      toast(`Invitation logged for ${inviteEmail}!`, "success");
      setGeneratedInviteCode(data.invitation.code);
      setInviteEmail("");
    } catch (err: any) {
      toast(err.message || "Error logging invite.", "error");
    } finally {
      setInviting(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}?name=${encodeURIComponent(roomTitle)}`);
    setCopiedLink(true);
    toast("Direct workspace connection link copied!", "success");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 border-4 border-brand-orange border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-500 font-semibold text-xs tracking-wider uppercase">Loading Simple IDE...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#0A0A0A] text-zinc-150 overflow-hidden select-none relative">
      
      {/* Simplified, Modern Premium Dark Header */}
      <header className="relative z-10 w-full px-6 py-3.5 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md shrink-0 shadow-xs">
        
        {/* Left header group */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center justify-center h-8.5 w-8.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 hover:text-white shadow-xs transition-all duration-200" title="Back to Dashboard">
            <ArrowLeft className="h-4.5 w-4.5 text-zinc-400" />
          </Link>
          <div className="h-4 w-[1px] bg-zinc-800" />
          <div className="flex flex-col text-left">
            <h1 className="text-sm font-extrabold text-zinc-100 leading-none">
              {roomTitle}
            </h1>
            <span className="text-[9px] font-bold text-zinc-500 mt-1.5 font-mono">ROOM CODE: {roomId}</span>
          </div>
        </div>

        {/* Center Language select widget */}
        <div className="hidden sm:flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-lg p-1.5 shadow-xs">
          <span className="text-[10px] text-zinc-400 font-bold px-2 uppercase tracking-wide">Language:</span>
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 text-xs rounded-md px-3 py-1 font-bold text-zinc-200 focus:outline-none focus:ring-1 focus:ring-brand-orange cursor-pointer hover:bg-zinc-900 shadow-xs"
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
            <option value="cpp">C++</option>
            <option value="java">Java</option>
          </select>
        </div>

        {/* Right Action buttons */}
        <div className="flex items-center gap-3">
          {/* Collapsible Version History button */}
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 font-bold text-xs bg-zinc-900 text-zinc-300 border border-zinc-850 hover:bg-zinc-800 shadow-xs cursor-pointer"
            onClick={() => setShowHistorySidebar(!showHistorySidebar)}
          >
            <History className="h-3.5 w-3.5 text-zinc-400" /> History
          </Button>

          {/* Glowing Invite button */}
          <Button
            variant="primary"
            size="sm"
            className="gap-1.5 font-bold text-xs bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer animate-none"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlus className="h-3.5 w-3.5" /> Invite Team
          </Button>

          <div className="h-4 w-[1px] bg-zinc-800" />

          {/* Connected User Profile initials */}
          <div className="flex items-center gap-2">
            <Avatar initials={user.initials} size="sm" borderColor="border-brand-orange" />
          </div>
        </div>

      </header>

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden shrink-0">
        
        {/* Retractable Narrow Presence sidebar */}
        <aside className={`border-r border-zinc-800 bg-zinc-950 flex flex-col items-center py-4 space-y-4 shrink-0 transition-all duration-300 ${showSidebar ? "w-16" : "w-0 overflow-hidden opacity-0"}`}>
          <button
            onClick={() => setShowSidebar(false)}
            className="p-1 rounded hover:bg-zinc-800 border border-zinc-800 cursor-pointer bg-zinc-900 text-zinc-400 hover:text-zinc-200 shadow-xs"
            title="Collapse panel"
          >
            <Minimize2 className="h-3 w-3 text-zinc-400" />
          </button>
          
          <div className="h-[1px] w-8 bg-zinc-800" />
          
          {/* Vertical scrollbar-free participant stack */}
          <div className="flex-1 flex flex-col gap-3 overflow-y-auto w-full items-center scrollbar-none">
            {/* Host initials avatar */}
            <div className="relative group cursor-help">
              <Avatar initials={user.initials} size="sm" borderColor="border-brand-orange" />
              <span className="absolute left-16 top-1 bg-zinc-950 border border-zinc-800 px-2 py-0.5 rounded text-[9px] font-bold text-white shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                You ({user.username})
              </span>
            </div>

            {/* Remote participants initials stack */}
            {participants.map((p) => (
              <div key={p.name} className="relative group cursor-help">
                <Avatar initials={p.initials} size="sm" borderColor={p.color} />
                <span className={`absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#0A0A0A] ${p.status === "editing" ? "bg-brand-orange animate-pulse" : "bg-zinc-650"}`} />
                <span className="absolute left-16 top-1 bg-zinc-950 border border-zinc-800 px-2 py-0.5 rounded text-[9px] font-bold text-white shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap">
                  {p.name} ({p.status})
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-md bg-zinc-900 p-2 border border-zinc-800 flex items-center justify-center h-8 w-8 cursor-help shadow-xs" title="Active Connection Sync Server">
            <span className="h-2 w-2 rounded-full bg-green-500 animate-ping" />
          </div>
        </aside>

        {/* Sidebar expansion trigger button */}
        {!showSidebar && (
          <div className="w-8 border-r border-zinc-800 bg-zinc-950 flex flex-col items-center py-4 shrink-0">
            <button
              onClick={() => setShowSidebar(true)}
              className="p-1 rounded hover:bg-zinc-800 border border-zinc-800 cursor-pointer bg-zinc-900 text-zinc-400 hover:text-zinc-200 shadow-xs"
              title="Expand panel"
            >
              <Maximize2 className="h-3 w-3 text-zinc-400" />
            </button>
          </div>
        )}

        {/* Master Center + Bottom Right layout */}
        <main className="flex-1 flex flex-col md:flex-row overflow-hidden min-w-0 relative bg-[#0A0A0A]">
          
          {/* Main IDE Monaco Panel */}
          <div className="flex-1 flex flex-col min-h-0 md:min-h-full border-r border-zinc-800 bg-[#0A0A0A] relative min-w-0">
            {/* Tab file tag bar */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-850 bg-zinc-950 shrink-0">
              <div className="text-[10px] font-bold text-zinc-400 font-mono tracking-wider flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-brand-orange animate-pulse" /> main.{language === "python" ? "py" : language === "cpp" ? "cpp" : language === "java" ? "java" : "js"}
              </div>
            </div>

            {/* Monaco Component wrapped in beautifully sized container */}
            <div className="flex-1 relative min-h-0 bg-[#0A0A0A]">
              <Editor
                height="100%"
                language={language}
                onMount={handleEditorDidMount}
                loading={
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0A0A0A] text-zinc-500 gap-3">
                    <div className="h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                    <p className="text-[10px] font-bold tracking-widest uppercase">Opening Canvas...</p>
                  </div>
                }
                options={{
                  theme: "collab-simple-dark-theme",
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: "on",
                  roundedSelection: true,
                  scrollBeyondLastLine: false,
                  readOnly: false,
                  automaticLayout: true,
                  cursorBlinking: "smooth",
                  cursorSmoothCaretAnimation: "on",
                  padding: { top: 12, bottom: 12 },
                  wordWrap: "on",
                }}
              />
            </div>
          </div>

          {/* Vertical Resizer Bar */}
          <div
            className="hidden md:flex w-[3px] hover:w-1.5 hover:bg-brand-orange/80 cursor-col-resize transition-all duration-150 items-center justify-center shrink-0 border-l border-zinc-800"
            onMouseDown={handleMouseDown}
            title="Drag to resize panel"
          >
            <div className="h-8 w-[1px] bg-zinc-850" />
          </div>

          {/* Collapsible tabbed Console/Test Cases/Results Panel */}
          <div
            style={isMounted && window.innerWidth >= 768 ? { width: `${consoleWidth}px` } : {}}
            className="w-full md:w-auto border-t md:border-t-0 md:border-l border-zinc-800 bg-zinc-950 flex flex-col shrink-0"
          >
            
            {/* Console Control Bar with Tabs */}
            <div className="bg-zinc-900 border-b border-zinc-800 flex items-center justify-between shrink-0 shadow-xs px-1">
              <div className="flex">
                <button
                  onClick={() => setActiveConsoleTab("console")}
                  className={`px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                    activeConsoleTab === "console"
                      ? "text-brand-orange border-brand-orange bg-zinc-950"
                      : "text-zinc-400 border-transparent hover:text-zinc-200 hover:bg-zinc-850"
                  }`}
                >
                  <TerminalIcon className="h-3.5 w-3.5" /> Stdout
                </button>
                <button
                  onClick={() => setActiveConsoleTab("testcases")}
                  className={`px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                    activeConsoleTab === "testcases"
                      ? "text-brand-orange border-brand-orange bg-zinc-950"
                      : "text-zinc-400 border-transparent hover:text-zinc-200 hover:bg-zinc-850"
                  }`}
                >
                  <Users className="h-3.5 w-3.5" /> Test Cases
                </button>
                <button
                  onClick={() => setActiveConsoleTab("results")}
                  className={`px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer border-b-2 flex items-center gap-1.5 ${
                    activeConsoleTab === "results"
                      ? "text-brand-orange border-brand-orange bg-zinc-950"
                      : "text-zinc-400 border-transparent hover:text-zinc-200 hover:bg-zinc-850"
                  }`}
                >
                  <Play className="h-3.5 w-3.5" /> Results
                </button>
              </div>

              {/* Action buttons inside Console Control Bar */}
              <div className="flex items-center gap-1.5 pr-2">
                {activeConsoleTab === "testcases" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="gap-1 h-7 font-bold text-[10px] px-2.5 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer transition-colors"
                    onClick={handleRunAllTests}
                    disabled={isTesting}
                  >
                    {isTesting ? "Running..." : "Run Tests"}
                  </Button>
                ) : activeConsoleTab === "results" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    className="gap-1 h-7 font-bold text-[10px] px-2.5 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer transition-colors"
                    onClick={handleRunAllTests}
                    disabled={isTesting}
                  >
                    {isTesting ? "Running..." : "Run Tests"}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    className="gap-1 h-7 font-bold text-[10px] px-2.5 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer transition-colors"
                    onClick={handleRunCode}
                    disabled={isRunning}
                  >
                    {isRunning ? "Running..." : "Run Code"}
                  </Button>
                )}
              </div>
            </div>

            {/* Tab contents */}
            {activeConsoleTab === "console" && (
              <div className="flex-1 flex flex-col min-h-0 bg-zinc-950">
                {/* Run timer */}
                <div className="px-4 py-1.5 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between text-[9px] text-zinc-400 font-mono font-semibold shrink-0">
                  <span className="flex items-center gap-1"><Clock className="h-2.5 w-2.5" /> Compiler Time:</span>
                  <span className="text-zinc-250 bg-zinc-950 border border-zinc-800 px-2 py-0.2 rounded shadow-xs">{executionTime}</span>
                </div>

                {/* Black Box Terminal console stdout output frame */}
                <div className="flex-1 p-4 font-mono text-[10px] md:text-xs text-zinc-350 bg-zinc-950 overflow-y-auto select-text text-left scrollbar-thin">
                  <pre className="whitespace-pre-wrap leading-relaxed">{terminalOutput}</pre>
                </div>
              </div>
            )}

            {activeConsoleTab === "testcases" && (
              <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 p-4 space-y-4 overflow-y-auto scrollbar-thin select-text text-left">
                {/* Horizontal scrollbar of Case Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none shrink-0">
                  {testCases.map((tc, idx) => (
                    <button
                      key={tc.id || idx}
                      onClick={() => setActiveTestCaseIdx(idx)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all border flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        activeTestCaseIdx === idx
                          ? "bg-brand-orange/15 border-brand-orange text-brand-orange"
                          : "bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      Case {idx + 1}
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTestCase(idx);
                        }}
                        className="text-zinc-500 hover:text-rose-450 font-bold transition-colors ml-1 p-0.5 text-[10px]"
                        title="Delete Case"
                      >
                        ✕
                      </span>
                    </button>
                  ))}
                  <button
                    onClick={handleAddTestCase}
                    className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-all cursor-pointer flex items-center justify-center shrink-0"
                    title="Add Test Case"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* TestCase Editor fields */}
                {testCases[activeTestCaseIdx] && (
                  <div className="flex-1 flex flex-col space-y-3.5 min-h-0">
                    <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                      <label className="text-[10px] font-extrabold uppercase text-zinc-400 tracking-wider">Testcase Input (stdin)</label>
                      <textarea
                        value={testCases[activeTestCaseIdx].input}
                        onChange={(e) => handleUpdateTestCase(activeTestCaseIdx, "input", e.target.value)}
                        placeholder="Provide standard inputs here..."
                        className="flex-1 min-h-[80px] bg-zinc-900/40 border border-zinc-800 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 rounded-lg text-zinc-200 text-xs p-3 font-mono resize-none focus:outline-none scrollbar-thin"
                      />
                    </div>

                    <div className="flex-1 flex flex-col space-y-1.5 min-h-0">
                      <label className="text-[10px] font-extrabold uppercase text-zinc-400 tracking-wider">Expected Outcome</label>
                      <textarea
                        value={testCases[activeTestCaseIdx].expectedOutput}
                        onChange={(e) => handleUpdateTestCase(activeTestCaseIdx, "expectedOutput", e.target.value)}
                        placeholder="Provide expected outputs here..."
                        className="flex-1 min-h-[80px] bg-zinc-900/40 border border-zinc-800 focus:border-brand-orange/60 focus:ring-1 focus:ring-brand-orange/60 rounded-lg text-zinc-200 text-xs p-3 font-mono resize-none focus:outline-none scrollbar-thin"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeConsoleTab === "results" && (
              <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 p-4 space-y-4 overflow-y-auto scrollbar-thin select-text text-left">
                {isTesting ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12">
                    <div className="h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
                    <p className="text-[10px] font-bold text-zinc-450 tracking-widest uppercase">Evaluating Test Cases...</p>
                  </div>
                ) : !testResults ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-2 py-12 text-center">
                    <Play className="h-8 w-8 text-zinc-700 animate-pulse-slow" />
                    <p className="text-xs font-semibold text-zinc-500">No test runs executed yet.</p>
                    <p className="text-[10px] text-zinc-600 max-w-[220px] leading-relaxed mt-1">Click 'Run Tests' to compile your editor code against all test cases.</p>
                  </div>
                ) : (
                  <div className="space-y-4 flex-1 flex flex-col min-h-0 animate-in fade-in duration-300">
                    {/* Glowing status banner */}
                    {(() => {
                      const allPassed = testResults.every(r => r.status === "Accepted");
                      return allPassed ? (
                        <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-lg text-left shadow-[0_0_15px_rgba(16,185,129,0.05)] flex items-center gap-3 shrink-0">
                          <div className="h-8 w-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-extrabold text-sm">✅</div>
                          <div>
                            <h4 className="text-xs font-extrabold text-emerald-400 leading-none">Accepted</h4>
                            <p className="text-[9px] text-emerald-500/70 font-bold mt-1.5">All test cases passed successfully!</p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-rose-950/20 border border-rose-500/20 rounded-lg text-left shadow-[0_0_15px_rgba(244,63,94,0.05)] flex items-center gap-3 shrink-0">
                          <div className="h-8 w-8 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400 font-extrabold text-sm">❌</div>
                          <div>
                            <h4 className="text-xs font-extrabold text-rose-400 leading-none">Wrong Answer</h4>
                            <p className="text-[9px] text-rose-500/70 font-bold mt-1.5">Some test cases did not pass verification.</p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Horizontal scrollbar of Result Case buttons */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none shrink-0">
                      {testResults.map((res, idx) => {
                        const isPassed = res.status === "Accepted";
                        return (
                          <button
                            key={res.id || idx}
                            onClick={() => setActiveResultIdx(idx)}
                            className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all border flex items-center gap-2 shrink-0 cursor-pointer ${
                              activeResultIdx === idx
                                ? isPassed
                                  ? "bg-emerald-950/20 border-emerald-500/40 text-emerald-400"
                                  : "bg-rose-950/20 border-rose-500/40 text-rose-400"
                                : "bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200"
                            }`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${isPassed ? "bg-emerald-400" : "bg-rose-450 animate-pulse"}`} />
                            Case {idx + 1}
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Result Details */}
                    {testResults[activeResultIdx] && (
                      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 scrollbar-thin min-h-0">
                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold uppercase text-zinc-400 tracking-wider">Testcase Input</span>
                          <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg font-mono text-[10px] text-zinc-300 whitespace-pre-wrap select-all select-text">{testResults[activeResultIdx].input || "[No Input]"}</div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold uppercase text-zinc-400 tracking-wider">Expected Outcome</span>
                          <div className="p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg font-mono text-[10px] text-zinc-300 whitespace-pre-wrap select-all select-text">{testResults[activeResultIdx].expectedOutput || "[No Output]"}</div>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] font-extrabold uppercase text-zinc-400 tracking-wider">Actual Output</span>
                          <div className={`p-2.5 bg-zinc-900 border border-zinc-850 rounded-lg font-mono text-[10px] whitespace-pre-wrap select-all select-text ${testResults[activeResultIdx].status === "Accepted" ? "text-emerald-400 font-bold" : "text-rose-400 font-semibold"}`}>{testResults[activeResultIdx].actualOutput || testResults[activeResultIdx].stdout || "[No Output]"}</div>
                        </div>

                        {testResults[activeResultIdx].stdout && testResults[activeResultIdx].stdout !== testResults[activeResultIdx].actualOutput && (
                          <div className="space-y-1">
                            <span className="text-[9px] font-extrabold uppercase text-zinc-400 tracking-wider">Console Logs (stdout)</span>
                            <pre className="p-2.5 bg-zinc-950 border border-zinc-900 rounded-lg font-mono text-[9px] text-zinc-400 overflow-x-auto whitespace-pre-wrap">{testResults[activeResultIdx].stdout}</pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            
          </div>

          {/* Collapsible right sidebar for Google Docs Version History */}
          <aside className={`border-l border-zinc-800 bg-zinc-950 flex flex-col shrink-0 transition-all duration-300 ${showHistorySidebar ? "w-80 border-t md:border-t-0" : "w-0 overflow-hidden opacity-0"}`}>
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-zinc-150 flex items-center gap-1.5">
                <History className="h-4 w-4 text-brand-orange" /> Version History
              </span>
              <button
                onClick={() => setShowHistorySidebar(false)}
                className="p-1 rounded hover:bg-zinc-800 border border-zinc-850 cursor-pointer bg-zinc-900 text-zinc-400 hover:text-zinc-200 shadow-xs"
                title="Collapse history"
              >
                <Minimize2 className="h-3 w-3 text-zinc-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin select-text">
              {versions.length === 0 ? (
                <div className="text-center py-8 text-zinc-500 text-xs font-semibold">
                  No snapshots committed yet. Start typing to auto-save revisions.
                </div>
              ) : (
                [...versions].reverse().map((v, idx) => (
                  <div
                    key={v.id || idx}
                    className="p-3 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/70 hover:border-zinc-700/60 transition-all duration-200 relative group flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <Avatar initials={v.authorInitials || v.author?.substring(0, 2).toUpperCase()} size="sm" borderColor="border-brand-orange" />
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold text-zinc-200 truncate max-w-[150px]">{v.author}</span>
                        <span className="text-[9px] text-zinc-500 font-semibold">{new Date(v.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(v.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="text-[10px] bg-zinc-950 border border-zinc-850 px-2 py-1 rounded text-zinc-400 font-mono self-start">
                      {v.changeSummary}
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <button
                        className="px-2 py-1 text-[10px] h-6 font-bold flex items-center justify-center gap-1 cursor-pointer bg-zinc-900 text-zinc-350 border border-zinc-800 rounded-md hover:bg-zinc-800 w-full shadow-xs transition-colors"
                        onClick={() => setPreviewVersion(v)}
                      >
                        Preview
                      </button>
                      <button
                        className="px-2 py-1 text-[10px] h-6 font-bold flex items-center justify-center gap-1 cursor-pointer bg-brand-orange text-white rounded-md hover:bg-brand-orange/95 w-full shadow-xs transition-colors"
                        onClick={() => handleRestoreVersion(v)}
                      >
                        <RotateCcw className="h-2.5 w-2.5" /> Restore
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>

        </main>

      </div>

      {/* DYNAMIC EMAIL OR UNIQUE CODE INVITATIONS DIALOG PORTAL */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent onClose={() => setInviteOpen(false)} className="max-w-md w-full bg-zinc-950 border border-zinc-800 text-zinc-200">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-100 font-extrabold text-md">
              <UserPlus className="h-5 w-5 text-brand-orange" /> Invite Team Members
            </DialogTitle>
            <DialogDescription className="text-zinc-400 font-medium">
              Share unique codes or connect database users via direct email invitation logs.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="email">
            <TabsList className="grid grid-cols-2 bg-zinc-900 border border-zinc-800 p-1">
              <TabsTrigger value="email" className="data-[state=active]:bg-zinc-850 data-[state=active]:text-white text-zinc-400">Invite by Email</TabsTrigger>
              <TabsTrigger value="code" className="data-[state=active]:bg-zinc-850 data-[state=active]:text-white text-zinc-400">Invitation Code</TabsTrigger>
            </TabsList>

            {/* Tab 1: Invite via Email (MongoDB backed) */}
            <TabsContent value="email" className="space-y-4 pt-2">
              <form onSubmit={handleInviteSubmit} className="space-y-3">
                <div className="space-y-1 text-left">
                  <label className="text-xs font-semibold text-zinc-400">Invitee Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                    <Input
                      type="email"
                      placeholder="teammate@company.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="pl-10 border-zinc-800 bg-zinc-900/60 text-zinc-200 focus-visible:ring-brand-orange focus:border-brand-orange"
                      disabled={inviting}
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full font-bold tracking-wide mt-2 bg-brand-orange text-white hover:bg-brand-orange/95 border-none shadow-xs cursor-pointer animate-none" disabled={inviting}>
                  {inviting ? "Queuing Invitation..." : "Send Email Invitation"}
                </Button>
              </form>

              {/* Display Generated Invitation Joining Code if available */}
              {generatedInviteCode && (
                <div className="p-3.5 rounded-lg border border-brand-orange/30 bg-zinc-900/50 text-left space-y-2 mt-4 animate-in fade-in slide-in-from-top-2 duration-300 shadow-xs">
                  <p className="text-[10px] font-bold text-brand-orange uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" /> Database invite logged successfully
                  </p>
                  <p className="text-xs text-zinc-400 leading-normal font-semibold">
                    Teammate invited! Tell them to sign in and enter the following joining code on their dashboard:
                  </p>
                  <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 p-2.5 rounded-lg font-mono text-zinc-100 text-sm font-extrabold shadow-inner">
                    <span>{generatedInviteCode}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(generatedInviteCode);
                        toast("Joining code copied!", "success");
                      }}
                      className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Copy Code"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Tab 2: Unique Joining Code / URL */}
            <TabsContent value="code" className="space-y-4 pt-2 text-left">
              <div className="space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-zinc-400">Unique Room Code (UUID)</p>
                  <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg font-mono text-zinc-200 text-xs font-semibold shadow-inner">
                    <span>{roomId}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(roomId);
                        toast("Room code copied!", "success");
                      }}
                      className="text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
                      title="Copy Code"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <p className="text-xs font-semibold text-zinc-400">Direct Collaboration Link</p>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={`${typeof window !== "undefined" ? window.location.origin : ""}/room/${roomId}?name=${encodeURIComponent(roomTitle)}`}
                      className="font-mono text-[10px] text-zinc-300 bg-zinc-900/60 border-zinc-800 h-10 select-all shadow-xs"
                    />
                    <Button variant="secondary" onClick={handleCopyLink} className="shrink-0 h-10 px-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-850">
                      {copiedLink ? <Check className="h-4 w-4 text-brand-orange" /> : <Share2 className="h-4 w-4 text-zinc-400" />}
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 bg-zinc-900 border border-zinc-800 p-2 rounded-lg font-semibold mt-4 shadow-xs">
                <Hash className="h-3.5 w-3.5 text-zinc-500" /> Share code or direct links to join synchronously instantly.
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* Google Docs Version History Preview Dialog */}
      <Dialog open={!!previewVersion} onOpenChange={(open) => !open && setPreviewVersion(null)}>
        <DialogContent onClose={() => setPreviewVersion(null)} className="max-w-3xl w-full bg-zinc-950 border border-zinc-800 text-zinc-200 flex flex-col h-[500px]">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2 text-zinc-100 font-extrabold text-md">
              <History className="h-5 w-5 text-brand-orange" /> Previewing Revision Snapshot
            </DialogTitle>
            <DialogDescription className="text-zinc-400 font-medium">
              Saved by <strong className="text-zinc-200">{previewVersion?.author}</strong> on {previewVersion && new Date(previewVersion.timestamp).toLocaleString()} ({previewVersion?.changeSummary})
            </DialogDescription>
          </DialogHeader>

          {/* Read only Monaco editor container */}
          <div className="flex-1 border border-zinc-800 rounded-lg overflow-hidden relative min-h-0 bg-[#0A0A0A]">
            {previewVersion && (
              <Editor
                height="100%"
                language={language}
                value={previewVersion.code}
                options={{
                  theme: "collab-simple-dark-theme",
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineNumbers: "on",
                  roundedSelection: true,
                  readOnly: true,
                  automaticLayout: true,
                  padding: { top: 10, bottom: 10 },
                  wordWrap: "on",
                }}
              />
            )}
          </div>

          <div className="flex justify-end gap-3 shrink-0 pt-3 border-t border-zinc-850">
            <Button
              variant="secondary"
              className="bg-zinc-900 text-zinc-300 border border-zinc-800 font-semibold text-xs h-9 px-4 cursor-pointer hover:bg-zinc-800"
              onClick={() => setPreviewVersion(null)}
            >
              Close Preview
            </Button>
            <Button
              variant="primary"
              className="bg-brand-orange text-white font-bold text-xs h-9 px-4 cursor-pointer hover:bg-brand-orange/95 flex items-center gap-1.5 border-none shadow-xs"
              onClick={() => {
                handleRestoreVersion(previewVersion);
                setPreviewVersion(null);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restore This Version
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}

export default function RoomPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <RoomContent />
    </Suspense>
  );
}
