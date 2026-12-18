// server/utils/approvedColleges.js

// Approved Indian institutional email suffixes & well-known university domains.
// Personal free email providers (gmail.com, yahoo.com, outlook.com, etc.) are explicitly rejected.
const APPROVED_SUFFIXES = [".edu.in", ".ac.in", ".res.in", ".edu"];

const APPROVED_DOMAINS = new Set([
  "nitt.edu",
  "iitb.ac.in",
  "iitd.ac.in",
  "iitm.ac.in",
  "iitk.ac.in",
  "iitkgp.ac.in",
  "iitr.ac.in",
  "iitg.ac.in",
  "iith.ac.in",
  "bits-pilani.ac.in",
  "annauniv.edu",
  "vit.ac.in",
  "vitstudent.ac.in",
  "srmist.edu.in",
  "manipal.edu",
  "nitk.edu.in",
  "nitw.ac.in",
  "iiit.ac.in",
  "du.ac.in",
  "jadavpuruniversity.in",
]);

function isApprovedCollegeDomain(email = "") {
  const parts = String(email).toLowerCase().trim().split("@");
  if (parts.length !== 2 || !parts[1]) return false;
  const domain = parts[1];

  if (APPROVED_DOMAINS.has(domain)) return true;
  return APPROVED_SUFFIXES.some((suffix) => domain.endsWith(suffix));
}

module.exports = {
  APPROVED_SUFFIXES,
  APPROVED_DOMAINS,
  isApprovedCollegeDomain,
};
