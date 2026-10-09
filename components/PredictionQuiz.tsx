// "use client";

// import React, { useState } from "react";

// export default function PredictionQuiz() {
//   const [holiday, setHoliday] = useState("No");

//   // Example dropdown values derived from dataset
//   const items = [
//     "Ash Plantain",
//     "Ash Pumpkin",
//     "Bandakka",
//     "Brinjal",
//     "Bitter Guard",
//     "Cabbage",
//   ];

//   const years = ["2024", "2025", "2026"];
//   const months = [
//     "January", "February", "March", "April", "May", "June",
//     "July", "August", "September", "October", "November", "December",
//   ];
//   const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
//   const storeTypes = ["Supermarket", "Online", "Local Grocery", "Wholesale"];
//   const holidays = ["Yes", "No"];
//   const holidayDays = ["1 day", "2 days", "3 days", "5 days", "7+ days"];
//   const discount = ["0%", "10%", "20%", "30%", "50%"];
//   const adSpend = ["0", "1000", "5000", "10000", "20000"];
//   const prevSales = ["100", "500", "1000", "2500", "5000"];
//   const seasons = ["Winter", "Summer", "Monsoon", "Festive"];
//   const stock = ["100", "250", "500", "1000", "2000"];
//   const prices = ["₹50", "₹100", "₹150", "₹200", "₹300"];
//   const categories = ["Vegetables", "Groceries", "Beverages", "Household"];
//   const competitorOffers = ["Yes", "No"];
//   const promoTypes = ["None", "Buy 1 Get 1", "Free Delivery", "Cashback Offer"];
//   const demandTrends = ["Increasing", "Stable", "Decreasing"];
//   const supplierDelays = ["No", "Yes, Minor (1-2 days)", "Yes, Major (3+ days)"];
//   const regionalFactors = ["Urban", "Semi-Urban", "Rural"];

//   return (
//     <section
//       id="quiz"
//       className="flex flex-col items-center justify-center py-20 px-6 bg-gradient-to-b from-white to-orange-50"
//     >
//       <div className="max-w-6xl w-full bg-white shadow-lg rounded-xl border border-purple-300 p-10">
//         <h2 className="text-3xl font-extrabold text-center bg-gradient-to-r from-violet-900 via-orange-400 to-fuchsia-900 bg-clip-text text-transparent mb-7">
//           Retail Sales Prediction Quiz
//         </h2>

//         <p className="text-sm text-gray-500 mb-10">
//           * marked questions are mandatory to fill
//         </p>

//         <form className="grid grid-cols-1 md:grid-cols-2 gap-8">
//           {/* Q1 */}
//           <Question label="What product or item do you want to forecast sales for?" options={items} />
//           {/* Q2 */}
//           <Question label="Which year do you want to predict sales for?" options={years} />
//           {/* Q3 */}
//           <Question label="Select the target month for your prediction" options={months} />
//           {/* Q4 */}
//           <Question label="Which week of the month are you focusing on?" options={weeks} />
//           {/* Q5 */}
//           <Question label="What type of store or channel are you selling through?" options={storeTypes} />

//           {/* Q6 (Holiday + Conditional) */}
//           <div>
//             <label className="block font-semibold mb-2 text-gray-700">
//               <span className="text-red-500">*</span> Is this forecast period during any major holiday or festival?
//             </label>
//             <select
//               value={holiday}
//               onChange={(e) => setHoliday(e.target.value)}
//               className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
//             >
//               <option>Select</option>
//               {holidays.map((h) => (
//                 <option key={h}>{h}</option>
//               ))}
//             </select>
//           </div>

//           {holiday === "Yes" && (
//             <Question
//               label="How many days will the holiday/festival last?"
//               options={holidayDays}
//             />
//           )}

//           {/* Q8–Q15 */}
//           <Question label="What discount percentage will you offer on this product?" options={discount} />
//           <Question label="How much do you plan to spend on marketing for this product?" options={adSpend} />
//           <Question label="What were your sales for this product last week?" options={prevSales} />
//           <Question label="What is the current season for this period?" options={seasons} />
//           <Question label="How much stock (inventory) is available right now?" options={stock} />
//           <Question label="What is the average selling price of the product?" options={prices} />
//           <Question label="What category does your product belong to?" options={categories} />
//           <Question label="Are there any ongoing competitor discounts on similar products?" options={competitorOffers} />

