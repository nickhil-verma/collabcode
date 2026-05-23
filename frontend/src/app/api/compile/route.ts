import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let code = "";
  let language = "";
  let testCases: any[] = [];
  let hasTestCases = false;

  try {
    const body = await request.json();
    code = body.code || "";
    language = body.language || "javascript";
    testCases = body.testCases || [];
    hasTestCases = testCases && testCases.length > 0;

    if (!code) {
      return NextResponse.json(
        { message: "No code provided for compilation." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || "";
    
    if (!apiKey) {
      const errMsg = "[Compiler Error] GEMINI_API_KEY is not configured in the environment. Please add it to your server configuration.";
      return NextResponse.json(
        hasTestCases
          ? {
              success: false,
              results: testCases.map(tc => ({
                id: tc.id,
                status: "Runtime Error",
                stdout: "",
                stderr: errMsg,
                actualOutput: "",
                expectedOutput: tc.expectedOutput
              })),
              output: errMsg
            }
          : { success: false, output: errMsg }
      );
    }

    const promptText = hasTestCases
      ? `You are a sandboxed code runner. Evaluate the provided program code in "${language}" against the given test cases.

Code:
${code}

Test Cases to evaluate:
${JSON.stringify(testCases, null, 2)}

For each test case:
1. Feed the "input" standard input (stdin) into the program.
2. Capture the actual stdout and stderr.
3. Compare the program's output with "expectedOutput".
4. Determine status: "Accepted" if it matches (ignoring trailing whitespace/newlines), "Wrong Answer" if it doesn't match, or "Runtime Error" if the code has a compilation/syntax/runtime error.

You must return a valid JSON array of objects, one for each test case, structured exactly as follows.
Return ONLY this raw JSON array. Do not include markdown code block syntax (like \`\`\`json or \`\`\`), greetings, intro, or preambles. Start the response with "[" and end with "]".

JSON Format:
[
  {
    "id": "test_case_id",
    "status": "Accepted" | "Wrong Answer" | "Runtime Error",
    "stdout": "raw stdout of the execution",
    "stderr": "compiler or runtime error message, if any",
    "actualOutput": "the computed output value",
    "expectedOutput": "expected output"
  }
]
`
      : `Execute the following program code written in "${language}" and return ONLY the terminal stdout/stderr output. Do not include any explanations, introduction, markdown blocks, formatting or conversational text. Return exactly what the console logs, prints, or standard streams would output.

Code:
${code}
`;

    // Call official Google Gemini API (gemini-2.5-flash)
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: promptText
            }]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 2048
          }
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error("❌ Gemini API request failed:", errText);
      const errMsg = `[Compiler Error] Gemini API request failed. Status: ${response.status}. Details: ${errText}`;
      return NextResponse.json(
        hasTestCases
          ? {
              success: false,
              results: testCases.map(tc => ({
                id: tc.id,
                status: "Runtime Error",
                stdout: "",
                stderr: errMsg,
                actualOutput: "",
                expectedOutput: tc.expectedOutput
              })),
              output: errMsg
            }
          : { success: false, output: errMsg }
      );
    }

    const data = await response.json();
    const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No output returned from execution engine.";

    if (hasTestCases) {
      try {
        const parsedResults = extractJsonArray(resultText, testCases);
        
        // Map the results back to original test cases to ensure perfect consistency
        const results = testCases.map((tc: any, index: number) => {
          // Find matching result by id, or fallback to the one at the current index
          const found = parsedResults.find((r: any) => r && String(r.id) === String(tc.id)) || parsedResults[index] || {};
          
          return {
            id: tc.id,
            status: found.status || "Wrong Answer",
            stdout: typeof found.stdout === 'string' ? found.stdout : (found.actualOutput || ""),
            stderr: found.stderr || "",
            actualOutput: typeof found.actualOutput === 'string' ? found.actualOutput : (found.stdout || ""),
            expectedOutput: tc.expectedOutput
          };
        });

        return NextResponse.json({
          success: true,
          results,
          isSimulated: false
        });
      } catch (parseErr) {
        console.error("Gemini failed to return valid JSON results for testcases:", resultText, parseErr);
        const errMsg = `[Compiler Error] Failed to parse compiler response: ${resultText}`;
        return NextResponse.json({
          success: false,
          results: testCases.map(tc => ({
            id: tc.id,
            status: "Runtime Error",
            stdout: "",
            stderr: errMsg,
            actualOutput: "",
            expectedOutput: tc.expectedOutput
          })),
          output: errMsg
        });
      }
    }

    const cleanOutput = cleanTerminalOutput(resultText);
    return NextResponse.json({
      success: true,
      output: cleanOutput,
      isSimulated: false
    });

  } catch (error: any) {
    console.error("❌ Compile API Route Error:", error);
    const errMsg = `[Compiler Error] Execution failed: ${error.message || error}`;
    return NextResponse.json(
      hasTestCases
        ? {
            success: false,
            results: testCases.map(tc => ({
              id: tc.id,
              status: "Runtime Error",
              stdout: "",
              stderr: errMsg,
              actualOutput: "",
              expectedOutput: tc.expectedOutput
            })),
            output: errMsg
          }
        : { success: false, output: errMsg }
    );
  }
}

// Resilient Regex-based JSON Array extractor helper to prevent compiler crashes on formatting quirks
function extractJsonArray(text: string, defaultTestCases: any[]): any[] {
  let cleanText = text.trim();
  
  // Try direct parsing first
  try {
    const parsed = JSON.parse(cleanText);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {}

  // Remove markdown wrapping if present
  if (cleanText.startsWith("```")) {
    cleanText = cleanText.replace(/^```(json)?/, "").replace(/```$/, "").trim();
  }

  try {
    const parsed = JSON.parse(cleanText);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {}

  // Search for the first '[' and last ']'
  const firstBrace = cleanText.indexOf("[");
  const lastBrace = cleanText.lastIndexOf("]");
  
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const jsonCandidate = cleanText.substring(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(jsonCandidate);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }

  // Search for curlies if array format is nested in an object results key
  const firstCurly = cleanText.indexOf("{");
  const lastCurly = cleanText.lastIndexOf("}");
  if (firstCurly !== -1 && lastCurly !== -1 && lastCurly > firstCurly) {
    const jsonCandidate = cleanText.substring(firstCurly, lastCurly + 1);
    try {
      const obj = JSON.parse(jsonCandidate);
      if (Array.isArray(obj)) return obj;
      if (obj.results && Array.isArray(obj.results)) return obj.results;
      if (obj.testCases && Array.isArray(obj.testCases)) return obj.testCases;
    } catch (e) {}
  }

  throw new Error("JSON structure extraction could not parse Gemini text response.");
}

function cleanTerminalOutput(text: string): string {
  let clean = text.trim();
  
  // Try to remove markdown code fence wrapping (e.g. ```text ... ``` or ```bash ... ```)
  const codeBlockRegex = /^```(?:[a-zA-Z0-9+#-]*\n)?([\s\S]*?)\n?```$/;
  const match = clean.match(codeBlockRegex);
  if (match) {
    clean = match[1];
  } else {
    // If it's not a perfect match at start/end, try replacing all starting and ending fences
    clean = clean.replace(/^```[a-zA-Z0-9+#-]*\n?/, "").replace(/```$/, "");
  }
  
  return clean.trim();
}

