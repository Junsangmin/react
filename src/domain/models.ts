export type TagId =
  | "price"
  | "fuel"
  | "design"
  | "family"
  | "timing"
  | "other";

export type Customer = {
  id: string;
  name?: string;
  phone: string;          // normalized digits only (e.g., 01012345678)
  carInterest?: string;
  oneLine: string;        // REQUIRED
  memo?: string;
  tagIds: TagId[];
  lastContactAt?: string; // ISO
  createdAt: string;      // ISO
  updatedAt: string;      // ISO
  deletedAt?: string;     // ISO for soft delete
};

export type Reminder = {
  id: string;
  customerId: string;
  remindAt: string;       // ISO
  note?: string;
  isDone: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
};

export type ListOptions = {
  query?: string;
  tagId?: TagId;
  sort?: "updated_desc" | "remind_asc";
};