//           {/* New Added Questions */}
//           <Question label="What type of promotional offer is active right now?" options={promoTypes} />
//           <Question label="How would you describe the current product demand trend?" options={demandTrends} />
//           <Question label="Are there any supplier delays impacting product availability?" options={supplierDelays} />
//           <Question label="What is your target customer region?" options={regionalFactors} />
//           <Question label="Do you expect any upcoming product launches or events in this category?" options={holidays} />
//         </form>

//         {/* Submit Button */}
//         <div className="flex justify-center mt-10">
//           <button className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-8 rounded-md transition-all">
//             Get Prediction
//           </button>
//         </div>
//       </div>
//     </section>
//   );
// }

// // Reusable Question Component
// function Question({ label, options }: { label: string; options: string[] }) {
//   return (
//     <div>
//       <label className="block font-semibold mb-2 text-gray-700">
//         <span className="text-red-500">*</span> {label}
//       </label>
//       <select className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-orange-400">
//         <option>Select</option>
//         {options.map((opt) => (
//           <option key={opt}>{opt}</option>
//         ))}
//       </select>
//     </div>
//   );
// }

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";


export default function PredictionQuiz() {
  const [holiday, setHoliday] = useState("No");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  // All dropdown options
  const items = [
    "Ash Plantain",
    "Ash Pumpkin",
    "Bandakka",
    "Brinjal",
    "Bitter Guard",
    "Cabbage",
  ];
  const years = ["2024", "2025", "2026"];
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
  const storeTypes = ["Supermarket", "Online", "Local Grocery", "Wholesale"];
  const holidays = ["Yes", "No"];
  const holidayDays = ["1 day", "2 days", "3 days", "5 days", "7+ days"];
  const discount = ["0%", "10%", "20%", "30%", "50%"];
  const adSpend = ["0", "1000", "5000", "10000", "20000"];
  const prevSales = ["100", "500", "1000", "2500", "5000"];
  const seasons = ["Winter", "Summer", "Monsoon", "Festive"];
  const stock = ["100", "250", "500", "1000", "2000"];
  const prices = ["₹50", "₹100", "₹150", "₹200", "₹300"];
  const categories = ["Vegetables", "Groceries", "Beverages", "Household"];
  const competitorOffers = ["Yes", "No"];
  const promoTypes = ["None", "Buy 1 Get 1", "Free Delivery", "Cashback Offer"];
  const demandTrends = ["Increasing", "Stable", "Decreasing"];
  const supplierDelays = [
    "No",
    "Yes, Minor (1-2 days)",
    "Yes, Major (3+ days)",
  ];
  const regionalFactors = ["Urban", "Semi-Urban", "Rural"];

  // State for storing all selected answers
  const [formData, setFormData] = useState({
    item: "",
    year: "",
    month: "",
    week: "",
    store_type: "",
    holiday: "",
    discount: "",
    ad_spend: "",
    prev_sales: "",
    season: "",
    stock: "",
    price: "",
    category: "",
    competitor_offer: "",
    demand_trend: "",
  });

  // Function to update form data when user selects answers
  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // 🚀 Handle Prediction API call
  // const handlePrediction = async (e: React.FormEvent) => {
  //   e.preventDefault();

  //   try {
  //     const res = await fetch("http://127.0.0.1:8000/predict", {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify(formData),
  //     });

  //     const data = await res.json();

  //     // Redirect to /result page with data
  //     router.push(`/result?result=${encodeURIComponent(JSON.stringify(data))}`);
  //   } catch (error) {
  //     console.error("Prediction request failed:", error);
  //   }
  // };

  const handlePrediction = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.item || !formData.year || !formData.month || !formData.category) {
      setError("Please complete the product, year, month and category fields before getting a prediction.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/predict", {
        method: "POST", // ✅ MUST be POST
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();

      console.log("✅ Prediction Data:", data);

      router.push(`/result?result=${encodeURIComponent(JSON.stringify(data))}`);
    } catch (error) {
      console.error("❌ Prediction request failed:", error);
      setError("Prediction could not be completed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="quiz"
      className="flex flex-col items-center justify-center py-20 px-6 bg-gradient-to-b from-white to-orange-50"
    >
      <div className="max-w-6xl w-full bg-white shadow-lg rounded-xl border border-purple-300 p-10">
        <h2 className="text-3xl font-extrabold text-center bg-gradient-to-r from-violet-900 via-orange-400 to-fuchsia-900 bg-clip-text text-transparent mb-7">
          Retail Sales Prediction Quiz
        </h2>

        <p className="text-sm text-gray-500 mb-4">
          * marked questions are mandatory to fill
        </p>
        {error && (
          <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handlePrediction}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          <Question
            label="What product or item do you want to forecast sales for?"
            options={items}
            onChange={(v) => handleChange("item", v)}
          />
          <Question
            label="Which year do you want to predict sales for?"
            options={years}
            onChange={(v) => handleChange("year", v)}
          />
          <Question
            label="Select the target month for your prediction"
            options={months}
            onChange={(v) => handleChange("month", v)}
          />
          <Question
            label="Which week of the month are you focusing on?"
            options={weeks}
            onChange={(v) => handleChange("week", v)}
          />
          <Question
            label="What type of store or channel are you selling through?"
            options={storeTypes}
            onChange={(v) => handleChange("store_type", v)}
          />

          <div>
            <label className="block font-semibold mb-2 text-gray-700">
              <span className="text-red-500">*</span> Is this forecast period
              during any major holiday or festival?
            </label>
            <select
              value={holiday}
              onChange={(e) => {
                setHoliday(e.target.value);
                handleChange("holiday", e.target.value);
              }}
              className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option>Select</option>
              {holidays.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </div>

          {holiday === "Yes" && (
            <Question
              label="How many days will the holiday/festival last?"
              options={holidayDays}
              onChange={(v) => handleChange("holiday_days", v)}
            />
          )}

          <Question
            label="What discount percentage will you offer on this product?"
            options={discount}
            onChange={(v) => handleChange("discount", v)}
          />
          <Question
            label="How much do you plan to spend on marketing for this product?"
            options={adSpend}
            onChange={(v) => handleChange("ad_spend", v)}
          />
          <Question
            label="What were your sales for this product last week?"
            options={prevSales}
            onChange={(v) => handleChange("prev_sales", v)}
          />
          <Question
            label="What is the current season for this period?"
            options={seasons}
            onChange={(v) => handleChange("season", v)}
          />
          <Question
            label="How much stock (inventory) is available right now?"
            options={stock}
            onChange={(v) => handleChange("stock", v)}
          />
          <Question
            label="What is the average selling price of the product?"
            options={prices}
            onChange={(v) => handleChange("price", v)}
          />
          <Question
            label="What category does your product belong to?"
            options={categories}
            onChange={(v) => handleChange("category", v)}
          />
          <Question
            label="Are there any ongoing competitor discounts on similar products?"
            options={competitorOffers}
            onChange={(v) => handleChange("competitor_offer", v)}
          />
          <Question
            label="How would you describe the current product demand trend?"
            options={demandTrends}
            onChange={(v) => handleChange("demand_trend", v)}
          />

          <div className="flex justify-center mt-10">
            <button
              type="submit"
              disabled={loading}
              className="bg-orange-500 hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60 text-white font-semibold py-3 px-8 rounded-md transition-all"
            >
              {loading ? "Generating Prediction..." : "Get Prediction"}
            </button>
          </div>
        </form>

        {/* <div className="flex justify-center mt-10">
          <button
            type="submit"
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-8 rounded-md transition-all"
          >
            Get Prediction
          </button>
        </div> */}
      </div>
    </section>
  );
}

// Reusable Dropdown Component
function Question({
  label,
  options,
  onChange,
}: {
  label: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block font-semibold mb-2 text-gray-700">
        <span className="text-red-500">*</span> {label}
      </label>
      <select
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-md p-3 focus:outline-none focus:ring-2 focus:ring-orange-400"
      >
        <option>Select</option>
        {options.map((opt) => (
          <option key={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}
