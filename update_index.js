const fs = require("fs");
const path = require("path");

const REPO_RAW_BASE = "https://github.com/charon-co/Fixes-Database/raw/refs/heads/main";
const INDEX_PATH = path.join(__dirname, "index.json");

async function fetchSteamName(appid) {
  try {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.[appid]?.success && data[appid].data?.name) {
      return data[appid].data.name;
    }
  } catch (err) {
    console.warn(`Steam lookup failed for ${appid}:`, err.message);
  }
  return null;
}

function parseTags(rawTags) {
  if (!rawTags) return ["bypass"];
  const tags = rawTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  return tags.length > 0 ? tags : ["bypass"];
}

async function main() {
  const existing = fs.existsSync(INDEX_PATH)
    ? JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"))
    : [];

  const zipFiles = fs
    .readdirSync(__dirname)
    .filter((f) => /^\d+\.zip$/i.test(f));
  const zipByAppId = new Map(
    zipFiles.map((f) => [String(path.basename(f, path.extname(f))), f])
  );

  const overrideAppId = process.env.OVERRIDE_APPID?.trim();
  const overrideName = process.env.OVERRIDE_NAME?.trim();
  const overrideTags = process.env.OVERRIDE_TAGS?.trim();

  const next = [];
  const seen = new Set();

  // Keep existing entries whose .zip file still exists, preserving order
  for (const entry of existing) {
    const idStr = String(entry.appid);
    const file = zipByAppId.get(idStr);
    if (!file) continue;

    const updated = {
      ...entry,
      appid: Number(idStr),
      download_url: `${REPO_RAW_BASE}/${file}`,
    };

    if (overrideAppId === idStr) {
      if (overrideName) updated.name = overrideName;
      if (overrideTags) updated.tags = parseTags(overrideTags);
    }

    next.push(updated);
    seen.add(idStr);
  }

  // Add newly uploaded <appid>.zip files
  for (const [idStr, file] of zipByAppId.entries()) {
    if (seen.has(idStr)) continue;

    let name = overrideAppId === idStr && overrideName ? overrideName : null;
    if (!name) {
      name = (await fetchSteamName(idStr)) || `App ${idStr}`;
    }

    const tags =
      overrideAppId === idStr && overrideTags
        ? parseTags(overrideTags)
        : ["bypass"];

    next.push({
      appid: Number(idStr),
      name,
      tags,
      download_url: `${REPO_RAW_BASE}/${file}`,
    });
  }

  fs.writeFileSync(INDEX_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  console.log(`Updated index.json with ${next.length} entries.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
