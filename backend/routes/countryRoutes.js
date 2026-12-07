
import express from "express";
import countriesData from "world-countries";

const router = express.Router();

const countries = countriesData
  .map((country) => country.name?.common)
  .filter(Boolean);

export const countryList = [...new Set(countries)].sort((a, b) =>
  a.localeCompare(b)
);

const countrySet = new Set(countryList.map((c) => c.toLowerCase()));

export const findMatchingCountry = (value = "") => {
  const normalized = String(value).trim().toLowerCase();
  if (!normalized || !countrySet.has(normalized)) return null;
  return countryList.find((c) => c.toLowerCase() === normalized) || null;
};

router.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    total: countryList.length,
    countries: countryList,
  });
});

export default router;
