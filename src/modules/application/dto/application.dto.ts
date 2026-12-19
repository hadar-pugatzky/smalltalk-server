/** An application as the API returns it; `id` is an alias of `_id`. */
export type ApplicationDto = { _id: string; id: string; title: string; operations: string[] };

export type PinnedApplicationDto = ApplicationDto & { isPinned: boolean };
