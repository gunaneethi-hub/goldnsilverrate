import express from "express";
import cors from "cors";
import fetch from "node-fetch";

const app = express();
app.use(cors());

const SHEET_ID = "1gITHxB7p7H_tC8aZqx8eEKpgIr3GjfJnLADw20-yDWM";
const REFRESH_INTERVAL = 10 * 60 * 1000; // 10 minutes

let cachedRates = [];
let lastUpdated = 0;

// ✅ Fetch data from Google Sheets
async function fetchFromGoogleSheet() {
  try {
    console.log("⏳ Fetching latest gold/silver rates...");
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&tq=select *`;
    const res = await fetch(url);
    const text = await res.text();

    const jsonMatch = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);/);
    if (!jsonMatch || !jsonMatch[1]) throw new Error("Invalid Google Sheet response format");
    const json = JSON.parse(jsonMatch[1]);

    // ✅ Add this line
    const rows = json.table.rows;

    const rates = rows
      .filter(r => r.c[0] && r.c[1]) // Ensure valid rows
      .map(r => ({
        date: r.c[0]?.v ?? "",
        city: r.c[1]?.v ?? "",
        gold24k: r.c[2]?.v ?? "",
        gold22k: r.c[3]?.v ?? "",
        gold18k: r.c[4]?.v ?? "",   // ✅ Now will load correctly
        silver: r.c[5]?.v ?? "",
        silverkg: r.c[6]?.v ?? ""
      }))
      .sort((a, b) => a.city.localeCompare(b.city));

    console.table(rates);
    console.log(`[${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}] ✅ Data refreshed.`);
    return rates;
  } catch (err) {
    console.error("❌ Error fetching Google Sheet:", err.message);
    return [];
  }
}

// 🧠 Cached fetch
async function getRates() {
  const now = Date.now();
  try {
    if (now - lastUpdated > REFRESH_INTERVAL || cachedRates.length === 0) {
      console.log("🔄 Refreshing cached data from Google Sheet...");
      const newRates = await fetchFromGoogleSheet();
      if (newRates.length > 0) {
        cachedRates = newRates;
        lastUpdated = now;
      }
    } else {
      console.log("✅ Using cached data (last updated:", new Date(lastUpdated).toLocaleTimeString(), ")");
    }
  } catch (error) {
    console.error("⚠️ Error while refreshing, serving cached:", error.message);
  }
  return cachedRates;
}

// 🌐 API Endpoint
app.get("/api/rates", async (req, res) => {
  const data = await getRates();
  res.json(data.length ? data : { error: "No data found" });
});

// 🩺 Status Endpoint
app.get("/api/status", (req, res) => {
  res.json({
    status: "ok",
    lastUpdated: new Date(lastUpdated).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    cached: cachedRates.length
  });
});

// 🕕 Morning auto-refresh (6 AM IST)
setInterval(async () => {
  const now = new Date();
  if (now.getHours() === 6 && now.getMinutes() === 0) {
    console.log("🌅 Morning refresh triggered (6 AM IST)");
    cachedRates = await fetchFromGoogleSheet();
    lastUpdated = Date.now();
  }
}, 60 * 1000);

// 🚀 Start server
const PORT = process.env.PORT || 5800;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});