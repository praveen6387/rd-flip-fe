const LOOSE_FOLDER = /^\d+-\d+$/;

export function sourceRelativePath(file) {
  const raw = String(file?.webkitRelativePath || file?.relativePath || "").replace(/\\/g, "/");
  const parts = raw.split("/").filter((part) => part && part !== "." && part !== "..");
  if (parts.length > 1 && parts.at(-1) === file?.name) return parts.join("/");
  return file?.name || "";
}

export function isLooseIdentityFolder(part) {
  return LOOSE_FOLDER.test(String(part || ""));
}

export function looseIdentityPath(file) {
  return `${Number(file?.size) || 0}-${Number(file?.lastModified) || 0}/${file?.name || "photo"}`;
}

export function selectionUploadPath(file) {
  const current = String(file?.selectionRelativePath || "").replace(/\\/g, "/");
  const currentParts = current.split("/").filter(Boolean);
  if (currentParts.length > 1 && currentParts.at(-1) === file?.name) return currentParts.join("/");
  const relative = sourceRelativePath(file);
  if (relative.includes("/")) return relative;
  return looseIdentityPath(file);
}

export function visibleSubfolder(path) {
  const parts = String(path || "").split("/").filter(Boolean);
  const parents = parts.slice(0, -1).filter((part) => !isLooseIdentityFolder(part));
  return parents.join(" / ");
}

export function uploadedFolder(files) {
  const paths = Array.from(files).map(file => file.webkitRelativePath || file.selectionRelativePath || "");
  if (!paths.length || paths.some(path => !path.includes("/"))) {
    throw new Error("Choose the photo folder to upload.");
  }
  const folder = paths[0].split("/")[0];
  if (paths.some(path => path.split("/")[0] !== folder || path.split("/").some(part => !part || part === "." || part === ".."))) {
    throw new Error("Choose one photo folder at a time.");
  }
  return { folder, paths: paths.map(path => path.split("/").slice(1).join("/")) };
}
