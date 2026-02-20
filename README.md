# 🧠 ZENQuiz

**ZENQuiz** is a real-time offline LAN-based quiz platform built with
Electron, Express, and Socket.IO.

It allows hosts to conduct live quiz competitions seamlessly without
internet connectivity.

------------------------------------------------------------------------

## 🚀 Features

-   ⚡ Real-time quiz sessions (Socket.IO)
-   🌐 Fully offline (LAN-based)
-   🖥 Desktop Host Application (Electron)
-   📱 Mobile participants join via browser
-   🗄 Local SQLite database
-   🎯 Live leaderboard
-   🔐 Game PIN system
-   🧩 Quiz builder with persistent storage

------------------------------------------------------------------------

## 🏗 Architecture

### Host

-   Electron Desktop App
-   Embedded Node.js + Express server
-   Socket.IO for real-time communication
-   SQLite for local storage

### Participants

-   Web browser (mobile/desktop)
-   Connect via local IP + Game PIN

### Connectivity

-   WiFi Router / Hotspot
-   No internet required

------------------------------------------------------------------------

## 📂 Project Structure

    electron/   → Electron main process  
    server/     → Express + Socket.IO backend  
    client/     → Participant web app (Vite + React)  
    host-ui/    → Host UI (Vite + React inside Electron)  

------------------------------------------------------------------------

## 🛠 Development Setup

### 1️⃣ Install dependencies

``` bash
npm install
cd client && npm install
cd ../host-ui && npm install
```

### 2️⃣ Run in development

``` bash
npm run dev
npm run dev:client
npm run dev:host
npm run electron
```

------------------------------------------------------------------------

## 📦 Build Production EXE

``` bash
npm run build:exe
```

Output folder:

    release/

------------------------------------------------------------------------

## 🎯 Event Day Workflow

1.  Open ZENQuiz Desktop App
2.  Enable hotspot/router
3.  Select quiz
4.  Start session
5.  Share IP + Game PIN
6.  Participants join via browser
7.  Live quiz begins

------------------------------------------------------------------------

## 🔧 Tech Stack

-   Electron
-   Express.js
-   Socket.IO
-   SQLite / sql.js
-   React
-   Vite

------------------------------------------------------------------------

## Topics

Electron • React • Node.js • Socket.IO • Offline LAN Quiz • Desktop App • Real-Time WebSocket
