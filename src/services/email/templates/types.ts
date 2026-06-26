/** The rendered pieces of an email. Every template builder returns this. */
export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}
