import { ServerActionResult } from "@/actions/create_server_action";

/** Turns a failed result back into a rejection, e.g. for `toast.promise`. */
export const unwrapServerAction = async <T>(
  result: Promise<ServerActionResult<T>>,
): Promise<T> => {
  const settled = await result;
  if (!settled.success) throw new Error(settled.error);
  return settled.value;
};
