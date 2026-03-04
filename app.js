const SOURCES = [
  { key: "ofac", label: "OFAC" },
  { key: "usdc", label: "USDC" },
  { key: "usdt", label: "USDT" },
  { key: "pyusd", label: "PayPal USD" },
  { key: "usds", label: "USDS (USDP)" },
];

let denylistData = null;
let sourceData = {};

function loadFromInlined() {
  if (window.DENYLIST_DATA == null || typeof window.DENYLIST_DATA !== "object") return false;
  const d = window.DENYLIST_DATA;
  denylistData = d.denylist || null;
  sourceData = {
    ofac: d.ofac || null,
    usdc: d.usdc || null,
    usdt: d.usdt || null,
    pyusd: d.pyusd || null,
    usds: d.usds || null,
  };
  return true;
}

function renderSummary() {
  const total = denylistData?.addresses?.length ?? 0;
  const cards = document.getElementById("summary-cards");
  const parts = [
    { label: "Merged total", value: total },
    ...SOURCES.map((s) => ({
      label: s.label,
      value: sourceData[s.key]?.addresses?.length ?? 0,
    })),
  ];
  cards.innerHTML = parts
    .map(
      (p) =>
        `<div class="card"><div class="label">${p.label}</div><div class="value">${p.value}</div></div>`,
    )
    .join("");
}

function renderSourcePanel(key, label) {
  const data = sourceData[key];
  if (!data) {
    return `<div class="empty">No data. Run <code>npm run sync</code>.</div>`;
  }
  const addresses = data.addresses || [];
  const updated = data.updatedAt
    ? `Updated: ${new Date(data.updatedAt).toLocaleString()}`
    : "";
  const lastBlock =
    data.lastBlock != null ? `Last block: ${data.lastBlock}` : "";
  const meta = [updated, lastBlock].filter(Boolean).join(" · ");
  return `
    <div class="meta">${meta}</div>
    <div class="search"><input type="text" placeholder="Filter addresses..." data-source="${key}" /></div>
    <div class="address-list" data-source="${key}">${addresses
      .map((a) => `<div class="item">${a}</div>`)
      .join("")}</div>
  `;
}

function bindSearch() {
  document.querySelectorAll(".search input").forEach((input) => {
    input.oninput = () => {
      const source = input.dataset.source;
      const listEl = document.querySelector(
        `.address-list[data-source="${source}"]`,
      );
      const data = sourceData[source];
      if (!listEl || !data?.addresses) return;
      const q = (input.value || "").toLowerCase();
      const filtered = q
        ? data.addresses.filter((a) => a.toLowerCase().includes(q))
        : data.addresses;
      listEl.innerHTML =
        filtered
          .map((a) => `<div class="item">${a}</div>`)
          .join("") || '<div class="empty">No matches</div>';
    };
  });
}

function renderTabsAndContent() {
  const tabsEl = document.getElementById("source-tabs");
  const contentEl = document.getElementById("source-content");
  tabsEl.innerHTML = `
    <div class="tabs">
      ${SOURCES.map(
        (s, i) =>
          `<button type="button" data-key="${s.key}" class="${i === 0 ? "active" : ""}">${s.label}</button>`,
      ).join("")}
    </div>
  `;
  const panels = SOURCES.map((s) => renderSourcePanel(s.key, s.label));
  contentEl.innerHTML = `<div class="source-panel" id="panel-${SOURCES[0].key}">${panels[0]}</div>`;

  const showPanel = (key) => {
    tabsEl
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("active", b.dataset.key === key));
    const idx = SOURCES.findIndex((s) => s.key === key);
    contentEl.innerHTML = `<div class="source-panel">${panels[idx]}</div>`;
    bindSearch();
  };

  tabsEl.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => showPanel(btn.dataset.key));
  });
  bindSearch();
}

function renderDenylist() {
  const metaEl = document.getElementById("denylist-meta");
  const listEl = document.getElementById("denylist-addresses");
  if (!denylistData?.addresses) {
    metaEl.textContent =
      "Run npm run sync to generate the merged denylist.";
    listEl.innerHTML = '<div class="empty">No data.</div>';
    return;
  }
  metaEl.textContent = `${denylistData.addresses.length} addresses · Updated: ${denylistData.updatedAt ? new Date(denylistData.updatedAt).toLocaleString() : "—"}`;
  listEl.innerHTML = denylistData.addresses
    .map((a) => `<div class="item">${a}</div>`)
    .join("");
}

document.getElementById("copy-json").addEventListener("click", () => {
  if (!denylistData?.addresses) return;
  const json = JSON.stringify(denylistData.addresses, null, 2);
  navigator.clipboard.writeText(json).then(() => alert("Copied to clipboard."));
});

document.getElementById("download-json").addEventListener("click", () => {
  if (!denylistData?.addresses) return;
  const blob = new Blob([JSON.stringify(denylistData, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "denylist.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

function init() {
  if (!loadFromInlined()) {
    document.getElementById("denylist-meta").textContent = "No denylist data. Run npm run sync and open this page again.";
    document.getElementById("denylist-addresses").innerHTML = '<div class="empty">No data.</div>';
    document.getElementById("summary-cards").innerHTML = '<div class="empty">No data.</div>';
    return;
  }
  renderSummary();
  renderTabsAndContent();
  renderDenylist();
}

init();
