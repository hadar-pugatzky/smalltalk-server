/** A nickname as the API returns it (the reference calls it an Alias). */
export type AliasDto = {
  _id: string;
  contact_id: string;
  nickname: string;
  creation_user: string;
  last_updated: Date;
  creation_date: Date;
  is_deleted: boolean;
};
