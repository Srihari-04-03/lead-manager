import { useCallback, useEffect, useState } from "react";
import api from "./api";
import UploadSection from "./components/UploadSection";
import SearchBar from "./components/SearchBar";
import LeadsTable from "./components/LeadsTable";
import "./App.css";

function App() {
  const [leads, setLeads] = useState([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [duplicatesSkipped, setDuplicatesSkipped] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  const fetchLeads = useCallback(async (term) => {
    setLoading(true);
    try {
      const res = await api.get("/api/leads", { params: { search: term } });
      setLeads(res.data.leads);
      if (!term) setTotalLeads(res.data.count);
    } catch {
      setMessage({
        type: "error",
        text: "Could not load leads. Is the backend running?",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Search maarina 300ms apram fetch (typing-la ovvoru letter-kum call pogaadhu)
  useEffect(() => {
    const timer = setTimeout(() => fetchLeads(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search, fetchLeads]);

  const handleUpload = async (file) => {
    setUploading(true);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file); // backend-la upload.single("file")

      const res = await api.post("/api/leads/upload", formData);
      setMessage({ type: "success", text: res.data.message });
      setDuplicatesSkipped(res.data.duplicatesSkipped);

      if (search)
        setSearch(""); // effect thirumba fetch pannum
      else fetchLeads("");
      return true;
    } catch (err) {
      setMessage({
        type: "error",
        text: err.response?.data?.message || "Upload failed. Please try again.",
      });
      return false;
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="container">
      <h1>Lead Manager</h1>

      {message && <div className={`alert ${message.type}`}>{message.text}</div>}

      <UploadSection onUpload={handleUpload} uploading={uploading} />

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Total Leads</span>
          <span className="stat-value">{totalLeads}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Duplicates Skipped (last upload)</span>
          <span className="stat-value">{duplicatesSkipped}</span>
        </div>
      </div>

      <section className="card">
        <SearchBar value={search} onChange={setSearch} />
        <LeadsTable leads={leads} loading={loading} />
      </section>
    </div>
  );
}

export default App;
