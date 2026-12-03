// Minimal stand-in for Apollo's "Search for Contacts" endpoint, used only by the e2e test.
import http from "node:http";

export const MOCK_KEY = "mock-apollo-key-1234";
const CONTACTS = [
  { id: "apollo-c-001", first_name: "Tomas", last_name: "Brandt", title: "Owner and Roaster", email: "tomas@copperleaf.example", organization_name: "Copperleaf Coffee Roasters", linkedin_url: "https://linkedin.example/in/tomas", account: { domain: "copperleaf.example" } },
  { id: "apollo-c-002", first_name: "Nadia", last_name: "Osei", title: "CMO", email: "nadia@meridianhealth.example", organization_name: "Meridian Health Labs", account: { domain: "meridianhealth.example" } },
  { id: "apollo-c-003", first_name: "Felix", last_name: "Hart", title: "Founder", email: null, organization_name: "Hart & Co", account: null },
];

export function startMockApollo(port) {
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.method !== "POST" || req.url !== "/api/v1/contacts/search") { res.writeHead(404).end(); return; }
      if (req.headers["x-api-key"] !== MOCK_KEY) { res.writeHead(401, { "content-type": "application/json" }).end('{"error":"invalid key"}'); return; }
      const { q_keywords = "", per_page = 25 } = JSON.parse(body || "{}");
      const list = CONTACTS.filter((c) => !q_keywords || JSON.stringify(c).toLowerCase().includes(q_keywords.toLowerCase())).slice(0, per_page);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ contacts: list, pagination: { page: 1, per_page, total_entries: list.length, total_pages: 1 } }));
    });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
