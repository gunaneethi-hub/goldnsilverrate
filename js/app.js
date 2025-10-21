const API_URL = "http://localhost:5800/api/rates";
let previousRates = {};

// Fetch data and populate dropdown


async function fetchRates() {
  try {
    const response = await fetch(API_URL);
    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      console.warn("⚠️ No rates found");
      return;
    }

    const citySelect = document.getElementById("citySelect");
    citySelect.innerHTML = '<option value="">Select City</option>';

    // Populate dropdown from backend data
    data.forEach((row) => {
      if (row.city) {
        const option = document.createElement("option");
        option.value = row.city.toLowerCase();
        option.textContent = row.city;
        citySelect.appendChild(option);
      }
    });

    // Default to the first city
    updateRates(data[0]);
    updateCityHeader(data[0].city);
    updateLastUpdatedTime();

    // Handle city change
    citySelect.onchange = () => {
      const selectedCity = citySelect.value;
      const selectedData = data.find(
        (r) => r.city.toLowerCase() === selectedCity
      );

      if (selectedData) {
        updateRates(selectedData);
        updateCityHeader(selectedData.city);
        updateLastUpdatedTime();
      }
    };
  } catch (err) {
    console.error("❌ Error fetching rates:", err);
  }
}

// Format INR correctly
function formatINR(value) {
  if (!value) return "--";
  const cleanValue = value.toString().replace(/[₹,]/g, "").trim();
  const number = parseFloat(cleanValue);
  if (isNaN(number)) return "--";
  return "₹" + number.toLocaleString("en-IN");
}



// Update gold/silver cards
      function updateRates(rateData) {
      const gold24 = parseFloat(rateData.gold24k?.toString().replace(/[₹,]/g, "") || 0);
      const gold22 = parseFloat(rateData.gold22k?.toString().replace(/[₹,]/g, "") || 0);
      const gold18 = parseFloat(rateData.gold18k?.toString().replace(/[₹,]/g, "") || 0);
      const silver = parseFloat(rateData.silver?.toString().replace(/[₹,]/g, "") || 0);
      const silverKG = parseFloat(rateData.silverkg?.toString().replace(/[₹,]/g, "") || 0);

      // Gold Tab
      updateCard(".card24k", gold24, "gold24k");
      updateCard(".card22k", gold22, "gold22k");
      updateCard(".card18k", gold18, "gold18k");

      // Silver Tab
      updateCard(".cardSilverG", silver, "silverG");
      updateCard(".cardSilverKG", silverKG, "silverKG");
    }

// Update individual card
function updateCard(selector, newPrice, key) {
  const card = document.querySelector(selector);
  if (!card) return;

  const priceElement = card.querySelector(".price");
  const changeElement = card.querySelector(".change");

  const oldPrice = previousRates[key];
  previousRates[key] = newPrice;

  priceElement.textContent = formatINR(newPrice);

  // Change indicator with color
  if (oldPrice === undefined || isNaN(oldPrice)) {
    changeElement.textContent = "–";
    changeElement.className = "change neutral";
  } else if (newPrice > oldPrice) {
    const diff = newPrice - oldPrice;
    changeElement.textContent = `🔺 +₹${diff.toLocaleString("en-IN")}`;
    changeElement.className = "change up";
  } else if (newPrice < oldPrice) {
    const diff = oldPrice - newPrice;
    changeElement.textContent = `🔻 -₹${diff.toLocaleString("en-IN")}`;
    changeElement.className = "change down";
  } else {
    changeElement.textContent = "➖ No Change";
    changeElement.className = "change neutral";
  }
}

// Update heading dynamically
function updateCityHeader(city) {
  const titleEl = document.querySelector("h1");
  if (titleEl) {
    titleEl.textContent = `Today Gold & Silver Rate in ${city}`;
  }

  const pageTitle = document.querySelector("title");
  if (pageTitle) {
    pageTitle.textContent = `Gold & Silver Rate in ${city} - Today’s 22K, 24K & Silver Prices`;
  }
}

// Update timestamp
function updateLastUpdatedTime() {
  const now = new Date();
  const options = {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  };

  const formatted = now.toLocaleString("en-IN", options).replace(",", " •");
  const lastUpdated = document.getElementById("lastUpdated");
  if (lastUpdated) lastUpdated.textContent = `Updated: ${formatted} IST`;
}

// ✅ Tab toggle for Gold and Silver
document.addEventListener("DOMContentLoaded", () => {
  const goldTab = document.getElementById("goldTab");
  const silverTab = document.getElementById("silverTab");
  const goldCards = document.getElementById("goldCards");
  const silverCards = document.getElementById("silverCards");

  goldTab.addEventListener("click", () => {
    goldTab.classList.add("active");
    silverTab.classList.remove("active");
    goldCards.style.display = "grid";
    silverCards.style.display = "none";
  });

  silverTab.addEventListener("click", () => {
    silverTab.classList.add("active");
    goldTab.classList.remove("active");
    goldCards.style.display = "none";
    silverCards.style.display = "grid";
  });
});

// Run when page loads
window.addEventListener("DOMContentLoaded", fetchRates);