export type MessageStatus = "NEW" | "READ" | "ARCHIVED";

export type AdminMessage = {
  id: number;
  name: string;
  email: string;
  body: string;
  status: MessageStatus;
  createdAt: string;
};

export type PageResponse<T> = {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
