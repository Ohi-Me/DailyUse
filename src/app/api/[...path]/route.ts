import { connection } from "next/server";
import { handleBoards } from "@/server/boards";
import { openDb } from "@/server/db";

async function answer(req: Request, { params }: RouteContext<"/api/[...path]">) {
  await connection();
  try {
    return await handleBoards(req, (await params).path.join("/"), await openDb());
  } catch (e) {
    console.error("Boards:", e);
    return Response.json({ error: "The board did not answer. Try again in a moment." }, { status: 500 });
  }
}
export { answer as GET, answer as POST };
