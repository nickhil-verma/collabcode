# CollabCode 🚀

CollabCode is an end-to-end professional real-time collaborative coding workspace and IDE. It features real-time code synchronization, persistent user dashboards, code statistics (such as code line count, notebook tracking, and used languages visualization via responsive charts), collaborative room history, and advanced dynamic code compiling and test case evaluation powered by Google Gemini AI.

## Key Features 🌟

- **Real-Time Collaboration**: Collaborative room workspace powered by WebSockets for synchronized editing.
- **Dynamic Compilation Engine**: Seamless code compilation and execution directly powered by Google Gemini AI, offering support for multiple programming languages.
- **Test Case Runner**: Run and validate code against customized test cases.
- **Rich Dashboard**: Personal analytics including code metrics, languages distribution charts, and persistent collaborative room join histories.
- **Responsive Adjustable Layout**: Side-by-side IDE codespace layout with fully adjustable window sizing and custom scrolling streams.

---

## Repository Structure 📂

```text
├── backend/            # WebSocket synchronization server
├── frontend/           # Next.js collaborative application & compiler API
├── README.md           # Project documentation
└── .gitignore          # Git exclusion rules
```

---

## Getting Started 🛠️

### 1. Prerequisites
- **Node.js**: (v18.x or later recommended)
- **MongoDB**: For account credentials, room histories, and statistics.
- **Gemini API Key**: A valid Google Gemini AI API Key for compilation services.

### 2. Environment Configurations

#### Backend Environment Setup
Create a `.env` file in the `backend/` directory:
```env
PORT=8080
MONGODB_URI=your_mongodb_connection_string
```

#### Frontend Environment Setup
Create a `.env.local` file in the `frontend/` directory:
```env
MONGODB_URI=your_mongodb_connection_string
NEXTAUTH_SECRET=your_next_auth_secret
NEXT_PUBLIC_WS_SERVER_URL=ws://localhost:8080
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Running the Applications Locally

#### Start the Backend Server
```bash
cd backend
npm install
npm start
```

#### Start the Frontend Server
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to experience CollabCode.

---

## Architecture & Compilation 🧠

CollabCode implements clean, resilient sandboxed compiler simulation and execution routes through Google's official Gemini API. Test case runs execute the provided standard input and capture raw stdout/stderr streams, ensuring transparent and reliable compiler diagnostics directly in the browser's terminal without standard timeout and security risks.
