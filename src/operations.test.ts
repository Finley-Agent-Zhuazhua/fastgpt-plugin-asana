import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addComment,
  createProject,
  createTask,
  getTask,
  listProjects,
  listTasks,
  listUsers,
  searchTasks,
  updateTask,
} from "./operations";
import { secretSchema } from "./schemas";

const secrets = { accessToken: "unit-test-token" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.restoreAllMocks());

describe("Asana schemas", () => {
  it("requires a non-empty access token", () => {
    expect(() => secretSchema.parse({ accessToken: "" })).toThrow();
    expect(secretSchema.parse(secrets)).toEqual(secrets);
  });
});

describe("Asana operations", () => {
  it("lists project tasks with pagination and bearer authentication", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      json({ data: [{ gid: "T1", name: "Write docs" }], next_page: { offset: "next-page" } }),
    );

    await expect(listTasks({ ...secrets, projectGid: "P1", includeCompleted: false, limit: 10, offset: "page-1" })).resolves.toEqual({
      success: true,
      items: [{ gid: "T1", name: "Write docs" }],
      hasMore: true,
      nextPageOffset: "next-page",
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    const parsed = new URL(String(url));
    expect(parsed.pathname).toBe("/api/1.0/projects/P1/tasks");
    expect(parsed.searchParams.get("completed_since")).toBe("now");
    expect(parsed.searchParams.get("limit")).toBe("10");
    expect(parsed.searchParams.get("offset")).toBe("page-1");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer unit-test-token", Accept: "application/json" });
  });

  it("creates and updates projects and tasks with the documented request bodies", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ data: { gid: "P1", name: "Launch" } }))
      .mockResolvedValueOnce(json({ data: { gid: "T1", name: "Ship" } }))
      .mockResolvedValueOnce(json({ data: { gid: "T1", completed: true } }));

    await expect(createProject({ ...secrets, workspaceGid: "W1", name: "Launch", notes: "Q4", archived: false })).resolves.toEqual({ success: true, data: { gid: "P1", name: "Launch" } });
    await expect(createTask({ ...secrets, projectGid: "P1", name: "Ship", notes: "Release", assigneeGid: "U1", dueOn: "2026-08-01" })).resolves.toEqual({ success: true, data: { gid: "T1", name: "Ship" } });
    await expect(updateTask({ ...secrets, taskGid: "T1", completed: true })).resolves.toEqual({ success: true, data: { gid: "T1", completed: true } });

    const [projectUrl, projectInit] = fetchMock.mock.calls[0]!;
    expect(new URL(String(projectUrl)).pathname).toBe("/api/1.0/projects");
    expect(projectInit?.method).toBe("POST");
    expect(JSON.parse(String(projectInit?.body))).toEqual({ data: { name: "Launch", workspace: "W1", notes: "Q4" } });

    const [, createTaskInit] = fetchMock.mock.calls[1]!;
    expect(createTaskInit?.method).toBe("POST");
    expect(JSON.parse(String(createTaskInit?.body))).toEqual({ data: { name: "Ship", projects: ["P1"], notes: "Release", assignee: "U1", due_on: "2026-08-01" } });

    const [, updateInit] = fetchMock.mock.calls[2]!;
    expect(updateInit?.method).toBe("PUT");
    expect(JSON.parse(String(updateInit?.body))).toEqual({ data: { completed: true } });
  });

  it("constructs comments, user listing, and task search requests", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ data: { gid: "S1", text: "Looks good" } }))
      .mockResolvedValueOnce(json({ data: [{ gid: "U1", name: "Alex" }], next_page: null }))
      .mockResolvedValueOnce(json({ data: [{ gid: "T1", name: "Docs" }], next_page: null }));

    await expect(addComment({ ...secrets, taskGid: "T1", text: "Looks good" })).resolves.toEqual({ success: true, data: { gid: "S1", text: "Looks good" } });
    await expect(listUsers({ ...secrets, workspaceGid: "W1", activeOnly: true, limit: 20 })).resolves.toEqual({ success: true, items: [{ gid: "U1", name: "Alex" }], hasMore: false });
    await expect(searchTasks({ ...secrets, workspaceGid: "W1", text: "docs", limit: 5 })).resolves.toEqual({ success: true, items: [{ gid: "T1", name: "Docs" }], hasMore: false });

    const [commentUrl, commentInit] = fetchMock.mock.calls[0]!;
    expect(new URL(String(commentUrl)).pathname).toBe("/api/1.0/tasks/T1/stories");
    expect(commentInit?.method).toBe("POST");
    expect(JSON.parse(String(commentInit?.body))).toEqual({ data: { text: "Looks good" } });
    expect(new URL(String(fetchMock.mock.calls[1]![0])).pathname).toBe("/api/1.0/workspaces/W1/users");
    const searchUrl = new URL(String(fetchMock.mock.calls[2]![0]));
    expect(searchUrl.pathname).toBe("/api/1.0/workspaces/W1/tasks/search");
    expect(searchUrl.searchParams.get("text")).toBe("docs");
  });

  it("reports API, invalid JSON, and malformed response errors", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ errors: [{ message: "Not authorized" }] }, 401))
      .mockResolvedValueOnce(new Response("not-json", { status: 502 }))
      .mockResolvedValueOnce(json({ data: "not-an-object" }));

    await expect(getTask({ ...secrets, taskGid: "T1" })).rejects.toThrow(/Not authorized/);
    await expect(getTask({ ...secrets, taskGid: "T1" })).rejects.toThrow(/Invalid JSON/);
    await expect(getTask({ ...secrets, taskGid: "T1" })).rejects.toThrow(/task must be an object/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("rejects malformed list pagination", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json({ data: [{ gid: "P1" }], next_page: { offset: 4 } }));
    await expect(listProjects({ ...secrets, workspaceGid: "W1", archived: false, limit: 1 })).rejects.toThrow(/offset must be a string/);
  });
});
