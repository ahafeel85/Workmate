import test from "node:test";
import assert from "node:assert/strict";
import { WorkspaceStore } from "./workspace-store.mjs";

const workspace = (marker) => ({
  documents: [{ id: marker, name: `${marker}.txt`, size: 10, addedAt: "2026-11-28", text: marker }],
  conversations: [{ id: marker, title: marker, updatedAt: "2026-11-28", messages: [] }],
  reviewItems: [],
});

test("workspace data stays separate for each signed-in identity", () => {
  const store = new WorkspaceStore(":memory:");
  try {
    store.save("alice@example.com", workspace("alice"));
    assert.equal(store.get("alice@example.com").workspace.documents[0].text, "alice");
    assert.equal(store.get("bob@example.com").workspace, null);
  } finally { store.close(); }
});

test("workspace storage caps item counts and rejects incomplete state", () => {
  const store = new WorkspaceStore(":memory:");
  try {
    const many = workspace("item");
    many.documents = Array.from({ length: 25 }, (_, index) => ({ ...many.documents[0], id: String(index) }));
    store.save("alice@example.com", many);
    assert.equal(store.get("alice@example.com").workspace.documents.length, 20);
    assert.throws(() => store.save("alice@example.com", { documents: [] }), /incomplete/);
    assert.throws(() => store.save("", workspace("no-user")), /signed-in account/);
  } finally { store.close(); }
});

test("workspace storage rejects oversized content", () => {
  const store = new WorkspaceStore(":memory:");
  try {
    const large = workspace("large");
    large.documents[0].text = "x".repeat(4_600_000);
    assert.throws(() => store.save("alice@example.com", large), /too large/);
  } finally { store.close(); }
});
