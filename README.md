# KindleWise - Amazon Bestseller Scraper & Dashboard

KindleWise is a full-stack solution for monitoring and analyzing Amazon Kindle Bestsellers. It consists of a high-performance Puppeteer-based scraping engine and a premium React-based dashboard for real-time data visualization.

## 🚀 Key Features

- **Automated Scraping**: Extracts Top 15 bestsellers from Amazon's Kindle Store (Paranormal Romance category).
- **Deep Data Extraction**: Captures Title, Author, Rating, Reviews, Description, Publisher, Publication Date, and Page Count.
- **Bot Evasion**: Implements advanced techniques including `x-forwarded-for` spoofing and regional cookie synchronization to bypass Amazon's robot checks.
- **Currency Localization**: Forces pricing display in **Rupees (INR)** on the international Amazon store.
- **Real-Time Sync**: Automatically synchronizes data between the backend scraper and the frontend dashboard.
- **Premium UI**: Modern, responsive dashboard with sticky navigation, "Last Synced" timestamps, and empty-state handling.

---

## 📂 Project Structure

- `/backend`: Node.js scraping engine using Puppeteer Stealth.
- `/frontend`: React + Vite dashboard for displaying scraped results.

---

## 🛠️ Setup and Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v16.x or higher)
- npm or yarn

### 1. Backend Setup (Scraper)
```bash
cd backend
npm install
```

### 2. Frontend Setup (Dashboard)
```bash
cd frontend
npm install
```

---

## 🏃 Running the Project

### Step 1: Start the Dashboard
In the `frontend` directory:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Step 2: Run the Scraper
In the `backend` directory:
```bash
node scraper.js
```
The scraper will launch a headless browser, extract the data, and automatically update the frontend's dataset.

---

## ⚙️ How it Works

1.  **Extraction**: The scraper visits the Kindle bestseller list and then proceeds to each individual book page for deep data extraction.
2.  **Date Correction**: The engine uses local date parsing to avoid UTC offsets, ensuring publication dates match exactly what's on the page.
3.  **Synchronization**: After every run, the script saves `dataset.csv` and `dataset.json` and automatically copies the CSV to the frontend's public directory.
4.  **Live Updates**: The frontend dashboard polls for updates every 2 minutes and includes a manual "Refresh Data" button for immediate syncing.

## ⚖️ License
This project is for educational purposes as part of a technical assignment.
