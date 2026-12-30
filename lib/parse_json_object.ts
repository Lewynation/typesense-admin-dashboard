export const parseJsonObject = (
  text: string,
): { success: true; value: object } | { success: false; error: string } => {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      return { success: true, value };
    }
    return { success: false, error: "Enter a JSON object, like { … }" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Invalid JSON",
    };
  }
};
