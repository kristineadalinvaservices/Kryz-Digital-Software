"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, oneOf, optionalOneOf, date, url, uuid, ok, fail, dbFail } from "@/lib/forms";
import { APPROVAL_CHANNELS, PLATFORMS, POST_STATUSES } from "@/lib/domain/content";

function postFields(fd: FormData) {
  return {
    title: str(fd, "title", { max: 200, required: "Title is required." })!,
    client_id: uuid(fd, "client_id")!,
    platform: oneOf(fd, "platform", PLATFORMS),
    planned_date: date(fd, "planned_date", "Planned publish date is required.")!,
    owner_id: uuid(fd, "owner_id", false),
    caption: str(fd, "caption", { max: 5000 }),
    draft_link: url(fd, "draft_link"),
    asset_link: url(fd, "asset_link"),
    approval_deadline: date(fd, "approval_deadline"),
    published_url: url(fd, "published_url"),
  };
}

function refresh(id?: string) {
  revalidatePath("/content");
  if (id) revalidatePath(`/content/${id}`);
  revalidatePath("/");
}

export const addPost = handle(async (fd) => {
  await requireCapability("editContent");
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").insert({ ...postFields(fd), status: oneOf(fd, "status", POST_STATUSES, "Idea") }).select("id").single();
  if (error) return dbFail(error);
  refresh();
  redirect(`/content/${data.id}`);
});

export const updatePost = handle(async (fd) => {
  await requireCapability("editContent");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("posts").update(postFields(fd)).eq("id", id);
  if (error) return dbFail(error);
  refresh(id);
  return ok("Post saved.");
});

export const setPostStatus = handle(async (fd) => {
  await requireCapability("editContent");
  const id = uuid(fd, "id")!;
  const status = oneOf(fd, "status", ["Idea", "Draft", "Needs Approval"] as const);
  const supabase = await createClient();
  const { error } = await supabase.from("posts").update({ status }).eq("id", id);
  if (error) return dbFail(error);
  refresh(id);
  return ok();
});

/** Records approval the client gave outside the portal (Slack or email). */
export const recordApproval = handle(async (fd) => {
  const viewer = await requireCapability("editContent");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("posts").update({
    status: "Approved",
    approval_channel: optionalOneOf(fd, "approval_channel", APPROVAL_CHANNELS) ?? "Other",
    approval_note: str(fd, "approval_note", { max: 2000 }),
    approved_at: new Date().toISOString(),
    approved_recorded_by: viewer.id,
  }).eq("id", id);
  if (error) return dbFail(error);
  refresh(id);
  return ok("Approval recorded.");
});

export const markPublished = handle(async (fd) => {
  await requireCapability("editContent");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("status, clients(requires_approval)").eq("id", id).single();
  if (post && post.clients?.requires_approval && post.status !== "Approved") {
    return fail("This client needs approval before publishing. Record the approval first.");
  }
  const { error } = await supabase.from("posts").update({ status: "Published", published_at: new Date().toISOString(), published_url: url(fd, "live_url") }).eq("id", id);
  if (error) return dbFail(error);
  refresh(id);
  return ok("Marked as published.");
});

export const deletePost = handle(async (fd) => {
  await requireCapability("editContent");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) return dbFail(error);
  refresh();
  redirect("/content");
});
