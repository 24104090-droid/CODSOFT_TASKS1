# ⚡ EquipAI Rentals — AI-Powered Equipment Rental Platform

A full-stack, AI-powered equipment rental and booking web application built with **React (Vite) + Flask + SQLite + Rule-based NLP Engine**.

---

## 🚀 Quick Start (1-Minute Setup)

### 1. Activate Environment & Install Dependencies
Open PowerShell or Terminal in the project root (`equipment_rental_ai`):

```powershell
# Activate existing virtual environment
.\venv\Scripts\activate

# Install requirements
pip install -r requirements.txt
```

### 2. Start the Server
```powershell
python app.py
```
Open **[http://127.0.0.1:5000](http://127.0.0.1:5000)** in your browser!

> 💡 The Flask server automatically serves the compiled modern **React frontend** as well as all REST API endpoints.

---

## 🛠️ Optional: Running React Frontend in Vite Dev Mode
If you wish to develop or modify the React frontend with live hot-reloading:

```powershell
cd frontend
npm install
npm run dev
```
Vite runs on **[http://localhost:3000](http://localhost:3000)** and automatically proxies `/api` requests to Flask on port 5000.

To build the React production bundle for Flask:
```powershell
npm run build
```

---

## 🌟 Key Features

### 1. 🤖 AI Chatbot with Rule-Based NLP & Q&A
- **Q&A and Policy Answers:** Answers direct questions regarding security deposits, required documents, delivery & pickup, cancellation, damage policy, payments, and booking guides in English and Tanglish.
- **Item-Specific Inquiries:** Ask *"MacBook Air M2 rate evlo?"* or *"Sony PS5 specs enna?"* — returns exact pricing, specs, rating, stock status, and direct 1-click booking!
- **Smooth Booking Flow:** Seamlessly transitions from question answering to recommendation, date selection, contact details, and instant booking confirmation.
- **Voice / Speech Input:** Web Speech API microphone button for voice queries.

### 2. 🧠 Live NLP Intelligence Inspector
- Side drawer displaying:
  - **Detected Intent** & Confidence Percentage Meter (e.g. `ask_item` 90%, `ask_faq` 95%, `search_equipment` 85%)
  - **Extracted Entities** (Category, Brands, Dates, Duration, Budget, Contact Info, Use Cases, Question Flag)
  - **Intent Score Distribution**

### 3. 🛍️ Equipment Catalog
- Browse 40 items across 7 categories: Laptops, Smartphones, Headphones, Cameras, Gaming consoles, Projectors, and Audio/Mics.
- Real-time search by name, brand, spec, or tag (`#coding`, `#gaming`, `#vlogging`).
- Sort by Rating, Price (Low to High), or Price (High to Low).
- Direct *"Rent Now"* or *"Ask AI"* actions on every item.

### 4. 📋 5-Step Visual Booking Wizard
- Step 1: Equipment Selection
- Step 2: Date & Duration Picker with quick duration presets (1d, 3d, 5d, 7d, 14d)
- Step 3: Real-Time Availability & Live Pricing Check
- Step 4: Customer Details with validation (Indian 10-digit mobile & email)
- Step 5: Official Booking Voucher with Confetti Celebration

### 5. 🔍 Track & Cancel Booking
- Search any Booking Reference ID (e.g. `BK123456`).
- View status, duration, item name, and total.
- 1-Click Cancellation with instant refund processing.

### 6. 💡 Policies & Knowledge Base
- Searchable FAQs covering zero-deposit rules, accepted government IDs, delivery timelines, and damage waiver.

---

## 🧪 Running Automated Unit Tests

```powershell
.\venv\Scripts\python.exe equipment_rental_ai/tests/test_rental.py
```
All 9 unit tests test NLP intent classification, Tamil/Tanglish entities, FAQ questions, specific equipment inquiries, and atomic double-booking protection.
