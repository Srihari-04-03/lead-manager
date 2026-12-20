import { useMemo, useState } from "react";

function LeadsTable({ leads, loading }) {
  // null = original order, "asc" = A→Z, "desc" = Z→A
  const [countrySort, setCountrySort] = useState(null);

  const sortedLeads = useMemo(() => {
    if (!countrySort) return leads;

    return [...leads].sort((a, b) => {
      const countryA = (a.country || "").trim();
      const countryB = (b.country || "").trim();

      // Country illaadha rows ellaa time-layum keezha varum
      if (!countryA && !countryB) return 0;
      if (!countryA) return 1;
      if (!countryB) return -1;

      const result = countryA.localeCompare(countryB, undefined, {
        sensitivity: "base",
      });
      return countrySort === "asc" ? result : -result;
    });
  }, [leads, countrySort]);

  const toggleCountrySort = () => {
    setCountrySort((current) => {
      if (current === null) return "asc";
      if (current === "asc") return "desc";
      return null;
    });
  };

  const sortIcon = countrySort === "asc" ? "▲" : countrySort === "desc" ? "▼" : "↕";

  if (loading) {
    return <div className="state-box">Loading leads...</div>;
  }

  if (leads.length === 0) {
    return (
      <div className="state-box">
        No leads found. Upload a CSV file to get started.
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Company</th>
            <th
              className="sortable"
              onClick={toggleCountrySort}
              title="Click to sort by country"
            >
              Country <span className="sort-icon">{sortIcon}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedLeads.map((lead) => (
            <tr key={lead._id}>
              <td>{lead.name}</td>
              <td>{lead.email}</td>
              <td>{lead.company}</td>
              <td>{lead.country}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LeadsTable;