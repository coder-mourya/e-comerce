export interface PageContent {
  html: string;
}

export type PageType = "PRIVACY_POLICY" | "TERMS_AND_CONDITIONS";

export interface Page {
  id: string;
  type: PageType;
  title: string;
  content: PageContent;
  createdAt: string;
  updatedAt: string;
}

export interface PagesApiResponse {
  status: string;
  statusCode: number;
  data: Page[];
  message: string;
}