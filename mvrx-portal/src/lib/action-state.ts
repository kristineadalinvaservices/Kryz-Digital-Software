export type ActionState = {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Bumps on every result so the UI can react to repeated identical results. */
  at?: number;
};
export const initialState: ActionState = { status: "idle" };
export type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>;
