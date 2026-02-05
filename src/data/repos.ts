import type { Customer, Reminder, ListOptions, TagId } from "../domain/models";

export interface CustomerRepo {
  list(opts?: ListOptions): Promise<Customer[]>;
  get(id: string): Promise<Customer | null>;
  create(input: {
    phone: string;
    oneLine: string;
    name?: string;
    carInterest?: string;
    memo?: string;
    tagIds?: TagId[];
  }): Promise<Customer>;
  update(id: string, patch: Partial<Omit<Customer, "id" | "createdAt">>): Promise<Customer>;
  softDelete(id: string): Promise<void>;
}

export interface ReminderRepo {
  listUpcoming(daysAhead: number): Promise<Reminder[]>;
  listByCustomer(customerId: string): Promise<Reminder[]>;
  create(input: { customerId: string; remindAt: string; note?: string }): Promise<Reminder>;
  markDone(id: string, done: boolean): Promise<Reminder>;
  softDelete(id: string): Promise<void>;
}
