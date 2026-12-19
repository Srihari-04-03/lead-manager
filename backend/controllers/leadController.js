const { Readable } = require("stream");
const csv = require("csv-parser");
const Lead = require("../models/Lead");

const REQUIRED_COLUMNS = ["name", "email", "company", "country"];

// Buffer-a CSV rows-a maathum
const parseCsvBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const rows = [];
    let headers = [];

    const stream = new Readable();
    stream.push(buffer);
    stream.push(null);

    stream
      .pipe(
        csv({
          mapHeaders: ({ header }) => header.trim().toLowerCase(),
        })
      )
      .on("headers", (h) => {
        headers = h;
      })
      .on("data", (row) => rows.push(row))
      .on("end", () => resolve({ headers, rows }))
      .on("error", reject);
  });

// Oru value-a safe-a trim panna
const clean = (value) => (value || "").toString().trim();

const uploadLeads = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please select a CSV file to upload" });
    }

    const { headers, rows } = await parseCsvBuffer(req.file.buffer);

    if (headers.length === 0) {
      return res.status(400).json({ message: "The CSV file is empty" });
    }

    const missing = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));
    if (missing.length > 0) {
      return res.status(400).json({
        message: `Missing required column(s): ${missing.join(", ")}`,
      });
    }

    if (rows.length === 0) {
      return res.status(400).json({ message: "The CSV file has no data rows" });
    }

    // 1. Normalize + CSV-kulla irukkura duplicates remove
    const seenEmails = new Set();
    const uniqueRows = [];
    let invalidSkipped = 0;
    let duplicatesInFile = 0;

    for (const row of rows) {
      const name = clean(row.name);
      const email = clean(row.email).toLowerCase();

      if (!name || !email) {
        invalidSkipped++;
        continue;
      }

      if (seenEmails.has(email)) {
        duplicatesInFile++;
        continue;
      }

      seenEmails.add(email);
      uniqueRows.push({
        name,
        email,
        company: clean(row.company),
        country: clean(row.country),
      });
    }

    // 2. DB-la already irukkura emails remove
    const existing = await Lead.find({
      email: { $in: uniqueRows.map((r) => r.email) },
    })
      .select("email")
      .lean();

    const existingEmails = new Set(existing.map((l) => l.email));
    const newLeads = uniqueRows.filter((r) => !existingEmails.has(r.email));
    const duplicatesInDb = uniqueRows.length - newLeads.length;

    // 3. Insert (ordered:false = oru duplicate error vandhaalum meedhi insert aagum)
    let imported = 0;
    let raceDuplicates = 0;

    if (newLeads.length > 0) {
      try {
        const inserted = await Lead.insertMany(newLeads, { ordered: false });
        imported = inserted.length;
      } catch (error) {
        if (error.code === 11000 || error.writeErrors) {
          imported =
            error.insertedDocs?.length ??
            newLeads.length - (error.writeErrors?.length ?? 0);
          raceDuplicates = newLeads.length - imported;
        } else {
          throw error;
        }
      }
    }

    const duplicatesSkipped = duplicatesInFile + duplicatesInDb + raceDuplicates;

    return res.status(200).json({
      message: `${imported} records imported, ${duplicatesSkipped} duplicates removed`,
      totalRows: rows.length,
      imported,
      duplicatesSkipped,
      invalidSkipped,
    });
  } catch (error) {
    console.error("Upload error:", error.message);
    return res.status(500).json({ message: "Failed to process the CSV file" });
  }
};
// Regex special characters-a escape pannum (search-la "." "(" maadhiri type pannaalum crash aagaadhu)
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getLeads = async (req, res) => {
  try {
    const search = (req.query.search || "").toString().trim();

    let filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i"); // "i" = case-insensitive
      filter = { $or: [{ name: regex }, { company: regex }] };
    }

    const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();

    return res.status(200).json({ count: leads.length, leads });
  } catch (error) {
    console.error("Fetch error:", error.message);
    return res.status(500).json({ message: "Failed to fetch leads" });
  }
};

module.exports = { uploadLeads, getLeads };