
export const limitInput = (value = "", limit = 50, fieldName = "Field") => {
  if (typeof value !== "string") value = String(value || "");

  let trimmed = value.slice(0, limit);

  let error = "";
  if (value.length > limit) {
    error = `${fieldName} cannot exceed ${limit} characters`;
  }

  return {
    value: trimmed,
    error,
    isExceeded: value.length > limit,
    remaining: limit - trimmed.length,
  };
};
