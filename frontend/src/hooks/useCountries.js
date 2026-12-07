import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function useCountries() {
  const [countries, setCountries] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesError, setCountriesError] = useState("");

  useEffect(() => {
    let active = true;

    const loadCountries = async () => {
      try {
        setCountriesLoading(true);
        const result = await api("/countries");
        const list = (result.countries || [])
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));

        if (!list.length) {
          throw new Error("No countries received from backend.");
        }

        if (active) {
          setCountries(list);
          setCountriesError("");
        }
      } catch (error) {
        if (active) {
          setCountriesError(
            error.message || "Countries could not be loaded. Please refresh."
          );
        }
      } finally {
        if (active) {
          setCountriesLoading(false);
        }
      }
    };

    loadCountries();

    return () => {
      active = false;
    };
  }, []);

  return { countries, countriesLoading, countriesError };
}
