import { useEffect, useRef, useState } from "react";

export default function CountrySelect({
  label,
  value,
  onChange,
  countries = [],
  loading = false,
  error = "",
  loadError = "",
  placeholder = "Search or select country...",
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes((value || "").trim().toLowerCase())
  );

  return (
    <div className="admin-form-field">
      <label>{label}</label>

      <div className="country-select-wrapper" ref={wrapperRef}>
        <input
          type="text"
          className={error ? "input-error" : ""}
          placeholder={loading ? "Loading countries..." : placeholder}
          value={value}
          disabled={loading}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
        />

        {open && !loading && (
          <div className="country-dropdown">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((country) => (
                <button
                  type="button"
                  key={country}
                  className={`country-dropdown-option ${
                    value === country ? "selected" : ""
                  }`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(country);
                    setOpen(false);
                  }}
                >
                  {country}
                </button>
              ))
            ) : (
              <div className="country-no-results">No countries found</div>
            )}
          </div>
        )}
      </div>

      {error && <span className="admin-field-error">{error}</span>}
      {!loading && countries.length === 0 && (
        <span className="admin-field-error">
          {loadError || "Countries could not be loaded. Please refresh the page."}
        </span>
      )}
    </div>
  );
}
