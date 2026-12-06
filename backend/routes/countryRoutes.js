
import express from "express";
import countriesData from "world-countries";

const router = express.Router();

const countries = countriesData
  .map((country) => country.name?.common)
  .filter(Boolean);

const countryList = [...new Set(countries)].sort((a, b) =>
  a.localeCompare(b)
);

router.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    total: countryList.length,
    countries: countryList,
  });
});

export default router;
