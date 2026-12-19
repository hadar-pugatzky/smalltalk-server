import { ChatroomSortBy, SortDirection } from '../types/chatroom.types';

/** The stored field behind each `sortBy`. */
export const SORT_FIELDS: Record<ChatroomSortBy, string> = {
  latestMessageDateTime: 'latest_message_datetime',
  displayName: 'display_name',
};

/** The direction of each `sortBy` when `sortDirection` is absent: newest first, names from A. */
export const DEFAULT_SORT_DIRECTIONS: Record<ChatroomSortBy, SortDirection> = {
  latestMessageDateTime: 'desc',
  displayName: 'asc',
};
