import { AsanaClient } from "./client";
import type {
  AddCommentInput,
  AsanaSecrets,
  CreateProjectInput,
  CreateTaskInput,
  EntityOutput,
  GetProjectInput,
  GetTaskInput,
  ListOutput,
  ListProjectsInput,
  ListStoriesInput,
  ListTasksInput,
  ListUsersInput,
  SearchTasksInput,
  UpdateTaskInput,
} from "./schemas";

type WithSecrets<T> = T & AsanaSecrets;
type JsonObject = Record<string, unknown>;

export async function listProjects(input: WithSecrets<ListProjectsInput>): Promise<ListOutput> {
  return listResponse(await new AsanaClient(input).listProjects(input), "projects");
}

export async function getProject(input: WithSecrets<GetProjectInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).getProject(input.projectGid), "project");
}

export async function createProject(input: WithSecrets<CreateProjectInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).createProject(input), "project");
}

export async function listTasks(input: WithSecrets<ListTasksInput>): Promise<ListOutput> {
  return listResponse(await new AsanaClient(input).listTasks(input), "tasks");
}

export async function getTask(input: WithSecrets<GetTaskInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).getTask(input.taskGid), "task");
}

export async function createTask(input: WithSecrets<CreateTaskInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).createTask(input), "task");
}

export async function updateTask(input: WithSecrets<UpdateTaskInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).updateTask(input), "task");
}

export async function listStories(input: WithSecrets<ListStoriesInput>): Promise<ListOutput> {
  return listResponse(await new AsanaClient(input).listStories(input), "stories");
}

export async function addComment(input: WithSecrets<AddCommentInput>): Promise<EntityOutput> {
  return entityResponse(await new AsanaClient(input).addComment(input), "story");
}

export async function listUsers(input: WithSecrets<ListUsersInput>): Promise<ListOutput> {
  return listResponse(await new AsanaClient(input).listUsers(input), "users");
}

export async function searchTasks(input: WithSecrets<SearchTasksInput>): Promise<ListOutput> {
  return listResponse(await new AsanaClient(input).searchTasks(input), "tasks");
}

function entityResponse(response: { payload: unknown }, kind: string): EntityOutput {
  const payload = asObject(response.payload, `${kind} response`);
  return { success: true, data: asObject(payload.data, kind) };
}

function listResponse(response: { payload: unknown }, kind: string): ListOutput {
  const payload = asObject(response.payload, `${kind} response`);
  const items = asArray(payload.data, kind).map((value) => asObject(value, `${kind} item`));
  const nextPage = payload.next_page;
  if (nextPage === null || nextPage === undefined) return { success: true, items, hasMore: false };
  const page = asObject(nextPage, "pagination response");
  if (typeof page.offset !== "string" || !page.offset) throw new Error("Asana pagination response offset must be a string");
  return { success: true, items, hasMore: true, nextPageOffset: page.offset };
}

function asObject(value: unknown, kind: string): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Asana ${kind} must be an object`);
  return value as JsonObject;
}

function asArray(value: unknown, kind: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Asana ${kind} must be an array`);
  return value;
}
