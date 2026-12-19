function SearchBar({ value, onChange }) {
  return (
    <input
      type="text"
      className="search"
      placeholder="Search by name or company..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export default SearchBar;
