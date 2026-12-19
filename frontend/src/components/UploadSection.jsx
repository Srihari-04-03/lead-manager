import { useRef, useState } from "react";

function UploadSection({ onUpload, uploading }) {
  const [file, setFile] = useState(null);
  const inputRef = useRef(null);

  const handleSubmit = async () => {
    if (!file) return;
    const success = await onUpload(file);
    if (success) {
      setFile(null);
      inputRef.current.value = "";
    }
  };

  return (
    <section className="card">
      <h2>Upload CSV</h2>
      <p className="hint">Required columns: name, email, company, country</p>
      <div className="upload-row">
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={(e) => setFile(e.target.files[0] || null)}
        />
        <button onClick={handleSubmit} disabled={!file || uploading}>
          {uploading ? "Uploading..." : "Upload"}
        </button>
      </div>
    </section>
  );
}

export default UploadSection;